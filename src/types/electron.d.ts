export interface ChemSketcherAppInfo {
  name: string;
  version: string;
  platform: string;
  offlineEnforced: boolean;
}

export interface ChemSketcherNotices {
  license: string;
  licensingMd: string;
  thirdParty: string;
  nmrLicense: string;
}

export interface ChemSketcherBridge {
  getAppInfo: () => Promise<ChemSketcherAppInfo>;
  readNoticeFiles: () => Promise<ChemSketcherNotices>;
  openFileDialog: () => Promise<{ filePath: string; content: string } | null>;
  saveFileDialog: (req: {
    defaultPath?: string;
    content: string;
    filters?: Array<{ name: string; extensions: string[] }>;
  }) => Promise<{ filePath: string } | null>;
  onMenuAction: (channel: string, handler: (payload?: unknown) => void) => () => void;
}

declare global {
  interface Window {
    chemSketcher?: ChemSketcherBridge;
  }
}
