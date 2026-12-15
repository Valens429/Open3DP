// Controles de los objetos 3D (como los de Paint 3D) y la Vista 3D con cámara.
'use strict';

/* ---------- Geometría ---------- */
// Una "vista" proyecta un punto del documento (x, y hacia abajo, z hacia el frente) a su plano.
const vistaFrontal = { u: () => 1 / zoom, proyecta: (x, y) => ({ x, y }) };

function cajaDeObjeto(o, vista) {
  const v = R3D.vertices(o), m = R3D.rotacion(o.rot);
  const [ex, ey, ez] = o.esp || [1, 1, 1], [dx, dy] = o.dim || [1, 1];
  const sx = ex * dx * o.size, sy = ey * dy * o.size, sz = ez * o.size;
  // Con mallas muy densas basta una muestra de vértices.
  const salto = 6 * Math.max(1, Math.floor(v.length / 6 / 6000));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < v.length; i += salto) {
    const a = v[i] * sx, b = v[i + 1] * sy, c = v[i + 2] * sz;
    const p = vista.proyecta(o.x + m[0] * a + m[3] * b + m[6] * c, o.y - (m[1] * a + m[4] * b + m[7] * c), o.z + m[2] * a + m[5] * b + m[8] * c);
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/* ---------- Controles ---------- */
const ICONOS_GIZMO = {
  rz: 'M7 12a5 5 0 1 1 5 5M14.500 14.500L12 17l2.500 2.500M12 11.500v1',
  z: 'M8 5.500h8l2.500 13h-13zM12 8.500v7M10 10.500l2-2 2 2M10 13.500l2 2 2-2',
  rx: 'M13 6c-5 0-5 12 0 12s4-5 3-7M13.500 11.500L16 9l2 3',
  ry: 'M6 12c-2 6 14 6 12 0-1-3-7-3-9-1M9 8v3.500h3.500',
};
const margenCaja = (c, u) => ({ x: c.x - 4 * u, y: c.y - 4 * u, w: c.w + 8 * u, h: c.h + 8 * u });
function puntosGizmo(caja, u) {
  const c = margenCaja(caja, u), d = 28 * u;
  return {
    mandos: [
      ['rz', c.x + c.w / 2, c.y - d, c.x + c.w / 2, c.y], ['rx', c.x + c.w + d, c.y + c.h / 2, c.x + c.w, c.y + c.h / 2],
      ['ry', c.x + c.w / 2, c.y + c.h + d, c.x + c.w / 2, c.y + c.h], ['z', c.x - d, c.y + c.h / 2, c.x, c.y + c.h / 2],
    ],
    cuadros: esquinas(c),
    caja: c,
  };
}
function gizmoEn(p, caja, u) {
  const g = puntosGizmo(caja, u);
  const m = g.mandos.find(([, x, y]) => Math.hypot(p.x - x, p.y - y) <= 15 * u);
  if (m) return m[0];
  return g.cuadros.find(([, x, y]) => Math.hypot(p.x - x, p.y - y) <= 9 * u)?.[0] ?? null;
}
function dibujarGizmo(ctx, caja, u) {
  const g = puntosGizmo(caja, u);
  ctx.save();
  ctx.strokeStyle = '#3d3f63';
  ctx.lineWidth = 1.2 * u;
  ctx.strokeRect(g.caja.x, g.caja.y, g.caja.w, g.caja.h);
  ctx.fillStyle = '#fff';
  for (const [, x, y] of g.cuadros) {
    ctx.fillRect(x - 4.5 * u, y - 4.5 * u, 9 * u, 9 * u);
    ctx.strokeRect(x - 4.5 * u, y - 4.5 * u, 9 * u, 9 * u);
  }
  for (const [id, x, y, ax, ay] of g.mandos) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 14 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#f3f4f8';
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(x - 12 * u, y - 12 * u);
    ctx.scale(u, u);
    ctx.lineWidth = 1.5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(ICONOS_GIZMO[id]));
    ctx.restore();
  }
  ctx.restore();
}

// Resplandor celeste alrededor de la silueta del objeto seleccionado.
function dibujarResplandor(ctx, mascara, x, y, w, h) {
  const c = nuevoCanvas(mascara.width, mascara.height), k = c.getContext('2d');
  k.shadowColor = '#6ff3ff';
  k.shadowBlur = 6 * mascara.width / w * (window.devicePixelRatio || 1) / (ctx.getTransform().a || 1) + 4;
  for (let i = 0; i < 4; i++) k.drawImage(mascara, 0, 0);
  k.shadowColor = 'transparent';
  k.globalCompositeOperation = 'destination-out';
  k.drawImage(mascara, 0, 0);
  ctx.drawImage(c, x, y, w, h);
}

