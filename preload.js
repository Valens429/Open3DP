// Puente seguro entre la interfaz y Windows.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  idioma: codigo => ipcRenderer.send('idioma', codigo),
  archivoInicial: () => ipcRenderer.invoke('archivo-inicial'),
  elegirRuta: (nombre, tipo) => ipcRenderer.invoke('elegir-ruta', nombre, tipo),
  escribir: (ruta, datos) => ipcRenderer.invoke('escribir', ruta, datos),
  copiarImagen: url => ipcRenderer.invoke('copiar-imagen', url),
  leerImagen: () => ipcRenderer.invoke('leer-imagen'),
  temaTitulo: claro => ipcRenderer.send('tema-titulo', claro),
  alCerrar: fn => ipcRenderer.on('pedir-cierre', () => fn()),
  rutaDe: archivo => webUtils.getPathForFile(archivo),
});
