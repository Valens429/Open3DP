// Recorte automático de un objeto: modelos de color + corte de grafo (método GrabCut),
// y relleno del hueco que deja. No usa el DOM: trabaja sobre arreglos de píxeles.
'use strict';

window.Segmentar = (() => {
  // Marcas del usuario y del marco.
  const LIBRE = 0, FONDO = 1, OBJETO = 2;
  const DX = [1, -1, 0, 0, 1, -1, 1, -1];
  const DY = [0, 0, 1, -1, 1, -1, -1, 1]; // la dirección opuesta de d es d ^ 1

  /* ---------- Modelos de color ---------- */
  function agrupar(rgb, indices, k = 5) {
    const n = indices.length;
    const paso = Math.max(1, Math.floor(n / 4000));
    const muestra = [];
    for (let i = 0; i < n; i += paso) muestra.push(indices[i]);
    // Centros iniciales repartidos por luminosidad.
    muestra.sort((a, b) => (rgb[a * 3] + rgb[a * 3 + 1] + rgb[a * 3 + 2]) - (rgb[b * 3] + rgb[b * 3 + 1] + rgb[b * 3 + 2]));
    let centros = Array.from({ length: k }, (_, c) => {
      const i = muestra[Math.floor((c + 0.5) / k * muestra.length)];
      return [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    });
    let grupos = [];
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      grupos = centros.map(() => ({ n: 0, s: [0, 0, 0], q: 0 }));
      for (const i of muestra) {
        const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
        let mejor = 0, dm = Infinity;
        for (let c = 0; c < centros.length; c++) {
          const d = (r - centros[c][0]) ** 2 + (g - centros[c][1]) ** 2 + (b - centros[c][2]) ** 2;
          if (d < dm) { dm = d; mejor = c; }
        }
        const gr = grupos[mejor];
        gr.n++; gr.s[0] += r; gr.s[1] += g; gr.s[2] += b; gr.q += r * r + g * g + b * b;
      }
      centros = grupos.map((gr, c) => (gr.n ? gr.s.map(v => v / gr.n) : centros[c]));
    }
    return grupos.map((gr, c) => {
      if (!gr.n) return null;
      const m = centros[c];
      const varianza = Math.max(40, (gr.q / gr.n - (m[0] ** 2 + m[1] ** 2 + m[2] ** 2)) / 3);
      return { m, inv: 0.5 / varianza, base: -Math.log(gr.n / muestra.length) + 1.5 * Math.log(varianza) };
    }).filter(Boolean);
  }
  // Coste (−log de la probabilidad) de un color dentro de un modelo.
  function coste(modelo, r, g, b) {
    let menor = Infinity;
    for (const c of modelo) {
      const d = c.base + c.inv * ((r - c.m[0]) ** 2 + (g - c.m[1]) ** 2 + (b - c.m[2]) ** 2);
      if (d < menor) menor = d;
    }
    return menor;
  }

  /* ---------- Flujo máximo (Boykov–Kolmogorov) ---------- */
  function cortar(w, h, cap, tr) {
    const n = w * h;
    const arbol = new Uint8Array(n); // 0 libre, 1 origen, 2 destino
    const padre = new Int8Array(n).fill(-1); // dirección hacia el padre; 8 = terminal
    const enCola = new Uint8Array(n);
    const cola = [];
    let cabeza = 0;
    const activar = i => { if (!enCola[i]) { enCola[i] = 1; cola.push(i); } };
    const vecino = (i, d) => {
      const x = i % w + DX[d], y = (i / w | 0) + DY[d];
      return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
    };
    for (let i = 0; i < n; i++) {
      if (tr[i]) { arbol[i] = tr[i] > 0 ? 1 : 2; padre[i] = 8; activar(i); }
    }
    const huerfanos = [];
    const llegaATerminal = i => {
      for (let pasos = 0; pasos <= n; pasos++) {
        if (padre[i] === 8) return true;
        if (padre[i] < 0) return false;
        i = vecino(i, padre[i]);
      }
      return false;
    };
    function aumentar(s, t, d) {
      let flujo = cap[d][s], x;
      for (x = s; padre[x] !== 8; ) {
        const p = vecino(x, padre[x]);
        flujo = Math.min(flujo, cap[padre[x] ^ 1][p]);
        x = p;
      }
      flujo = Math.min(flujo, tr[x]);
      for (x = t; padre[x] !== 8; ) {
        flujo = Math.min(flujo, cap[padre[x]][x]);
        x = vecino(x, padre[x]);
      }
      flujo = Math.min(flujo, -tr[x]);
      cap[d][s] -= flujo;
      cap[d ^ 1][t] += flujo;
      for (x = s; padre[x] !== 8; ) {
        const q = padre[x], p = vecino(x, q);
        cap[q ^ 1][p] -= flujo;
        cap[q][x] += flujo;
        if (cap[q ^ 1][p] <= 0) { padre[x] = -1; huerfanos.push(x); }
        x = p;
      }
      tr[x] -= flujo;
      if (tr[x] <= 0) { tr[x] = 0; padre[x] = -1; huerfanos.push(x); }
      for (x = t; padre[x] !== 8; ) {
        const q = padre[x], p = vecino(x, q);
        cap[q][x] -= flujo;
        cap[q ^ 1][p] += flujo;
        if (cap[q][x] <= 0) { padre[x] = -1; huerfanos.push(x); }
        x = p;
      }
      tr[x] += flujo;
      if (tr[x] >= 0) { tr[x] = 0; padre[x] = -1; huerfanos.push(x); }
    }
    function adoptar() {
      while (huerfanos.length) {
        const x = huerfanos.pop(), lado = arbol[x];
        if (!lado) continue;
        let hallado = false;
        for (let d = 0; d < 8 && !hallado; d++) {
          const q = vecino(x, d);
          if (q < 0 || arbol[q] !== lado) continue;
          if ((lado === 1 ? cap[d ^ 1][q] : cap[d][x]) > 0 && llegaATerminal(q)) { padre[x] = d; hallado = true; }
        }
        if (hallado) continue;
        for (let d = 0; d < 8; d++) {
          const q = vecino(x, d);
          if (q < 0 || arbol[q] !== lado) continue;
          if ((lado === 1 ? cap[d ^ 1][q] : cap[d][x]) > 0) activar(q);
          if (padre[q] === (d ^ 1)) { padre[q] = -1; huerfanos.push(q); }
        }
        arbol[x] = 0;
      }
    }
    while (cabeza < cola.length) {
      const p = cola[cabeza++];
      enCola[p] = 0;
      for (let d = 0; d < 8 && arbol[p]; d++) {
        const q = vecino(p, d);
        if (q < 0) continue;
        const resto = arbol[p] === 1 ? cap[d][p] : cap[d ^ 1][q];
        if (resto <= 0) continue;
        if (!arbol[q]) { arbol[q] = arbol[p]; padre[q] = d ^ 1; activar(q); }
        else if (arbol[q] !== arbol[p]) {
          if (arbol[p] === 1) aumentar(p, q, d);
          else aumentar(q, p, d ^ 1);
          adoptar();
          d = -1; // volver a mirar todos los vecinos
        }
      }
      if (cabeza > 65536) { cola.splice(0, cabeza); cabeza = 0; }
    }
    return arbol;
  }

  /* ---------- Segmentación ---------- */
  // rgba: píxeles de la zona; marcas: LIBRE, FONDO u OBJETO por píxel.
  // Devuelve { mascara (1 = objeto), fondo, objeto (modelos de color) }.
  function segmentar(rgba, w, h, marcas) {
    const n = w * h;
    const rgb = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = rgba[i * 4 + c];
    const mascara = new Uint8Array(n);

    // Arranque: es objeto lo que no se parece al borde del marco.
    const borde = [];
    for (let i = 0; i < n; i++) if (marcas[i] === FONDO) borde.push(i);
    if (!borde.length) return { mascara, fondo: null, objeto: null };
    let fondo = agrupar(rgb, borde, 8);
    for (let i = 0; i < n; i++) {
      if (marcas[i] === FONDO) continue;
      const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
      const d = Math.min(...fondo.map(c => (r - c.m[0]) ** 2 + (g - c.m[1]) ** 2 + (b - c.m[2]) ** 2));
      mascara[i] = marcas[i] === OBJETO || d > 900 ? 1 : 0;
    }
    if (!mascara.includes(1)) return { mascara, fondo, objeto: null };

    // Suavidad: cortar cuesta poco donde el color cambia de golpe.
    let suma = 0, pares = 0;
    const dif = (i, j) => (rgb[i * 3] - rgb[j * 3]) ** 2 + (rgb[i * 3 + 1] - rgb[j * 3 + 1]) ** 2 + (rgb[i * 3 + 2] - rgb[j * 3 + 2]) ** 2;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; suma += dif(i, i + 1) + dif(i, i + w); pares += 2; }
    const beta = 1 / (2 * (suma / Math.max(1, pares)) + 1);
    const pesos = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Float32Array(n));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        for (let d = 0; d < 8; d++) {
          const u = x + DX[d], v = y + DY[d];
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          pesos[d][i] = 12 * Math.exp(-beta * dif(i, v * w + u)) / (d > 3 ? Math.SQRT2 : 1) + 0.5;
        }
      }
    }

    let objeto = null;
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      const si = [], no = [];
      for (let i = 0; i < n; i++) (mascara[i] ? si : no).push(i);
      if (!si.length || !no.length) break;
      objeto = agrupar(rgb, si);
      fondo = agrupar(rgb, no, 8);
      const cap = pesos.map(p => p.slice());
      const tr = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        if (marcas[i] === OBJETO) tr[i] = 1e6;
        else if (marcas[i] === FONDO) tr[i] = -1e6;
        else {
          const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
          tr[i] = coste(fondo, r, g, b) - coste(objeto, r, g, b);
        }
      }
      const arbol = cortar(w, h, cap, tr);
      let cambios = 0;
      for (let i = 0; i < n; i++) {
        const v = arbol[i] === 1 ? 1 : 0;
        if (v !== mascara[i]) { mascara[i] = v; cambios++; }
      }
      if (cambios < n * 0.001) break;
    }
    quitarFugas(mascara, w, h, marcas);
    quitarMotas(mascara, w, h, marcas);
    return { mascara, fondo, objeto };
  }

  // Quita las hebras finas que se escapan hasta el borde del marco (p. ej. un horizonte).
  function quitarFugas(mascara, w, h, marcas) {
    const extremo = (m, valor) => {
      const r = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let v = 1 - valor;
          for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2) && v !== valor; j++) {
            for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) if (m[j * w + i] === valor) { v = valor; break; }
          }
          r[y * w + x] = v;
        }
      }
      return r;
    };
    const gruesa = extremo(extremo(mascara, 0), 1); // apertura: erosión y dilatación
    const visto = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (!mascara[i] || gruesa[i] || visto[i]) continue;
      const trozo = [i];
      let fuga = false, marcada = false;
      visto[i] = 1;
      for (let k = 0; k < trozo.length; k++) {
        const p = trozo[k], x = p % w, y = (p / w) | 0;
        if (marcas[p] === OBJETO) marcada = true;
        for (let d = 0; d < 8; d++) {
          const u = x + DX[d], v = y + DY[d];
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const q = v * w + u;
          if (marcas[q] === FONDO) fuga = true;
          if (mascara[q] && !gruesa[q] && !visto[q]) { visto[q] = 1; trozo.push(q); }
        }
      }
      if (fuga && !marcada) for (const p of trozo) mascara[p] = 0;
    }
  }

  // Descarta islas diminutas que el usuario no haya marcado.
  function quitarMotas(mascara, w, h, marcas) {
    const visto = new Uint8Array(w * h), islas = [];
    for (let i = 0; i < w * h; i++) {
      if (!mascara[i] || visto[i]) continue;
      const isla = [i];
      let marcada = false;
      visto[i] = 1;
      for (let k = 0; k < isla.length; k++) {
        const p = isla[k], x = p % w;
        if (marcas[p] === OBJETO) marcada = true;
        for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
          if (q >= 0 && q < w * h && mascara[q] && !visto[q]) { visto[q] = 1; isla.push(q); }
        }
      }
      islas.push({ isla, marcada });
    }
    const mayor = Math.max(0, ...islas.map(s => s.isla.length));
    for (const s of islas) if (!s.marcada && s.isla.length < mayor * 0.02) for (const p of s.isla) mascara[p] = 0;
  }

  /* ---------- Relleno del hueco ---------- */
  // Rellena los píxeles marcados en `hueco` a partir de los de alrededor (pirámide de imágenes).
  function rellenarHueco(rgba, w, h, hueco) {
    const base = new Float32Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      if (hueco[i]) continue;
      for (let c = 0; c < 3; c++) base[i * 4 + c] = rgba[i * 4 + c];
      base[i * 4 + 3] = 1;
    }
    const niveles = [{ d: base, w, h }];
    while (niveles.at(-1).w > 1 || niveles.at(-1).h > 1) {
      const a = niveles.at(-1), W = Math.ceil(a.w / 2), H = Math.ceil(a.h / 2);
      const d = new Float32Array(W * H * 4);
      for (let y = 0; y < a.h; y++) {
        for (let x = 0; x < a.w; x++) {
          const i = (y * a.w + x) * 4, j = ((y >> 1) * W + (x >> 1)) * 4, p = a.d[i + 3];
          if (!p) continue;
          for (let c = 0; c < 3; c++) d[j + c] += a.d[i + c] * p;
          d[j + 3] += p;
        }
      }
      for (let i = 0; i < W * H * 4; i += 4) {
        if (!d[i + 3]) continue;
        for (let c = 0; c < 3; c++) d[i + c] /= d[i + 3];
        d[i + 3] = Math.min(1, d[i + 3]);
      }
      niveles.push({ d, w: W, h: H });
    }
    // De grueso a fino: lo que falta se interpola del nivel superior.
    for (let n = niveles.length - 2; n >= 0; n--) {
      const a = niveles[n], s = niveles[n + 1];
      for (let y = 0; y < a.h; y++) {
        for (let x = 0; x < a.w; x++) {
          const i = (y * a.w + x) * 4, p = a.d[i + 3];
          if (p >= 1) continue;
          const u = Math.max(0, Math.min(s.w - 1, (x - 0.5) / 2)), v = Math.max(0, Math.min(s.h - 1, (y - 0.5) / 2));
          const x0 = u | 0, y0 = v | 0, x1 = Math.min(s.w - 1, x0 + 1), y1 = Math.min(s.h - 1, y0 + 1);
          const fx = u - x0, fy = v - y0;
          for (let c = 0; c < 3; c++) {
            const arriba = s.d[(y0 * s.w + x0) * 4 + c] * (1 - fx) + s.d[(y0 * s.w + x1) * 4 + c] * fx;
            const abajo = s.d[(y1 * s.w + x0) * 4 + c] * (1 - fx) + s.d[(y1 * s.w + x1) * 4 + c] * fx;
            a.d[i + c] = a.d[i + c] * p + (arriba * (1 - fy) + abajo * fy) * (1 - p);
          }
          a.d[i + 3] = 1;
        }
      }
    }
    for (let i = 0; i < w * h; i++) {
      if (!hueco[i]) continue;
      for (let c = 0; c < 3; c++) rgba[i * 4 + c] = base[i * 4 + c];
      rgba[i * 4 + 3] = 255;
    }
  }

  return { LIBRE, FONDO, OBJETO, segmentar, coste, rellenarHueco };
})();
