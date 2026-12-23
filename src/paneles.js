// Barras, panel derecho con desplegables, menú, atajos y arranque.
'use strict';

const PESTANAS = [
  ['pinceles', 'pincel', 'Pinceles'], ['formas', 'formas2d', 'Formas 2D'], ['tresd', 'cubo', 'Formas 3D'],
  ['texto', 'texto', 'Texto'], ['efectos', 'sol', 'Efectos'], ['lienzo', 'lienzo', 'Lienzo'],
];
const PINCELES = [
  ['marcador', 'Marcador'], ['caligrafia', 'Pluma de caligrafía (según la velocidad)'], ['oleo', 'Pincel de óleo'], ['acuarela', 'Acuarela'], ['pixel', 'Lápiz de píxeles'],
  ['lapiz', 'Lápiz'], ['borrador', 'Borrador'], ['crayon', 'Crayón'], ['aerosol', 'Aerosol'], ['relleno', 'Relleno'],
];
const GARABATOS = [['dtubo', 'Tubo'], ['dsuave', 'Borde suave'], ['dafilado', 'Borde afilado']];
const SOLIDOS = [
  ['cubo', 'Cubo'], ['esfera', 'Esfera'], ['semiesfera', 'Semiesfera'], ['cono', 'Cono'], ['piramide', 'Pirámide'],
  ['cilindro', 'Cilindro'], ['tubo', 'Tubo'], ['capsula', 'Cápsula'], ['curva', 'Cilindro curvo'], ['toroide', 'Rosquilla'],
];
const MODELOS = [['hombre', 'Hombre'], ['mujer', 'Mujer'], ['perro', 'Perro'], ['gato', 'Gato'], ['pez', 'Pez']];
const COLORES = ['#ffffff', '#c3c3c3', '#585858', '#000000', '#88001b', '#ec1c24', '#ff7f27', '#ffca18', '#fdeca6', '#fff200', '#c4ff0e', '#0ed145', '#8cfffb', '#00a8f3', '#3f48cc', '#b83dba', '#ffaec9', '#b97a56'];
const FILTROS = [null, '#e4e5f4', '#f0dee6', '#e6d9ea', '#dcefd9', '#e9dfbd', '#e2bfb4', '#e9b977', '#d2dcda', '#c5e6e0', '#c4e5e8', '#9a9ab0', '#96ae9a', '#7d8a96', '#7e8282', '#8b7462', '#74a2ea', '#1d0b1f', '#1f0d69', '#1f2324', '#8c1a10', '#5b675c'];

/* ---------- Piezas ---------- */
function el(tag, props = {}, ...hijos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...hijos);
  return n;
}
const sub = t => el('h4', { textContent: tr(t) });
const ayuda = t => el('p', { className: 'ayuda', textContent: tr(t) });
const fila = (...h) => el('div', { className: 'fila' }, ...h);
function boton(html, onclick, { activo = false, titulo = '' } = {}) {
  return el('button', { innerHTML: tr(html), onclick, title: tr(titulo), className: activo ? 'active' : '' });
}
const rejilla = (items, actual, alElegir, dibujo = svg) => el('div', { className: 'grid' }, ...items.map(([id, nombre]) => {
  const b = boton(dibujo(id), () => alElegir(id), { activo: id === actual, titulo: nombre });
  b.dataset.id = id;
  return b;
}));

// Deslizador con caja numérica. `empezar` se llama una vez antes del primer cambio.
const cajaNum = (input, sufijo) => el('span', { className: 'caja-num' }, input, tr(sufijo));

function deslizador(nombre, min, max, valor, cambiar, empezar, sufijo = '') {
  const num = el('input', { type: 'number', min, max, value: Math.round(valor) });
  const rango = el('input', { type: 'range', min, max, value: valor });
  let activo = false;
  const poner = (v, origen) => {
    v = Math.min(max, Math.max(min, +v || min));
    if (!activo) { activo = true; empezar?.(); }
    if (origen !== num) num.value = v;
    if (origen !== rango) rango.value = v;
    cambiar(v);
  };
  rango.oninput = () => poner(rango.value, rango);
  num.onchange = () => { poner(num.value, num); num.value = rango.value; activo = false; };
  rango.onchange = () => { activo = false; };
  return el('div', { className: 'campo' }, el('div', { className: 'cab' }, tr(nombre), cajaNum(num, sufijo)), rango);
}
function interruptor(nombre, valor, cambiar) {
  const i = el('input', { type: 'checkbox', checked: valor });
  i.onchange = () => cambiar(i.checked);
  return el('div', {}, el('div', { textContent: tr(nombre) }), el('label', { className: 'interruptor' }, i, el('i'), tr(valor ? 'Activado' : 'Desactivado')));
}
function casilla(nombre, valor, cambiar) {
  const i = el('input', { type: 'checkbox', checked: valor });
  i.onchange = () => cambiar(i.checked);
  return el('label', { className: 'casilla' }, i, tr(nombre));
}
function desplegable(opciones, valor, cambiar) {
  const s = el('select', {}, ...opciones.map(([v, t]) => el('option', { value: v, textContent: tr(t) })));
  s.value = valor;
  s.onchange = () => cambiar(s.value);
  return s;
}

