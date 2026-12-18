// Selección mágica como en Paint 3D: 1) marcar el área, 2) afinar con Agregar/Eliminar, 3) Listo.
'use strict';

// magia: { paso: 'marco' | 'afinar', caja, imagen, trazos, mascara, velo, contorno, ocupado }
let magia = null;
let rellenoFondo = true;

function empezarMagia() {
  magia = { paso: 'marco', caja: { x: 0, y: 0, w: doc.w, h: doc.h }, trazos: [], herramienta: 'agregar', ocupado: false };
  seleccion = -1;
  abierto = 'magica';
  $('#viewport').classList.add('magica-marco');
  ajustarZoom();
  refrescar();
}
function cancelarMagia() {
  if (!magia) return;
  magia = null;
  if (estado.modo === 'magica') estado.modo = null;
  if (abierto === 'magica') abierto = null;
  $('#viewport').classList.remove('magica-marco');
  pintarUI();
  refrescar();
}

/* ---------- Cálculo del recorte ---------- */
// La pintura tal como se ve sobre el fondo del lienzo.
function imagenDelLienzo() {
  const c = nuevoCanvas(doc.w, doc.h), x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = doc.fondo ?? '#ffffff';
  x.fillRect(0, 0, doc.w, doc.h);
  x.drawImage(paint, 0, 0, doc.w, doc.h);
  return c;
}

function calcularMascara() {
  const { caja, imagen, trazos } = magia;
  const { FONDO, OBJETO, LIBRE } = Segmentar;
  // Zona de trabajo: el marco con un margen alrededor, a tamaño reducido.
  const margen = Math.round(Math.max(caja.w, caja.h) * 0.06) + 4;
  const zx = Math.max(0, caja.x - margen), zy = Math.max(0, caja.y - margen);
  const zw = Math.min(doc.w, caja.x + caja.w + margen) - zx, zh = Math.min(doc.h, caja.y + caja.h + margen) - zy;
  const k = Math.min(1, 280 / Math.max(zw, zh));
  const w = Math.max(2, Math.round(zw * k)), h = Math.max(2, Math.round(zh * k));
  const chico = nuevoCanvas(w, h).getContext('2d', { willReadFrequently: true });
  chico.drawImage(imagen, zx, zy, zw, zh, 0, 0, w, h);

  // Marcas: fuera del marco y en su borde es fondo; los trazos del usuario mandan.
  const pintado = nuevoCanvas(w, h).getContext('2d', { willReadFrequently: true });
  pintado.scale(w / zw, h / zh);
  pintado.translate(-zx, -zy);
  pintado.lineCap = pintado.lineJoin = 'round';
  for (const t of trazos) linea(pintado, t.puntos.length > 1 ? t.puntos : [t.puntos[0], t.puntos[0]], Math.max(t.grosor, 2 * zw / w), t.tipo === 'agregar' ? '#00ff00' : '#ff0000');
  const trazo = pintado.getImageData(0, 0, w, h).data;
  const marcas = new Uint8Array(w * h);
  const orilla = 1.5 * zw / w;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const n = j * w + i;
      const x = zx + (i + 0.5) * zw / w, y = zy + (j + 0.5) * zh / h;
      const dentroMarco = x > caja.x + orilla && x < caja.x + caja.w - orilla && y > caja.y + orilla && y < caja.y + caja.h - orilla;
      marcas[n] = dentroMarco ? LIBRE : FONDO;
      if (trazo[n * 4 + 3] > 100) marcas[n] = trazo[n * 4 + 1] > trazo[n * 4] ? OBJETO : FONDO;
    }
  }
  const r = Segmentar.segmentar(chico.getImageData(0, 0, w, h).data, w, h, marcas);

  // Ampliar al tamaño real y afinar el borde con los colores originales.
  const peq = nuevoCanvas(w, h).getContext('2d');
  const datos = peq.createImageData(w, h);
  r.mascara.forEach((v, i) => { datos.data[i * 4 + 3] = v * 255; });
  peq.putImageData(datos, 0, 0);
  const grande = nuevoCanvas(doc.w, doc.h), g = grande.getContext('2d', { willReadFrequently: true });
  g.drawImage(peq.canvas, zx, zy, zw, zh);
  const suave = g.getImageData(zx, zy, zw, zh);
  const color = imagen.getContext('2d').getImageData(zx, zy, zw, zh).data;
  const mascara = new Uint8Array(doc.w * doc.h);
  for (let j = 0; j < zh; j++) {
    for (let i = 0; i < zw; i++) {
      const n = j * zw + i, v = suave.data[n * 4 + 3] / 255;
      let si = v > 0.5;
      if (v > 0.02 && v < 0.98 && r.objeto && r.fondo) {
        const d = Segmentar.coste(r.fondo, color[n * 4], color[n * 4 + 1], color[n * 4 + 2]) - Segmentar.coste(r.objeto, color[n * 4], color[n * 4 + 1], color[n * 4 + 2]);
        si = v + Math.max(-0.45, Math.min(0.45, d / 8)) > 0.5;
      }
      if (si) mascara[(zy + j) * doc.w + zx + i] = 1;
    }
  }
  magia.mascara = mascara;
  prepararVista();
}

