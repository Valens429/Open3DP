// Iconos propios (24×24) y contornos de las formas 2D (caja 100×100).
'use strict';

const ICONOS = {
  carpeta: 'M3 6h7l2 2h9v11H3z',
  pincel: 'M20 3l-9 9 2 2 8-10zM10 13c-4 0-3 5-7 6 4 3 10 1 9-4z',
  formas2d: 'M9 3h11v11H9zM8 10a6 6 0 1 0 6 6',
  cubo: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
  texto: 'M5 7V4h14v3M12 4v16M9 20h6',
  sol: 'M12 8a4 4 0 1 0 .01 0zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  lienzo: 'M7 3v18M17 3v18M3 7h18M3 17h18',
  pegar: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM11 11h6v7h-6z',
  deshacer: 'M8 4L4 9l5 4M4 9h9a6 6 0 0 1 0 12',
  rehacer: 'M16 4l4 5-5 4M20 9h-9a6 6 0 0 0 0 12',
  historial: 'M4 8a9 9 0 1 1-1 5M3 4v5h5M12 8v5l3 2',
  chevron: 'M5 9l7 7 7-7',
  cursor: 'M6 3l12 11h-7l-5 6z',
  info: 'M12 3a9 9 0 1 0 .01 0zM12 11v6M12 7.500v.1',
  todo: 'M7 7h10v10H7zM12 7v10M7 12h10M3 3h2M9 3h2M13 3h2M19 3h2M3 21h2M9 21h2M13 21h2M19 21h2M3 9v2M3 13v2M21 9v2M21 13v2',
  recortar: 'M7 2v15h15M2 7h15v15M7 17L19 5',
  magica: 'M3 5h13v5M3 5v13h8M8 9a2 2 0 1 0 .01 0zM6 16c0-4 5-4 5-1M17 13a3 3 0 1 0 .01 0zM19 18l3 3',
  vista3d: 'M4 4l16 3v10L4 20z',
  atras: 'M20 12H4M10 6l-6 6 6 6',
  nuevo: 'M6 3h8l4 4v14H6zM14 3v4h4',
  insertar: 'M12 3v14M6 12l6 6 6-6M5 21h14',
  guardar: 'M4 4h13l3 3v13H4zM8 4v5h8V4M7 20v-7h10v7',
  guardarcomo: 'M4 4h13l3 3v4M4 4v16h7M8 4v5h8V4M14 21l1-4 5-5 3 3-5 5z',
  imprimir: 'M7 8V3h10v5M7 17H3V8h18v9h-4M7 13h10v8H7z',
  compartir: 'M14 4l7 6-7 6v-4c-5 0-7 2-8 4 0-6 3-9 8-9zM10 5H3v15h15v-4',
  ajustes: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
  ayuda: 'M8 8a4 4 0 1 1 5 4c-1 1-1 2-1 3M12 20v.1',
  paleta: 'M12 3a9 9 0 1 0 0 18c2 0 2-1 1.500-2s0-3 2-3H18c2 0 3-1 3-4 0-5-4-9-9-9zM7 11h.1M10 7h.1M15 7h.1M17 11h.1',
  copiar: 'M9 8h11v13H9zM15 8V3H4v13h5',
  cortar: 'M6 16a3 3 0 1 0 .01 0zM18 16a3 3 0 1 0 .01 0zM8 17L18 3M16 17L6 3',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  voltear: 'M10 4v16l-7 0zM14 4v16h7z',
  voltearv: 'M4 10h16L4 3zM4 14h16L4 21z',
  girari: 'M5 8a8 8 0 1 1-1 6M4 3v6h6M12 12h.1',
  girard: 'M19 8a8 8 0 1 0 1 6M20 3v6h-6M12 12h.1',
  transformar: 'M5 5h14v14H5zM3 3h4v4H3zM17 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4z',
  gotero: 'M14 6l4 4M16 3a2.500 2.500 0 0 1 5 5l-3 3-5-5zM14 8l-9 9-1 4 4-1 9-9',
  check: 'M4 13l5 5L20 6',
  cerrar: 'M6 6l12 12M18 6L6 18',
  // Pinceles
  marcador: 'M12 2l3 7H9zM8 10h8v5H8zM7 15h10l1 7H6z',
  caligrafia: 'M12 2l5 10-3 6h-4l-3-6zM12 4v9M11 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0M9 19h6v3H9z',
  oleo: 'M7 3h10l-1 7H8zM8 10h8v4H8zM10 14h4v8h-4zM10 3v4M13 3v5',
  acuarela: 'M12 2c4 4 4 7 2 10h-4C8 9 9 6 12 2zM9 12h6v3H9zM10 15l1 7h2l1-7',
  pixel: 'M12 2l2 8h-4zM9 10h6l1 12H8zM8 16h8',
  lapiz: 'M12 2l4 9v11H8V11zM10 7h4M8 11h8M12 11v11',
  borrador: 'M7 8a5 5 0 0 1 10 0v3H7zM7 11h10v11H7zM10 14v8M14 14v8',
  crayon: 'M12 2l3 7H9zM8 9h8v13H8zM8 12h8M8 19h8',
  aerosol: 'M10 2h4v4h-4zM8 8c0-3 8-3 8 0v14H8zM8 12h8',
  relleno: 'M4 6h16v16H4zM4 11c3 3 4-3 7 0s3 3 4 0 3 0 5 0M9 6c0-5 6-5 6 0',
  // 3D
  esfera: 'M12 3a9 9 0 1 0 .01 0zM3 12c4 4 14 4 18 0',
  semiesfera: 'M3 14a9 9 0 0 1 18 0M3 14c3 4 15 4 18 0M3 14c3-3 15-3 18 0',
  cono: 'M12 3l8 15c-2 4-14 4-16 0zM4 18c2-3 14-3 16 0',
  piramide: 'M12 3l9 14-9 4-9-4zM12 3v18',
  cilindro: 'M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0zM5 6c0 4 14 4 14 0',
  tubo: 'M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0zM5 6c0 4 14 4 14 0M9 6c0-2 6-2 6 0s-6 2-6 0',
  capsula: 'M7 8a5 5 0 0 1 10 0v8a5 5 0 0 1-10 0zM7 9c2 2 8 2 10 0',
  curva: 'M3 8c9 0 13 4 13 13h5C21 9 15 3 3 3zM3 3v5M16 21h5',
  toroide: 'M12 6c13 0 13 12 0 12S-1 6 12 6zM8 11c2 3 6 3 8 0M9 12c2-2 4-2 6 0',
  dtubo: 'M5 20c-4-5 12-6 11-11s-8-2-8 1M15 19l6-6M14 21l1-2',
  dsuave: 'M6 5c5-4 6 3 11 3s4 10-2 10-4 3-9 1S2 8 6 5z',
  dafilado: 'M5 4l8 3 7 2-2 11-10-1-5-8z',
  hombre: 'M12 3a5 5 0 1 0 .01 0zM4 21c0-10 16-10 16 0z',
  mujer: 'M7 14C5 0 19 0 17 14M12 5a4 4 0 1 0 .01 0zM4 21c0-10 16-10 16 0z',
  perro: 'M7 8c2-5 8-5 10 0v7c-2 6-8 6-10 0zM7 8L3 7v7l4-1M17 8l4-1v7l-4-1M10 11h.1M14 11h.1M11 15h2',
  gato: 'M5 4l4 4h6l4-4v11c-2 7-12 7-14 0zM9 12h.1M15 12h.1M11 16h2',
  pez: 'M3 12c4-7 11-7 15 0-4 7-11 7-15 0zM18 12l4-5v10zM7 11h.1',
  texto3d: 'M4 8V4h12v4h-4v12H8V8zM16 4l4 2v4l-4-2M12 20l4 2V10',
  izq: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  cen: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  der: 'M4 6h16M10 10h10M4 14h16M10 18h10',
};

