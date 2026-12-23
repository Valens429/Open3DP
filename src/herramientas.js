// Pinceles, formas, texto, selección, recorte, objetos 3D y puntero.
'use strict';

let gesto = null;
let textoPos = null;
let portapapeles = null;

/* ---------- Capas y color ---------- */
function pintarCapa(ctx, capa) {
  ctx.save();
  ctx.globalAlpha = estado.opacidad / 100;
  ctx.drawImage(capa, 0, 0, doc.w, doc.h);
  ctx.restore();
}

// Píxeles conectados de color parecido al del punto. `tolerancia` va de 0 (idéntico) a 100 (todo).
function zonaParecida(img, x, y, tolerancia) {
  const { width: w, height: h, data: d } = img;
  const limite = tolerancia * 2.55, i0 = (y * w + x) * 4, a0 = d[i0 + 3];
  // El color pesa según su opacidad: dos píxeles transparentes son iguales.
  const r0 = d[i0] * a0 / 255, g0 = d[i0 + 1] * a0 / 255, b0 = d[i0 + 2] * a0 / 255;
  const parecido = i => {
    const a = d[i + 3], k = a / 255;
    return Math.abs(a - a0) <= limite && Math.abs(d[i] * k - r0) <= limite && Math.abs(d[i + 1] * k - g0) <= limite && Math.abs(d[i + 2] * k - b0) <= limite;
  };
  const mascara = new Uint8Array(w * h);
  const pila = [y * w + x];
  mascara[pila[0]] = 1;
  while (pila.length) {
    const p = pila.pop(), px = p % w;
    for (const q of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q >= 0 && q < w * h && !mascara[q] && parecido(q * 4)) { mascara[q] = 1; pila.push(q); }
    }
  }
  return mascara;
}
const dentro = p => p.x >= 0 && p.y >= 0 && p.x < doc.w && p.y < doc.h;