// Velo oscuro sobre lo descartado y contorno claro del objeto.
function prepararVista() {
  const { mascara } = magia, w = doc.w, h = doc.h;
  const velo = nuevoCanvas(w, h).getContext('2d'), borde = nuevoCanvas(w, h).getContext('2d');
  const a = velo.createImageData(w, h), b = borde.createImageData(w, h);
  const g = Math.max(1, Math.round(1.6 / zoom));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mascara[i]) { a.data[i * 4 + 3] = 178; continue; }
      const orilla = x < g || y < g || x >= w - g || y >= h - g || !mascara[i - g] || !mascara[i + g] || !mascara[i - g * w] || !mascara[i + g * w];
      if (orilla) b.data.set([63, 224, 196, 255], i * 4);
    }
  }
  velo.putImageData(a, 0, 0);
  borde.putImageData(b, 0, 0);
  magia.velo = velo.canvas;
  magia.contorno = borde.canvas;
}

function procesar() {
  magia.ocupado = true;
  $('#viewport').classList.add('ocupado');
  refrescar();
  // Se deja pintar la pantalla antes del cálculo.
  setTimeout(() => {
    if (!magia) { $('#viewport').classList.remove('ocupado'); return; }
    calcularMascara();
    magia.ocupado = false;
    $('#viewport').classList.remove('ocupado');
    pintarUI();
    refrescar();
  }, 30);
}
function magiaSiguiente() {
  if (!magia || magia.ocupado || magia.paso !== 'marco') return;
  magia.paso = 'afinar';
  magia.imagen = imagenDelLienzo();
  magia.mascara = null;
  magia.velo = magia.contorno = null;
  $('#viewport').classList.remove('magica-marco');
  procesar();
}
function magiaAtras() {
  if (!magia || magia.ocupado) return;
  magia.paso = 'marco';
  magia.trazos = [];
  $('#viewport').classList.add('magica-marco');
  pintarUI();
  refrescar();
}

