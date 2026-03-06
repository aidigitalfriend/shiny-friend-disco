const { app, BrowserWindow, Menu, shell, nativeTheme } = require('electron');
const path = require('path');

// Force dark mode
nativeTheme.themeSource = 'dark';

// App URLs
const APPS = {
  main: 'https://onelastai.co',
  canvasBuild: 'https://build.onelastai.co',
  gencraft: 'https://studio.onelastai.co',
};

let mainWindow;
const appUrl = process.argv.includes('--canvas-build')
  ? APPS.canvasBuild
  : process.argv.includes('--gencraft')
    ? APPS.gencraft
    : APPS.main;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'One Last AI',
    icon: path.join(__dirname, 'icons', 'icon.png'),
    backgroundColor: '#0f172a',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    show: false,
  });

  mainWindow.loadURL(appUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith('https://onelastai.co') && 
        !url.startsWith('https://build.onelastai.co') && 
        !url.startsWith('https://studio.onelastai.co')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'One Last AI',
      submenu: [
        { label: 'About One Last AI', role: 'about' },
        { type: 'separator' },
        { label: 'Preferences...', accelerator: 'CmdOrCtrl+,', click: () => mainWindow.loadURL(`${APPS.main}/dashboard/settings`) },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Apps',
      submenu: [
        { label: 'One Last AI', click: () => mainWindow.loadURL(APPS.main) },
        { label: 'AI Canvas Pro', click: () => mainWindow.loadURL(APPS.canvasBuild) },
        { label: 'GenCraft', click: () => mainWindow.loadURL(APPS.gencraft) },
        { type: 'separator' },
        { label: 'Chat', click: () => mainWindow.loadURL(`${APPS.main}/chat`) },
        { label: 'Dashboard', click: () => mainWindow.loadURL(`${APPS.main}/dashboard`) },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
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
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});
