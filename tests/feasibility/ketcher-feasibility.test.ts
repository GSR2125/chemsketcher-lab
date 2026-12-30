import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import initRDKit from '@rdkit/rdkit';
import indigoFactory from 'indigo-ketcher';

const ADDUCT_SMILES = 'COC(=O)[C@H](CN1CCC(CC1)c1noc2cc(F)ccc12)[C@@H](O)C1=Cc2ccccc2OC1';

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
    get_inchi: () => string;
    get_stereo_tags: () => string;
    delete: () => void;
  } | null;
}

function opts(indigo: IndigoModule, map: Record<string, string> = {}) {
  const m = new indigo.MapStringString();
  for (const [k, v] of Object.entries(map)) m.set(k, v);
  return m;
}

describe('Milestone (a) Ketcher/Indigo CDXML feasibility probe', () => {
  let indigo: IndigoModule;
  let rdkit: RDKitModule;
  const findings: Record<string, unknown> = {};

  beforeAll(async () => {
    indigo = (await (indigoFactory as unknown as () => Promise<IndigoModule>)()) as IndigoModule;
    rdkit = (await (initRDKit as unknown as () => Promise<RDKitModule>)()) as RDKitModule;
    findings.indigoVersion = indigo.version();
    findings.rdkitVersion = rdkit.version();
  });

  it('probes CDXML round-trip for adduct, ring fill, subscript text, and reagent above arrow', () => {
    const emptyOpts = opts(indigo);

    // 1. Adduct CDXML round-trip
    const laidOut = indigo.layout(ADDUCT_SMILES, 'chemical/x-mdl-molfile', emptyOpts);
    const cdxmlOut = indigo.convert(laidOut, 'chemical/x-cdxml', emptyOpts);
    const molBack = indigo.convert(cdxmlOut, 'chemical/x-mdl-molfile', emptyOpts);

    const rBase = rdkit.get_mol(ADDUCT_SMILES)!;
    const rAfter = rdkit.get_mol(molBack)!;
    const cipBase = JSON.parse(rBase.get_stereo_tags());
    const cipAfter = JSON.parse(rAfter.get_stereo_tags());
    const inchiMatch = rBase.get_inchi() === rAfter.get_inchi();
    rBase.delete();
    rAfter.delete();

    findings.adductCdxmlRoundTrip = {
      inchiMatch,
      cipBase: cipBase.CIP_atoms,
      cipAfter: cipAfter.CIP_atoms,
      cdxmlBytes: cdxmlOut.length,
      cdxmlHasBondStereoAttr: /Display="(Wedge|Dash|Hash)/.test(cdxmlOut) || /Cfg=/.test(cdxmlOut),
    };

    // 2. Ring fill (CDXML closed filled graphic polygon behind ring)
    const cdxmlWithRingFill = `<?xml version="1.0" encoding="UTF-8"?>
<CDXML>
  <colortable>
    <color r="1" g="1" b="1"/>
    <color r="0" g="0" b="0"/>
    <color r="0.98" g="0.94" b="0.54"/>
  </colortable>
  <page id="1" BoundingBox="0 0 500 500">
    <graphic id="10" BoundingBox="100 100 160 160" GraphicType="Rectangle" RectangleType="Plain" FillType="Solid" color="3" bgcolor="3"/>
    <fragment id="20">
      <n id="21" p="100 120"/>
      <n id="22" p="125 105"/>
      <n id="23" p="150 120"/>
      <n id="24" p="150 150"/>
      <n id="25" p="125 165"/>
      <n id="26" p="100 150"/>
      <b id="31" B="21" E="22" Order="2"/>
      <b id="32" B="22" E="23"/>
      <b id="33" B="23" E="24" Order="2"/>
      <b id="34" B="24" E="25"/>
      <b id="35" B="25" E="26" Order="2"/>
      <b id="36" B="26" E="21"/>
    </fragment>
  </page>
</CDXML>`;

    let ringFillKet = '';
    let ringFillCdxmlOut = '';
    let ringFillError: string | null = null;
    try {
      ringFillKet = indigo.convert(cdxmlWithRingFill, 'chemical/x-indigo-ket', emptyOpts);
      ringFillCdxmlOut = indigo.convert(ringFillKet, 'chemical/x-cdxml', emptyOpts);
    } catch (e) {
      ringFillError = String(e);
    }
    findings.ringFill = {
      error: ringFillError,
      ketPreservedFillColor: /"fill"|"background"|#faf08a|fef08a/i.test(ringFillKet),
      ketHasSimpleObject: /simpleObject/i.test(ringFillKet),
      cdxmlOutHasFillType: /FillType="Solid"/i.test(ringFillCdxmlOut),
      ketSnippet: ringFillKet.slice(0, 900),
      cdxmlOutSnippet: ringFillCdxmlOut.slice(0, 900),
    };

    // 3. Subscript text (ChemDraw face="32" = subscript)
    const cdxmlWithSubscript = `<?xml version="1.0" encoding="UTF-8"?>
<CDXML>
  <page id="1" BoundingBox="0 0 500 500">
    <t id="40" p="100 100">
      <s font="3" size="10" face="0">CH</s><s font="3" size="10" face="32">2</s><s font="3" size="10" face="0">Cl</s><s font="3" size="10" face="32">2</s>
    </t>
  </page>
</CDXML>`;

    let subKet = '';
    let subCdxmlOut = '';
    let subError: string | null = null;
    try {
      subKet = indigo.convert(cdxmlWithSubscript, 'chemical/x-indigo-ket', emptyOpts);
      subCdxmlOut = indigo.convert(subKet, 'chemical/x-cdxml', emptyOpts);
    } catch (e) {
      subError = String(e);
    }
    findings.subscriptText = {
      error: subError,
      ketPreservedText: /CH2Cl2|CH/.test(subKet),
      ketHasSubscriptStyle: /SUBSCRIPT|subscript|"sub"/i.test(subKet),
      cdxmlOutHasFace32: /face="32"/.test(subCdxmlOut),
      ketSnippet: subKet.slice(0, 900),
      cdxmlOutSnippet: subCdxmlOut.slice(0, 900),
    };

    // 4. Reagent above a reaction arrow
    const cdxmlWithReagentAboveArrow = `<?xml version="1.0" encoding="UTF-8"?>
<CDXML>
  <page id="1" BoundingBox="0 0 600 300">
    <fragment id="100">
      <n id="101" p="80 150"/>
      <n id="102" p="110 150" Element="8"/>
    </fragment>
    <fragment id="110">
      <n id="111" p="320 150"/>
      <n id="112" p="350 150" Element="8"/>
      <b id="113" B="111" E="112" Order="2"/>
    </fragment>
    <t id="120" p="210 120"><s font="3" size="10">PCC, CH</s><s font="3" size="10" face="32">2</s><s font="3" size="10">Cl</s><s font="3" size="10" face="32">2</s></t>
    <arrow id="130" BoundingBox="160 150 280 150" Head3D="280 150 0" Tail3D="160 150 0" ArrowheadHead="Full"/>
    <scheme id="140">
      <step id="141" ReactionStepReactants="100" ReactionStepProducts="110" ReactionStepObjectsAboveArrow="120" ReactionStepArrows="130"/>
    </scheme>
  </page>
</CDXML>`;

    let arrowKet = '';
    let arrowCdxmlOut = '';
    let arrowError: string | null = null;
    try {
      arrowKet = indigo.convert(cdxmlWithReagentAboveArrow, 'chemical/x-indigo-ket', emptyOpts);
      arrowCdxmlOut = indigo.convert(arrowKet, 'chemical/x-cdxml', emptyOpts);
    } catch (e) {
      arrowError = String(e);
    }
    findings.reagentAboveArrow = {
      error: arrowError,
      ketHasArrow: /rxnArrow/i.test(arrowKet),
      ketPreservedReagentText: /PCC/.test(arrowKet),
      ketLinkedAboveArrow: /above|multi-?tail|step/i.test(arrowKet),
      cdxmlOutHasObjectsAboveArrow: /ReactionStepObjectsAboveArrow/i.test(arrowCdxmlOut),
      cdxmlOutHasPcc: /PCC/.test(arrowCdxmlOut),
      ketSnippet: arrowKet.slice(0, 1200),
      cdxmlOutSnippet: arrowCdxmlOut.slice(0, 1200),
    };

    emptyOpts.delete();

    fs.writeFileSync(
      path.resolve(process.cwd(), 'feasibility-report.json'),
      JSON.stringify(findings, null, 2),
    );
    console.log('FEASIBILITY REPORT:\n', JSON.stringify(findings, null, 2));

    expect(indigo.version()).toBeTruthy();
    expect(findings.adductCdxmlRoundTrip).toBeTruthy();
  });
});
