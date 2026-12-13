// Renderizador WebGL mínimo: vista frontal en píxeles del lienzo o con una matriz de cámara.
'use strict';

window.R3D = (() => {
  const TAU = Math.PI * 2;

  // Cada malla es una lista de triángulos [x,y,z, nx,ny,nz] con tamaño aproximado de 1.
  function superficie(nu, nv, fn) {
    const out = [];
    const p = (i, j) => fn(i / nu, j / nv);
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) {
          out.push(...p(a, b));
        }
      }
    }
    return out;
  }

  function caras(lista) {
    const out = [];
    for (const v of lista) {
      const [a, b, c] = v;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n) || 1;
      n = n.map(x => x / l);
      // Orienta la normal hacia afuera (las figuras son convexas y centradas).
      if (n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) < 0) n = n.map(x => -x);
      for (let i = 1; i < v.length - 1; i++) {
        for (const q of [v[0], v[i], v[i + 1]]) out.push(...q, ...n);
      }
    }
    return out;
  }

  const h = 0.5;
  const mallas = {
    cubo: () => {
      const q = [];
      for (let eje = 0; eje < 3; eje++) {
        for (const s of [-h, h]) {
          q.push([[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => {
            const v = [a, b];
            v.splice(eje, 0, s);
            return v;
          }));
        }
      }
      return caras(q);
    },
    piramide: () => {
      const base = [[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]];
      const punta = [0, h, 0];
      return caras([base, ...base.map((p, i) => [p, base[(i + 1) % 4], punta])]);
    },
    esfera: () => superficie(40, 24, (u, v) => {
      const t = u * TAU, f = (v - 0.5) * Math.PI;
      const n = [Math.cos(f) * Math.cos(t), Math.sin(f), Math.cos(f) * Math.sin(t)];
      return [n[0] * h, n[1] * h, n[2] * h, ...n];
    }),
    toroide: () => superficie(48, 20, (u, v) => {
      const t = u * TAU, f = v * TAU, R = 0.36, r = 0.14;
      const n = [Math.cos(f) * Math.cos(t), Math.cos(f) * Math.sin(t), Math.sin(f)];
      return [(R + r * Math.cos(f)) * Math.cos(t), (R + r * Math.cos(f)) * Math.sin(t), r * Math.sin(f), ...n];
    }),
    cilindro: () => {
      const lado = superficie(40, 1, (u, v) => {
        const c = Math.cos(u * TAU), s = Math.sin(u * TAU);
        return [c * h, v - h, s * h, c, 0, s];
      });
      for (const y of [-h, h]) {
        lado.push(...superficie(40, 1, (u, v) => [Math.cos(u * TAU) * h * v, y, Math.sin(u * TAU) * h * v, 0, y * 2, 0]));
      }
      return lado;
    },
    cono: () => {
      const k = Math.hypot(1, h);
      const lado = superficie(40, 1, (u, v) => {
        const c = Math.cos(u * TAU), s = Math.sin(u * TAU);
        return [c * h * (1 - v), v - h, s * h * (1 - v), c / k, h / k, s / k];
      });
      lado.push(...superficie(40, 1, (u, v) => [Math.cos(u * TAU) * h * v, -h, Math.sin(u * TAU) * h * v, 0, -1, 0]));
      return lado;
    },
  };

  // Sólidos adicionales
  const lathe = (perfil, n = 40) => superficie(n, perfil.length - 1, (u, v) => {
    const i = Math.round(v * (perfil.length - 1));
    const [r, y, nr, ny] = perfil[i];
    const c = Math.cos(u * TAU), s = Math.sin(u * TAU);
    return [r * c, y, r * s, nr * c, ny, nr * s];
  });
  const arco = (a0, a1, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(a0 + (a1 - a0) * i / n));

  mallas.semiesfera = () => [
    ...lathe(arco(0, Math.PI / 2, 14, a => [h * Math.cos(a), h * Math.sin(a) - 0.25, Math.cos(a), Math.sin(a)])),
    ...lathe([[0, -0.25, 0, -1], [h, -0.25, 0, -1]]),
  ];
  mallas.tubo = () => [
    ...lathe([[h, -h, 1, 0], [h, h, 1, 0]]),
    ...lathe([[0.3, -h, -1, 0], [0.3, h, -1, 0]]),
    ...lathe([[0.3, h, 0, 1], [h, h, 0, 1]]),
    ...lathe([[0.3, -h, 0, -1], [h, -h, 0, -1]]),
  ];
  mallas.capsula = () => lathe([
    ...arco(-Math.PI / 2, 0, 10, a => [0.25 * Math.cos(a), 0.25 * Math.sin(a) - 0.25, Math.cos(a), Math.sin(a)]),
    ...arco(0, Math.PI / 2, 10, a => [0.25 * Math.cos(a), 0.25 * Math.sin(a) + 0.25, Math.cos(a), Math.sin(a)]),
  ]);
  mallas.curva = () => {
    const pts = arco(0, Math.PI / 2, 24, a => [0.6 * Math.cos(a) - 0.3, 0.6 * Math.sin(a) - 0.3]);
    return barrido(pts, 0.17, false);
  };

  // Barre un círculo a lo largo de una línea en el plano XY.
  function barrido(pts, radio, puntas = true) {
    const n = pts.length;
    const tang = i => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
    const out = superficie(n - 1, 16, (u, v) => {
      const i = Math.round(u * (n - 1)), [tx, ty] = tang(i);
      const c = Math.cos(v * TAU), s = Math.sin(v * TAU);
      const nor = [-ty * c, tx * c, s];
      return [pts[i][0] + nor[0] * radio, pts[i][1] + nor[1] * radio, nor[2] * radio, ...nor];
    });
    // Extremos redondeados (o tapas planas).
    for (const [i, sentido] of [[0, -1], [n - 1, 1]]) {
      const [tx, ty] = tang(i);
      out.push(...superficie(16, 6, (u, v) => {
        const c = Math.cos(u * TAU), s = Math.sin(u * TAU), f = v * Math.PI / 2;
        const k = puntas ? Math.cos(f) : 1 - v, e = puntas ? Math.sin(f) : 0;
        const nor = puntas ? [-ty * c * k + tx * sentido * e, tx * c * k + ty * sentido * e, s * k] : [tx * sentido, ty * sentido, 0];
        return [
          pts[i][0] + (-ty * c * k + tx * sentido * e) * radio,
          pts[i][1] + (tx * c * k + ty * sentido * e) * radio,
          s * k * radio, ...nor,
        ];
      }));
    }
    return out;
  }

  // Triangulación por recorte de orejas.
  function triangular(pts) {
    let area = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; });
    const idx = pts.map((_, i) => i);
    if (area < 0) idx.reverse();
    const cruz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const tri = [];
    let intentos = 0;
    for (let i = 0; idx.length > 3 && intentos < idx.length; ) {
      const n = idx.length;
      const [ia, ib, ic] = [idx[(i + n - 1) % n], idx[i % n], idx[(i + 1) % n]];
      const [a, b, c] = [pts[ia], pts[ib], pts[ic]];
      const oreja = cruz(a, b, c) > 0 && !idx.some(j => j !== ia && j !== ib && j !== ic
        && cruz(a, b, pts[j]) >= 0 && cruz(b, c, pts[j]) >= 0 && cruz(c, a, pts[j]) >= 0);
      if (oreja) { tri.push([a, b, c]); idx.splice(i % n, 1); intentos = 0; }
      else { i = (i + 1) % n; intentos++; }
    }
    if (idx.length === 3) tri.push(idx.map(j => pts[j]));
    return tri;
  }

  function triangulo(out, a, b, c, centroZ = 0) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    const haciaFuera = n[2] * ((a[2] + b[2] + c[2]) / 3 - centroZ) >= 0 ? 1 : -1;
    n = n.map(v => v / l * haciaFuera);
    out.push(...a, ...n, ...b, ...n, ...c, ...n);
  }

  // Garabato: tubo, forma suave (inflada) o forma afilada (extruida).
  function mallaGarabato(pts, tipo, radio) {
    if (tipo === 'dtubo') return barrido(pts, radio);
    const out = [];
    let area = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; });
    if (Math.abs(area) < 0.005) return null;
    const borde = area < 0 ? [...pts].reverse() : pts;
    const paredes = (p0, z0, p1, z1) => {
      p0.forEach((a, i) => {
        const j = (i + 1) % p0.length;
        const q = [[...a, z0], [...p0[j], z0], [...p1[j], z1], [...p1[i], z1]];
        const dx = p0[j][0] - a[0], dy = p0[j][1] - a[1], l = Math.hypot(dx, dy) || 1;
        const pend = Math.hypot(p1[i][0] - a[0], p1[i][1] - a[1]);
        const alto = z1 - z0;
        const k = Math.hypot(pend, alto) || 1;
        const n = [dy / l * Math.abs(alto) / k, -dx / l * Math.abs(alto) / k, (z0 + z1 >= 0 ? 1 : -1) * pend / k];
        for (const t of [0, 1, 2, 0, 2, 3]) out.push(...q[t], ...n);
      });
    };
    const tapa = (p, z) => {
      for (const [a, b, c] of triangular(p)) triangulo(out, [...a, z], [...b, z], [...c, z]);
    };
    if (tipo === 'dafilado') {
      paredes(borde, -0.12, borde, 0.12);
      tapa(borde, 0.12);
      tapa(borde, -0.12);
    } else {
      const cx = borde.reduce((s, p) => s + p[0], 0) / borde.length;
      const cy = borde.reduce((s, p) => s + p[1], 0) / borde.length;
      const anillo = k => borde.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
      const pasos = 7, grosor = 0.18;
      for (let i = 0; i < pasos; i++) {
        const a0 = i / pasos * Math.PI / 2, a1 = (i + 1) / pasos * Math.PI / 2;
        const r0 = anillo(0.55 + 0.45 * Math.cos(a0)), r1 = anillo(0.55 + 0.45 * Math.cos(a1));
        for (const s of [1, -1]) paredes(r0, s * grosor * Math.sin(a0), r1, s * grosor * Math.sin(a1));
      }
      tapa(anillo(0.55), grosor);
      tapa(anillo(0.55), -grosor);
    }
    return out;
  }

  // Texto 3D: convierte los píxeles opacos en bloques, uniendo los de cada fila.
  function mallaDePixeles({ width: w, height: alto, data }, paso = 2) {
    const out = [];
    const k = 1 / Math.max(w, alto);
    const cubo = mallas.cubo();
    for (let y = 0; y < alto; y += paso) {
      let ini = -1;
      for (let x = 0; x <= w; x += paso) {
        const lleno = x < w && data[(y * w + x) * 4 + 3] > 110;
        if (lleno && ini < 0) ini = x;
        if (!lleno && ini >= 0) {
          const sx = (x - ini) * k, sy = paso * k;
          const cx = (ini + x) / 2 * k - w * k / 2, cy = alto * k / 2 - (y + paso / 2) * k;
          for (let i = 0; i < cubo.length; i += 6) {
            out.push(cubo[i] * sx + cx, cubo[i + 1] * sy + cy, cubo[i + 2] * 0.09, cubo[i + 3], cubo[i + 4], cubo[i + 5]);
          }
          ini = -1;
        }
      }
    }
    return out.length ? out : null;
  }

  // Modelos sencillos armados con sólidos: [sólido, escala, posición, giro Z].
  function armar(partes) {
    const out = [];
    for (const [tipo, s, t, giro = 0] of partes) {
      const c = Math.cos(giro * Math.PI / 180), sn = Math.sin(giro * Math.PI / 180);
      const m = mallas[tipo]();
      for (let i = 0; i < m.length; i += 6) {
        const x = m[i] * s[0], y = m[i + 1] * s[1], z = m[i + 2] * s[2];
        let nx = m[i + 3] / s[0], ny = m[i + 4] / s[1];
        const nz = m[i + 5] / s[2];
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l;
        out.push(x * c - y * sn + t[0], x * sn + y * c + t[1], z + t[2], nx * c - ny * sn, nx * sn + ny * c, nz / l);
      }
    }
    return out;
  }
  const par = (tipo, s, t, giro = 0) => [[tipo, s, t, giro], [tipo, s, [-t[0], t[1], t[2]], -giro]];
  const busto = [
    ['esfera', [0.42, 0.46, 0.4], [0, 0.18, 0]],
    ['semiesfera', [0.72, 0.6, 0.45], [0, -0.3, 0]],
    ['cilindro', [0.14, 0.14, 0.14], [0, -0.07, 0]],
  ];
  mallas.hombre = () => armar([...busto, ['semiesfera', [0.46, 0.42, 0.44], [0, 0.37, -0.02]]]);
  mallas.mujer = () => armar([...busto, ['semiesfera', [0.56, 0.5, 0.52], [0, 0.34, -0.04]],
    ...par('capsula', [0.26, 0.42, 0.3], [0.22, 0.14, -0.06])]);
  mallas.perro = () => armar([
    ['esfera', [0.64, 0.6, 0.55], [0, 0, 0]], ['esfera', [0.32, 0.24, 0.3], [0, -0.13, 0.25]],
    ['esfera', [0.1, 0.08, 0.08], [0, -0.07, 0.42]],
    ...par('capsula', [0.3, 0.5, 0.2], [0.34, 0.02, 0], 20), ...par('esfera', [0.08, 0.08, 0.08], [0.13, 0.08, 0.26]),
  ]);
  mallas.gato = () => armar([
    ['esfera', [0.68, 0.58, 0.52], [0, -0.06, 0]], ['esfera', [0.09, 0.06, 0.06], [0, -0.1, 0.27]],
    ...par('cono', [0.26, 0.34, 0.16], [0.21, 0.27, 0], -22), ...par('esfera', [0.08, 0.1, 0.07], [0.14, 0.02, 0.24]),
  ]);
  mallas.pez = () => armar([
    ['esfera', [0.68, 0.45, 0.28], [-0.1, 0, 0]], ['cono', [0.36, 0.3, 0.08], [0.31, 0, 0], 90],
    ['cono', [0.22, 0.2, 0.06], [-0.08, 0.24, 0]], ['esfera', [0.07, 0.07, 0.07], [-0.3, 0.06, 0.12]],
  ]);

  mallas.placa = () => mallas.cubo().map((v, i) => (i % 6 === 2 ? v * 0.04 : v));

  mallas.plano = () => [[-h, -h], [h, -h], [h, h], [-h, -h], [h, h], [-h, h]].flatMap(([x, y]) => [x, y, 0, 0, 0, 1]);

  const hechas = {};
  const vertices = o => (o.malla ? extras[o.malla] : (hechas[o.tipo] ??= mallas[o.tipo]()));

  // Imágenes usadas como textura.
  const texturas = {};
  function registrarTextura(canvas, id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
    texturas[id] = canvas;
    return id;
  }

  // Mallas creadas por el usuario (garabatos y texto).
  const extras = {};
  function registrar(vertices, id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
    extras[id] = vertices.map(v => Math.round(v * 1e4) / 1e4);
    return id;
  }

  const VS = `
    attribute vec3 pos; attribute vec3 nor;
    uniform mat3 rot; uniform vec3 esp; uniform vec3 centro; uniform float escala; uniform float alto; uniform vec2 dim; uniform mat4 matriz;
    varying vec3 n; varying vec2 uv;
    void main() {
      uv = vec2(pos.x + 0.5, 0.5 - pos.y);
      vec3 p = rot * (pos * vec3(dim, 1.0) * esp) * escala;
      n = rot * (nor / esp);
      gl_Position = matriz * vec4(centro.x + p.x, alto - centro.y + p.y, centro.z + p.z, 1.0);
    }`;
  const FS = `
    precision mediump float;
    uniform vec3 color; uniform vec3 luz; uniform float plano;
    uniform sampler2D tex; uniform float conTex; uniform float sinLuz;
    varying vec3 n; varying vec2 uv;
    void main() {
      vec3 nn = normalize(n);
      float d = max(dot(nn, normalize(luz)), 0.0);
      float brillo = pow(max(dot(reflect(-normalize(luz), nn), vec3(0.0, 0.0, 1.0)), 0.0), 24.0);
      vec3 base = color;
      if (conTex > 0.5 && plano < 0.5) {
        vec4 t = texture2D(tex, uv);
        if (t.a < 0.3) discard;
        gl_FragColor = vec4(t.rgb * mix(0.55 + 0.5 * d, 1.0, sinLuz), 1.0);
        return;
      }
      vec3 c = base * (0.62 + 0.52 * d) + vec3(0.12 * brillo);
      gl_FragColor = vec4(mix(c, color, max(plano, sinLuz)), 1.0);
    }`;

  // Rotación Rz * Ry * Rx en orden por columnas.
  function rotacion([x, y, z]) {
    const r = Math.PI / 180;
    const [a, b, c] = [x * r, y * r, z * r];
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [
      cc * cb, sc * cb, -sb,
      cc * sb * sa - sc * ca, sc * sb * sa + cc * ca, cb * sa,
      cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca,
    ];
  }

  const hexRGB = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

  function crear(canvas) {
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const loc = {};
    for (const n of ['dim', 'conTex', 'sinLuz', 'rot', 'esp', 'centro', 'escala', 'alto', 'matriz', 'color', 'luz', 'plano']) loc[n] = gl.getUniformLocation(prog, n);
    const aPos = gl.getAttribLocation(prog, 'pos');
    const aNor = gl.getAttribLocation(prog, 'nor');
    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aNor);
    const buffers = {};

    function buffer(clave, propia) {
      const tipo = clave;
      if (!buffers[tipo]) {
        const data = new Float32Array(propia ? extras[clave] : mallas[clave]());
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        buffers[tipo] = { b, n: data.length / 6 };
      }
      return buffers[tipo];
    }

    const cargadas = {};
    function textura(id) {
      if (!cargadas[id]) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texturas[id]);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        cargadas[id] = t;
      }
      return cargadas[id];
    }

    // opciones: { alto, ancho, matriz, ids }. Sin matriz se ve de frente.
    function dibujar(objetos, luz, { alto, ancho, matriz, ids = false }) {
      const m = matriz || [2 / ancho, 0, 0, 0, 0, 2 / alto, 0, 0, 0, 0, -1 / 20000, 0, -1, -1, 0, 1];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(loc.alto, alto);
      gl.uniformMatrix4fv(loc.matriz, false, m);
      gl.uniform3fv(loc.luz, luz);
      gl.uniform1f(loc.plano, ids ? 1 : 0);
      objetos.forEach((o, i) => {
        const { b, n } = o.malla ? buffer(o.malla, true) : buffer(o.tipo, false);
        const conTex = !!texturas[o.textura];
        if (conTex) gl.bindTexture(gl.TEXTURE_2D, textura(o.textura));
        gl.uniform1f(loc.conTex, conTex ? 1 : 0);
        gl.uniform1f(loc.sinLuz, o.sinLuz && !ids ? 1 : 0);
        gl.uniform2fv(loc.dim, o.dim || [1, 1]);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(aNor, 3, gl.FLOAT, false, 24, 12);
        gl.uniformMatrix3fv(loc.rot, false, rotacion(o.rot));
        gl.uniform3f(loc.centro, o.x, o.y, o.z);
        gl.uniform1f(loc.escala, o.size);
        gl.uniform3fv(loc.esp, o.esp || [1, 1, 1]);
        gl.uniform3fv(loc.color, ids ? [(i + 1) / 255, 0, 0] : hexRGB(o.color));
        gl.drawArrays(gl.TRIANGLES, 0, n);
      });
    }

    // Devuelve el índice del objeto bajo el punto (en píxeles del canvas), o -1.
    function elegir(objetos, luz, x, y, opciones) {
      dibujar(objetos, luz, { ...opciones, ids: true });
      const px = new Uint8Array(4);
      gl.readPixels(Math.floor(x), canvas.height - 1 - Math.floor(y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      dibujar(objetos, luz, opciones);
      return px[3] > 200 ? px[0] - 1 : -1;
    }

    // Copia con solo la forma de un objeto, para resaltarlo.
    function silueta(objetos, luz, i, opciones) {
      dibujar([objetos[i]], luz, { ...opciones, ids: true });
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      return c;
    }

    const actualizar = id => { if (cargadas[id]) { gl.deleteTexture(cargadas[id]); delete cargadas[id]; } };

    return { dibujar, elegir, silueta, actualizar };
  }

  return { crear, vertices, rotacion, registrarTextura, textura: id => texturas[id], registrar, mallaGarabato, mallaDePixeles, extra: id => extras[id] };
})();