// Separa el objeto como selección flotante y, si se pide, rellena el hueco.
function magiaListo() {
  if (!magia || magia.ocupado || !magia.mascara) return;
  const { mascara, imagen } = magia, W = doc.w, H = doc.h;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < mascara.length; i++) {
    if (!mascara[i]) continue;
    const x = i % W, y = (i / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) { cancelarMagia(); return; }
  const antes = foto();
  guardarPaso(antes);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, K = detalle;

  // La máscara como imagen, para recortar con bordes suavizados.
  const forma = nuevoCanvas(W, H).getContext('2d');
  const datos = forma.createImageData(W, H);
  mascara.forEach((v, i) => { if (v) datos.data[i * 4 + 3] = 255; });
  forma.putImageData(datos, 0, 0);

  const img = nuevoCanvas(w * K, h * K), c = img.getContext('2d');
  // Sin fondo, el recorte lleva solo lo pintado: nada de blanco alrededor.
  if (doc.fondo !== null) c.drawImage(imagen, x0, y0, w, h, 0, 0, w * K, h * K);
  c.drawImage(paint, x0 * K, y0 * K, w * K, h * K, 0, 0, w * K, h * K);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(forma.canvas, x0, y0, w, h, 0, 0, w * K, h * K);

  // El hueco se agranda un poco para no dejar un halo del objeto.
  const gordo = new Uint8Array(mascara);
  for (let paso = 0; paso < 2; paso++) {
    const previo = gordo.slice();
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (!previo[i] && (previo[i - 1] || previo[i + 1] || previo[i - W] || previo[i + W])) gordo[i] = 1;
      }
    }
  }
  const huecoDatos = forma.createImageData(W, H);
  gordo.forEach((v, i) => { if (v) huecoDatos.data[i * 4 + 3] = 255; });
  forma.putImageData(huecoDatos, 0, 0);
  // En un lienzo sin fondo solo se rellena si alrededor del hueco hay imagen (una foto), no vacío.
  let rellenar = rellenoFondo;
  if (rellenar && doc.fondo === null) {
    const copia = nuevoCanvas(W, H).getContext('2d', { willReadFrequently: true });
    copia.drawImage(paint, 0, 0, W, H);
    const px = copia.getImageData(0, 0, W, H).data;
    let orilla = 0, opacos = 0;
    for (let i = W; i < W * (H - 1); i++) {
      if (gordo[i] || !(gordo[i - 1] || gordo[i + 1] || gordo[i - W] || gordo[i + W])) continue;
      orilla++;
      if (px[i * 4 + 3] > 250) opacos++;
    }
    rellenar = opacos > orilla / 2;
  }
  pctx.save();
  pctx.globalCompositeOperation = 'destination-out';
  pctx.drawImage(forma.canvas, 0, 0, W, H);
  pctx.restore();
  if (rellenar) {
    const lleno = imagen.getContext('2d').getImageData(0, 0, W, H);
    Segmentar.rellenarHueco(lleno.data, W, H, gordo);
    // Solo se pega la parte del hueco.
    const capa = nuevoCanvas(W, H).getContext('2d');
    capa.putImageData(lleno, 0, 0);
    capa.globalCompositeOperation = 'destination-in';
    capa.drawImage(forma.canvas, 0, 0);
    pctx.drawImage(capa.canvas, 0, 0, W, H);
  }

  magia = null;
  $('#viewport').classList.remove('magica-marco');
  estado.modo = 'seleccionar';
  flotante = { img, x: x0, y: y0, w, h, ang: 0, origen: {}, cambiada: true, antes };
  abierto = 'seleccion';
  redibujar();
  refrescar();
}

/* ---------- Dibujo y puntero ---------- */
function pintarMagia(u) {
  const { paso, caja } = magia;
  if (paso === 'marco') {
    uctx.fillStyle = '#0009';
    uctx.beginPath();
    uctx.rect(0, 0, doc.w, doc.h);
    uctx.rect(caja.x, caja.y, caja.w, caja.h);
    uctx.fill('evenodd');
    uctx.strokeStyle = '#1b9aa8';
    uctx.lineWidth = 2 * u;
    uctx.strokeRect(caja.x, caja.y, caja.w, caja.h);
    uctx.fillStyle = '#f4f5f8';
    uctx.strokeStyle = '#4a5560';
    uctx.lineWidth = u;
    for (const [, x, y] of esquinas(caja)) {
      uctx.beginPath();
      uctx.arc(x, y, 9 * u, 0, Math.PI * 2);
      uctx.fill();
      uctx.stroke();
    }
    return;
  }
  if (magia.velo) {
    uctx.drawImage(magia.velo, 0, 0);
    uctx.drawImage(magia.contorno, 0, 0);
  }
  const t = magia.actual;
  if (t) {
    uctx.save();
    uctx.globalAlpha = 0.8;
    linea(uctx, t.puntos.length > 1 ? t.puntos : [t.puntos[0], t.puntos[0]], t.grosor, t.tipo === 'agregar' ? '#35d07f' : '#ff5a6a');
    uctx.restore();
  }
}

const enDoc = p => ({ x: Math.max(0, Math.min(doc.w, p.x)), y: Math.max(0, Math.min(doc.h, p.y)) });

