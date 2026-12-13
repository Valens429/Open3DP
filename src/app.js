// Estado, documento, historial, vista y archivos.
'use strict';

const $ = s => document.querySelector(s);
const MARGEN = 90; // espacio alrededor del lienzo para los tiradores
const stage = $('#stage'), lienzo = $('#lienzo'), paint = $('#paint'), glc = $('#gl'), ui = $('#ui');
const pctx = paint.getContext('2d', { willReadFrequently: true });
const uctx = ui.getContext('2d');
const r3d = R3D.crear(glc);
const textInput = $('#text-input');
const nativo = window.escritorio; // lo define preload.js en la app de Windows

const estado = {
  pestana: 'pinceles', modo: null, // modo: null | 'seleccionar' | 'magica' | 'recortar' | 'gotero'
  pincel: 'marcador', forma: 'elipse', objeto3d: 'cubo', texto3d: false,
  color: '#3f48cc', opacidad: 100, relleno: false, propios: [],
  fuente: 'Segoe UI', tamTexto: 48, negrita: false, cursiva: false, subrayado: false, alinear: 'left', fondoTexto: false,
  bloquear: false, escalarImagen: false, unidad: 'px', reflejo: true,
};

const docInicial = () => ({ w: 1596, h: 664, fondo: '#ffffff', verLienzo: true, filtro: null, luzAng: 125, objetos: [] });
const doc = docInicial();
let seleccion = -1;      // objeto 3D seleccionado
let flotante = null;     // selección 2D levantada del lienzo
let recorte = null;      // rectángulo de recorte
let zoom = 1, sucio = false, rutaProyecto = null;
// La pintura se guarda al doble de resolución para que no se emborrone al acercar.
let detalle = 2;
function capaPintura() {
  const c = nuevoCanvas(doc.w * detalle, doc.h * detalle);
  c.getContext('2d').setTransform(detalle, 0, 0, detalle, 0, 0);
  return c;
}

const luz = () => {
  const a = doc.luzAng * Math.PI / 180;
  return [0.65 * Math.cos(a), 0.65 * Math.sin(a), 0.65];
};

/* ---------- Historial ---------- */
let pasado = [], futuro = [];
let grabando = false, cuadros = [];

function nuevoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function copiaCanvas(src) {
  const c = nuevoCanvas(src.width, src.height);
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
const foto = () => ({ pintura: copiaCanvas(paint), meta: JSON.stringify(doc) });

function guardarPaso(antes = foto()) {
  pasado.push(antes);
  // El historial se limita también por memoria.
  const maximo = Math.max(12, Math.min(40, Math.floor(5e8 / (paint.width * paint.height * 4))));
  while (pasado.length > maximo) pasado.shift();
  futuro = [];
  sucio = true;
  botonesHistorial();
  // El cuadro se toma después de que la acción termine de dibujar.
  if (grabando) setTimeout(() => { if (cuadros.length < 600) cuadros.push(componer()); });
}
function restaurar(f) {
  Object.assign(doc, JSON.parse(f.meta));
  ajustarLienzo();
  pctx.clearRect(0, 0, doc.w, doc.h);
  pctx.drawImage(f.pintura, 0, 0, doc.w, doc.h);
  seleccion = -1;
  redibujar();
  refrescar();
}
function deshacer() {
  terminarPendientes();
  if (!pasado.length) return;
  futuro.push(foto());
  restaurar(pasado.pop());
  botonesHistorial();
}
function rehacer() {
  terminarPendientes();
  if (!futuro.length) return;
  pasado.push(foto());
  restaurar(futuro.pop());
  botonesHistorial();
}
function actualizarTitulo() {
  const nombre = rutaProyecto ? rutaProyecto.split(/[\\/]/).pop().replace(/\.o3dp$/i, '') : 'Sin título';
  $('#titulo').textContent = document.title = `${nombre}${sucio ? '*' : ''} - Open3DP`;
}
function botonesHistorial() {
  actualizarTitulo();
  $('#btn-undo').disabled = !pasado.length;
  $('#btn-redo').disabled = !futuro.length;
  const b = $('#hist-barra');
  b.max = pasado.length + futuro.length;
  b.value = pasado.length;
}
function irAPaso(n) {
  while (pasado.length > n && pasado.length) deshacer();
  while (pasado.length < n && futuro.length) rehacer();
}

/* ---------- Lienzo y vista ---------- */
function ajustarLienzo() {
  detalle = doc.w * doc.h <= 2.4e6 && Math.max(doc.w, doc.h) <= 4096 ? 2 : 1;
  if (paint.width !== doc.w * detalle || paint.height !== doc.h * detalle) { paint.width = doc.w * detalle; paint.height = doc.h * detalle; }
  pctx.setTransform(detalle, 0, 0, detalle, 0, 0);
  texturaVieja = true;
  lienzo.classList.toggle('transparente', doc.fondo === null);
  lienzo.classList.toggle('oculto', !doc.verLienzo);
  lienzo.style.background = doc.fondo ?? '';
  $('#filtro').style.background = doc.filtro ?? 'transparent';
  aplicarZoom(zoom);
}
// El lienzo se coloca libremente: `desp` es su desplazamiento respecto al centro.
let desp = { x: 0, y: 0 };
function colocar() {
  // En píxeles enteros: una posición con decimales desenfoca todo el dibujo.
  const v = $('#viewport'), w = $('#stage-wrap');
  const x = Math.round((v.clientWidth - doc.w * zoom) / 2 + desp.x), y = Math.round((v.clientHeight - doc.h * zoom) / 2 + desp.y);
  w.style.transform = `translate(${x}px, ${y}px)`;
}
// Capa de interfaz y objetos 3D se dibujan con los píxeles que ocupan en pantalla.
function ajustarResolucion() {
  const real = zoom * (window.devicePixelRatio || 1);
  const poner = (c, w, h) => {
    w = Math.round(w); h = Math.round(h);
    if (c.width === w && c.height === h) return false;
    c.width = w; c.height = h;
    return true;
  };
  const eu = Math.min(real, Math.sqrt(16e6 / ((doc.w + 2 * MARGEN) * (doc.h + 2 * MARGEN))));
  poner(ui, (doc.w + 2 * MARGEN) * eu, (doc.h + 2 * MARGEN) * eu);
  const eg = Math.min(Math.max(real, 1), Math.sqrt(12e6 / (doc.w * doc.h)));
  if (poner(glc, doc.w * eg, doc.h * eg)) dibujarObjetos();
  stage.classList.toggle('pixelado', real >= detalle * 2);
}
const opcionesFrente = () => ({ ancho: doc.w, alto: doc.h });
function dibujarObjetos(lista = doc.objetos) {
  if (r3d) r3d.dibujar(lista, luz(), opcionesFrente());
}
function zoomVisible(z) {
  $('#zoom').value = Math.round(Math.log10(z) * 100);
  $('#zoom-label').textContent = Math.round(z * 100) + '%';
}
// Con `foco` (coordenadas de pantalla), ese punto del dibujo se queda quieto.
function aplicarZoom(z, foco) {
  const antes = zoom;
  zoom = Math.min(10, Math.max(0.1, z));
  if (foco) {
    const r = $('#viewport').getBoundingClientRect();
    const cx = foco.x - r.left - r.width / 2, cy = foco.y - r.top - r.height / 2;
    desp = { x: cx - (cx - desp.x) * zoom / antes, y: cy - (cy - desp.y) * zoom / antes };
  }
  stage.style.width = doc.w * zoom + 'px';
  stage.style.height = doc.h * zoom + 'px';
  Object.assign(ui.style, {
    left: -MARGEN * zoom + 'px', top: -MARGEN * zoom + 'px',
    width: (doc.w + 2 * MARGEN) * zoom + 'px', height: (doc.h + 2 * MARGEN) * zoom + 'px',
  });
  ajustarResolucion();
  if (!enVista3D()) zoomVisible(zoom);
  colocar();
  if (textoPos) estiloTexto();
  pintarUI();
}
function mover_vista(dx, dy) {
  desp = { x: desp.x + dx, y: desp.y + dy };
  colocar();
}
function ajustarZoom() {
  const v = $('#viewport');
  desp = { x: 0, y: 0 };
  aplicarZoom(Math.min(1, (v.clientWidth - 4) / (doc.w + 2 * MARGEN), (v.clientHeight - 4) / (doc.h + 2 * MARGEN)));
}
function redibujar() {
  texturaVieja = true;
  dibujarObjetos();
  pintarUI();
}

/* ---------- Transformaciones del lienzo ---------- */
function redimensionar(w, h, escalarImagen) {
  const copia = copiaCanvas(paint);
  const antesW = doc.w, antesH = doc.h;
  const kx = w / doc.w, ky = h / doc.h;
  doc.w = w; doc.h = h;
  if (escalarImagen) {
    for (const o of doc.objetos) { o.x *= kx; o.y *= ky; o.size *= Math.min(kx, ky); }
  }
  ajustarLienzo();
  pctx.clearRect(0, 0, w, h);
  if (escalarImagen) pctx.drawImage(copia, 0, 0, w, h);
  else pctx.drawImage(copia, 0, 0, antesW, antesH);
  redibujar();
}
function girarLienzo(sentido) { // 1 = horario, -1 = antihorario
  guardarPaso();
  const copia = copiaCanvas(paint);
  const { w, h } = doc;
  doc.w = h; doc.h = w;
  for (const o of doc.objetos) {
    [o.x, o.y] = sentido > 0 ? [h - o.y, o.x] : [o.y, w - o.x];
    o.rot[2] = normalizar(o.rot[2] - 90 * sentido);
  }
  ajustarLienzo();
  pctx.save();
  pctx.clearRect(0, 0, doc.w, doc.h);
  pctx.translate(doc.w / 2, doc.h / 2);
  pctx.rotate(sentido * Math.PI / 2);
  pctx.drawImage(copia, -w / 2, -h / 2, w, h);
  pctx.restore();
  redibujar();
}
function voltearLienzo(horizontal) {
  guardarPaso();
  const copia = copiaCanvas(paint);
  pctx.save();
  pctx.clearRect(0, 0, doc.w, doc.h);
  pctx.translate(horizontal ? doc.w : 0, horizontal ? 0 : doc.h);
  pctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
  pctx.drawImage(copia, 0, 0, doc.w, doc.h);
  pctx.restore();
  for (const o of doc.objetos) {
    if (horizontal) o.x = doc.w - o.x; else o.y = doc.h - o.y;
  }
  redibujar();
}
const normalizar = a => ((a + 180) % 360 + 360) % 360 - 180;

/* ---------- Archivos ---------- */
function componer(conObjetos = true) {
  const c = nuevoCanvas(doc.w, doc.h);
  const x = c.getContext('2d');
  if (doc.fondo !== null && doc.verLienzo) { x.fillStyle = doc.fondo; x.fillRect(0, 0, doc.w, doc.h); }
  x.drawImage(paint, 0, 0, doc.w, doc.h);
  if (conObjetos) x.drawImage(glc, 0, 0, doc.w, doc.h);
  if (flotante) dibujarFlotante(x, flotante);
  if (doc.filtro) {
    // Tiñe solo lo dibujado, sin rellenar las zonas transparentes.
    const t = copiaCanvas(c).getContext('2d');
    t.globalCompositeOperation = 'multiply';
    t.fillStyle = doc.filtro;
    t.fillRect(0, 0, doc.w, doc.h);
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(c, 0, 0);
    return t.canvas;
  }
  return c;
}
function descargar(nombre, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function datosProyecto() {
  const usadas = {};
  for (const o of doc.objetos) if (o.malla) usadas[o.malla] = R3D.extra(o.malla);
  const imagenes = {};
  for (const o of doc.objetos) if (o.textura) imagenes[o.textura] = R3D.textura(o.textura).toDataURL();
  return JSON.stringify({ app: 'Open3DP', version: 2, ...doc, mallas: usadas, texturas: imagenes, pintura: paint.toDataURL() });
}
async function guardarProyecto(como = false) {
  terminarPendientes();
  const datos = datosProyecto();
  if (nativo) {
    const ruta = await nativo.guardar(como ? null : rutaProyecto, 'proyecto.o3dp', datos);
    if (!ruta) return false;
    rutaProyecto = ruta;
  } else {
    descargar('proyecto.o3dp', new Blob([datos], { type: 'application/json' }));
  }
  sucio = false;
  actualizarTitulo();
  return true;
}
function exportarPNG() {
  terminarPendientes();
  componer().toBlob(b => descargar('dibujo.png', b), 'image/png');
}
const cargarImagen = src => new Promise((ok, mal) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = mal;
  i.src = src;
});
async function imagenDeArchivo(archivo) {
  const url = URL.createObjectURL(archivo);
  try { return await cargarImagen(url); }
  finally { URL.revokeObjectURL(url); }
}
const limitar = v => Math.min(4096, Math.max(16, Math.round(+v) || 16));

async function abrir(archivo) {
  terminarPendientes();
  try {
    const esProyecto = archivo.name.toLowerCase().endsWith('.o3dp');
    let d, img;
    if (esProyecto) {
      d = JSON.parse(await archivo.text());
      if (d.app !== 'Open3DP') throw new Error('formato');
      img = await cargarImagen(d.pintura);
      for (const [id, malla] of Object.entries(d.mallas ?? {})) R3D.registrar(malla, id);
      for (const [id, url] of Object.entries(d.texturas ?? {})) {
        const tex = await cargarImagen(url);
        const c = nuevoCanvas(tex.width, tex.height);
        c.getContext('2d').drawImage(tex, 0, 0);
        R3D.registrarTextura(c, id);
      }
    } else {
      img = await imagenDeArchivo(archivo);
    }
    guardarPaso();
    if (esProyecto) {
      const base = docInicial();
      for (const k of Object.keys(base)) base[k] = d[k] ?? (k === 'fondo' || k === 'filtro' ? d[k] ?? null : base[k]);
      Object.assign(doc, base);
    } else {
      const k = Math.min(1, 4096 / Math.max(img.width, img.height));
      Object.assign(doc, docInicial(), { w: Math.round(img.width * k), h: Math.round(img.height * k) });
    }
    ajustarLienzo();
    pctx.clearRect(0, 0, doc.w, doc.h);
    pctx.drawImage(img, 0, 0, doc.w, doc.h);
    rutaProyecto = esProyecto && nativo ? nativo.rutaDe(archivo) : null;
    sucio = false;
    actualizarTitulo();
    seleccion = -1;
    ajustarZoom();
    redibujar();
    refrescar();
  } catch {
    alert('No se pudo abrir el archivo.');
  }
}
function nuevo() {
  terminarPendientes();
  guardarPaso();
  Object.assign(doc, docInicial());
  ajustarLienzo();
  pctx.clearRect(0, 0, doc.w, doc.h);
  rutaProyecto = null;
  sucio = false;
  actualizarTitulo();
  seleccion = -1;
  ajustarZoom();
  redibujar();
  refrescar();
}
function imprimir() {
  terminarPendientes();
  const img = $('#impresion');
  img.onload = () => window.print();
  img.src = componer().toDataURL();
}

async function grabacionAVideo(boton) {
  if (!cuadros.length) return;
  boton.disabled = true;
  const c = nuevoCanvas(cuadros[0].width, cuadros[0].height);
  const x = c.getContext('2d');
  const grabador = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' });
  const trozos = [];
  grabador.ondataavailable = e => trozos.push(e.data);
  const fin = new Promise(ok => { grabador.onstop = ok; });
  grabador.start();
  for (const f of [...cuadros, cuadros.at(-1)]) {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(f, 0, 0, c.width, c.height);
    await new Promise(ok => setTimeout(ok, 400));
  }
  grabador.stop();
  await fin;
  descargar('grabacion.webm', new Blob(trozos, { type: 'video/webm' }));
  boton.disabled = false;
}
