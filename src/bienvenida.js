// Pantalla de bienvenida (Nuevo, Abrir, Pegar) y arranque con un archivo del Explorador.
'use strict';

const CLAVE_BIENVENIDA = 'open3dp.bienvenida';
const bienvenidaActivada = () => localStorage.getItem(CLAVE_BIENVENIDA) !== 'no';
const activarBienvenida = v => localStorage.setItem(CLAVE_BIENVENIDA, v ? 'si' : 'no');
const bienvenida = $('#bienvenida');
const bienvenidaAbierta = () => !bienvenida.matches('.hidden, .saliendo');
let ocultarBienvenida = null;

function mostrarBienvenida(ver) {
  clearTimeout(ocultarBienvenida);
  // Al cerrar se desvanece y luego desaparece; lo de detrás ya responde.
  bienvenida.classList.toggle('saliendo', !ver);
  if (ver) bienvenida.classList.remove('hidden');
  else ocultarBienvenida = setTimeout(() => bienvenida.classList.add('hidden'), 230);
  // Lo de detrás no recibe foco ni clics mientras está abierta.
  for (const e of [$('header'), $('#cuerpo')]) e.inert = ver;
  if (ver) {
    $('#bv-mostrar').checked = bienvenidaActivada();
    $('#bv-aviso').textContent = '';
    $('#bv-nuevo').focus({ preventScroll: true });
  }
}
const cerrarBienvenida = () => mostrarBienvenida(false);

// Devuelve la imagen del portapapeles como archivo, o null si no hay.
async function imagenDelPortapapeles() {
  if (nativo) {
    const url = await nativo.leerImagen();
    if (!url) return null;
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0));
    return new File([bytes], 'pegado.png', { type: 'image/png' });
  }
  for (const item of await navigator.clipboard.read()) {
    const tipo = item.types.find(t => t.startsWith('image/'));
    if (tipo) return new File([await item.getType(tipo)], 'pegado.png', { type: tipo });
  }
  return null;
}
// Lienzo nuevo del tamaño de la imagen pegada.
async function pegarEnNuevo() {
  let archivo = null;
  try { archivo = await imagenDelPortapapeles(); } catch { /* sin acceso al portapapeles */ }
  if (!archivo) { $('#bv-aviso').textContent = tr('No hay ninguna imagen en el portapapeles.'); return; }
  cerrarBienvenida();
  await abrir(archivo, null);
  sucio = true;
  actualizarTitulo();
}
const elegirArchivo = () => { insertando = false; $('#file').click(); };

$('#bv-nuevo').onclick = cerrarBienvenida;
$('#bv-abrir').onclick = elegirArchivo;
$('#bv-pegar').onclick = pegarEnNuevo;
$('#bv-cerrar').onclick = cerrarBienvenida;
$('#bv-mostrar').onchange = e => activarBienvenida(e.target.checked);
// Si se cancela el diálogo de abrir, la bienvenida sigue ahí.
$('#file').addEventListener('change', e => { if (e.target.files.length) cerrarBienvenida(); }, true);

addEventListener('keydown', e => {
  if (!bienvenidaAbierta()) return;
  e.stopPropagation();
  const k = e.key.toLowerCase();
  const accion = e.ctrlKey ? { n: cerrarBienvenida, o: elegirArchivo, v: pegarEnNuevo }[k] : k === 'escape' ? cerrarBienvenida : null;
  if (accion) { e.preventDefault(); accion(); }
}, true);

// Al arrancar: el archivo pedido desde el Explorador o, si no lo hay, la bienvenida.
(async () => {
  const a = await nativo?.archivoInicial();
  if (!a) { if (bienvenidaActivada()) mostrarBienvenida(true); return; }
  if (!a.datos) { alert(tr('No se pudo abrir el archivo.')); return; }
  abrir(new File([a.datos], a.ruta.split(/[\\/]/).pop()), a.ruta);
})();