/* ---------- Contenido de los desplegables ---------- */
function elegirColor(c) {
  estado.color = c;
  if (seleccion >= 0 && !flotante) conSeleccion(o => { o.color = c; });
  if (textoPos) estiloTexto();
  refrescar();
}
function muestras(lista, clase = '') {
  return el('div', { className: 'colores ' + clase }, ...lista.map(c => {
    const b = boton('', () => elegirColor(c), { activo: c === estado.color, titulo: c });
    b.style.background = c;
    return b;
  }));
}
function panelColor() {
  const libre = el('input', { type: 'color', value: estado.color, hidden: true });
  const vista = boton('', () => libre.click(), { titulo: 'Color personalizado' });
  vista.className = 'muestra-grande';
  vista.style.background = `linear-gradient(${estado.color}, color-mix(in srgb, ${estado.color} 55%, #000))`;
  libre.onchange = () => {
    estado.propios = [libre.value, ...estado.propios.filter(c => c !== libre.value)].slice(0, 6);
    elegirColor(libre.value);
  };
  return [
    fila(vista, boton(svg('gotero'), () => { terminarPendientes(); estado.modo = 'gotero'; cerrarEmergentes(); refrescar(); }, { activo: estado.modo === 'gotero', titulo: 'Cuentagotas' })),
    muestras(COLORES),
    muestras(estado.propios, 'propios'),
    libre,
  ];
}
const conCubo = () => estado.pestana === 'pinceles' && estado.pincel === 'relleno';
function panelTrazo() {
  if (conCubo()) {
    return [
      sub('Tipo de relleno'),
      desplegable([['color', 'Color (predeterminado)'], ['transparente', 'Transparente']], estado.tipoRelleno, v => { estado.tipoRelleno = v; }),
      deslizador('Tolerancia', 0, 100, estado.tolerancia, v => { estado.tolerancia = v; }, null, '%'),
      deslizador('Opacidad', 1, 100, estado.opacidad, v => { estado.opacidad = v; }, null, '%'),
    ];
  }
  return [
    deslizador('Grosor', 1, 100, estado.grosor, v => { estado.grosor = v; }, null, 'píxeles'),
    deslizador('Opacidad', 1, 100, estado.opacidad, v => { estado.opacidad = v; }, null, '%'),
  ];
}
// Tipografías instaladas en el equipo; las básicas quedan si Windows no da la lista.
let fuentes = ['Segoe UI', 'Arial', 'Georgia', 'Times New Roman', 'Consolas', 'Comic Sans MS', 'Impact'];
let fuentesPedidas = false;
// Una tipografía existe si no se dibuja con las de reserva.
function existeFuente(nombre) {
  const x = existeFuente.lienzo ??= nuevoCanvas(8, 8).getContext('2d');
  const ancho = f => { x.font = `48px ${f}`; return x.measureText('Hamburgo iiWW 123').width; };
  return ['monospace', 'serif'].every(r => ancho(`"${nombre}", ${r}`) !== ancho(r));
}
async function cargarFuentes() {
  if (fuentesPedidas || !window.queryLocalFonts) return;
  fuentesPedidas = true;
  try {
    const caras = await queryLocalFonts();
    if (!caras.length) return;
    // Las variantes de peso van aparte ("Arial Black", "Calibri Light"); negrita y cursiva tienen su botón.
    const variantes = caras.filter(f => !/italic|oblique|^(regular|normal|bold)$/i.test(f.style)).map(f => `${f.family} ${f.style}`).filter(existeFuente);
    fuentes = [...new Set([...caras.map(f => f.family), ...variantes])].sort((a, b) => a.localeCompare(b));
    if (abierto && estado.pestana === 'texto') refrescar();
  } catch { fuentesPedidas = false; }
}
// Cada nombre se ve con su letra, salvo las de símbolos, que no se podrían leer.
const DE_SIMBOLOS = /dings|symbol|icons|mdl2|marlett|emoji|extra$/i;
function selectorFuente(cambiar) {
  const s = el('select', { title: tr('Tipografía') }, ...fuentes.map(f => {
    const o = el('option', { value: f, textContent: f });
    if (!DE_SIMBOLOS.test(f)) o.style.fontFamily = `"${f}"`;
    return o;
  }));
  s.value = estado.fuente;
  s.onchange = () => { estado.fuente = s.value; cambiar(); };
  return s;
}
function panelTexto() {
  const cambiar = () => { if (textoPos) estiloTexto(); refrescar(); };
  const marca = (clave, html, titulo) => boton(html, () => { estado[clave] = !estado[clave]; cambiar(); }, { activo: estado[clave], titulo });
  const tam = el('input', { type: 'number', className: 'texto-num', min: 8, max: 300, value: estado.tamTexto, title: tr('Tamaño') });
  tam.onchange = () => { estado.tamTexto = Math.min(300, Math.max(8, +tam.value || 48)); cambiar(); };
  const color = el('input', { type: 'color', value: estado.color, title: tr('Color del texto') });
  color.onchange = () => elegirColor(color.value);
  const partes = [
    selectorFuente(cambiar),
    fila(tam, color),
  ];
  if (!estado.texto3d) {
    partes.push(
      fila(marca('negrita', '<b>N</b>', 'Negrita'), marca('cursiva', '<i>K</i>', 'Cursiva'), marca('subrayado', '<u>S</u>', 'Subrayado')),
      fila(...['left', 'center', 'right'].map((a, i) => boton(svg(['izq', 'cen', 'der'][i]), () => { estado.alinear = a; cambiar(); }, { activo: estado.alinear === a, titulo: 'Alinear' }))),
      casilla('Relleno de fondo', estado.fondoTexto, v => { estado.fondoTexto = v; cambiar(); }),
      deslizador('Opacidad', 1, 100, estado.opacidad, v => { estado.opacidad = v; }, null, '%'),
    );
  }
  partes.push(ayuda('Haz clic en el lienzo, escribe y haz clic fuera para fijar el texto. Esc cancela.'));
  return partes;
}
function ruedaLuz() {
  const caja = el('div', { className: 'rueda' });
  const dibujar = () => {
    const a = doc.luzAng * Math.PI / 180, x = 85 + 70 * Math.cos(a), y = 85 - 70 * Math.sin(a);
    caja.innerHTML = `<svg viewBox="0 0 170 170" style="width:170px;height:170px"><circle cx="85" cy="85" r="70"/><circle cx="85" cy="85" r="42" style="fill:${doc.filtro ?? '#dde2e6'};stroke:none"/><circle cx="${x}" cy="${y}" r="15" style="fill:#fff"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="font-size:18px;stroke:none;fill:#1f1d55">☀</text></svg>`;
  };
  const mover = e => {
    const r = caja.getBoundingClientRect();
    doc.luzAng = Math.round(Math.atan2(r.top + r.height / 2 - e.clientY, e.clientX - r.left - r.width / 2) * 180 / Math.PI);
    dibujar();
    redibujar();
  };
  caja.onpointerdown = e => {
    guardarPaso();
    caja.setPointerCapture(e.pointerId);
    mover(e);
    caja.onpointermove = mover;
  };
  caja.onpointerup = () => { caja.onpointermove = null; };
  dibujar();
  return caja;
}
function panelEfectos() {
  const filtros = el('div', { className: 'colores circulos' }, ...FILTROS.map(f => {
    const b = boton('', () => { guardarPaso(); doc.filtro = f; ajustarLienzo(); refrescar(); }, { activo: f === doc.filtro, titulo: f ?? 'Predeterminado' });
    b.style.background = f ?? '#dde2e6';
    return b;
  }));
  return [el('h4', { innerHTML: `${tr('Filtrar')}: <b>${tr(doc.filtro ? 'Personalizado' : 'Predeterminado')}</b>` }), filtros, sub('Rueda de iluminación'), ruedaLuz()];
}
function panelLienzo() {
  const enPx = estado.unidad === 'px';
  const campo = (valor) => el('input', { type: 'number', min: 1, value: enPx ? valor : 100 });
  const iw = campo(doc.w), ih = campo(doc.h);
  const aplicar = cambiado => {
    const de = (i, base) => limitar(enPx ? i.value : base * i.value / 100);
    let w = de(iw, doc.w), h = de(ih, doc.h);
    if (estado.bloquear) {
      if (cambiado === iw) h = limitar(w * doc.h / doc.w);
      else w = limitar(h * doc.w / doc.h);
    }
    if (w === doc.w && h === doc.h) return;
    guardarPaso();
    redimensionar(w, h, estado.escalarImagen);
    refrescar();
  };
  iw.onchange = () => aplicar(iw);
  ih.onchange = () => aplicar(ih);
  const fondo = el('input', { type: 'color', value: doc.fondo ?? '#ffffff', title: tr('Color de fondo'), disabled: doc.fondo === null });
  fondo.onchange = () => { guardarPaso(); doc.fondo = fondo.value; ajustarLienzo(); refrescar(); };
  return [
    interruptor('Mostrar el lienzo', doc.verLienzo, v => { guardarPaso(); doc.verLienzo = v; ajustarLienzo(); refrescar(); }),
    interruptor('Lienzo transparente', doc.fondo === null, v => { guardarPaso(); doc.fondo = v ? null : '#ffffff'; ajustarLienzo(); refrescar(); }),
    fondo,
    el('hr'),
    sub('Cambiar el tamaño del lienzo'),
    fila(el('label', {}, tr('Ancho'), cajaNum(iw, enPx ? 'píxeles' : '%')), el('label', {}, tr('Altura'), cajaNum(ih, enPx ? 'píxeles' : '%'))),
    casilla('Bloquear relación de aspecto', estado.bloquear, v => { estado.bloquear = v; }),
    casilla('Cambiar el tamaño de la imagen con el lienzo', estado.escalarImagen, v => { estado.escalarImagen = v; }),
    desplegable([['px', 'Píxeles'], ['%', 'Porcentaje']], estado.unidad, v => { estado.unidad = v; refrescar(); }),
    sub('Girar y voltear'),
    fila(
      boton(svg('girari'), () => { girarLienzo(-1); refrescar(); }, { titulo: 'Girar a la izquierda' }),
      boton(svg('girard'), () => { girarLienzo(1); refrescar(); }, { titulo: 'Girar a la derecha' }),
      boton(svg('voltear'), () => voltearLienzo(true), { titulo: 'Voltear horizontalmente' }),
      boton(svg('voltearv'), () => voltearLienzo(false), { titulo: 'Voltear verticalmente' }),
    ),
  ];
}
function panelObjetos3D() {
  // Se elige la figura y se crea arrastrando en el lienzo, como en Paint 3D.
  const elegir = id => {
    estado.objeto3d = id;
    if (enVista3D()) { agregarSolido(id); return; }
    terminarPendientes();
    estado.modo = null;
    seleccion = -1;
    pintarUI();
    cerrarEmergentes();
    refrescar();
  };
  return [
    sub('Garabato en 3D'),
    rejilla(GARABATOS, estado.objeto3d, id => { terminarPendientes(); estado.objeto3d = id; estado.modo = null; seleccion = -1; pintarUI(); cerrarEmergentes(); refrescar(); }, svg3d),
    sub('Objetos en 3D'),
    rejilla(SOLIDOS, estado.objeto3d, elegir, svg3d),
    sub('Modelos 3D'),
    rejilla(MODELOS, estado.objeto3d, elegir, svg3d),
    ayuda('Elige una figura y arrastra en el lienzo para crearla. Los garabatos se dibujan. El grosor del tubo es el del pincel.'),
  ];
}
function panelTransformar() {
  const o = doc.objetos[seleccion];
  const ajuste = (nombre, min, max, valor, poner) => deslizador(nombre, min, max, valor, v => { poner(v); redibujar(); }, () => guardarPaso());
  return [
    ajuste('Tamaño', 16, 1500, o.size, v => { o.size = v; }),
    ajuste('Girar X', -180, 180, o.rot[0], v => { o.rot[0] = v; }),
    ajuste('Girar Y', -180, 180, o.rot[1], v => { o.rot[1] = v; }),
    ajuste('Girar Z', -180, 180, o.rot[2], v => { o.rot[2] = v; }),
    ajuste('Profundidad', -500, 500, o.z, v => { o.z = v; }),
  ];
}
const voltearObjeto = eje => conSeleccion(o => { o.esp = [...(o.esp || [1, 1, 1])]; o.esp[eje] *= -1; });
const duplicarObjeto = () => {
  const o = doc.objetos[seleccion];
  if (o) agregarObjeto({ ...clonar(o), x: o.x + 40, y: o.y + 40 });
};
const conTexto = (icono, texto, fn) => boton(svg(icono) + tr(texto), fn);
const panelCopiar = () => [
  fila(conTexto('copiar', 'Copiar', copiar), conTexto('cortar', 'Cortar', cortar)),
  fila(conTexto('pegar', 'Pegar', pegar), conTexto('borrar', 'Eliminar', eliminar)),
  ...(flotante ? [] : [fila(conTexto('copiar', 'Duplicar', duplicarObjeto))]),
];
const panelVoltear = () => flotante
  ? [fila(conTexto('voltear', 'Horizontal', () => transformarSeleccion('voltearh')), conTexto('voltearv', 'Vertical', () => transformarSeleccion('voltearv'))), fila(conTexto('girard', 'Girar 90°', () => transformarSeleccion('girar')))]
  : [fila(conTexto('voltear', 'Horizontal', () => voltearObjeto(0)), conTexto('voltearv', 'Vertical', () => voltearObjeto(1))), fila(conTexto('cubo', 'Profundidad', () => voltearObjeto(2)))];

