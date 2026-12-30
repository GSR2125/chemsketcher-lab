import React, { useEffect, useState } from 'react';
import { useAppStore } from '../lib/store';
import { IconClose } from './Icons';

type TabKey = 'overview' | 'gpl' | 'nmr' | 'thirdparty';

export const NoticesModal: React.FC = () => {
  const { modal, setModal } = useAppStore();
  const [tab, setTab] = useState<TabKey>('overview');
  const [texts, setTexts] = useState<{
    license: string;
    licensingMd: string;
    thirdParty: string;
    nmrLicense: string;
  } | null>(null);

  useEffect(() => {
    if (modal !== 'notices') return;
    if (window.chemSketcher) {
      window.chemSketcher.readNoticeFiles().then(setTexts).catch(() => setTexts(null));
    }
  }, [modal]);

  if (!modal) return null;

  return (
    <div className="csl-modal-backdrop" role="dialog" aria-modal="true">
      <div className="csl-modal">
        <div className="csl-modal-header">
          <span>
            {modal === 'about'
              ? 'About ChemSketcher Lab'
              : 'Licence & Third-Party Notices'}
          </span>
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            onClick={() => setModal(null)}
            aria-label="Close modal"
          >
            <IconClose />
          </button>
        </div>

        <div className="csl-modal-body">
          {modal === 'about' ? (
            <div>
              <p>
                <strong>ChemSketcher Lab</strong> (v0.1.0 — Milestone a) is an offline Windows
                desktop chemical structure editor built cleanly from original UI components,
                original SVG icons, EPAM Ketcher / Indigo WASM, and RDKit.js WASM.
              </p>
              <p>
                <strong>Application Licence:</strong> GNU General Public License v3.0 only
                (<span className="csl-mono">GPL-3.0-only</span>).
              </p>
              <p>
                <strong>NMR Reference Data (Milestone e):</strong> Derived separately from{' '}
                <span className="csl-mono">nmrshiftdb2</span> under the{' '}
                <strong>nmrshiftdb2 Database License</strong> with attribution.
              </p>
              <p className="csl-muted">
                No ChemDraw code, icons, artwork, sample files, stylesheets, name, or branding are
                used. Proprietary fonts (such as Arial) are not bundled.
              </p>
            </div>
          ) : (
            <div>
              <div className="csl-tabs">
                {(
                  [
                    ['overview', 'Licensing Scope'],
                    ['thirdparty', 'Third-Party Notices'],
                    ['gpl', 'GPL-3.0'],
                    ['nmr', 'nmrshiftdb2 Database License'],
                  ] as Array<[TabKey, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`csl-btn ${tab === key ? 'active' : ''}`}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <pre className="csl-pre">
                {!texts
                  ? 'Notice files are available in the packaged desktop application (and in LICENSE / LICENSING.md / THIRD_PARTY_NOTICES.md / resources/nmr-data/DATABASE-LICENSE.txt in the repository).'
                  : tab === 'overview'
                    ? texts.licensingMd
                    : tab === 'thirdparty'
                      ? texts.thirdParty
                      : tab === 'gpl'
                        ? texts.license
                        : texts.nmrLicense}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