function rellenar(p) {
  // Se compara lo que se ve: la pintura sobre el color del lienzo.
  const visto = capaPintura().getContext('2d', { willReadFrequently: true });
  if (doc.fondo !== null) { visto.fillStyle = doc.fondo; visto.fillRect(0, 0, doc.w, doc.h); }
  visto.drawImage(paint, 0, 0);
  const mascara = zonaParecida(visto.getImageData(0, 0, doc.w, doc.h), Math.floor(p.x), Math.floor(p.y), estado.tolerancia);
  const mancha = visto.createImageData(doc.w, doc.h);
  const color = [...[1, 3, 5].map(i => parseInt(estado.color.slice(i, i + 2), 16)), 255];
  mascara.forEach((m, i) => { if (m) mancha.data.set(color, i * 4); });
  visto.putImageData(mancha, 0, 0);
  pctx.save();
  if (estado.tipoRelleno === 'transparente') pctx.globalCompositeOperation = 'destination-out';
  pintarCapa(pctx, visto.canvas);
  pctx.restore();
}
function gotero(p) {
  if (!dentro(p)) return;
  const [r, g, b, a] = componer().getContext('2d').getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data;
  if (a) estado.color = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

/* ---------- Formas 2D ---------- */
function dibujarForma(ctx, a, b, cuadrar) {
  let w = b.x - a.x, h = b.y - a.y;
  if (cuadrar) {
    const m = Math.max(Math.abs(w), Math.abs(h));
    w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m;
  }
  ctx.fillStyle = ctx.strokeStyle = estado.color;
  ctx.lineWidth = estado.grosor;
  ctx.lineJoin = ctx.lineCap = 'round';
  const curva = CURVAS[estado.forma];
  const camino = new Path2D();
  if (curva) {
    // La curva va del punto inicial al final y se arquea en perpendicular.
    const largo = Math.hypot(w, h);
    const m = new DOMMatrix().translate(a.x, a.y).rotate(Math.atan2(h, w) * 180 / Math.PI);
    if (estado.forma === 'linea') { camino.moveTo(a.x, a.y); camino.lineTo(a.x + w, a.y + h); }
    else {
      const base = estado.forma === 'onda' ? 50 : 100;
      camino.addPath(new Path2D(curva), m.scale(largo / 100, largo / 400).translate(0, -base));
    }
    ctx.stroke(camino);
    return;
  }
  const m = new DOMMatrix([Math.abs(w) / 100, 0, 0, Math.abs(h) / 100, Math.min(a.x, a.x + w), Math.min(a.y, a.y + h)]);
  camino.addPath(new Path2D(FIGURAS[estado.forma]), m);
  if (estado.relleno) ctx.fill(camino); else ctx.stroke(camino);
}

/* ---------- Texto ---------- */
const fuenteCSS = tam => `${estado.cursiva ? 'italic ' : ''}${estado.negrita ? 'bold ' : ''}${tam}px/1.2 "${estado.fuente}"`;

function estiloTexto() {
  Object.assign(textInput.style, {
    left: textoPos.x * zoom + 'px', top: textoPos.y * zoom + 'px', color: estado.color,
    font: fuenteCSS(estado.tamTexto * zoom), textAlign: estado.alinear,
    textDecoration: estado.subrayado ? 'underline' : 'none',
    background: estado.fondoTexto ? '#ffffff' : 'transparent',
  });
}
function empezarTexto(p) {
  textoPos = p;
  textInput.value = '';
  textInput.classList.remove('hidden');
  textInput.style.width = Math.max(220, 6 * estado.tamTexto) * zoom + 'px';
  textInput.style.height = estado.tamTexto * 1.4 * zoom + 'px';
  estiloTexto();
  textInput.focus();
}
function confirmarTexto() {
  if (!textoPos) return;
  const t = textInput.value;
  const pos = textoPos, ancho = textInput.offsetWidth / zoom;
  textoPos = null;
  textInput.classList.add('hidden');
  if (!t.trim()) return;
  if (estado.texto3d) { agregarTexto3D(t, pos); return; }
  guardarPaso();
  pctx.save();
  pctx.globalAlpha = estado.opacidad / 100;
  pctx.font = fuenteCSS(estado.tamTexto);
  pctx.textBaseline = 'middle';
  pctx.textAlign = estado.alinear;
  const lineas = t.split('\n'), alto = estado.tamTexto * 1.2;
  if (estado.fondoTexto) {
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(pos.x, pos.y, ancho, alto * lineas.length);
  }
  pctx.fillStyle = estado.color;
  const x = pos.x + { left: 0, center: ancho / 2, right: ancho }[estado.alinear];
  lineas.forEach((linea, i) => {
    const y = pos.y + alto * (i + 0.5);
    pctx.fillText(linea, x, y);
    if (estado.subrayado) {
      const w = pctx.measureText(linea).width;
      const x0 = x - { left: 0, center: w / 2, right: w }[estado.alinear];
      pctx.fillRect(x0, y + estado.tamTexto * 0.45, w, Math.max(1, estado.tamTexto / 14));
    }
  });
  pctx.restore();
}

/* ---------- Selección 2D ---------- */
function levantar(rect, mascara) {
  const x = Math.max(0, Math.floor(rect.x)), y = Math.max(0, Math.floor(rect.y));
  const w = Math.min(doc.w, Math.ceil(rect.x + rect.w)) - x, h = Math.min(doc.h, Math.ceil(rect.y + rect.h)) - y;
  if (w < 2 || h < 2) return;
  const antes = foto();
  guardarPaso(antes);
  const img = nuevoCanvas(w, h);
  const c = img.getContext('2d');
  if (mascara) {
    const todo = pctx.getImageData(0, 0, paint.width, paint.height);
    const parte = c.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (y + j) * paint.width + x + i;
        if (mascara[k]) {
          parte.data.set(todo.data.subarray(k * 4, k * 4 + 4), (j * w + i) * 4);
          todo.data.fill(0, k * 4, k * 4 + 4);
        }
      }
    }
    c.putImageData(parte, 0, 0);
    pctx.putImageData(todo, 0, 0);
  } else {
    c.drawImage(paint, x, y, w, h, 0, 0, w, h);
    pctx.clearRect(x, y, w, h);
  }
  flotante = { img, x, y, w, h, ang: 0, origen: { x, y, w, h }, antes };
  if (estado.modo === 'seleccionar') abierto = 'seleccion';
  refrescar();
}
function seleccionarTodo() {
  terminarPendientes();
  estado.modo = 'seleccionar';
  seleccion = -1;
  levantar({ x: 0, y: 0, w: doc.w, h: doc.h });
  abierto = 'seleccion';
  refrescar();
}
function dibujarFlotante(ctx, f) {
  ctx.save();
  ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
  ctx.rotate(f.ang || 0);
  ctx.drawImage(f.img, -f.w / 2, -f.h / 2, f.w, f.h);
  ctx.restore();
}
// Lleva un punto al sistema sin girar de la selección.
function sinGiro(p, c) {
  if (!c?.ang) return p;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2, cos = Math.cos(c.ang), sin = Math.sin(c.ang);
  return { x: cx + (p.x - cx) * cos + (p.y - cy) * sin, y: cy - (p.x - cx) * sin + (p.y - cy) * cos };
}
// Copia de la selección tal como se ve, con su tamaño y giro.
function imagenDeSeleccion() {
  const f = flotante, cos = Math.abs(Math.cos(f.ang || 0)), sin = Math.abs(Math.sin(f.ang || 0));
  const w = Math.max(1, f.w * cos + f.h * sin), h = Math.max(1, f.w * sin + f.h * cos);
  const img = nuevoCanvas(Math.round(w), Math.round(h));
  const x = img.getContext('2d');
  dibujarFlotante(x, { ...f, x: (w - f.w) / 2, y: (h - f.h) / 2 });
  return img;
}
function soltarSeleccion() {
  if (!flotante) return;
  const f = flotante;
  flotante = null;
  const igual = ['x', 'y', 'w', 'h'].every(k => f[k] === f.origen[k]) && !f.cambiada && !f.ang;
  dibujarFlotante(pctx, f);
  if (igual && pasado.at(-1) === f.antes) { pasado.pop(); botonesHistorial(); }
  pintarUI();
}
// Dónde cae lo que se pega: bajo el cursor o, si está fuera del dibujo, en el centro de lo que se ve.
let raton = null; // última posición sobre la zona de dibujo
addEventListener('pointermove', e => { raton = e.target.closest?.('#viewport') ? { clientX: e.clientX, clientY: e.clientY } : null; }, true);
function puntoDePegado(e = raton) {
  if (enVista3D()) return { x: doc.w / 2, y: doc.h / 2 };
  const r = $('#viewport').getBoundingClientRect();
  const p = punto(e ?? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
  return { x: Math.min(doc.w, Math.max(0, p.x)), y: Math.min(doc.h, Math.max(0, p.y)) };
}
function pegarImagen(fuente, centro = puntoDePegado()) {
  if (enVista3D()) vista3D(false);
  terminarPendientes();
  guardarPaso();
  const k = Math.min(1, doc.w / fuente.width, doc.h / fuente.height);
  const img = nuevoCanvas(fuente.width, fuente.height);
  img.getContext('2d').drawImage(fuente, 0, 0);
  const w = Math.max(1, Math.round(fuente.width * k)), h = Math.max(1, Math.round(fuente.height * k));
  // Sin salirse del lienzo, para no perder los bordes.
  const x = Math.round(Math.min(doc.w - w, Math.max(0, centro.x - w / 2))), y = Math.round(Math.min(doc.h - h, Math.max(0, centro.y - h / 2)));
  flotante = { img, x, y, w, h, ang: 0, origen: {}, cambiada: true };
  abierto = 'seleccion';
  estado.modo = 'seleccionar';
  pintarUI();
  refrescar();
}
function copiar() {
  if (seleccion >= 0 && !flotante) { portapapeles = { objeto: clonar(doc.objetos[seleccion]) }; return; }
  const img = flotante ? imagenDeSeleccion() : componer();
  portapapeles = { img };
  if (nativo) nativo.copiarImagen(img.toDataURL());
  else img.toBlob(b => navigator.clipboard?.write([new ClipboardItem({ 'image/png': b })]).catch(() => {}));
}
function cortar() {
  if (!flotante && seleccion < 0) return;
  copiar();
  eliminar();
}
function eliminar() {
  if (flotante) {
    // El hueco ya está en el lienzo y el paso anterior ya quedó guardado.
    flotante = null;
    pintarUI();
    refrescar();
  } else if (doc.objetos[seleccion]) {
    guardarPaso();
    doc.objetos.splice(seleccion, 1);
    seleccion = -1;
    redibujar();
    refrescar();
  }
}
async function pegar() {
  const centro = puntoDePegado(); // antes de esperar al portapapeles: el cursor puede moverse
  if (portapapeles?.objeto) {
    const o = portapapeles.objeto;
    agregarObjeto({ ...clonar(o), ...(enVista3D() ? { x: o.x + 30, y: o.y + 30 } : centro) });
    return;
  }
  let url = nativo ? await nativo.leerImagen() : null;
  if (!url && !nativo) {
    try {
      for (const item of await navigator.clipboard.read()) {
        const tipo = item.types.find(t => t.startsWith('image/'));
        if (tipo) { pegarImagen(await imagenDeArchivo(await item.getType(tipo)), centro); return; }
      }
    } catch { /* sin permiso de portapapeles: se usa la copia interna */ }
  }
  if (url) pegarImagen(await cargarImagen(url), centro);
  else if (portapapeles?.img) pegarImagen(portapapeles.img, centro);
}
function transformarSeleccion(tipo) {
  if (!flotante) return;
  const giro = tipo === 'girar';
  const src = flotante.img;
  const c = nuevoCanvas(giro ? src.height : src.width, giro ? src.width : src.height);
  const x = c.getContext('2d');
  x.translate(c.width / 2, c.height / 2);
  if (giro) x.rotate(Math.PI / 2);
  else x.scale(tipo === 'voltearh' ? -1 : 1, tipo === 'voltearv' ? -1 : 1);
  x.drawImage(src, -src.width / 2, -src.height / 2);
  flotante.img = c;
  flotante.cambiada = true;
  if (giro) [flotante.w, flotante.h] = [flotante.h, flotante.w];
  pintarUI();
}

// Selección mágica sobre lo elegido: vuelve transparente el color de fondo que toca los bordes.
function quitarFondo() {
  if (!flotante) return;
  const c = copiaCanvas(flotante.img).getContext('2d', { willReadFrequently: true });
  const img = c.getImageData(0, 0, flotante.img.width, flotante.img.height);
  const { width: w, height: h } = img;
  const fondo = new Uint8Array(w * h);
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, 0], [w >> 1, h - 1], [0, h >> 1], [w - 1, h >> 1]]) {
    if (!fondo[y * w + x]) zonaParecida(img, x, y, 12).forEach((m, i) => { if (m) fondo[i] = 1; });
  }
  fondo.forEach((m, i) => { if (m) img.data[i * 4 + 3] = 0; });
  c.putImageData(img, 0, 0);
  flotante.img = c.canvas;
  flotante.cambiada = true;
  pintarUI();
}
// Convierte la selección en una pieza 3D plana con la imagen como textura.
function hacer3D() {
  if (!flotante || !r3d) return;
  const f = flotante, img = imagenDeSeleccion();
  flotante = null; // el paso anterior al levantarla ya está en el historial
  const lado = Math.max(img.width, img.height);
  doc.objetos.push({
    tipo: 'placa', textura: R3D.registrarTextura(img), dim: [img.width / lado, img.height / lado],
    x: f.x + f.w / 2, y: f.y + f.h / 2, z: lado * 0.03, size: lado, rot: [0, 0, 0], esp: [1, 1, 1], color: estado.color,
  });
  seleccion = doc.objetos.length - 1;
  estado.modo = 'seleccionar';
  abierto = null;
  redibujar();
  refrescar();
}

