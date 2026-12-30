import { contextBridge, ipcRenderer } from 'electron';

export interface OpenFileResult {
  filePath: string;
  content: string;
}

export interface SaveFileRequest {
  defaultPath?: string;
  content: string;
  filters?: Array<{ name: string; extensions: string[] }>;
}

const api = {
  getAppInfo: () => ipcRenderer.invoke('app:info') as Promise<{
    name: string;
    version: string;
    platform: string;
    offlineEnforced: boolean;
  }>,
  readNoticeFiles: () => ipcRenderer.invoke('app:notices') as Promise<{
    license: string;
    licensingMd: string;
    thirdParty: string;
    nmrLicense: string;
  }>,
  openFileDialog: () => ipcRenderer.invoke('file:open') as Promise<OpenFileResult | null>,
  saveFileDialog: (req: SaveFileRequest) =>
    ipcRenderer.invoke('file:save', req) as Promise<{ filePath: string } | null>,
  onMenuAction: (channel: string, handler: (payload?: unknown) => void) => {
    const allowed = new Set([
      'menu:new',
      'menu:open',
      'menu:save',
      'menu:saveAs',
      'menu:undo',
      'menu:redo',
      'menu:toggleRulers',
      'menu:toggleGrid',
      'menu:toggleCrosshair',
      'menu:toggleAnalysis',
      'menu:zoomIn',
      'menu:zoomOut',
      'menu:zoomReset',
      'menu:about',
      'menu:notices',
    ]);
    if (!allowed.has(channel)) {
      throw new Error(`Disallowed menu channel: ${channel}`);
    }
    const listener = (_event: Electron.IpcRendererEvent, payload?: unknown) => handler(payload);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  },
};

contextBridge.exposeInMainWorld('chemSketcher', api);