function bajarMagia(p) {
  if (magia.ocupado) return null;
  if (magia.paso === 'marco') {
    const c = magia.caja;
    const t = esquinas(c).find(([, x, y]) => cerca(p, x, y, 14))?.[0] ?? (dentroDe(p, c) ? 'mover' : null);
    return t ? { tipo: 'magiaCaja', id: t, p, caja: { ...c } } : null;
  }
  magia.actual = { tipo: magia.herramienta, puntos: [enDoc(p)], grosor: 9 / zoom };
  pintarUI();
  return { tipo: 'magiaTrazo' };
}
function moverMagia(g, p) {
  if (g.tipo === 'magiaTrazo') { magia.actual.puntos.push(enDoc(p)); return; }
  const { caja, id } = g, dx = p.x - g.p.x, dy = p.y - g.p.y;
  let x0 = caja.x, y0 = caja.y, x1 = caja.x + caja.w, y1 = caja.y + caja.h;
  if (id === 'mover') {
    const mx = Math.max(-x0, Math.min(doc.w - x1, dx)), my = Math.max(-y0, Math.min(doc.h - y1, dy));
    x0 += mx; x1 += mx; y0 += my; y1 += my;
  } else {
    if (id.includes('w')) x0 = Math.max(0, Math.min(x1 - 16, x0 + dx));
    if (id.includes('e')) x1 = Math.min(doc.w, Math.max(x0 + 16, x1 + dx));
    if (id.includes('n')) y0 = Math.max(0, Math.min(y1 - 16, y0 + dy));
    if (id.includes('s')) y1 = Math.min(doc.h, Math.max(y0 + 16, y1 + dy));
  }
  magia.caja = { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
}
function subirMagia(g) {
  if (g.tipo !== 'magiaTrazo' || !magia.actual) return;
  magia.trazos.push(magia.actual);
  magia.actual = null;
  procesar();
}

/* ---------- Panel ---------- */
// Ilustraciones propias: un coche con el marco, y el mismo con un trazo.
const DIBUJO_COCHE = '<rect width="160" height="90" fill="#cfd6d8"/><rect y="62" width="160" height="28" fill="#8b9296"/><rect x="10" y="14" width="30" height="48" fill="#ff8a7a"/><circle cx="128" cy="34" r="16" fill="#6cbf5a"/><rect x="126" y="44" width="4" height="18" fill="#7a5a3a"/><path d="M45 64q0-16 17-17l10-14q3-4 9-4h15q6 0 10 5l9 13q14 2 14 17z" fill="#f28a1e"/><path d="M71 46l8-12h11v12zm23 0V34h8l9 12z" fill="#bfe6fb"/><circle cx="64" cy="65" r="8" fill="#333a55"/><circle cx="112" cy="65" r="8" fill="#333a55"/>';
const ILUSTRACION = {
  marco: `<svg viewBox="0 0 160 90">${DIBUJO_COCHE}<path d="M0 0h160v90H0zM24 12v66h112V12z" fill="#000" opacity=".55" fill-rule="evenodd"/><rect x="24" y="12" width="112" height="66" fill="none" stroke="#fff" stroke-width="1.500"/><g fill="#fff"><circle cx="24" cy="12" r="3"/><circle cx="136" cy="12" r="3"/><circle cx="24" cy="78" r="3"/><circle cx="136" cy="78" r="3"/></g></svg>`,
  afinar: `<svg viewBox="0 0 160 90">${DIBUJO_COCHE}<rect width="160" height="90" fill="#000" opacity=".45"/><path d="M70 52h34" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M104 52l26-36 9 6-26 36-11 5z" fill="#ffca3a" stroke="#1f1d55"/></svg>`,
};

function panelMagico() {
  if (!magia) return [];
  const boton2 = (texto, fn) => {
    const b = boton(texto, fn);
    b.disabled = magia.ocupado;
    return b;
  };
  const dibujo = () => el('div', { className: 'ilustracion', innerHTML: ILUSTRACION[magia.paso] });
  if (magia.paso === 'marco') {
    return [
      sub('Seleccionar un área para recortar'),
      dibujo(),
      ayuda('Arrastra las esquinas o los lados del cuadro azul hacia dentro para mostrarnos en qué debemos centrarnos.'),
      fila(boton2('Cancelar', cancelarMagia), boton2('Siguiente', magiaSiguiente)),
    ];
  }
  const herramienta = (id, icono, texto) => {
    const b = boton(`${icono}<span>${tr(texto)}</span>`, () => { magia.herramienta = id; refrescar(); }, { activo: magia.herramienta === id });
    return b;
  };
  return [
    sub(magia.ocupado ? 'Recortando…' : 'Restringir el recorte'),
    el('div', { className: 'mosaicos herramientas' }, herramienta('agregar', svgPincel('lapiz'), 'Agregar'), herramienta('eliminar', svgPincel('borrador'), 'Eliminar')),
    dibujo(),
    ayuda(magia.herramienta === 'agregar'
      ? '¿Te falta alguna cosa? Marca las áreas no seleccionadas para agregarlas al recorte.'
      : '¿Sobra alguna cosa? Marca las áreas que quieras quitar del recorte.'),
    casilla('Relleno automático de fondo', rellenoFondo, v => { rellenoFondo = v; }),
    fila(boton2('Atrás', magiaAtras), boton2('Listo', magiaListo)),
  ];
}
