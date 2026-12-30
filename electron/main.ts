import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { buildAppMenu } from './menu';

const APP_SCHEME = 'csl';
const APP_HOST = 'app';
const isDev = process.env.CSL_DEV === '1';

// Register privileged custom scheme so bundled WASM/assets load cleanly offline inside asar.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

let mainWindow: BrowserWindow | null = null;

function resolveBundledFile(reqPathname: string): string {
  const safePath = path.normalize(decodeURIComponent(reqPathname)).replace(/^(\.\.(\/|\\|$))+/, '');
  const rel = safePath === '/' || safePath === '' ? 'index.html' : safePath.replace(/^[/\\]+/, '');
  const appRoot = app.getAppPath();
  const distPath = path.join(appRoot, 'dist', rel);
  // Check unpacked location for WASM binaries when packaged in asar
  if (app.isPackaged && (rel.endsWith('.wasm') || rel.startsWith('rdkit/'))) {
    const unpackedPath = distPath.replace(/app\.asar([/\\])/, 'app.asar.unpacked$1');
    if (fs.existsSync(unpackedPath)) {
      return unpackedPath;
    }
  }
  return distPath;
}

function registerOfflineProtocol(): void {
  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
    if (url.hostname !== APP_HOST) {
      return new Response('Forbidden', { status: 403 });
    }
    const targetPath = resolveBundledFile(url.pathname);
    if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
      return new Response('Not found', { status: 404 });
    }
    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = fs.readFileSync(targetPath);
    return new Response(data, {
      status: 200,
      headers: {
        'content-type': contentType,
        'cache-control': 'no-cache',
      },
    });
  });
}

function enforceOfflineNetworkPolicy(): void {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const allowed =
      url.startsWith(`${APP_SCHEME}://`) ||
      url.startsWith('blob:') ||
      url.startsWith('data:') ||
      url.startsWith('devtools:') ||
      (isDev && (url.startsWith('http://localhost:5173') || url.startsWith('ws://localhost:5173')));
    callback({ cancel: !allowed });
  });
}

function safeReadText(filePath: string): string {
  try {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '(file not found)';
  } catch (err) {
    return `(failed to read: ${String(err)})`;
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    offlineEnforced: true,
  }));

  ipcMain.handle('app:notices', () => {
    const appRoot = app.getAppPath();
    const resourcesRoot = app.isPackaged ? process.resourcesPath : path.join(appRoot, 'resources');
    return {
      license: safeReadText(path.join(appRoot, 'LICENSE')),
      licensingMd: safeReadText(path.join(appRoot, 'LICENSING.md')),
      thirdParty: safeReadText(path.join(appRoot, 'THIRD_PARTY_NOTICES.md')),
      nmrLicense: safeReadText(path.join(resourcesRoot, 'nmr-data', 'DATABASE-LICENSE.txt')),
    };
  });

  ipcMain.handle('file:open', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Open Chemical Document',
      properties: ['openFile'],
      filters: [
        { name: 'ChemSketcher Lab Document', extensions: ['csl.json', 'json'] },
        { name: 'Chemical Files (Full I/O in Milestone b)', extensions: ['mol', 'rxn', 'sdf', 'cdxml', 'smi'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf8');
    return { filePath, content };
  });

  ipcMain.handle('file:save', async (_event, req: { defaultPath?: string; content: string; filters?: Array<{ name: string; extensions: string[] }> }) => {
    if (!mainWindow) return null;
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Chemical Document',
      defaultPath: req.defaultPath || 'untitled.csl.json',
      filters: req.filters || [
        { name: 'ChemSketcher Lab Lossless Document', extensions: ['csl.json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePath) return null;
    fs.writeFileSync(result.filePath, req.content, 'utf8');
    return { filePath: result.filePath };
  });
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: 'ChemSketcher Lab',
    backgroundColor: '#f3f6f8',
    icon: path.join(app.getAppPath(), 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  const menu = buildAppMenu(() => mainWindow);
  Menu.setApplicationMenu(menu);

  if (isDev) {
    void mainWindow.loadURL('http://localhost:5173');
  } else {
    void mainWindow.loadURL(`${APP_SCHEME}://${APP_HOST}/index.html`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  registerOfflineProtocol();
  enforceOfflineNetworkPolicy();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