/* ---------- Arrastre ---------- */
function gestoObjeto(id, p, vista) {
  const o = doc.objetos[seleccion];
  return { tipo: 'objeto', id, p, vista, o, ini: clonar(o), caja: cajaDeObjeto(o, vista), antes: foto(), cambio: false };
}
function moverGestoObjeto(g, p, fino) {
  const { o, ini, id, vista, caja } = g;
  const centro = vista.proyecta(ini.x, ini.y, ini.z);
  const jx = vista.proyecta(ini.x + 1, ini.y, ini.z), jy = vista.proyecta(ini.x, ini.y + 1, ini.z);
  const a = jx.x - centro.x, b = jy.x - centro.x, c = jx.y - centro.y, d = jy.y - centro.y;
  const det = a * d - b * c || 1;
  // Desplazamiento en pantalla convertido a desplazamiento en el documento.
  const aDoc = (dx, dy) => ({ x: (d * dx - b * dy) / det, y: (a * dy - c * dx) / det });
  const dx = p.x - g.p.x, dy = p.y - g.p.y;
  const giro = v => (fino ? Math.round(v / 15) * 15 : v);
  const k = 1 / g.vista.u(); // píxeles de pantalla por unidad de la vista

  if (id === 'mover') {
    const m = aDoc(dx, dy);
    o.x = ini.x + m.x; o.y = ini.y + m.y;
  } else if (id === 'girar') {
    o.rot = [normalizar(ini.rot[0] + dy * k * 0.6), normalizar(ini.rot[1] + dx * k * 0.6), ini.rot[2]];
  } else if (id === 'rx') o.rot[0] = normalizar(giro(ini.rot[0] + dy * k * 0.8));
  else if (id === 'ry') o.rot[1] = normalizar(giro(ini.rot[1] + dx * k * 0.8));
  else if (id === 'z') o.z = Math.max(-1500, Math.min(3000, ini.z + dy / (Math.hypot(b, d) || 1)));
  else if (id === 'rz') {
    const delta = Math.atan2(p.y - centro.y, p.x - centro.x) - Math.atan2(g.p.y - centro.y, g.p.x - centro.x);
    o.rot[2] = normalizar(giro(ini.rot[2] - delta * 180 / Math.PI));
  } else {
    // Cuadrados: el lado o la esquina opuestos quedan quietos.
    const sx = id.includes('e') ? 1 : id.includes('w') ? -1 : 0;
    const sy = id.includes('s') ? 1 : id.includes('n') ? -1 : 0;
    const min = 8 * g.vista.u();
    if (sx && sy) {
      const diag = Math.hypot(caja.w, caja.h) || 1;
      const kk = Math.max(min / diag, 1 + (dx * sx * caja.w + dy * sy * caja.h) / (diag * diag));
      o.size = Math.max(8, Math.min(6000, ini.size * kk));
      const m = aDoc(sx * caja.w * (kk - 1) / 2, sy * caja.h * (kk - 1) / 2);
      o.x = ini.x + m.x; o.y = ini.y + m.y;
    } else {
      const largo = (sx ? caja.w : caja.h) || 1;
      const nuevo = Math.max(min, largo + (sx ? dx * sx : dy * sy));
      // El eje propio del objeto que más coincide con la dirección arrastrada.
      const r = R3D.rotacion(ini.rot), fila = sx ? 0 : 1;
      const eje = [0, 1, 2].reduce((m, i) => (Math.abs(r[i * 3 + fila]) > Math.abs(r[m * 3 + fila]) ? i : m), 0);
      o.esp = [...(ini.esp || [1, 1, 1])];
      o.esp[eje] *= nuevo / largo;
      const m = aDoc(sx * (nuevo - largo) / 2, sy * (nuevo - largo) / 2);
      o.x = ini.x + m.x; o.y = ini.y + m.y;
    }
  }
  g.cambio = true;
}