/* ---------- Recorte ---------- */
// "Recortar" del panel: deja el lienzo del tamaño de la selección.
function recortarASeleccion() {
  const f = flotante;
  soltarSeleccion();
  empezarRecorte();
  if (f) {
    const x = Math.max(0, f.x), y = Math.max(0, f.y);
    const w = Math.min(doc.w, f.x + f.w) - x, h = Math.min(doc.h, f.y + f.h) - y;
    if (w >= 8 && h >= 8) { recorte = { x, y, w, h }; aplicarRecorte(); return; }
  }
  pintarUI();
}
function empezarRecorte() {
  terminarPendientes();
  estado.modo = 'recortar';
  recorte = { x: 0, y: 0, w: doc.w, h: doc.h };
  seleccion = -1;
  pintarUI();
  refrescar();
}
function aplicarRecorte() {
  const x = Math.round(recorte.x), y = Math.round(recorte.y);
  const w = Math.round(recorte.w), h = Math.round(recorte.h);
  guardarPaso();
  const copia = copiaCanvas(paint), antesW = doc.w, antesH = doc.h;
  doc.w = w; doc.h = h;
  for (const o of doc.objetos) { o.x -= x; o.y -= y; }
  ajustarLienzo();
  pctx.clearRect(0, 0, w, h);
  pctx.drawImage(copia, -x, -y, antesW, antesH);
  cancelarRecorte();
  redibujar();
}
function cancelarRecorte() {
  recorte = null;
  estado.modo = null;
  pintarUI();
  refrescar();
}
function terminarPendientes() {
  confirmarTexto();
  soltarSeleccion();
  if (recorte) cancelarRecorte();
  cancelarMagia();
}

