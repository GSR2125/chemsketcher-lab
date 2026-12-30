import React, { useCallback, useEffect, useRef } from 'react';
import type { Ketcher } from 'ketcher-core';
import {
  createCslDocument,
  parseCslDocument,
  serializeCslDocument,
} from './lib/documentFormat';
import { loadRDKitOffline } from './lib/rdkitService';
import { useAppStore } from './lib/store';
import { AnalysisDock } from './components/AnalysisDock';
import { KetcherCanvas } from './components/KetcherCanvas';
import { NoticesModal } from './components/NoticesModal';
import { LeftRuler, RulerCorner, TopRuler } from './components/RulersAndGrid';
import {
  IconCrosshair,
  IconGrid,
  IconInfo,
  IconNew,
  IconOpen,
  IconPanel,
  IconRedo,
  IconRuler,
  IconSave,
  IconUndo,
  IconZoomIn,
  IconZoomOut,
  LogoMark,
} from './components/Icons';

export const App: React.FC = () => {
  const ketcherRef = useRef<Ketcher | null>(null);
  const editorHostRef = useRef<HTMLDivElement | null>(null);

  const {
    showRulers,
    showGrid,
    showCrosshair,
    showAnalysisDock,
    zoomPercent,
    cursorPos,
    activeFilePath,
    statusMessage,
    ketcherReady,
    ketcherError,
    rdkitReady,
    rdkitVersion,
    rdkitError,
    overlays,
    stylePreset,
    toggleRulers,
    toggleGrid,
    toggleCrosshair,
    toggleAnalysisDock,
    setZoomPercent,
    setCursorPos,
    setActiveFilePath,
    setStatusMessage,
    setKetcherStatus,
    setRDKitStatus,
    setOverlays,
    setStylePreset,
    setModal,
  } = useAppStore();

  useEffect(() => {
    let cancelled = false;
    loadRDKitOffline()
      .then((rdkit) => {
        if (cancelled) return;
        const ver = rdkit.version();
        setRDKitStatus(true, ver, null);
        setStatusMessage(`RDKit.js v${ver} loaded offline`);
      })
      .catch((err) => {
        if (cancelled) return;
        setRDKitStatus(false, null, String(err));
        setStatusMessage(`RDKit.js error: ${String(err)}`);
      });
    return () => {
      cancelled = true;
    };
  }, [setRDKitStatus, setStatusMessage]);

  const handleKetcherInit = useCallback(
    (ketcher: Ketcher) => {
      ketcherRef.current = ketcher;
      (window as unknown as { __cslKetcher?: Ketcher }).__cslKetcher = ketcher;
      setKetcherStatus(true, null);
      setStatusMessage('Ready — offline editor initialized');
    },
    [setKetcherStatus, setStatusMessage],
  );

  const handleKetcherError = useCallback(
    (msg: string) => {
      setKetcherStatus(false, msg);
      setStatusMessage(`Ketcher error: ${msg}`);
    },
    [setKetcherStatus, setStatusMessage],
  );

  const handleNew = useCallback(async () => {
    const k = ketcherRef.current;
    if (!k) return;
    await k.setMolecule('');
    setOverlays([]);
    setActiveFilePath(null);
    setStatusMessage('New document');
  }, [setActiveFilePath, setOverlays, setStatusMessage]);

  const handleOpen = useCallback(async () => {
    const k = ketcherRef.current;
    if (!k || !window.chemSketcher) return;
    const res = await window.chemSketcher.openFileDialog();
    if (!res) return;
    if (res.filePath.toLowerCase().endsWith('.json')) {
      try {
        const doc = parseCslDocument(res.content);
        await k.setMolecule(doc.ketJson);
        setOverlays(doc.overlays);
        setStylePreset(doc.stylePreset);
        setActiveFilePath(res.filePath);
        setStatusMessage(
          `Opened ${res.filePath} (${doc.overlays.length} overlay object(s) restored)`,
        );
      } catch (err) {
        setStatusMessage(`Open failed: ${String(err)}`);
      }
      return;
    }
    setStatusMessage(
      'Full MOL / RXN / SDF / CDXML / SMILES import with lossiness warnings lands in Milestone (b).',
    );
  }, [setActiveFilePath, setOverlays, setStatusMessage, setStylePreset]);

  const handleSave = useCallback(async () => {
    const k = ketcherRef.current;
    if (!k || !window.chemSketcher) return;
    const ketJson = await k.getKet();
    const doc = createCslDocument({
      ketJson,
      overlays,
      stylePreset,
      appVersion: '0.1.0',
    });
    const res = await window.chemSketcher.saveFileDialog({
      defaultPath: activeFilePath || 'untitled.csl.json',
      content: serializeCslDocument(doc),
    });
    if (res) {
      setActiveFilePath(res.filePath);
      setStatusMessage(`Saved lossless document: ${res.filePath}`);
    }
  }, [activeFilePath, overlays, setActiveFilePath, setStatusMessage, stylePreset]);

  const handleUndo = useCallback(() => {
    ketcherRef.current?.editor?.undo();
  }, []);

  const handleRedo = useCallback(() => {
    ketcherRef.current?.editor?.redo();
  }, []);

  const applyZoom = useCallback(
    (next: number) => {
      const clamped = Math.max(25, Math.min(400, next));
      setZoomPercent(clamped);
      const k = ketcherRef.current;
      if (k && typeof k.editor?.zoom === 'function') {
        k.editor.zoom(clamped / 100);
      }
    },
    [setZoomPercent],
  );

  // Wire native Electron menu actions
  useEffect(() => {
    if (!window.chemSketcher) return;
    const unsubs = [
      window.chemSketcher.onMenuAction('menu:new', () => void handleNew()),
      window.chemSketcher.onMenuAction('menu:open', () => void handleOpen()),
      window.chemSketcher.onMenuAction('menu:save', () => void handleSave()),
      window.chemSketcher.onMenuAction('menu:saveAs', () => void handleSave()),
      window.chemSketcher.onMenuAction('menu:undo', handleUndo),
      window.chemSketcher.onMenuAction('menu:redo', handleRedo),
      window.chemSketcher.onMenuAction('menu:toggleRulers', toggleRulers),
      window.chemSketcher.onMenuAction('menu:toggleGrid', toggleGrid),
      window.chemSketcher.onMenuAction('menu:toggleCrosshair', toggleCrosshair),
      window.chemSketcher.onMenuAction('menu:toggleAnalysis', toggleAnalysisDock),
      window.chemSketcher.onMenuAction('menu:zoomIn', () => applyZoom(zoomPercent + 25)),
      window.chemSketcher.onMenuAction('menu:zoomOut', () => applyZoom(zoomPercent - 25)),
      window.chemSketcher.onMenuAction('menu:zoomReset', () => applyZoom(100)),
      window.chemSketcher.onMenuAction('menu:about', () => setModal('about')),
      window.chemSketcher.onMenuAction('menu:notices', () => setModal('notices')),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [
    applyZoom,
    handleNew,
    handleOpen,
    handleRedo,
    handleSave,
    handleUndo,
    setModal,
    toggleAnalysisDock,
    toggleCrosshair,
    toggleGrid,
    toggleRulers,
    zoomPercent,
  ]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!showCrosshair || !editorHostRef.current) return;
    const rect = editorHostRef.current.getBoundingClientRect();
    setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div className="csl-shell">
      <header className="csl-header">
        <div className="csl-brand">
          <LogoMark size={20} />
          <span>ChemSketcher Lab</span>
          <span className="csl-brand-badge">GPL-3.0 · M(a)</span>
        </div>

        <div className="csl-toolbar-group" role="toolbar" aria-label="Document actions">
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="New document (Ctrl+N)"
            onClick={() => void handleNew()}
            disabled={!ketcherReady}
          >
            <IconNew />
          </button>
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Open .csl.json (Ctrl+O)"
            onClick={() => void handleOpen()}
            disabled={!ketcherReady || !window.chemSketcher}
          >
            <IconOpen />
          </button>
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Save lossless .csl.json (Ctrl+S)"
            onClick={() => void handleSave()}
            disabled={!ketcherReady || !window.chemSketcher}
          >
            <IconSave />
          </button>
        </div>

        <div className="csl-toolbar-group" role="toolbar" aria-label="History">
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Undo (Ctrl+Z)"
            onClick={handleUndo}
            disabled={!ketcherReady}
          >
            <IconUndo />
          </button>
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Redo (Ctrl+Shift+Z)"
            onClick={handleRedo}
            disabled={!ketcherReady}
          >
            <IconRedo />
          </button>
        </div>

        <div className="csl-toolbar-group" role="toolbar" aria-label="Zoom">
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Zoom Out (F8)"
            onClick={() => applyZoom(zoomPercent - 25)}
            disabled={!ketcherReady}
          >
            <IconZoomOut />
          </button>
          <span className="csl-zoom-readout">{zoomPercent}%</span>
          <button
            type="button"
            className="csl-btn csl-btn-icon"
            title="Zoom In (F7)"
            onClick={() => applyZoom(zoomPercent + 25)}
            disabled={!ketcherReady}
          >
            <IconZoomIn />
          </button>
        </div>

        <div className="csl-toolbar-group" role="toolbar" aria-label="View overlays">
          <button
            type="button"
            className={`csl-btn ${showRulers ? 'active' : ''}`}
            onClick={toggleRulers}
            title="Toggle Rulers (F11)"
          >
            <IconRuler />
            <span>Rulers</span>
          </button>
          <button
            type="button"
            className={`csl-btn ${showGrid ? 'active' : ''}`}
            onClick={toggleGrid}
            title="Toggle Grid"
          >
            <IconGrid />
            <span>Grid</span>
          </button>
          <button
            type="button"
            className={`csl-btn ${showCrosshair ? 'active' : ''}`}
            onClick={toggleCrosshair}
            title="Toggle Crosshair (Ctrl+H)"
          >
            <IconCrosshair />
            <span>Crosshair</span>
          </button>
          <button
            type="button"
            className={`csl-btn ${showAnalysisDock ? 'active' : ''}`}
            onClick={toggleAnalysisDock}
            title="Toggle Analysis Panel"
          >
            <IconPanel />
            <span>Analysis</span>
          </button>
        </div>

        <div className="csl-toolbar-group" style={{ marginLeft: 'auto' }}>
          <button
            type="button"
            className="csl-btn"
            onClick={() => setModal('notices')}
            title="View GPL-3.0 and third-party licences"
          >
            <IconInfo />
            <span>Licences</span>
          </button>
        </div>
      </header>

      <main className="csl-workspace">
        <nav className="csl-left-rail" aria-label="Workspace quick toggles">
          <button
            type="button"
            className={`csl-btn csl-btn-icon ${showRulers ? 'active' : ''}`}
            onClick={toggleRulers}
            title="Rulers"
          >
            <IconRuler />
          </button>
          <button
            type="button"
            className={`csl-btn csl-btn-icon ${showGrid ? 'active' : ''}`}
            onClick={toggleGrid}
            title="Grid"
          >
            <IconGrid />
          </button>
          <button
            type="button"
            className={`csl-btn csl-btn-icon ${showCrosshair ? 'active' : ''}`}
            onClick={toggleCrosshair}
            title="Crosshair"
          >
            <IconCrosshair />
          </button>
          <div className="csl-rail-divider" />
          <button
            type="button"
            className={`csl-btn csl-btn-icon ${showAnalysisDock ? 'active' : ''}`}
            onClick={toggleAnalysisDock}
            title="Analysis Dock"
          >
            <IconPanel />
          </button>
        </nav>

        <section className="csl-canvas-stage" aria-label="Structure Editor Canvas">
          <RulerCorner visible={showRulers} />
          <TopRuler visible={showRulers} zoomPercent={zoomPercent} />
          <LeftRuler visible={showRulers} zoomPercent={zoomPercent} />

          <div
            ref={editorHostRef}
            className={`csl-editor-host ${showRulers ? '' : 'no-rulers'}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setCursorPos(null)}
          >
            {!ketcherReady && !ketcherError && (
              <div className="csl-loading-banner">
                Starting offline Ketcher + Indigo WASM editor…
              </div>
            )}
            {ketcherError && (
              <div className="csl-error-banner" role="alert">
                {ketcherError}
              </div>
            )}

            <KetcherCanvas onInit={handleKetcherInit} onError={handleKetcherError} />

            {showGrid && <div className="csl-grid-overlay" aria-hidden="true" />}
            {showCrosshair && cursorPos && (
              <>
                <div
                  className="csl-crosshair-v"
                  style={{ left: `${cursorPos.x}px` }}
                  aria-hidden="true"
                />
                <div
                  className="csl-crosshair-h"
                  style={{ top: `${cursorPos.y}px` }}
                  aria-hidden="true"
                />
              </>
            )}
          </div>
        </section>

        <AnalysisDock />
      </main>

      <footer className="csl-statusbar">
        <div className="csl-status-group">
          <span data-testid="status-message">{statusMessage}</span>
          {activeFilePath && <span className="csl-mono">{activeFilePath}</span>}
        </div>
        <div className="csl-status-group">
          <span data-testid="ketcher-status">
            Ketcher: {ketcherError ? 'error' : ketcherReady ? 'ready' : 'loading'}
          </span>
          <span data-testid="rdkit-status">
            RDKit: {rdkitError ? 'error' : rdkitReady ? `v${rdkitVersion}` : 'loading'}
          </span>
          {showCrosshair && cursorPos && (
            <span className="csl-mono">
              ({Math.round(cursorPos.x)}, {Math.round(cursorPos.y)})
            </span>
          )}
        </div>
      </footer>

      <NoticesModal />
    </div>
  );
};
