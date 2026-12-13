const { app, BrowserWindow, Menu, ipcMain, dialog, clipboard, ClipboardItem } = require('electron');
const fs = require('fs/promises');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 600,
    title: 'Open3DP',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#1c1d21', symbolColor: '#ffffff', height: 32 },
    backgroundColor: '#232327',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.maximize();
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.on('will-prevent-unload', event => {
    const salir = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: ['Cancelar', 'Salir sin guardar'], defaultId: 0, cancelId: 0,
      title: 'Open3DP', message: 'Hay cambios sin guardar.',
    });
    if (salir === 1) event.preventDefault();
  });
}

// Solo se sobrescribe sin preguntar un proyecto .o3dp ya abierto o guardado.
ipcMain.handle('guardar', async (event, ruta, nombre, datos) => {
  if (!ruta || !ruta.toLowerCase().endsWith('.o3dp')) {
    const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      defaultPath: nombre, filters: [{ name: 'Proyecto Open3DP', extensions: ['o3dp'] }],
    });
    if (r.canceled) return null;
    ruta = r.filePath;
  }
  await fs.writeFile(ruta, datos, 'utf8');
  return ruta;
});
ipcMain.on('tema-titulo', (event, claro) => {
  BrowserWindow.fromWebContents(event.sender).setTitleBarOverlay(claro
    ? { color: '#dbdfde', symbolColor: '#1f1d55' } : { color: '#1c1d21', symbolColor: '#ffffff' });
});
ipcMain.handle('copiar-imagen', (_e, url) => {
  const png = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  return clipboard.write([new ClipboardItem({ 'image/png': new Blob([png], { type: 'image/png' }) })]);
});
ipcMain.handle('leer-imagen', async () => {
  for (const item of await clipboard.read()) {
    if (!item.types.includes('image/png')) continue;
    const blob = await item.getType('image/png');
    return 'data:image/png;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
  }
  return null;
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