function svg(nombre) {
  return `<svg viewBox="0 0 24 24"><path d="${ICONOS[nombre]}"/></svg>`;
}

// Las curvas van abiertas; el resto de formas se cierra y puede rellenarse.
const CURVAS = {
  linea: 'M0 100L100 0',
  arco: 'M0 100Q50 -100 100 100',
  onda: 'M0 50C25 -50 45 -10 50 50S75 150 100 50',
  zigzag: 'M0 100C12 -30 22 -30 33 60S52 130 66 40 88 -30 100 100',
};

const poligono = pts => 'M' + pts.map(p => p.map(v => Math.round(v * 10) / 10).join(' ')).join('L') + 'Z';
const radial = (n, r1, r2 = r1) => poligono(Array.from({ length: n }, (_, i) => {
  const r = i % 2 ? r2 : r1, t = -Math.PI / 2 + i * 2 * Math.PI / n;
  return [50 + r * Math.cos(t), 50 + r * Math.sin(t)];
}));

const FIGURAS = {
  elipse: 'M50 0C78 0 100 22 100 50S78 100 50 100 0 78 0 50 22 0 50 0Z',
  capsula: 'M20 30C20 -10 80 -10 80 30V70C80 110 20 110 20 70Z',
  rect: 'M0 0H100V100H0Z',
  redondeado: 'M18 0H82Q100 0 100 18V82Q100 100 82 100H18Q0 100 0 82V18Q0 0 18 0Z',
  triangulo: 'M50 0L100 100H0Z',
  pentagono: radial(5, 52),
  hexagono: poligono([[25, 6], [75, 6], [100, 50], [75, 94], [25, 94], [0, 50]]),
  rombo: 'M50 0L100 50 50 100 0 50Z',
  rectangulo_t: 'M0 0L100 100H0Z',
  flecha: 'M50 0L100 45H72V100H28V45H0Z',
  punta: 'M50 0L100 100 50 68 0 100Z',
  sector: 'M0 100C0 45 45 0 100 0V42C68 42 42 68 42 100Z',
  estrella: radial(10, 52, 22),
  estrella6: radial(12, 50, 29),
  estrella4: radial(8, 50, 15),
  explosion: radial(20, 50, 30),
  globo: 'M5 5H95V72H55L28 98 32 72H5Z',
  nube: 'M25 75C0 75 -2 45 20 40 15 10 50 0 60 20 80 5 105 30 88 45 108 60 90 85 70 75 60 92 35 90 25 75Z',
  equis: 'M20 0L50 30 80 0 100 20 70 50 100 80 80 100 50 70 20 100 0 80 30 50 0 20Z',
  visto: 'M0 55L18 37 38 57 82 10 100 28 38 95Z',
  luna: 'M62 0C-20 5 -20 95 62 100 30 70 30 30 62 0Z',
  bandera: 'M0 15C35 -10 65 40 100 10V85C65 115 35 60 0 90Z',
  rayo: 'M38 0L72 30 62 36 86 62 76 66 100 100 44 72 56 66 20 44 34 38 0 18Z',
  corazon: 'M50 100C-35 45 10 -25 50 22 90 -25 135 45 50 100Z',
};