const mosaico = (dibujo, texto, fn, apagado = false) => {
  const b = boton(`${dibujo}<span>${tr(texto)}</span>`, fn);
  b.disabled = apagado;
  return b;
};
function panelSeleccion() {
  return [
    el('div', { className: 'mosaicos' },
      mosaico(svg('magica'), 'Selección<br>mágica', () => (flotante ? quitarFondo() : cambiarModo('magica'))),
      mosaico(svg3d('cubo'), 'Hacer 3D', hacer3D, !flotante || !r3d),
    ),
    sub('Seleccionar'),
    el('div', { className: 'mosaicos' },
      mosaico(svg('todo'), 'Seleccionar<br>todo', seleccionarTodo),
      mosaico(svg('recortar'), 'Recortar', recortarASeleccion),
    ),
  ];
}
const panelInfo = () => [ayuda('Arrastra para marcar un área rectangular o haz clic en un objeto 3D. Mueve la selección, cambia su tamaño con los cuadrados y gírala con el asa redonda. Enter la fija y Esc también.')];

/* ---------- Panel derecho ---------- */
// Cada sección: [id, icono (svg o muestra de color), título, contenido]
function secciones() {
  const icono = n => svg(n);
  const muestra = `<div class="muestra" style="background:${estado.color}"></div>`;
  const color = ['color', muestra, 'Color', panelColor];
  if (estado.modo === 'magica') return [['magica', icono('magica'), 'Selección mágica', panelMagico]];
  if (flotante || (estado.modo === 'seleccionar' && seleccion < 0)) {
    return [
      ['info', icono('info'), 'Ayuda', panelInfo],
      ['seleccion', icono('todo'), 'Seleccionar', panelSeleccion],
      ['copia', icono('copiar'), 'Copiar y cortar', panelCopiar],
      ['voltear', icono('voltear'), 'Girar y voltear', panelVoltear],
    ];
  }
  if (seleccion >= 0 && doc.objetos[seleccion]) {
    return [
      ...(estado.pestana === 'tresd' ? [['objetos', svg3d('cubo'), 'Formas 3D', panelObjetos3D]] : []),
      color,
      ['transformar', icono('transformar'), 'Tamaño y giro', panelTransformar],
      ['copia', icono('copiar'), 'Copiar y eliminar', panelCopiar],
      ['voltear', icono('voltear'), 'Voltear', panelVoltear],
    ];
  }
  switch (estado.pestana) {
    case 'pinceles': return [
      ['herramienta', svgPincel(estado.pincel), 'Pinceles', () => [rejilla(PINCELES, estado.pincel, id => { estado.pincel = id; estado.modo = null; refrescar(); }, svgPincel), ...panelTrazo()]],
      ['ajustes', icono('ajustes'), conCubo() ? 'Relleno' : 'Grosor y opacidad', panelTrazo],
      color,
    ];
    case 'formas': return [
      ['herramienta', icono('formas2d'), 'Formas', () => {
        const elegir = id => { terminarPendientes(); estado.forma = id; estado.modo = null; refrescar(); };
        return [
          sub('Línea y curva'), rejilla(Object.keys(CURVAS).map(k => [k, k]), estado.forma, elegir, svgForma),
          sub('Formas en 2D'), rejilla(Object.keys(FIGURAS).map(k => [k, k.replace(/_t|\d/, '')]), estado.forma, elegir, svgForma),
          ayuda('Arrastra en el lienzo. Con Shift la forma mantiene proporciones.'),
        ];
      }],
      ['ajustes', icono('ajustes'), 'Relleno y trazo', () => [
        fila(boton('Contorno', () => { estado.relleno = false; refrescar(); }, { activo: !estado.relleno }), boton('Relleno', () => { estado.relleno = true; refrescar(); }, { activo: estado.relleno })),
        ...panelTrazo(),
      ]],
      color,
    ];
    case 'tresd': return [['objetos', svg3d('cubo'), 'Formas 3D', panelObjetos3D], ['ajustes', icono('ajustes'), 'Grosor del garabato', panelTrazo], color];
    case 'texto': return [
      ['herramienta', icono(estado.texto3d ? 'texto3d' : 'texto'), 'Tipo de texto', () => [sub('Texto'), rejilla([['texto', 'Texto 2D'], ['texto3d', 'Texto 3D']], estado.texto3d ? 'texto3d' : 'texto', id => { confirmarTexto(); estado.texto3d = id === 'texto3d'; refrescar(); })]],
      ['ajustes', icono('ajustes'), 'Formato', panelTexto],
    ];
    case 'efectos': return [['efectos', icono('sol'), 'Efectos', panelEfectos]];
    default: return [['lienzo', icono('lienzo'), 'Lienzo', panelLienzo]];
  }
}

