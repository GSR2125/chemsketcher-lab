import { BrowserWindow, Menu, MenuItemConstructorOptions, app, shell } from 'electron';

export function buildAppMenu(getWindow: () => BrowserWindow | null): Menu {
  const send = (channel: string, payload?: unknown) => {
    const win = getWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  };

  const template: MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'New Document', accelerator: 'CmdOrCtrl+N', click: () => send('menu:new') },
        { label: 'Open...', accelerator: 'CmdOrCtrl+O', click: () => send('menu:open') },
        { label: 'Save (.csl.json)...', accelerator: 'CmdOrCtrl+S', click: () => send('menu:save') },
        { label: 'Save As...', accelerator: 'CmdOrCtrl+Shift+S', click: () => send('menu:saveAs') },
        { type: 'separator' },
        { label: 'Import MOL / RXN / SDF / CDXML / SMILES (Milestone b)', enabled: false },
        { label: 'Export SVG / PNG 300 or 600 DPI (Milestone b)', enabled: false },
        { type: 'separator' },
        { role: 'quit', label: 'Exit ChemSketcher Lab' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => send('menu:undo') },
        { label: 'Redo', accelerator: 'CmdOrCtrl+Shift+Z', click: () => send('menu:redo') },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Copy As SMILES (Milestone b)', enabled: false },
        { label: 'Copy As MOL (Milestone b)', enabled: false },
        { label: 'Copy As Image (Milestone b)', enabled: false },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Rulers', accelerator: 'F11', click: () => send('menu:toggleRulers') },
        { label: 'Toggle Grid', click: () => send('menu:toggleGrid') },
        { label: 'Toggle Crosshair', accelerator: 'CmdOrCtrl+H', click: () => send('menu:toggleCrosshair') },
        { type: 'separator' },
        { label: 'Toggle Analysis Panel', click: () => send('menu:toggleAnalysis') },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'F7', click: () => send('menu:zoomIn') },
        { label: 'Zoom Out', accelerator: 'F8', click: () => send('menu:zoomOut') },
        { label: 'Reset Zoom', accelerator: 'F5', click: () => send('menu:zoomReset') },
        { type: 'separator' },
        { role: 'toggleDevTools' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Object',
      submenu: [
        { label: 'Fixed Lengths (Milestone c)', accelerator: 'CmdOrCtrl+L', enabled: false },
        { label: 'Fixed Angles (Milestone c)', accelerator: 'CmdOrCtrl+E', enabled: false },
        { type: 'separator' },
        { label: 'Align (Milestone c)', enabled: false },
        { label: 'Distribute (Milestone c)', enabled: false },
        { label: 'Group / Ungroup (Milestone c)', enabled: false },
        { label: 'Flip Horizontal / Vertical (Milestone c)', enabled: false },
        { label: 'Rotate / Scale (Milestone c)', enabled: false },
      ],
    },
    {
      label: 'Structure',
      submenu: [
        { label: 'Check Structure (Milestone c)', enabled: false },
        { label: 'Clean Up Structure (Milestone c)', accelerator: 'CmdOrCtrl+Shift+K', enabled: false },
        { label: 'Clean Up Reaction (Milestone c)', accelerator: 'CmdOrCtrl+Shift+X', enabled: false },
        { type: 'separator' },
        { label: 'Apply ACS 1996 Style Preset (Milestone c)', enabled: false },
        { type: 'separator' },
        { label: 'Predict 1H-NMR (Milestone e)', enabled: false },
        { label: 'Predict 13C-NMR (Milestone e)', enabled: false },
      ],
    },
    {
      label: 'Text',
      submenu: [
        { label: 'Subscript / Superscript Formatting (Milestone c)', enabled: false },
        { label: 'Reagent & Condition Labels (Milestone c)', enabled: false },
      ],
    },
    {
      label: 'Colors',
      submenu: [
        { label: 'Highlight Colors (Milestone c)', enabled: false },
        { label: 'Ring Fill Colors (Milestone c)', enabled: false },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { role: 'close' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'About ChemSketcher Lab', click: () => send('menu:about') },
        { label: 'Licence & Third-Party Notices', click: () => send('menu:notices') },
        { type: 'separator' },
        {
          label: 'Version ' + app.getVersion(),
          enabled: false,
        },
        {
          label: 'Project Repository (External)',
          click: () => {
            void shell.openExternal('https://github.com/GSR2125/chemsketcher-lab');
          },
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}