function svgForma(id) {
  const d = FIGURAS[id] || CURVAS[id];
  // Las curvas muestran sus extremos; las figuras van con un relleno suave.
  const puntos = { linea: [[0, 100], [100, 0]], arco: [[0, 100], [50, 0], [100, 100]], onda: [[0, 50], [50, 50], [100, 50]], zigzag: [[0, 100], [30, 0], [66, 40], [100, 100]] }[id];
  return `<svg viewBox="-12 -12 124 124" style="stroke-width:7;fill:${puntos ? 'none' : '#dde5fb'}"><path d="${d}"/>${(puntos ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" style="fill:#fff"/>`).join('')}</svg>`;
}

// Pinceles a color: [trazado, relleno].
const PINCELES_COLOR = {
  marcador: [['M9 9l3-8 3 8z', '#fff'], ['M8 9h8v4H8z', '#14b8a6'], ['M7 13h10l1 10H6z', '#0f9f8f']],
  caligrafia: [['M12 2l5 10-3 6h-4l-3-6z', '#cfd6ee'], ['M12 4v9M11 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0', 'none'], ['M9 19h6v4H9z', '#16a34a']],
  oleo: [['M7 2h10v6H7z', '#f7a928'], ['M8 8h8v6H8z', '#cfd3da'], ['M10 14h4v9h-4z', '#e5e7ef']],
  acuarela: [['M13 1c5 6 3 10 1 11h-4C7 8 12 6 13 1z', '#fbb03b'], ['M9 12h6v4H9z', '#cfd3da'], ['M10 16h4l-1 7h-2z', '#f59e0b']],
  pixel: [['M12 2l2 8h-4z', '#3f3f5a'], ['M9 10h6l1 13H8z', '#8b8fa8'], ['M8 17h8', 'none']],
  lapiz: [['M12 2l4 9H8z', '#f8d7b0'], ['M12 2l1.500 3.500h-3z', '#1f1d55'], ['M8 11h8v12H8z', '#fbb83b'], ['M12 11v12', 'none']],
  borrador: [['M7 8c0-7 10-7 10 0v4H7z', '#f48ca8'], ['M7 12h10v3H7z', '#cfd3da'], ['M8 15h8v8H8z', '#f7a928'], ['M12 15v8', 'none']],
  crayon: [['M12 2l3 7H9z', '#f43f6e'], ['M8 9h8v14H8z', '#e11d55'], ['M8 13h8M8 19h8', 'none']],
  aerosol: [['M10 2h4v4h-4z', '#cfd3da'], ['M8 9c0-4 8-4 8 0v14H8z', '#f97316'], ['M8 11h8', 'none']],
  relleno: [['M4 6h16v16H4z', '#7d8798'], ['M4 6h16v7c-2 4-3-3-5 1s-3-4-5-1-4 4-6 0z', '#2dd4bf']],
};
const svgPincel = id => `<svg viewBox="0 0 24 24" style="stroke-width:1">${PINCELES_COLOR[id].map(([d, f]) => `<path d="${d}" style="fill:${f}"/>`).join('')}</svg>`;

// Iconos 3D con relleno azul.
function svg3d(id) {
  if (id === 'dtubo') return `<svg viewBox="0 0 24 24"><path d="${ICONOS.dtubo}" style="stroke:#1f1d55;stroke-width:4"/><path d="${ICONOS.dtubo}" style="stroke:#6ea8fe;stroke-width:2"/></svg>`;
  return `<svg viewBox="0 0 24 24" style="fill:#7fb2ff;stroke-width:1.2"><path d="${ICONOS[id]}"/></svg>`;
}