let abierto = null; // id del desplegable visible

function refrescar() {
  const lista = secciones();
  const barra = $('#lateral');
  barra.replaceChildren(...lista.map(([id, ic, titulo]) => {
    const b = boton(ic, e => { e.stopPropagation(); abierto = abierto === id ? null : id; refrescar(); }, { activo: abierto === id, titulo });
    b.dataset.id = id;
    return b;
  }));
  const fly = $('#flyout');
  const actual = lista.find(s => s[0] === abierto);
  fly.classList.toggle('hidden', !actual);
  if (actual) {
    const scroll = fly.scrollTop;
    fly.replaceChildren(...actual[3]());
    const tope = barra.getBoundingClientRect().top;
    fly.style.maxHeight = innerHeight - tope - 4 + 'px';
    const junto = barra.querySelector(`[data-id="${actual[0]}"]`).getBoundingClientRect().top - 32;
    fly.style.top = Math.max(tope, Math.min(junto, innerHeight - fly.offsetHeight - 4)) + 'px';
    fly.scrollTop = scroll;
  }
  document.querySelectorAll('#tabs button').forEach(t => t.classList.toggle('active', t.dataset.id === estado.pestana && !estado.modo));
  $('#btn-seleccionar').classList.toggle('active', estado.modo === 'seleccionar');
  $('#btn-recortar').classList.toggle('active', estado.modo === 'recortar');
  $('#btn-magica').classList.toggle('active', estado.modo === 'magica');
  ui.style.cursor = estado.modo === 'seleccionar' ? 'default' : estado.pestana === 'texto' && !estado.modo ? 'text' : 'crosshair';

  $('#btn-ayuda').classList.toggle('hidden', estado.pestana !== 'formas' || !!estado.modo);

  const acciones = $('#acciones');
  acciones.classList.toggle('hidden', !recorte);
  if (recorte) {
    acciones.replaceChildren(conTexto('check', 'Aplicar recorte', aplicarRecorte), conTexto('cerrar', 'Cancelar', cancelarRecorte));
  }
}