/* ---------- Crear arrastrando ---------- */
function objetoEntre(tipo, a, b, cuadrar) {
  let w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
  if (cuadrar) w = h = Math.max(w, h);
  const size = Math.max(w, h, 1), fondo = Math.max(Math.min(w, h), size * 0.05) / size;
  return {
    tipo, x: a.x + (b.x < a.x ? -w : w) / 2, y: a.y + (b.y < a.y ? -h : h) / 2, z: size * fondo / 2,
    size, rot: [0, 0, 0], esp: [w / size || 0.05, h / size || 0.05, fondo], color: estado.color,
  };
}

/* ---------- Vista 3D ---------- */
const escena = $('#escena'), escenaUI = $('#escena-ui');
const r3dEscena = R3D.crear(escena);
const lienzoTex = nuevoCanvas(8, 8);
R3D.registrarTextura(lienzoTex, 'lienzo');
let texturaVieja = true;
const camara = { giro: 30, altura: 18, zoom: 1, x: 0, y: 0 };
let matriz = null, gesto3d = null;

function matrizCamara() {
  const W = escenaUI.clientWidth || 1, H = escenaUI.clientHeight || 1;
  const t = Math.tan(15 * Math.PI / 180);
  const dist = Math.max(doc.h / 2 / t, doc.w / 2 / (t * W / H)) * 1.25 / camara.zoom;
  const por = (a, b) => {
    const r = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) r[c * 4 + f] += a[k * 4 + f] * b[c * 4 + k];
    return r;
  };
  const mover = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const g = camara.giro * Math.PI / 180, al = camara.altura * Math.PI / 180;
  const rotY = [Math.cos(g), 0, -Math.sin(g), 0, 0, 1, 0, 0, Math.sin(g), 0, Math.cos(g), 0, 0, 0, 0, 1];
  const rotX = [1, 0, 0, 0, 0, Math.cos(al), Math.sin(al), 0, 0, -Math.sin(al), Math.cos(al), 0, 0, 0, 0, 1];
  const cerca_ = dist * 0.05, lejos = dist * 12;
  const persp = [H / W / t, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, (lejos + cerca_) / (cerca_ - lejos), -1, 0, 0, 2 * lejos * cerca_ / (cerca_ - lejos), 0];
  return por(persp, por(mover(camara.x, camara.y, -dist), por(rotX, por(rotY, mover(-doc.w / 2, -doc.h / 2, 0)))));
}
const vistaPerspectiva = {
  u: () => 1,
  proyecta(x, y, z) {
    const m = matriz, Y = doc.h - y;
    const w = m[3] * x + m[7] * Y + m[11] * z + m[15];
    return {
      x: ((m[0] * x + m[4] * Y + m[8] * z + m[12]) / w + 1) / 2 * escenaUI.clientWidth,
      y: (1 - (m[1] * x + m[5] * Y + m[9] * z + m[13]) / w) / 2 * escenaUI.clientHeight,
    };
  },
};

function objetosDeEscena() {
  const plano = (extra, x, y, z) => ({ tipo: 'plano', x, y, z, size: 1, rot: [0, 0, 0], esp: [doc.w, doc.h, 1], sinLuz: true, ...extra });
  const fijos = [];
  if (doc.verLienzo) {
    if (doc.fondo !== null) fijos.push(plano({ color: '#c3c5c1' }, doc.w / 2 + 16, doc.h / 2 + 22, -6));
    fijos.push(plano({ textura: 'lienzo', color: '#ffffff' }, doc.w / 2, doc.h / 2, 0));
  }
  return fijos;
}
const fijosEnEscena = () => (!doc.verLienzo ? 0 : doc.fondo === null ? 1 : 2);

function dibujarEscena() {
  const dpr = window.devicePixelRatio || 1;
  const W = Math.round(escenaUI.clientWidth * dpr), H = Math.round(escenaUI.clientHeight * dpr);
  if (!W || !H) return;
  for (const c of [escena, escenaUI]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (texturaVieja) {
    const img = componer(false);
    lienzoTex.width = doc.w * detalle; lienzoTex.height = doc.h * detalle;
    const x = lienzoTex.getContext('2d');
    // La pintura se copia a resolución completa; el fondo y el tinte salen de la composición.
    if (doc.filtro) x.drawImage(img, 0, 0, lienzoTex.width, lienzoTex.height);
    else {
      if (doc.fondo !== null) { x.fillStyle = doc.fondo; x.fillRect(0, 0, lienzoTex.width, lienzoTex.height); }
      x.drawImage(paint, 0, 0);
    }
    r3dEscena.actualizar('lienzo');
    texturaVieja = false;
  }
  matriz = matrizCamara();
  const opciones = { alto: doc.h, matriz };
  const todo = [...objetosDeEscena(), ...doc.objetos];
  const x = escenaUI.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, W, H);
  const o = doc.objetos[seleccion];
  if (o) {
    const mascara = r3dEscena.silueta(todo, luz(), fijosEnEscena() + seleccion, opciones);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    dibujarResplandor(x, mascara, 0, 0, escenaUI.clientWidth, escenaUI.clientHeight);
    dibujarGizmo(x, cajaDeObjeto(o, vistaPerspectiva), 1);
  }
  r3dEscena.dibujar(todo, luz(), opciones);
}

