// Motor de trazos. Cada pincel dibuja en una capa temporal (`trazo`) que al
// soltar se funde con el lienzo, así la opacidad es uniforme en todo el trazo.
'use strict';

// Como en Paint 3D, cada pincel recuerda su grosor.
const GROSORES = { marcador: 5, caligrafia: 12, oleo: 44, acuarela: 45, pixel: 4, lapiz: 7, borrador: 20, crayon: 16, aerosol: 50, relleno: 5, forma: 6 };

const claveGrosor = () => (estado.pestana === 'pinceles' ? estado.pincel : 'forma');
Object.defineProperty(estado, 'grosor', {
  get: () => GROSORES[claveGrosor()],
  set: v => { GROSORES[claveGrosor()] = v; },
});

const azar = r => (Math.random() - 0.5) * r;

// Mezcla el color con negro (k < 0) o con blanco (k > 0).
function tono(hex, k) {
  const meta = k < 0 ? 0 : 255;
  return 'rgb(' + [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (meta - v) * Math.abs(k));
  }).join(',') + ')';
}

/* ---------- Texturas ---------- */
const cache = new Map();
function memo(clave, crear) {
  if (!cache.has(clave)) {
    if (cache.size > 40) cache.clear();
    cache.set(clave, crear());
  }
  return cache.get(clave);
}

// Grano de papel: mosaico de opacidades aleatorias, fijo respecto al lienzo.
function grano(color, tipo, alfa, celda = 4) {
  return memo(`grano ${tipo} ${color}`, () => {
    const n = 256;
    const c = nuevoCanvas(n, n), x = c.getContext('2d');
    const img = x.createImageData(n, n);
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const gruesa = Array.from({ length: Math.ceil(n / celda) ** 2 }, Math.random);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const v = 0.55 * gruesa[Math.floor(j / celda) * Math.ceil(n / celda) + Math.floor(i / celda)] + 0.45 * Math.random();
        img.data.set([...rgb, Math.round(255 * alfa(v))], (j * n + i) * 4);
      }
    }
    x.putImageData(img, 0, 0);
    return pctx.createPattern(c, 'repeat');
  });
}

