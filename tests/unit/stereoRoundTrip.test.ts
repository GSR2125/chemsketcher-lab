import { describe, expect, it, beforeAll } from 'vitest';
import initRDKit from '@rdkit/rdkit';
import indigoFactory from 'indigo-ketcher';

const ADDUCT_SMILES = 'COC(=O)[C@H](CN1CCC(CC1)c1noc2cc(F)ccc12)[C@@H](O)C1=Cc2ccccc2OC1';

interface CipResult {
  valid: boolean;
  canonicalSmiles: string;
  inchi: string;
  cipAtoms: string[];
  cipBonds: string[];
  cipPairs: Array<[number, string]>;
}

interface IndigoModule {
  version: () => string;
  convert: (data: string, outputFormat: string, opts: unknown) => string;
  layout: (data: string, outputFormat: string, opts: unknown) => string;
  MapStringString: new () => { set: (k: string, v: string) => void; delete: () => void };
}

interface RDKitModule {
  version: () => string;
  get_mol: (s: string) => {
    is_valid: () => boolean;
    get_smiles: () => string;
    get_inchi: () => string;
    get_molblock: () => string;
    get_v3Kmolblock: () => string;
    get_stereo_tags: () => string;
    delete: () => void;
  } | null;
}

function makeIndigoOpts(indigo: IndigoModule, entries: Record<string, string> = {}) {
  const m = new indigo.MapStringString();
  for (const [k, v] of Object.entries(entries)) {
    m.set(k, v);
  }
  return m;
}

function getCipResult(rdkit: RDKitModule, input: string): CipResult {
  const mol = rdkit.get_mol(input);
  if (!mol || !mol.is_valid()) {
    mol?.delete();
    return { valid: false, canonicalSmiles: '', inchi: '', cipAtoms: [], cipBonds: [], cipPairs: [] };
  }
  try {
    const tags = JSON.parse(mol.get_stereo_tags()) as {
      CIP_atoms: Array<[number, string]>;
      CIP_bonds: Array<[number, string]>;
    };
    const cipAtoms = tags.CIP_atoms.map(([, label]) => label).sort();
    const cipBonds = tags.CIP_bonds.map(([, label]) => label).sort();
    return {
      valid: true,
      canonicalSmiles: mol.get_smiles(),
      inchi: mol.get_inchi(),
      cipAtoms,
      cipBonds,
      cipPairs: tags.CIP_atoms,
    };
  } finally {
    mol.delete();
  }
}

describe('Stereochemistry round-trip (2H-chromene-benzisoxazole aza-Michael adduct)', () => {
  let rdkit: RDKitModule;
  let indigo: IndigoModule;
  let baseline: CipResult;
  let laidOutMolV2000: string;

  beforeAll(async () => {
    rdkit = (await (initRDKit as unknown as () => Promise<RDKitModule>)()) as RDKitModule;
    indigo = (await (indigoFactory as unknown as () => Promise<IndigoModule>)()) as IndigoModule;
    baseline = getCipResult(rdkit, ADDUCT_SMILES);
    expect(baseline.valid).toBe(true);
    expect(baseline.cipAtoms).toEqual(['(R)', '(R)']);

    const opts = makeIndigoOpts(indigo);
    laidOutMolV2000 = indigo.layout(ADDUCT_SMILES, 'chemical/x-mdl-molfile', opts);
    opts.delete();
  });

  it('preserves CIP descriptors and InChI across SMILES canonicalization', () => {
    const rt = getCipResult(rdkit, baseline.canonicalSmiles);
    expect(rt.valid).toBe(true);
    expect(rt.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rt.cipBonds).toEqual(baseline.cipBonds);
    expect(rt.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors and InChI across RDKit MOL V2000 round-trip', () => {
    const mol = rdkit.get_mol(ADDUCT_SMILES)!;
    const v2k = mol.get_molblock();
    mol.delete();
    const rt = getCipResult(rdkit, v2k);
    expect(rt.valid).toBe(true);
    expect(rt.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rt.cipBonds).toEqual(baseline.cipBonds);
    expect(rt.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors and InChI across RDKit MOL V3000 round-trip', () => {
    const mol = rdkit.get_mol(ADDUCT_SMILES)!;
    const v3k = mol.get_v3Kmolblock();
    mol.delete();
    const rt = getCipResult(rdkit, v3k);
    expect(rt.valid).toBe(true);
    expect(rt.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rt.cipBonds).toEqual(baseline.cipBonds);
    expect(rt.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors and InChI across Indigo 2D layout MOL V2000', () => {
    const rt = getCipResult(rdkit, laidOutMolV2000);
    expect(rt.valid).toBe(true);
    expect(rt.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rt.cipBonds).toEqual(baseline.cipBonds);
    expect(rt.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors and InChI across Indigo SMILES -> MOL V3000 -> SMILES', () => {
    const o1 = makeIndigoOpts(indigo, { 'molfile-saving-mode': '3000' });
    const v3k = indigo.convert(laidOutMolV2000, 'chemical/x-mdl-molfile', o1);
    o1.delete();

    const o2 = makeIndigoOpts(indigo);
    const smi = indigo.convert(v3k, 'chemical/x-daylight-smiles', o2);
    o2.delete();

    const rtMol = getCipResult(rdkit, v3k);
    const rtSmi = getCipResult(rdkit, smi);

    expect(rtMol.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rtMol.inchi).toBe(baseline.inchi);
    expect(rtSmi.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rtSmi.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors and InChI across Indigo CDXML round-trip', () => {
    const emptyOpts = makeIndigoOpts(indigo);
    const cdxml = indigo.convert(laidOutMolV2000, 'chemical/x-cdxml', emptyOpts);
    expect(cdxml).toContain('<CDXML');

    const molAfter = indigo.convert(cdxml, 'chemical/x-mdl-molfile', emptyOpts);
    const smiAfter = indigo.convert(cdxml, 'chemical/x-daylight-smiles', emptyOpts);
    emptyOpts.delete();

    const rtMol = getCipResult(rdkit, molAfter);
    const rtSmi = getCipResult(rdkit, smiAfter);

    expect(rtMol.valid).toBe(true);
    expect(rtMol.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rtMol.cipBonds).toEqual(baseline.cipBonds);
    expect(rtMol.inchi).toBe(baseline.inchi);
    expect(rtSmi.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rtSmi.inchi).toBe(baseline.inchi);
  });

  it('preserves CIP descriptors across KET JSON -> CDXML -> KET JSON -> MOL', () => {
    const emptyOpts = makeIndigoOpts(indigo);
    const ket1 = indigo.convert(laidOutMolV2000, 'chemical/x-indigo-ket', emptyOpts);
    const cdxml = indigo.convert(ket1, 'chemical/x-cdxml', emptyOpts);
    const ket2 = indigo.convert(cdxml, 'chemical/x-indigo-ket', emptyOpts);
    const molAfter = indigo.convert(ket2, 'chemical/x-mdl-molfile', emptyOpts);
    emptyOpts.delete();

    const rt = getCipResult(rdkit, molAfter);
    expect(rt.cipAtoms).toEqual(baseline.cipAtoms);
    expect(rt.inchi).toBe(baseline.inchi);
  });
});