/* ---------- Objetos 3D ---------- */
const clonar = o => JSON.parse(JSON.stringify(o));

function agregarObjeto(o) {
  guardarPaso();
  doc.objetos.push(o);
  seleccion = doc.objetos.length - 1;
  redibujar();
  refrescar();
}
function agregarSolido(tipo) {
  terminarPendientes();
  const n = doc.objetos.length;
  const size = Math.min(doc.w, doc.h) * 0.3;
  agregarObjeto({ tipo, x: doc.w / 2 + (n % 5) * 30, y: doc.h / 2 + (n % 5) * 30, z: size / 2, size, rot: [0, 0, 0], esp: [1, 1, 1], color: estado.color });
}
function agregarMalla(vertices, x, y, size, rot = [0, 0, 0]) {
  agregarObjeto({ tipo: 'libre', malla: R3D.registrar(vertices), x, y, z: size * 0.15, size, rot, esp: [1, 1, 1], color: estado.color });
}
function agregarTexto3D(texto, pos) {
  const c = nuevoCanvas(8, 8).getContext('2d');
  c.font = `bold 64px "${estado.fuente}"`;
  const lineas = texto.split('\n').slice(0, 4);
  const w = Math.ceil(Math.max(...lineas.map(l => c.measureText(l).width))) + 4;
  const h = lineas.length * 76;
  const lz = nuevoCanvas(Math.min(w, 900), h);
  const x = lz.getContext('2d');
  x.font = c.font;
  x.textBaseline = 'middle';
  lineas.forEach((l, i) => x.fillText(l, 2, 76 * i + 38));
  const malla = R3D.mallaDePixeles(x.getImageData(0, 0, lz.width, lz.height));
  if (!malla) return;
  const escala = estado.tamTexto / 64;
  const size = Math.max(lz.width, lz.height) * escala;
  agregarMalla(malla, pos.x + lz.width * escala / 2, pos.y + lz.height * escala / 2, size);
}
function terminarGarabato(puntos, tipo) {
  const xs = puntos.map(p => p.x), ys = puntos.map(p => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const radio = Math.max(4, estado.grosor);
  const extra = tipo === 'dtubo' ? radio * 2 : 0;
  const size = Math.max(x1 - x0, y1 - y0) + extra;
  if (size < 10 || puntos.length < 3) return;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const norm = puntos.map(p => [(p.x - cx) / size, (cy - p.y) / size]);
  const malla = R3D.mallaGarabato(norm, tipo, radio / size);
  if (malla) agregarMalla(malla, cx, cy, size);
}
function conSeleccion(fn) {
  if (!doc.objetos[seleccion]) return;
  guardarPaso();
  fn(doc.objetos[seleccion]);
  redibujar();
  refrescar();
}

/* ---------- Capa de interfaz: tiradores, recorte y vista previa ---------- */
const TIRADOR = 6;

function cajaActiva() {
  if (flotante) return flotante;
  if (recorte) return recorte;
  if (gesto?.tipo === 'lienzo') return gesto.nueva;
  if (estado.pestana === 'lienzo' && !estado.modo) return { x: 0, y: 0, w: doc.w, h: doc.h, lienzo: true };
  const o = doc.objetos[seleccion];
  return o ? { ...cajaDeObjeto(o, vistaFrontal), objeto: true } : null;
}
const esquinas = c => [
  ['nw', c.x, c.y], ['ne', c.x + c.w, c.y], ['se', c.x + c.w, c.y + c.h], ['sw', c.x, c.y + c.h],
  ['n', c.x + c.w / 2, c.y], ['e', c.x + c.w, c.y + c.h / 2], ['s', c.x + c.w / 2, c.y + c.h], ['w', c.x, c.y + c.h / 2],
];
function pintarUI() {
  if (enVista3D()) { dibujarEscena(); return; }
  uctx.setTransform(1, 0, 0, 1, 0, 0);
  uctx.clearRect(0, 0, ui.width, ui.height);
  uctx.setTransform(marcoUI.e, 0, 0, marcoUI.e, -marcoUI.x, -marcoUI.y);
  uctx.imageSmoothingEnabled = !stage.classList.contains('pixelado');
  const u = 1 / zoom;

  if (trazo) pintarCapa(uctx, trazo);
  if (gesto?.tipo === 'formas') {
    const c = capaPintura();
    dibujarForma(c.getContext('2d'), gesto.p, gesto.fin, gesto.cuadrar);
    pintarCapa(uctx, c);
  }
  if (gesto?.tipo === 'garabato') {
    uctx.strokeStyle = estado.color;
    uctx.lineCap = uctx.lineJoin = 'round';
    uctx.lineWidth = gesto.forma === 'dtubo' ? Math.max(4, estado.grosor) * 2 : 3 * u;
    uctx.beginPath();
    gesto.puntos.forEach((p, i) => uctx[i ? 'lineTo' : 'moveTo'](p.x, p.y));
    uctx.stroke();
  }
  if (flotante) dibujarFlotante(uctx, flotante);

  uctx.lineWidth = 1.5 * u;
  uctx.strokeStyle = '#1565c0';
  if (gesto?.tipo === 'marco') {
    uctx.setLineDash([5 * u, 4 * u]);
    uctx.strokeRect(gesto.p.x, gesto.p.y, gesto.fin.x - gesto.p.x, gesto.fin.y - gesto.p.y);
    uctx.setLineDash([]);
  }
  if (magia) { pintarMagia(u); return; }
  const caja = cajaActiva();
  if (!caja) return;
  if (caja.objeto) {
    if (r3d) {
      const mascara = r3d.silueta(doc.objetos, luz(), seleccion, opcionesFrente());
      dibujarObjetos();
      dibujarResplandor(uctx, mascara, 0, 0, doc.w, doc.h);
    }
    dibujarGizmo(uctx, caja, u);
    return;
  }
  if (recorte) {
    uctx.fillStyle = '#0007';
    uctx.beginPath();
    uctx.rect(0, 0, doc.w, doc.h);
    uctx.rect(caja.x, caja.y, caja.w, caja.h);
    uctx.fill('evenodd');
  }
  uctx.save();
  if (flotante) {
    // Marco de selección como el de Paint 3D: discontinuo y con asa de giro.
    uctx.translate(caja.x + caja.w / 2, caja.y + caja.h / 2);
    uctx.rotate(caja.ang || 0);
    uctx.translate(-caja.x - caja.w / 2, -caja.y - caja.h / 2);
    uctx.strokeStyle = '#222233';
    uctx.lineWidth = u;
    uctx.setLineDash([4 * u, 4 * u]);
  }
  // El marco del lienzo es una línea gris fina, como en el original.
  if (caja.lienzo || gesto?.tipo === 'lienzo') { uctx.strokeStyle = '#8f9392'; uctx.lineWidth = u; }
  uctx.strokeRect(caja.x, caja.y, caja.w, caja.h);
  uctx.setLineDash([]);
  uctx.fillStyle = '#fff';
  if (caja.lienzo || gesto?.tipo === 'lienzo') uctx.strokeStyle = '#1f1d55';
  for (const [, x, y] of esquinas(caja)) {
    uctx.fillRect(x - TIRADOR * u, y - TIRADOR * u, 2 * TIRADOR * u, 2 * TIRADOR * u);
    uctx.strokeRect(x - TIRADOR * u, y - TIRADOR * u, 2 * TIRADOR * u, 2 * TIRADOR * u);
  }
  if (flotante) {
    const x = caja.x + caja.w / 2, y = caja.y - 34 * u;
    uctx.beginPath();
    uctx.moveTo(x, caja.y - TIRADOR * u);
    uctx.lineTo(x, y + 14 * u);
    uctx.stroke();
    uctx.beginPath();
    uctx.arc(x, y, 14 * u, 0, Math.PI * 2);
    uctx.fillStyle = '#f3f4f8';
    uctx.fill();
    uctx.stroke();
    uctx.fillStyle = '#222233';
    uctx.font = `${19 * u}px "Segoe UI Symbol"`;
    uctx.textAlign = 'center';
    uctx.textBaseline = 'middle';
    uctx.fillText('⟳', x, y);
  }
  uctx.restore();
}

/* ---------- Puntero ---------- */
const punto = e => {
  const r = stage.getBoundingClientRect();
  return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
};
const cerca = (p, x, y, radio) => Math.hypot(p.x - x, p.y - y) <= radio / zoom;
const dentroDe = (p, c) => p.x >= c.x && p.y >= c.y && p.x <= c.x + c.w && p.y <= c.y + c.h;

function tiradorEn(punto_) {
  const c = cajaActiva();
  if (!c) return null;
  const p = flotante ? sinGiro(punto_, c) : punto_;
  if (flotante && cerca(p, c.x + c.w / 2, c.y - 34 / zoom, 15)) return 'giro';
  if (c.objeto) return gizmoEn(punto_, c, 1 / zoom);
  return esquinas(c).find(([, x, y]) => cerca(p, x, y, TIRADOR + 4))?.[0] ?? null;
}

function empezarTirador(id, p) {
  const c = cajaActiva();
  const base = { p, id, caja: { ...c } };
  if (c.lienzo) return { ...base, tipo: 'lienzo', nueva: { ...c, lienzo: false } };
  if (id === 'giro') return { ...base, tipo: 'girarCaja' };
  if (flotante || recorte) return { ...base, tipo: id === 'mover' ? 'moverCaja' : 'escalarCaja' };
  return gestoObjeto(id, p, vistaFrontal);
}

function arrastrarCaja(p) {
  const { caja, id } = gesto;
  let dx = p.x - gesto.p.x, dy = p.y - gesto.p.y;
  const ang = gesto.tipo === 'escalarCaja' ? caja.ang || 0 : 0;
  if (ang) [dx, dy] = [dx * Math.cos(ang) + dy * Math.sin(ang), dy * Math.cos(ang) - dx * Math.sin(ang)];
  let { x, y, w, h } = caja;
  if (gesto.tipo === 'moverCaja') { x += dx; y += dy; }
  else {
    if (id.includes('e')) w += dx;
    if (id.includes('s')) h += dy;
    if (id.includes('w')) { x += dx; w -= dx; }
    if (id.includes('n')) { y += dy; h -= dy; }
    w = Math.max(8, w); h = Math.max(8, h);
  }
  if (recorte) {
    if (gesto.tipo === 'moverCaja') {
      x = Math.min(doc.w - w, Math.max(0, x));
      y = Math.min(doc.h - h, Math.max(0, y));
    } else {
      x = Math.min(doc.w - 8, Math.max(0, x));
      y = Math.min(doc.h - 8, Math.max(0, y));
      w = Math.min(w, doc.w - x); h = Math.min(h, doc.h - y);
    }
  }
  if (ang) {
    // El lado opuesto al arrastrado queda quieto aunque la caja esté girada.
    const ox = x + w / 2 - (caja.x + caja.w / 2), oy = y + h / 2 - (caja.y + caja.h / 2);
    x = caja.x + caja.w / 2 + ox * Math.cos(ang) - oy * Math.sin(ang) - w / 2;
    y = caja.y + caja.h / 2 + ox * Math.sin(ang) + oy * Math.cos(ang) - h / 2;
  }
  Object.assign(cajaActiva(), { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
}

// Selecciona el objeto 3D bajo el puntero y prepara su arrastre.
function objetoEn(p) {
  if (!r3d || !dentro(p)) return -1;
  return r3d.elegir(doc.objetos, luz(), p.x * glc.width / doc.w, p.y * glc.height / doc.h, opcionesFrente());
}
function tocarObjeto(p, girar) {
  const i = objetoEn(p);
  if (i < 0) {
    if (seleccion >= 0) { seleccion = -1; pintarUI(); refrescar(); }
    return false;
  }
  seleccion = i;
  pintarUI();
  refrescar();
  gesto = empezarTirador(girar ? 'girar' : 'mover', p);
  return true;
}

function bajar(e) {
  cerrarEmergentes();
  const p = punto(e);
  const girar = e.button === 2 || e.shiftKey;

  if (textoPos) { e.preventDefault(); confirmarTexto(); return; }
  if (e.button !== 0 && !(estado.pestana === 'tresd' || estado.modo === 'seleccionar')) return;
  if (magia) {
    gesto = bajarMagia(p);
    if (gesto) ui.setPointerCapture(e.pointerId);
    return;
  }

  const tirador = tiradorEn(p);
  if (tirador) gesto = empezarTirador(tirador, p);
  else if (flotante && dentroDe(sinGiro(p, flotante), flotante)) gesto = empezarTirador('mover', p);
  else if (recorte) { if (dentroDe(p, recorte)) gesto = empezarTirador('mover', p); }
  else if (estado.pestana === 'lienzo' && !estado.modo) return;
  else if (estado.modo === 'gotero') { gotero(p); estado.modo = null; refrescar(); return; }
  else if (estado.modo === 'seleccionar') {
    soltarSeleccion();
    if (!tocarObjeto(p, girar)) gesto = { tipo: 'marco', p, fin: p };
  } else if (estado.pestana === 'tresd') {
    const habia = seleccion >= 0;
    if (!tocarObjeto(p, girar) && e.button === 0 && dentro(p)) {
      gesto = estado.objeto3d.startsWith('d')
        ? { tipo: 'garabato', forma: estado.objeto3d, puntos: [p] }
        : { tipo: 'crear', p, fin: p, habia, cuadrar: e.shiftKey };
    }
  } else if (estado.pestana === 'texto') {
    e.preventDefault();
    if (tocarObjeto(p, girar)) { /* se mueve un texto 3D existente */ }
    else if (dentro(p)) { empezarTexto(p); return; }
  } else if (estado.pestana === 'formas') {
    gesto = { tipo: 'formas', p, fin: p, cuadrar: e.shiftKey };
  } else if (estado.pestana === 'pinceles') {
    guardarPaso();
    if (estado.pincel === 'relleno') { if (dentro(p)) rellenar(p); return; }
    gesto = { tipo: 'pincel', t: iniciarTrazo(p, e.timeStamp) };
  }
  if (gesto) ui.setPointerCapture(e.pointerId);
}

function mover(e) {
  if (!gesto) return;
  const p = punto(e);
  if (gesto.tipo === 'pincel') {
    // Los eventos agrupados dan trazos más suaves con movimientos rápidos.
    const eventos = e.getCoalescedEvents?.() ?? [];
    for (const ev of eventos.length ? eventos : [e]) seguirTrazo(gesto.t, punto(ev), ev.timeStamp);
  } else if (magia) {
    moverMagia(gesto, p);
  } else if (gesto.tipo === 'girarCaja') {
    const c = flotante, a = Math.atan2(p.y - c.y - c.h / 2, p.x - c.x - c.w / 2) + Math.PI / 2;
    c.ang = e.shiftKey ? Math.round(a / (Math.PI / 12)) * (Math.PI / 12) : a;
  } else if (gesto.tipo === 'moverCaja' || gesto.tipo === 'escalarCaja') {
    arrastrarCaja(p);
  } else if (gesto.tipo === 'lienzo') {
    const { caja, id } = gesto, dx = p.x - gesto.p.x, dy = p.y - gesto.p.y;
    const w = limitar(caja.w + (id.includes('e') ? dx : id.includes('w') ? -dx : 0));
    const h = limitar(caja.h + (id.includes('s') ? dy : id.includes('n') ? -dy : 0));
    gesto.nueva = { x: id.includes('w') ? caja.w - w : 0, y: id.includes('n') ? caja.h - h : 0, w, h };
  } else if (gesto.tipo === 'objeto') {
    moverGestoObjeto(gesto, p, e.shiftKey);
    dibujarObjetos();
  } else if (gesto.tipo === 'crear') {
    gesto.fin = p;
    dibujarObjetos([...doc.objetos, objetoEntre(estado.objeto3d, gesto.p, p, e.shiftKey)]);
    gesto.cuadrar = e.shiftKey;
  } else if (gesto.tipo === 'garabato') {
    const u = gesto.puntos.at(-1);
    if (Math.hypot(p.x - u.x, p.y - u.y) > 5) gesto.puntos.push(p);
  } else {
    gesto.fin = p;
    gesto.cuadrar = e.shiftKey;
  }
  pintarUI();
}

function subir() {
  if (!gesto) return;
  const g = gesto;
  gesto = null;
  if (magia) {
    subirMagia(g);
  } else if (g.tipo === 'pincel') {
    terminarTrazo(g.t);
  } else if (g.tipo === 'formas') {
    if (Math.hypot(g.fin.x - g.p.x, g.fin.y - g.p.y) > 2) {
      guardarPaso();
      const c = capaPintura();
      dibujarForma(c.getContext('2d'), g.p, g.fin, g.cuadrar);
      pintarCapa(pctx, c);
    }
  } else if (g.tipo === 'marco') {
    levantar({ x: Math.min(g.p.x, g.fin.x), y: Math.min(g.p.y, g.fin.y), w: Math.abs(g.fin.x - g.p.x), h: Math.abs(g.fin.y - g.p.y) });
  } else if (g.tipo === 'lienzo') {
    const { x, y, w, h } = g.nueva;
    if (w !== doc.w || h !== doc.h) {
      guardarPaso();
      const copia = copiaCanvas(paint), antesW = doc.w, antesH = doc.h;
      doc.w = w; doc.h = h;
      for (const o of doc.objetos) { o.x -= x; o.y -= y; }
      ajustarLienzo();
      pctx.clearRect(0, 0, w, h);
      pctx.drawImage(copia, -x, -y, antesW, antesH);
      redibujar();
      refrescar();
    }
  } else if (g.tipo === 'crear') {
    if (Math.hypot(g.fin.x - g.p.x, g.fin.y - g.p.y) > 6) agregarObjeto(objetoEntre(estado.objeto3d, g.p, g.fin, g.cuadrar));
    else if (!g.habia) {
      // Un clic suelto crea la figura con un tamaño normal.
      const m = Math.min(doc.w, doc.h) * 0.15;
      agregarObjeto(objetoEntre(estado.objeto3d, { x: g.p.x - m, y: g.p.y - m }, { x: g.p.x + m, y: g.p.y + m }));
    }
  } else if (g.tipo === 'garabato') {
    terminarGarabato(g.puntos, g.forma);
  } else if (g.tipo === 'objeto' && g.cambio) {
    guardarPaso(g.antes);
    refrescar();
  }
  pintarUI();
}