function vista3D(activar) {
  terminarPendientes();
  $('#viewport').classList.toggle('en3d', activar);
  $('#btn-vista3d').classList.toggle('active', activar);
  $('#escena3d').classList.toggle('hidden', !activar);
  texturaVieja = true;
  if (activar) Object.assign(camara, { giro: 30, altura: 18, zoom: 1, x: 0, y: 0 });
  zoomVisible(activar ? camara.zoom : zoom);
  pintarUI();
}
const enVista3D = () => $('#viewport').classList.contains('en3d');

function zoomCamara(z) {
  camara.zoom = Math.min(6, Math.max(0.2, z));
  zoomVisible(camara.zoom);
  dibujarEscena();
}

const puntoEscena = e => {
  const r = escenaUI.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

escenaUI.addEventListener('pointerdown', e => {
  cerrarEmergentes();
  const p = puntoEscena(e);
  const o = doc.objetos[seleccion];
  const control = o && e.button === 0 && !espacio ? gizmoEn(p, cajaDeObjeto(o, vistaPerspectiva), 1) : null;
  if (control) gesto3d = gestoObjeto(control, p, vistaPerspectiva);
  else {
    const dpr = window.devicePixelRatio || 1;
    const i = e.button === 1 || espacio ? -1
      : r3dEscena.elegir([...objetosDeEscena(), ...doc.objetos], luz(), p.x * dpr, p.y * dpr, { alto: doc.h, matriz }) - fijosEnEscena();
    if (i >= 0) {
      seleccion = i;
      gesto3d = gestoObjeto(e.button === 2 || e.shiftKey ? 'girar' : 'mover', p, vistaPerspectiva);
    } else {
      if (e.button === 0 && !espacio && seleccion >= 0) seleccion = -1;
      gesto3d = { tipo: e.button === 1 || espacio ? 'desplazar' : 'orbitar', p, ini: { ...camara } };
    }
    refrescar();
    dibujarEscena();
  }
  try { escenaUI.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ }
});
escenaUI.addEventListener('pointermove', e => {
  if (!gesto3d) return;
  const p = puntoEscena(e), dx = p.x - gesto3d.p.x, dy = p.y - gesto3d.p.y;
  if (gesto3d.tipo === 'orbitar') {
    camara.giro = Math.max(-85, Math.min(85, gesto3d.ini.giro + dx * 0.3));
    camara.altura = Math.max(-80, Math.min(80, gesto3d.ini.altura + dy * 0.3));
  } else if (gesto3d.tipo === 'desplazar') {
    // Unidades del documento por píxel a la distancia del lienzo.
    const centro = vistaPerspectiva.proyecta(doc.w / 2, doc.h / 2, 0), lado = vistaPerspectiva.proyecta(doc.w / 2, doc.h / 2 + 100, 0);
    const porPx = 100 / (Math.hypot(lado.x - centro.x, lado.y - centro.y) || 100);
    camara.x = gesto3d.ini.x + dx * porPx;
    camara.y = gesto3d.ini.y - dy * porPx;
  } else moverGestoObjeto(gesto3d, p, e.shiftKey);
  dibujarEscena();
});
const soltar3d = () => {
  const g = gesto3d;
  gesto3d = null;
  if (g?.tipo === 'objeto' && g.cambio) {
    guardarPaso(g.antes);
    redibujar();
    refrescar();
  }
};
escenaUI.addEventListener('pointerup', soltar3d);
escenaUI.addEventListener('pointercancel', soltar3d);
escenaUI.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => { if (enVista3D()) dibujarEscena(); });
new ResizeObserver(() => { colocar(); pintarUI(); }).observe($('#viewport'));
