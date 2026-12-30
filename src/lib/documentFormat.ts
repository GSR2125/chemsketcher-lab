/**
 * Lossless native document envelope for ChemSketcher Lab (.csl.json).
 *
 * Design rule: Anything drawn in the app must survive save and reopen.
 * Overlays that Ketcher's native chemical formats cannot represent (ring fills,
 * rich text formatting, reagent labels attached to arrows, custom groups, etc.)
 * are persisted verbatim inside `overlays` and are NEVER dropped silently.
 */

export type OverlayItem =
  | {
      id: string;
      type: 'ring-fill';
      atomIds: number[];
      fillColor: string;
      opacity: number;
    }
  | {
      id: string;
      type: 'rich-text';
      x: number;
      y: number;
      runs: Array<{
        text: string;
        script?: 'normal' | 'sub' | 'super';
        bold?: boolean;
        italic?: boolean;
        underline?: boolean;
        color?: string;
        fontSizePt?: number;
      }>;
    }
  | {
      id: string;
      type: 'arrow-annotation';
      arrowId: string;
      placement: 'above' | 'below';
      runs: Array<{
        text: string;
        script?: 'normal' | 'sub' | 'super';
      }>;
    }
  | {
      id: string;
      type: 'highlight';
      targetIds: string[];
      color: string;
    }
  | {
      id: string;
      type: 'group';
      memberIds: string[];
      label?: string;
    };

export interface StylePresetSnapshot {
  name: string;
  bondLengthPt: number;
  lineWidthPt: number;
  boldWidthPt: number;
  hashSpacingPt: number;
  bondSpacingPercent: number;
  marginWidthPt: number;
  chainAngleDeg: number;
  fontFamily: string;
  fontSizePt: number;
}

export const ACS_1996_PRESET: StylePresetSnapshot = {
  name: 'ACS 1996',
  bondLengthPt: 14.4,
  lineWidthPt: 0.6,
  boldWidthPt: 2.0,
  hashSpacingPt: 2.5,
  bondSpacingPercent: 18,
  marginWidthPt: 1.6,
  chainAngleDeg: 120,
  fontFamily: 'Arial',
  fontSizePt: 10,
};

export interface CslDocument {
  format: 'chemsketcher-lab';
  schemaVersion: 1;
  savedAt: string;
  appVersion: string;
  ketJson: string;
  stylePreset: StylePresetSnapshot;
  overlays: OverlayItem[];
  unknownExtensions?: Record<string, unknown>;
}

export function createCslDocument(params: {
  ketJson: string;
  overlays?: OverlayItem[];
  stylePreset?: StylePresetSnapshot;
  appVersion?: string;
  unknownExtensions?: Record<string, unknown>;
}): CslDocument {
  return {
    format: 'chemsketcher-lab',
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    appVersion: params.appVersion ?? '0.1.0',
    ketJson: params.ketJson,
    stylePreset: params.stylePreset ?? ACS_1996_PRESET,
    overlays: structuredClone(params.overlays ?? []),
    ...(params.unknownExtensions ? { unknownExtensions: structuredClone(params.unknownExtensions) } : {}),
  };
}

export function serializeCslDocument(doc: CslDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseCslDocument(raw: string): CslDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid .csl.json document (JSON parse failed): ${String(err)}`);
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid .csl.json document: expected an object');
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.format !== 'chemsketcher-lab') {
    throw new Error(`Unsupported document format: ${String(obj.format)}`);
  }
  if (obj.schemaVersion !== 1) {
    throw new Error(`Unsupported schemaVersion: ${String(obj.schemaVersion)}`);
  }
  if (typeof obj.ketJson !== 'string') {
    throw new Error('Invalid .csl.json document: missing ketJson string');
  }
  if (!Array.isArray(obj.overlays)) {
    throw new Error('Invalid .csl.json document: overlays must be an array');
  }

  // Preserve any extra top-level keys inside unknownExtensions so forward-compat
  // fields are never silently dropped during round-trip save/reopen.
  const knownKeys = new Set([
    'format',
    'schemaVersion',
    'savedAt',
    'appVersion',
    'ketJson',
    'stylePreset',
    'overlays',
    'unknownExtensions',
  ]);
  const extra: Record<string, unknown> =
    obj.unknownExtensions && typeof obj.unknownExtensions === 'object'
      ? { ...(obj.unknownExtensions as Record<string, unknown>) }
      : {};
  for (const [k, v] of Object.entries(obj)) {
    if (!knownKeys.has(k)) {
      extra[k] = v;
    }
  }

  return {
    format: 'chemsketcher-lab',
    schemaVersion: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : 'unknown',
    ketJson: obj.ketJson,
    stylePreset: (obj.stylePreset as StylePresetSnapshot) ?? ACS_1996_PRESET,
    overlays: obj.overlays as OverlayItem[],
    ...(Object.keys(extra).length > 0 ? { unknownExtensions: extra } : {}),
  };
}

export interface ExportLossWarning {
  targetFormat: 'mol' | 'rxn' | 'sdf' | 'smiles' | 'cdxml';
  code: string;
  message: string;
  affectedCount: number;
}

/**
 * Inspects a ChemSketcher Lab document before exporting to a non-native format.
 * Never allows overlay objects to vanish silently: callers must surface these warnings.
 */
export function detectExportLossWarnings(
  doc: CslDocument,
  targetFormat: 'mol' | 'rxn' | 'sdf' | 'smiles' | 'cdxml',
): ExportLossWarning[] {
  const warnings: ExportLossWarning[] = [];
  const counts = new Map<OverlayItem['type'], number>();
  for (const item of doc.overlays) {
    counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
  }

  const labelMap: Record<OverlayItem['type'], string> = {
    'ring-fill': 'ring fill colours',
    'rich-text': 'rich text / sub-superscript labels',
    'arrow-annotation': 'reagent & condition annotations attached to arrows',
    highlight: 'atom/bond highlight overlays',
    group: 'custom object groups',
  };

  for (const [type, count] of counts.entries()) {
    warnings.push({
      targetFormat,
      code: `overlay-lost:${type}`,
      message: `${count} ${labelMap[type]} cannot be guaranteed lossless in ${targetFormat.toUpperCase()} export. Save as .csl.json to preserve everything.`,
      affectedCount: count,
    });
  }

  if (doc.unknownExtensions && Object.keys(doc.unknownExtensions).length > 0) {
    warnings.push({
      targetFormat,
      code: 'extensions-lost',
      message: `Custom extension metadata (${Object.keys(doc.unknownExtensions).join(', ')}) will not be written to ${targetFormat.toUpperCase()}.`,
      affectedCount: Object.keys(doc.unknownExtensions).length,
    });
  }

  return warnings;
}
