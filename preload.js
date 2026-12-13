// Puente seguro entre la interfaz y Windows.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  guardar: (ruta, nombre, datos) => ipcRenderer.invoke('guardar', ruta, nombre, datos),
  copiarImagen: url => ipcRenderer.invoke('copiar-imagen', url),
  leerImagen: () => ipcRenderer.invoke('leer-imagen'),
  temaTitulo: claro => ipcRenderer.send('tema-titulo', claro),
  rutaDe: archivo => webUtils.getPathForFile(archivo),
});
