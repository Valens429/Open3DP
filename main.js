const { app, BrowserWindow, Menu, ipcMain, dialog, clipboard, ClipboardItem } = require('electron');
const fs = require('fs/promises');
const path = require('path');

// La interfaz avisa de su idioma para los diálogos de Windows.
let ingles = false;
const tr = (es, en) => (ingles ? en : es);
ipcMain.on('idioma', (_e, codigo) => { ingles = codigo === 'en'; });

const ABRIBLES = /\.(png|jpe?g|webp|o3dp)$/i;
const pendientes = new Map(); // id de la ventana -> archivo que debe abrir al cargar

// El archivo con el que Windows llamó a la app (doble clic o "Abrir con").
const archivoDe = (argv, carpeta) => {
  const a = argv.slice(1).find(v => !v.startsWith('--') && ABRIBLES.test(v));
  return a ? path.resolve(carpeta, a) : null;
};

function createWindow(archivo) {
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
  if (archivo) pendientes.set(win.webContents.id, archivo);
  win.maximize();
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.on('will-prevent-unload', event => {
    const salir = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: [tr('Cancelar', 'Cancel'), tr('Salir sin guardar', 'Quit without saving')], defaultId: 0, cancelId: 0,
      title: 'Open3DP', message: tr('Hay cambios sin guardar.', 'You have unsaved changes.'),
    });
    if (salir === 1) event.preventDefault();
  });
}

const filtro = tipo => ({
  o3dp: { name: tr('Proyecto Open3DP', 'Open3DP project'), extensions: ['o3dp'] },
  png: { name: tr('Imagen PNG', 'PNG image'), extensions: ['png'] },
  jpg: { name: tr('Imagen JPG', 'JPG image'), extensions: ['jpg', 'jpeg'] },
  webp: { name: tr('Imagen WebP', 'WebP image'), extensions: ['webp'] },
}[tipo]);
ipcMain.handle('archivo-inicial', async event => {
  const ruta = pendientes.get(event.sender.id);
  pendientes.delete(event.sender.id);
  if (!ruta) return null;
  try { return { ruta, datos: await fs.readFile(ruta) }; } catch { return { ruta, datos: null }; }
});
ipcMain.handle('elegir-ruta', async (event, nombre, tipo) => {
  const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), { defaultPath: nombre, filters: [filtro(tipo)] });
  return r.canceled ? null : r.filePath;
});
// Se escribe aparte y luego se renombra, para no dejar el original a medias si algo falla.
ipcMain.handle('escribir', async (_e, ruta, datos) => {
  if (!ABRIBLES.test(ruta)) throw new Error('formato');
  const temporal = ruta + '.tmp';
  await fs.writeFile(temporal, datos);
  await fs.rename(temporal, ruta);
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

// Una sola instancia: cada archivo nuevo se abre en otra ventana.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv, carpeta) => createWindow(archivoDe(argv, carpeta)));
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow(archivoDe(process.argv, process.cwd()));
  });
}
app.on('window-all-closed', () => app.quit());
