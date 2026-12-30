import { describe, expect, it } from 'vitest';
import {
  ACS_1996_PRESET,
  createCslDocument,
  detectExportLossWarnings,
  parseCslDocument,
  serializeCslDocument,
  type OverlayItem,
} from '../../src/lib/documentFormat';

describe('Lossless .csl.json document format', () => {
  it('preserves structure, style preset, and every overlay object across save/reopen', () => {
    const overlays: OverlayItem[] = [
      { id: 'rf-1', type: 'ring-fill', atomIds: [0, 1, 2, 3, 4, 5], fillColor: '#fef08a', opacity: 0.5 },
      {
        id: 'txt-1',
        type: 'rich-text',
        x: 120,
        y: 80,
        runs: [
          { text: 'CH', script: 'normal' },
          { text: '2', script: 'sub' },
          { text: 'Cl', script: 'normal' },
          { text: '2', script: 'sub' },
        ],
      },
      {
        id: 'arr-1',
        type: 'arrow-annotation',
        arrowId: 'rxn-arrow-1',
        placement: 'above',
        runs: [
          { text: 'Pd(PPh', script: 'normal' },
          { text: '3', script: 'sub' },
          { text: ')', script: 'normal' },
          { text: '4', script: 'sub' },
        ],
      },
      { id: 'hl-1', type: 'highlight', targetIds: ['atom-1', 'bond-2'], color: '#bbf7d0' },
      { id: 'grp-1', type: 'group', memberIds: ['rf-1', 'txt-1'], label: 'Catalyst note' },
    ];

    const raw = serializeCslDocument(
      createCslDocument({
        ketJson: '{"root":{"nodes":[]}}',
        overlays,
        stylePreset: ACS_1996_PRESET,
        appVersion: '0.1.0',
        unknownExtensions: { futureFeature: { enabled: true } },
      }),
    );

    const reopened = parseCslDocument(raw);
    expect(reopened.format).toBe('chemsketcher-lab');
    expect(reopened.schemaVersion).toBe(1);
    expect(reopened.ketJson).toBe('{"root":{"nodes":[]}}');
    expect(reopened.stylePreset).toEqual(ACS_1996_PRESET);
    expect(reopened.overlays).toEqual(overlays);
    expect(reopened.unknownExtensions).toEqual({ futureFeature: { enabled: true } });
  });

  it('preserves unknown forward-compatibility top-level keys instead of dropping them', () => {
    const raw = JSON.stringify({
      format: 'chemsketcher-lab',
      schemaVersion: 1,
      ketJson: '{}',
      overlays: [],
      futureV2Field: 'keep-me',
    });
    const parsed = parseCslDocument(raw);
    expect(parsed.unknownExtensions).toEqual({ futureV2Field: 'keep-me' });
  });

  it('never drops overlay objects silently when checking lossy export formats', () => {
    const doc = createCslDocument({
      ketJson: '{}',
      overlays: [
        { id: 'rf-1', type: 'ring-fill', atomIds: [1, 2, 3], fillColor: '#bae6fd', opacity: 0.4 },
        { id: 'arr-1', type: 'arrow-annotation', arrowId: 'a1', placement: 'above', runs: [{ text: 'DBU' }] },
      ],
    });
    const molWarnings = detectExportLossWarnings(doc, 'mol');
    expect(molWarnings.map((w) => w.code)).toContain('overlay-lost:ring-fill');
    expect(molWarnings.map((w) => w.code)).toContain('overlay-lost:arrow-annotation');

    const cdxmlWarnings = detectExportLossWarnings(doc, 'cdxml');
    expect(cdxmlWarnings.length).toBeGreaterThanOrEqual(2);
  });
});