function cerrarEmergentes() {
  $('#historial').classList.add('hidden');
  // El panel de la selección mágica se queda: tiene los botones para avanzar.
  if (abierto && abierto !== 'magica') { abierto = null; refrescar(); }
}
function cambiarPestana(id) {
  terminarPendientes();
  abierto = null;
  estado.pestana = id;
  estado.modo = null;
  if (id === 'texto') cargarFuentes();
  if (id !== 'tresd') seleccion = -1;
  $('#historial').classList.add('hidden');
  pintarUI();
  refrescar();
}
function cambiarModo(modo) {
  if (enVista3D() && modo !== 'seleccionar') vista3D(false);
  const activar = estado.modo !== modo;
  terminarPendientes();
  cerrarEmergentes();
  estado.modo = activar ? modo : null;
  if (activar && modo === 'magica') { empezarMagia(); return; }
  if (activar && modo === 'recortar') empezarRecorte();
  else {
    seleccion = -1;
    if (estado.modo === 'seleccionar') abierto = 'seleccion';
    pintarUI();
    refrescar();
  }
}

/* ---------- Menú ---------- */
const MENU = [
  ['atras', 'Atrás'], null, ['nuevo', 'Nuevo'], ['carpeta', 'Abrir'], ['insertar', 'Insertar'], ['guardar', 'Guardar'], ['guardarcomo', 'Guardar como'], null,
  ['imprimir', 'Imprimir'], ['compartir', 'Compartir'], 'espacio', null, ['ajustes', 'Configuración'], ['ayuda', 'Aprendizaje'],
];
const grande = (texto, fn) => el('button', { textContent: tr(texto), onclick: fn });
const titulo2 = t => el('h2', { textContent: tr(t) });
let insertando = false;

