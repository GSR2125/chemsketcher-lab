import React from 'react';
import { useAppStore } from '../lib/store';
import { IconClose } from './Icons';

export const AnalysisDock: React.FC = () => {
  const {
    showAnalysisDock,
    toggleAnalysisDock,
    ketcherReady,
    ketcherError,
    rdkitReady,
    rdkitVersion,
    rdkitError,
    overlays,
    stylePreset,
  } = useAppStore();

  if (!showAnalysisDock) return null;

  return (
    <aside className="csl-dock" aria-label="Analysis Panel">
      <div className="csl-dock-header">
        <span>Analysis Panel</span>
        <button
          type="button"
          className="csl-btn csl-btn-icon"
          onClick={toggleAnalysisDock}
          title="Hide Analysis Panel"
          aria-label="Hide Analysis Panel"
        >
          <IconClose />
        </button>
      </div>

      <div className="csl-dock-body">
        <section className="csl-card">
          <h2 className="csl-card-title">Offline Engines</h2>
          <div className="csl-kv">
            <span>Ketcher + Indigo</span>
            {ketcherError ? (
              <span className="csl-pill csl-pill-err">Error</span>
            ) : ketcherReady ? (
              <span className="csl-pill csl-pill-ok">Ready</span>
            ) : (
              <span className="csl-pill csl-pill-warn">Loading</span>
            )}
          </div>
          <div className="csl-kv">
            <span>RDKit.js WASM</span>
            {rdkitError ? (
              <span className="csl-pill csl-pill-err">Error</span>
            ) : rdkitReady ? (
              <span className="csl-pill csl-pill-ok">v{rdkitVersion}</span>
            ) : (
              <span className="csl-pill csl-pill-warn">Loading</span>
            )}
          </div>
          <div className="csl-kv">
            <span>Runtime Network</span>
            <span className="csl-pill csl-pill-ok">Offline</span>
          </div>
        </section>

        <section className="csl-card">
          <h2 className="csl-card-title">Chemical Analysis (Milestone d)</h2>
          <p className="csl-muted">
            Formula, exact mass, molecular weight, m/z adducts, elemental analysis, cLogP, and
            TPSA are scheduled for Milestone (d). No placeholder values are shown.
          </p>
        </section>

        <section className="csl-card">
          <h2 className="csl-card-title">Predicted NMR (Milestone e)</h2>
          <p className="csl-muted">
            Offline ¹H and ¹³C HOSE-code prediction from experimental nmrshiftdb2 data is
            scheduled for Milestone (e). No mock spectra are bundled in Milestone (a).
          </p>
        </section>

        <section className="csl-card">
          <h2 className="csl-card-title">Document Integrity</h2>
          <div className="csl-kv">
            <span>Style Preset</span>
            <span className="csl-mono">{stylePreset.name}</span>
          </div>
          <div className="csl-kv">
            <span>Tracked Overlays</span>
            <span className="csl-mono">{overlays.length}</span>
          </div>
          <p className="csl-muted" style={{ marginTop: 6 }}>
            Native <span className="csl-mono">.csl.json</span> saves preserve structure and all
            overlay objects verbatim. Lossy exports require explicit warnings.
          </p>
        </section>
      </div>
    </aside>
  );
};