// Mancha difusa para la acuarela.
const mancha = color => memo(`mancha ${color}`, () => {
  const c = nuevoCanvas(128, 128), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)).join(',');
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.6, `rgba(${rgb},0.75)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return c;
});

/* ---------- Trazos que se redibujan enteros ---------- */
function linea(ctx, pts, ancho, estilo, dx = () => 0, dy = () => 0) {
  ctx.strokeStyle = estilo;
  ctx.lineWidth = ancho;
  ctx.beginPath();
  pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + dx(p), p.y + dy(p)));
  if (pts.length === 1) ctx.lineTo(pts[0].x + dx(pts[0]) + 0.01, pts[0].y + dy(pts[0]));
  ctx.stroke();
}

const ENTEROS = {
  marcador(ctx, g, t) {
    linea(ctx, t.puntos, g, estado.color);
  },
  lapiz(ctx, g, t) {
    linea(ctx, t.puntos, g, grano(estado.color, 'lapiz', v => 0.08 + 0.55 * v));
  },
  crayon(ctx, g, t) {
    linea(ctx, t.puntos, g, grano(estado.color, 'borde', v => (v > 0.66 ? 0.5 : 0), 5));
    linea(ctx, t.puntos, g * 0.7, grano(estado.color, 'crayon', v => (v > 0.55 ? 0.7 : v > 0.38 ? 0.3 : 0), 5));
  },
  oleo(ctx, g, t) {
    linea(ctx, t.puntos, g, estado.color);
    // Cerdas: líneas claras y oscuras paralelas a la dirección del trazo.
    for (const c of t.cerdas) {
      ctx.globalAlpha = c.alfa;
      ctx.setLineDash(c.cortes);
      linea(ctx, t.puntos, c.ancho, tono(estado.color, c.tono), p => p.nx * c.d * g, p => p.ny * c.d * g);
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    const oscuro = '#' + [1, 3, 5].map(i => Math.round(parseInt(estado.color.slice(i, i + 2), 16) * 0.45).toString(16).padStart(2, '0')).join('');
    linea(ctx, t.puntos, g, grano(oscuro, 'oleo', v => (v > 0.6 ? 0.5 : 0), 2));
  },
};

/* ---------- Trazos que se acumulan ---------- */
function recorrer(a, b, paso, fn) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / paso));
  for (let i = 1; i <= n; i++) fn(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, i / n);
}
// Partículas sueltas de 1 px (sin escalar, para conservar el grano) sobre un velo tenue.
function rociar(ctx, x, y, g, cantidad) {
  ctx.globalAlpha = Math.min(0.12, 0.017 * cantidad / g);
  ctx.drawImage(mancha(estado.color), x - g * 0.7, y - g * 0.7, g * 1.4, g * 1.4);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = estado.color;
  for (let i = 0; i < cantidad; i++) {
    const r = Math.min(g * 0.75, Math.sqrt(-2 * Math.log(1 - Math.random())) * g * 0.23);
    const t = Math.random() * Math.PI * 2;
    ctx.fillRect(Math.floor(x + r * Math.cos(t)), Math.floor(y + r * Math.sin(t)), 1, 1);
  }
  ctx.globalAlpha = 1;
}

const SUMADOS = {
  caligrafia(ctx, g, t, a, b) {
    // El grosor depende de la velocidad: lento es grueso y rápido es fino.
    const velocidad = Math.hypot(b.x - a.x, b.y - a.y) * zoom / Math.max(1, b.t - a.t);
    const objetivo = g * Math.min(1.15, Math.max(0.35, 1.15 - velocidad * 0.4));
    const antes = t.ancho;
    t.ancho += (objetivo - antes) * 0.18;
    ctx.fillStyle = estado.color;
    recorrer(a, b, 1, (x, y, k) => {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, (antes + (t.ancho - antes) * k) / 2), 0, Math.PI * 2);
      ctx.fill();
    });
  },
  acuarela(ctx, g, t, a, b) {
    const sello = mancha(estado.color);
    recorrer(a, b, Math.max(2, g / 16), (x, y) => {
      const r = g * (0.5 + azar(0.25));
      ctx.globalAlpha = 0.022 + Math.random() * 0.018;
      ctx.drawImage(sello, x - r + azar(g * 0.12), y - r + azar(g * 0.12), 2 * r, 2 * r);
    });
    ctx.globalAlpha = 1;
  },
  aerosol(ctx, g, t, a, b) {
    // Cuanto más lento se mueve, más pintura queda: de ahí las manchas oscuras.
    const paso = Math.max(2, g / 12);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const velocidad = dist * zoom / Math.max(1, b.t - a.t);
    const flujo = Math.min(1.9, Math.max(0.4, 1.7 - velocidad * 0.75));
    t.resto = (t.resto ?? paso) + dist;
    while (t.resto >= paso) {
      t.resto -= paso;
      const k = dist ? Math.max(0, 1 - t.resto / dist) : 1;
      rociar(ctx, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, g, Math.round(g * 2.8 * flujo));
    }
  },
  pixel(ctx, g, t, a, b) {
    // Sin suavizado: cuadrados alineados a la rejilla de píxeles.
    const s = Math.max(1, Math.round(g));
    ctx.fillStyle = estado.color;
    recorrer(a, b, 0.5, (x, y) => ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s));
  },
};

/* ---------- Ciclo del trazo ---------- */
let trazo = null;

function borrar(a, b) {
  pctx.save();
  pctx.globalCompositeOperation = 'destination-out';
  pctx.globalAlpha = estado.opacidad / 100;
  pctx.lineCap = pctx.lineJoin = 'round';
  linea(pctx, [a, b], estado.grosor, '#000');
  pctx.restore();
}
function contextoTrazo() {
  const x = trazo.getContext('2d');
  x.lineCap = x.lineJoin = 'round';
  return x;
}
function dibujarEntero(t) {
  const x = contextoTrazo();
  x.clearRect(0, 0, trazo.width, trazo.height);
  ENTEROS[estado.pincel](x, estado.grosor, t);
}

function iniciarTrazo(p, tiempo) {
  const inicio = { x: p.x, y: p.y, t: tiempo, nx: 0, ny: 1 };
  const t = { puntos: [inicio], ancho: estado.grosor, reloj: null, cerdas: null };
  if (estado.pincel === 'borrador') { borrar(inicio, inicio); return t; }
  trazo = capaPintura();
  if (estado.pincel === 'oleo') {
    const n = Math.max(8, Math.round(estado.grosor * 0.8));
    t.cerdas = Array.from({ length: n }, (_, i) => ({
      d: (i + 0.5) / n * 0.94 - 0.47 + azar(0.6 / n),
      tono: Math.random() < 0.65 ? -0.15 - Math.random() * 0.45 : 0.1 + Math.random() * 0.3,
      alfa: 0.3 + Math.random() * 0.5,
      ancho: 0.8 + Math.random() * 1.4,
      cortes: [20 + Math.random() * 120, 1 + Math.random() * 7, 4 + Math.random() * 40, 1 + Math.random() * 3],
    }));
  }
  if (ENTEROS[estado.pincel]) dibujarEntero(t);
  else SUMADOS[estado.pincel](contextoTrazo(), estado.grosor, t, inicio, { ...inicio, t: tiempo + 100 });
  if (estado.pincel === 'aerosol') {
    // Mantener pulsado sigue echando pintura.
    t.reloj = setInterval(() => {
      const u = t.puntos.at(-1);
      rociar(contextoTrazo(), u.x, u.y, estado.grosor, Math.round(estado.grosor * 2));
      pintarUI();
    }, 40);
  }
  return t;
}

function seguirTrazo(t, p, tiempo) {
  const a = t.puntos.at(-1);
  const dist = Math.hypot(p.x - a.x, p.y - a.y);
  if (dist < 0.5) return;
  // Normal suavizada, para que las cerdas no se crucen en las curvas.
  let nx = -(p.y - a.y) / dist, ny = (p.x - a.x) / dist;
  if (t.puntos.length > 1) {
    nx = a.nx * 0.7 + nx * 0.3;
    ny = a.ny * 0.7 + ny * 0.3;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
  } else {
    a.nx = nx; a.ny = ny;
  }
  const b = { x: p.x, y: p.y, t: tiempo, nx, ny };
  t.puntos.push(b);
  if (estado.pincel === 'borrador') borrar(a, b);
  else if (ENTEROS[estado.pincel]) dibujarEntero(t);
  else SUMADOS[estado.pincel](contextoTrazo(), estado.grosor, t, a, b);
}

function terminarTrazo(t) {
  clearInterval(t.reloj);
  if (!trazo) return;
  pintarCapa(pctx, trazo);
  trazo = null;
}