const PAGINAS = {
  carpeta: () => [titulo2('Abrir'), grande('Examinar archivos', () => { insertando = false; $('#file').click(); })],
  insertar: () => [titulo2('Insertar'), ayuda('Añade una imagen sobre el dibujo actual.'), grande('Examinar archivos', () => { insertando = true; $('#file').click(); })],
  guardarcomo: () => [
    titulo2('Guardar como'),
    grande('Proyecto Open3DP (.o3dp)', async () => { if (await guardarProyecto(true)) cerrarMenu(); }),
    ...[['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP']].map(([t, n]) =>
      grande(`${tr('Imagen')} ${n} (.${t})`, async () => { if (await guardarProyecto(true, t)) cerrarMenu(); })),
  ],
  compartir: () => [titulo2('Compartir'), grande('Copiar imagen al portapapeles', () => { terminarPendientes(); seleccion = -1; copiar(); cerrarMenu(); })],
  ajustes: () => [titulo2('Configuración'), el('label', { className: 'idioma' }, tr('Idioma'), desplegable([['es', 'Español'], ['en', 'English']], idioma, v => cambiarIdioma(v, !sucio && !rutaProyecto))), casilla('Mostrar la bienvenida al iniciar', bienvenidaActivada(), activarBienvenida), casilla('Mostrar el reflejo bajo el lienzo', estado.reflejo, v => { estado.reflejo = v; $('#reflejo').style.visibility = v ? '' : 'hidden'; })],
  ayuda: () => [titulo2('Aprendizaje'), ...[
    ['Ctrl+Z / Ctrl+Y', 'Deshacer y rehacer'], ['Ctrl+C / X / V', 'Copiar, cortar y pegar'], ['Supr', 'Eliminar la selección'], ['Enter / Esc', 'Fijar o cancelar'],
    ['Ctrl+O / Ctrl+S', 'Abrir y guardar'], ['Rueda', 'Zoom hacia el puntero'], ['Botón derecho o central', 'Mover la vista (también Espacio + arrastrar)'], ['Ctrl+A', 'Seleccionar todo'], ['Shift', 'Proporciones en formas; girar objetos 3D'], ['Clic derecho', 'Girar un objeto 3D'],
  ].map(([k, t]) => el('p', {}, el('kbd', { textContent: tr(k) }), tr(t)))],
};

