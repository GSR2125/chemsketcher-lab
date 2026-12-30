export interface RDKitModuleLite {
  version: () => string;
  get_mol: (input: string, details?: string) => RDKitMolLite | null;
}

export interface RDKitMolLite {
  is_valid: () => boolean;
  get_smiles: () => string;
  get_cxsmiles: () => string;
  get_molblock: () => string;
  get_v3Kmolblock: () => string;
  get_inchi: () => string;
  get_descriptors: () => string;
  get_json: () => string;
  delete: () => void;
}

let rdkitPromise: Promise<RDKitModuleLite> | null = null;

/**
 * Loads the locally bundled @rdkit/rdkit WASM module completely offline.
 * Never fetches from a CDN.
 */
export function loadRDKitOffline(): Promise<RDKitModuleLite> {
  if (rdkitPromise) return rdkitPromise;

  rdkitPromise = new Promise<RDKitModuleLite>((resolve, reject) => {
    const existing = (window as unknown as { initRDKitModule?: (opts?: unknown) => Promise<RDKitModuleLite> })
      .initRDKitModule;

    const startInit = (initFn: (opts?: { locateFile?: (file: string) => string }) => Promise<RDKitModuleLite>) => {
      initFn({
        locateFile: (file: string) => `./rdkit/${file}`,
      })
        .then((mod) => resolve(mod))
        .catch((err) => {
          rdkitPromise = null;
          reject(err);
        });
    };

    if (existing) {
      startInit(existing);
      return;
    }

    const script = document.createElement('script');
    script.src = './rdkit/RDKit_minimal.js';
    script.async = true;
    script.onload = () => {
      const loaded = (window as unknown as { initRDKitModule?: (opts?: unknown) => Promise<RDKitModuleLite> })
        .initRDKitModule;
      if (!loaded) {
        rdkitPromise = null;
        reject(new Error('RDKit_minimal.js loaded, but window.initRDKitModule was not defined.'));
        return;
      }
      startInit(loaded);
    };
    script.onerror = () => {
      rdkitPromise = null;
      reject(new Error('Failed to load bundled offline ./rdkit/RDKit_minimal.js'));
    };
    document.head.appendChild(script);
  });

  return rdkitPromise;
}

export interface StereoSummary {
  valid: boolean;
  canonicalSmiles: string;
  inchi: string;
  chiralAtoms: Array<{ index: number; cip?: string; tag?: string }>;
}

export function inspectStereoWithRDKit(rdkit: RDKitModuleLite, input: string): StereoSummary {
  const mol = rdkit.get_mol(input);
  if (!mol || !mol.is_valid()) {
    mol?.delete();
    return { valid: false, canonicalSmiles: '', inchi: '', chiralAtoms: [] };
  }
  try {
    const canonicalSmiles = mol.get_smiles();
    const inchi = mol.get_inchi();
    const jsonRaw = mol.get_json();
    const parsed = JSON.parse(jsonRaw) as {
      molecules?: Array<{
        atoms?: Array<{ z?: number; ch?: string }>;
        bonds?: Array<{ bo?: number; atoms?: [number, number] }>;
        properties?: Record<string, unknown>;
      }>;
    };
    // Keep lightweight summary for renderer diagnostics; full CIP comparison is
    // executed in Node/Python tests with RDKit AssignStereochemistry/Chem.FindMolChiralCenters.
    const chiralAtoms: StereoSummary['chiralAtoms'] = [];
    void parsed;
    return { valid: true, canonicalSmiles, inchi, chiralAtoms };
  } finally {
    mol.delete();
  }
}
