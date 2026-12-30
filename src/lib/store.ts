import { create } from 'zustand';
import { ACS_1996_PRESET, type OverlayItem, type StylePresetSnapshot } from './documentFormat';

export interface AppState {
  showRulers: boolean;
  showGrid: boolean;
  showCrosshair: boolean;
  showAnalysisDock: boolean;
  zoomPercent: number;
  cursorPos: { x: number; y: number } | null;
  activeFilePath: string | null;
  statusMessage: string;
  ketcherReady: boolean;
  ketcherError: string | null;
  rdkitReady: boolean;
  rdkitVersion: string | null;
  rdkitError: string | null;
  overlays: OverlayItem[];
  stylePreset: StylePresetSnapshot;
  modal: null | 'about' | 'notices';

  toggleRulers: () => void;
  toggleGrid: () => void;
  toggleCrosshair: () => void;
  toggleAnalysisDock: () => void;
  setZoomPercent: (zoom: number) => void;
  setCursorPos: (pos: { x: number; y: number } | null) => void;
  setActiveFilePath: (filePath: string | null) => void;
  setStatusMessage: (msg: string) => void;
  setKetcherStatus: (ready: boolean, error?: string | null) => void;
  setRDKitStatus: (ready: boolean, version?: string | null, error?: string | null) => void;
  setOverlays: (overlays: OverlayItem[]) => void;
  setStylePreset: (preset: StylePresetSnapshot) => void;
  setModal: (modal: null | 'about' | 'notices') => void;
}

export const useAppStore = create<AppState>((set) => ({
  showRulers: true,
  showGrid: true,
  showCrosshair: false,
  showAnalysisDock: true,
  zoomPercent: 100,
  cursorPos: null,
  activeFilePath: null,
  statusMessage: 'Initializing offline chemistry engines…',
  ketcherReady: false,
  ketcherError: null,
  rdkitReady: false,
  rdkitVersion: null,
  rdkitError: null,
  overlays: [],
  stylePreset: ACS_1996_PRESET,
  modal: null,

  toggleRulers: () => set((s) => ({ showRulers: !s.showRulers })),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleCrosshair: () => set((s) => ({ showCrosshair: !s.showCrosshair })),
  toggleAnalysisDock: () => set((s) => ({ showAnalysisDock: !s.showAnalysisDock })),
  setZoomPercent: (zoom) => set({ zoomPercent: Math.max(25, Math.min(400, zoom)) }),
  setCursorPos: (pos) => set({ cursorPos: pos }),
  setActiveFilePath: (filePath) => set({ activeFilePath: filePath }),
  setStatusMessage: (msg) => set({ statusMessage: msg }),
  setKetcherStatus: (ready, error = null) => set({ ketcherReady: ready, ketcherError: error }),
  setRDKitStatus: (ready, version = null, error = null) =>
    set({ rdkitReady: ready, rdkitVersion: version, rdkitError: error }),
  setOverlays: (overlays) => set({ overlays }),
  setStylePreset: (preset) => set({ stylePreset: preset }),
  setModal: (modal) => set({ modal }),
}));