function abrirMenu(pagina = 'carpeta') {
  terminarPendientes();
  cerrarEmergentes();
  $('#menu').classList.remove('hidden');
  temaTitulo(true);
  mostrarPagina(pagina);
}
function temaTitulo(claro) {
  document.body.classList.toggle('en-menu', claro);
  nativo?.temaTitulo(claro);
}
const cerrarMenu = () => { $('#menu').classList.add('hidden'); temaTitulo(false); };
function mostrarPagina(id) {
  $('#menu-contenido').replaceChildren(...PAGINAS[id]());
  document.querySelectorAll('#menu-lista button').forEach(b => b.classList.toggle('active', b.dataset.id === id));
}
// Pregunta antes de perder cambios. Devuelve false si se cancela, o si no se llegó a guardar.
const avisoGuardar = $('#aviso-guardar');
avisoGuardar.addEventListener('keydown', e => e.stopPropagation()); // los atajos del dibujo no actúan aquí
async function puedeSeguir() {
  if (!sucio) return true;
  if (avisoGuardar.open) return false;
  $('#ag-texto').textContent = rutaProyecto
    ? tr('Algunos cambios realizados a {ruta} no se guardaron.').replace('{ruta}', () => rutaProyecto)
    : tr('Este dibujo todavía no se guardó.');
  avisoGuardar.returnValue = '';
  avisoGuardar.showModal();
  await new Promise(ok => avisoGuardar.addEventListener('close', ok, { once: true }));
  if (avisoGuardar.returnValue === 'guardar') return guardarProyecto();
  if (avisoGuardar.returnValue !== 'no') return false;
  sucio = false;
  return true;
}
async function pulsarMenu(id) {
  if (id === 'atras') cerrarMenu();
  else if (id === 'nuevo') {
    if (!await puedeSeguir()) return;
    nuevo(); cerrarMenu();
  } else if (id === 'guardar') { if (await guardarProyecto()) cerrarMenu(); }
  else if (id === 'imprimir') { cerrarMenu(); imprimir(); }
  else mostrarPagina(id);
}

/* ---------- Arranque ---------- */
document.querySelectorAll('[data-icono]').forEach(b => {
  b.innerHTML = svg(b.dataset.icono) + (b.textContent ? `<span>${b.textContent}</span>` : '');
});
$('#tabs').append(...PESTANAS.map(([id, ic, nombre]) => {
  const b = boton(`${svg(ic)}<span>${tr(nombre)}</span>`, () => cambiarPestana(id), { titulo: nombre });
  b.dataset.id = id;
  return b;
}));
$('#menu-lista').append(...MENU.map(m => {
  if (m === null) return el('hr');
  if (m === 'espacio') return el('div', { className: 'spacer' });
  const b = boton(`${svg(m[0])}<span>${tr(m[1])}</span>`, () => pulsarMenu(m[0]));
  b.dataset.id = m[0];
  return b;
}));

$('#btn-menu').onclick = () => abrirMenu();
$('#btn-pegar').onclick = pegar;
$('#btn-undo').onclick = deshacer;
$('#btn-redo').onclick = rehacer;
$('#btn-historial').onclick = () => { abierto = null; refrescar(); $('#historial').classList.toggle('hidden'); };
$('#btn-contraer').onclick = () => $('header').classList.toggle('compacta');
$('#hist-barra').oninput = e => irAPaso(+e.target.value);
$('#grabar').onchange = e => {
  grabando = e.target.checked;
  if (grabando) cuadros = [componer()];
  $('#grabar-estado').textContent = tr(grabando ? 'Activado' : 'Desactivado');
  $('#exportar-video').disabled = grabando || cuadros.length < 2;
};
$('#exportar-video').onclick = e => grabacionAVideo(e.currentTarget);

$('#btn-seleccionar').onclick = () => cambiarModo('seleccionar');
$('#btn-recortar').onclick = () => cambiarModo('recortar');
$('#btn-magica').onclick = () => cambiarModo('magica');
$('#btn-vista3d').onclick = () => { cerrarEmergentes(); vista3D(!enVista3D()); };
$('#btn-ayuda').onclick = e => alert(e.currentTarget.title);
$('#btn-mas').onclick = () => (enVista3D() ? vista3D(true) : ajustarZoom());
$('#btn-mas').title = tr('Ajustar a la ventana');
const cambiarZoom = f => (enVista3D() ? zoomCamara(f(camara.zoom)) : aplicarZoom(f(zoom * escalaPantalla()) / escalaPantalla()));
$('#zoom').oninput = e => cambiarZoom(() => 10 ** (e.target.value / 100));
$('#zoom-in').onclick = () => cambiarZoom(z => z * 1.2);
$('#zoom-out').onclick = () => cambiarZoom(z => z / 1.2);

$('#file').onchange = async e => {
  const [f] = e.target.files;
  e.target.value = '';
  if (!f) return;
  cerrarMenu();
  if (insertando && !f.name.toLowerCase().endsWith('.o3dp')) {
    try { pegarImagen(await imagenDeArchivo(f)); } catch { alert(tr('No se pudo abrir el archivo.')); }
  } else if (await puedeSeguir()) {
    abrir(f);
  }
};

// Arrastrar archivos desde Windows o el navegador: las imágenes caen donde se sueltan.
const traeArchivos = e => e.dataTransfer?.types.includes('Files');
const marcarSoltar = ver => document.body.classList.toggle('soltando', ver);
addEventListener('dragover', e => {
  if (!traeArchivos(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  marcarSoltar(true);
});
addEventListener('dragleave', e => { if (!e.relatedTarget) marcarSoltar(false); });
addEventListener('drop', async e => {
  marcarSoltar(false);
  if (!traeArchivos(e)) return;
  e.preventDefault();
  const archivos = [...e.dataTransfer.files];
  const proyecto = archivos.find(f => f.name.toLowerCase().endsWith('.o3dp'));
  // Sobre la bienvenida se abre; sobre el dibujo se inserta.
  const abrirlo = proyecto ?? (bienvenidaAbierta() ? archivos[0] : null);
  if (!archivos.length) return;
  const centro = puntoDePegado(e.target.closest?.('#viewport') ? e : null);
  cerrarBienvenida();
  cerrarMenu();
  if (abrirlo) {
    if (await puedeSeguir()) abrir(abrirlo);
    return;
  }
  let fallo = false;
  for (const [i, f] of archivos.entries()) {
    try { pegarImagen(await imagenDeArchivo(f), { x: centro.x + 24 * i, y: centro.y + 24 * i }); } catch { fallo = true; }
  }
  if (fallo) alert(tr('No se pudo abrir el archivo.'));
});

ui.addEventListener('pointerdown', bajar);
ui.addEventListener('pointermove', mover);
ui.addEventListener('pointerup', subir);
ui.addEventListener('pointercancel', subir);
ui.addEventListener('contextmenu', e => e.preventDefault());

// Rueda: zoom hacia el puntero.
$('#viewport').addEventListener('wheel', e => {
  e.preventDefault();
  const k = Math.pow(1.0015, -e.deltaY);
  if (enVista3D()) zoomCamara(camara.zoom * k);
  else aplicarZoom(zoom * k, { x: e.clientX, y: e.clientY });
}, { passive: false });

// Mover la vista: botón derecho o central, o Espacio + arrastrar.
let espacio = false;
function sobreObjeto(e) {
  if (!(estado.pestana === 'tresd' || estado.pestana === 'texto' || estado.modo === 'seleccionar')) return false;
  return objetoEn(punto(e)) >= 0;
}
$('#viewport').addEventListener('pointerdown', e => {
  if (enVista3D()) return; // la Vista 3D maneja su propio ratón
  const conDerecho = e.button === 2 && !sobreObjeto(e); // sobre un objeto 3D, el derecho lo gira
  if (!(e.button === 1 || conDerecho || (e.button === 0 && espacio))) return;
  e.preventDefault();
  e.stopPropagation();
  cerrarEmergentes();
  const v = $('#viewport');
  let ultimo = { x: e.clientX, y: e.clientY };
  v.classList.add('moviendo');
  const mueve = ev => {
    mover_vista(ev.clientX - ultimo.x, ev.clientY - ultimo.y);
    ultimo = { x: ev.clientX, y: ev.clientY };
  };
  const suelta = () => {
    v.classList.remove('moviendo');
    removeEventListener('pointermove', mueve);
    removeEventListener('pointerup', suelta);
    removeEventListener('pointercancel', suelta);
  };
  addEventListener('pointermove', mueve);
  addEventListener('pointerup', suelta);
  addEventListener('pointercancel', suelta);
}, true);
$('#viewport').addEventListener('contextmenu', e => e.preventDefault());
const soltarEspacio = () => { espacio = false; $('#viewport').classList.remove('agarrar'); };
addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.target === textInput || e.target.matches?.('input, select')) return;
  e.preventDefault();
  espacio = true;
  $('#viewport').classList.add('agarrar');
});
addEventListener('keyup', e => { if (e.code === 'Space') soltarEspacio(); });
addEventListener('blur', soltarEspacio);

document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.target === textInput) {
    if (e.key === 'Escape') { textInput.value = ''; confirmarTexto(); }
    return;
  }
  if (!$('#menu').classList.contains('hidden')) { if (k === 'escape') cerrarMenu(); return; }
  if (e.target.matches('input[type=number]')) return;
  const ctrl = e.ctrlKey || e.metaKey;
  const atajos = ctrl ? {
    z: () => (e.shiftKey ? rehacer() : deshacer()), y: rehacer, c: copiar, x: cortar, v: pegar,
    a: seleccionarTodo, s: () => guardarProyecto(e.shiftKey), o: () => { insertando = false; $('#file').click(); },
  } : {
    delete: eliminar,
    enter: () => {
      if (magia) { if (magia.paso === 'marco') magiaSiguiente(); else magiaListo(); }
      else if (recorte) aplicarRecorte();
      else { soltarSeleccion(); refrescar(); }
    },
    escape: () => {
      if (magia) cancelarMagia();
      else if (recorte) cancelarRecorte();
      else { soltarSeleccion(); seleccion = -1; cerrarEmergentes(); pintarUI(); refrescar(); }
    },
  };
  if (atajos[k]) { e.preventDefault(); atajos[k](); }
});
textInput.addEventListener('paste', e => e.stopPropagation());

addEventListener('resize', () => { if (abierto) refrescar(); });
addEventListener('beforeunload', e => { if (sucio) e.preventDefault(); });
nativo?.alCerrar(async () => { if (await puedeSeguir()) window.close(); });

ajustarLienzo();
ajustarZoom();
botonesHistorial();
refrescar();
