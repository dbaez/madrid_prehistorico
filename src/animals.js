import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Fauna modelada por código. Cada cuerpo es una piel continua construida por secciones
// (anillos a lo largo de un eje), con sombreado suave, color por vértice y textura de piel.
// Las patas, el cuello, la cabeza, la cola y la trompa son piezas articuladas que se solapan
// en las articulaciones. Metros; +X = delante; origen en el suelo.
// Proporciones a partir de las medidas de docs/ficha_paleoambiental.md; color, pelo, orejas,
// trompa y demás tejido blando son licencia artística.

const C = (h) => new THREE.Color(h);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash2 = (a, b) => { const n = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return n - Math.floor(n); };
const S = (x, y, up, dn, rz, extra) => ({ x, y, up, dn, rz, ...extra });

// ---------- Piel por secciones ----------
// st: secciones con el eje en el plano XY local. up/dn = radio hacia el lomo y hacia el vientre
// (o delante/detrás en una pata), rz = medio ancho. tone(c, v, up, side, s) da el color.
// Interpola secciones intermedias (Catmull-Rom) para que el perfil sea una curva continua
function smooth(st, m = 3) {
  const out = [], g = (i) => st[Math.max(0, Math.min(st.length - 1, i))];
  for (let i = 0; i < st.length - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let j = 0; j < m; j++) {
      const t = j / m, o = { ...(t < 0.5 ? p1 : p2) };
      for (const k of ['x', 'y', 'up', 'dn', 'rz']) {
        o[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t);
      }
      for (const k of ['up', 'dn', 'rz']) o[k] = Math.max(0.004, o[k]);
      o.shade = lerp(p1.shade || 1, p2.shade || 1, t);
      out.push(o);
    }
  }
  out.push({ ...st[st.length - 1] });
  return out;
}

function loft(st0, o = {}) {
  const st = o.smooth ? smooth(st0, o.smooth) : st0;
  const sides = o.sides || 14, n = st.length, W = sides + 1;
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = st[Math.max(0, i - 1)], b = st[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx, s = st[i], v = i / (n - 1), k = s.k || o.k || 1;
    for (let j = 0; j <= sides; j++) {
      const ph = -Math.PI + (j / sides) * 2 * Math.PI;      // la costura queda en el vientre
      const cs = Math.cos(ph), sn = Math.sin(ph);
      const cu = Math.sign(cs) * Math.abs(cs) ** k, su = Math.sign(sn) * Math.abs(sn) ** k;
      const r = cu > 0 ? s.up : s.dn;
      pos.push(s.x + nx * cu * r, s.y + ny * cu * r, su * s.rz);
      uv.push((j / sides) * (o.uRep || 2), v * (o.vRep || 2));
      o.tone(c, v, cs, Math.abs(sn), s, j % sides);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * W + j, b = a + 1, d = a + W, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  // tapas
  for (const [i, flip] of [[0, false], [n - 1, true]]) {
    const ci = pos.length / 3, s = st[i];
    pos.push(s.x, s.y, 0); uv.push(0.5, i ? (o.vRep || 2) : 0);
    col.push(col[i * W * 3], col[i * W * 3 + 1], col[i * W * 3 + 2]);
    for (let j = 0; j < sides; j++) {
      const a = i * W + j, b = a + 1;
      if (flip) idx.push(ci, b, a); else idx.push(ci, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nor = g.attributes.normal;                       // suaviza la costura
  for (let i = 0; i < n; i++) {
    const a = i * W, b = a + sides;
    const x = nor.getX(a) + nor.getX(b), y = nor.getY(a) + nor.getY(b), z = nor.getZ(a) + nor.getZ(b), l = Math.hypot(x, y, z) || 1;
    nor.setXYZ(a, x / l, y / l, z / l); nor.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

// Segmento de pata, trompa o cola: baja desde el pivote (0,0) hasta (0,-len). r = [delante, detrás, lado]
// Arriba se prolonga, algo más fino, dentro de la pieza anterior; abajo acaba justo en la articulación.
function limb(len, r0, r1, o) {
  const m = o.mid || [0, 1, 2].map((i) => (r0[i] + r1[i]) / 2), a = o.s0, b = o.s1 || o.s0;
  const core = smooth([
    S(0, 0, r0[0], r0[1], r0[2], a), S(o.bow || 0, -len * 0.5, m[0], m[1], m[2], o.sm || a), S(0, -len, r1[0], r1[1], r1[2], b),
  ], 4);
  return loft([
    S(0, r0[2] * 0.9, r0[0] * 0.4, r0[1] * 0.4, r0[2] * 0.4, a),
    S(0, r0[2] * 0.45, r0[0] * 0.88, r0[1] * 0.88, r0[2] * 0.88, a),
    ...core,
    S(0, -len - r1[2] * 0.3, r1[0] * 0.85, r1[1] * 0.85, r1[2] * 0.85, b),
    S(0, -len - r1[2] * 0.6, r1[0] * 0.4, r1[1] * 0.4, r1[2] * 0.4, b),
  ], { ...o, smooth: 0 });
}

// Da color uniforme (con un degradado opcional en Y) a una geometría corriente
function solid(geo, hex, hex2) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), a = C(hex), b = hex2 ? C(hex2) : a, c = new THREE.Color();
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, dy = Math.max(1e-6, g.boundingBox.max.y - y0);
  for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, (p.getY(i) - y0) / dy); c.toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Tono de piel: lomo más oscuro que el vientre, variación fina y sombras por sección
function toner(p) {
  const back = C(p.back), belly = C(p.belly), dark = C(p.dark || p.back);
  return (c, v, up, side, s, j) => {
    c.copy(belly).lerp(back, sstep(p.lo ?? -0.6, p.hi ?? 0.35, up));
    if (p.stripe && up > 0.9) c.lerp(dark, p.stripe);
    if (s.col) c.lerp(s.col, s.cw ?? 0.8);
    const mottle = 1 + (p.mottle ?? 0.05) * Math.sin(v * 19 + j * 0.8) * Math.sin(v * 7.3 - j * 0.5);   // manchas amplias y suaves
    const f = (s.shade || 1) * mottle * (1 + (hash2(v * 37.1 + j, j * 1.7 + v) - 0.5) * (p.noise ?? 0.07));
    c.multiplyScalar(f);
  };
}

// ---------- Texturas de piel (generadas, repetibles) ----------
// Cada una sirve a la vez de color (multiplica el tono del animal) y de relieve.
function skinTexture(kind) {
  const Sz = 256, cv = document.createElement('canvas'); cv.width = cv.height = Sz;
  const ctx = cv.getContext('2d');
  let seed = kind === 'fur' ? 5 : kind === 'shortfur' ? 29 : 11;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (kind === 'fur' || kind === 'shortfur') {
    // pelo: mechones de fondo y miles de pelos en la dirección del cuerpo
    const long = kind === 'fur';
    const img = ctx.createImageData(Sz, Sz), L = 8, lat = Float32Array.from({ length: L * L }, () => r());
    for (let y = 0; y < Sz; y++) for (let x = 0; x < Sz; x++) {
      const fx = (x / Sz) * L, fy = (y / Sz) * L * 0.5, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, w = fy - yi;
      const g = (i, j) => lat[(i % L) + L * (j % L)];
      const n = g(xi, yi) * (1 - u) * (1 - w) + g(xi + 1, yi) * u * (1 - w) + g(xi, yi + 1) * (1 - u) * w + g(xi + 1, yi + 1) * u * w;
      const k = (y * Sz + x) * 4, v = 150 + 70 * n;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < (long ? 14000 : 18000); i++) {
      const x = r() * Sz, y = r() * Sz, l = long ? 8 + r() * 20 : 4 + r() * 9, g = 70 + Math.floor(r() * 185);
      ctx.strokeStyle = `rgba(${g},${g},${g},${long ? 0.5 : 0.42})`; ctx.lineWidth = 0.7 + r() * 0.9;
      const dx = (r() - 0.5) * (long ? 5 : 2.5);
      for (const [ox, oy] of [[0, 0], [0, -Sz], [Sz, 0], [-Sz, 0]]) { ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + dx + ox, y + l + oy); ctx.stroke(); }
    }
  } else {
    // piel gruesa de paquidermo: pliegues hondos, red fina de arrugas y poros
    const img = ctx.createImageData(Sz, Sz);
    const cells = (N, sy) => {
      const pts = Array.from({ length: N }, () => [r() * Sz, r() * Sz]);
      return (x, y) => {
        let d1 = 1e9, d2 = 1e9;
        for (const [px, py] of pts) {
          let dx = Math.abs(x - px), dy = Math.abs(y - py);
          if (dx > Sz / 2) dx = Sz - dx; if (dy > Sz / 2) dy = Sz - dy;
          const d = Math.hypot(dx, dy * sy);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return d2 - d1;
      };
    };
    // 'pachy' (mastodonte): pliegues menos marcados y arrugas horizontales finas, como la piel de un proboscídeo
    const soft = kind === 'pachy', K = Math.PI * 2 / Sz;
    const big = cells(soft ? 70 : 46, 2.2), fine = cells(soft ? 520 : 300, 1.5);
    for (let y = 0; y < Sz; y++) for (let x = 0; x < Sz; x++) {
      const fold = Math.min(1, big(x, y) / (soft ? 5 : 7)) ** 0.7, wr = Math.min(1, fine(x, y) / (soft ? 1.7 : 2.2));
      const band = soft ? 1 - 0.1 * Math.max(0, Math.sin(y * K * 26 + 2.2 * Math.sin(x * K * 3) + 1.3 * Math.sin(x * K * 7 + y * K * 2))) ** 5 : 1;
      const g = (soft ? (0.87 + 0.13 * fold) * (0.9 + 0.1 * wr) * band : (0.74 + 0.26 * fold) * (0.84 + 0.16 * wr)) * (0.93 + 0.1 * r());
      const k = (y * Sz + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.min(255, g * 255); img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const texCache = {};
const BUMP = { wrinkle: 1.3, pachy: 1.1, fur: 0.9, shortfur: 0.6 };
const BRIGHT = { wrinkle: 1.45, pachy: 1.3, fur: 1.9, shortfur: 1.9 };     // compensa el oscurecimiento medio de la textura
function skinMat(kind, o = {}) {
  const tex = (texCache[kind] ||= skinTexture(kind));
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: BUMP[kind], ...o });
  m.color.setScalar(BRIGHT[kind]);
  return m;
}
const plainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const eyeMat = new THREE.MeshPhongMaterial({ color: '#14100c', shininess: 90, specular: '#888888' });

const M = (geo, mat) => new THREE.Mesh(geo, mat);
const at = (obj, x, y, z, rz = 0) => { obj.position.set(x, y, z); obj.rotation.z = rz; return obj; };
function eyes(head, mat, x, y, z, r) {
  for (const s of [1, -1]) head.add(at(M(new THREE.SphereGeometry(r, 10, 8), mat), x, y, z * s));
}

// ---------- Patas ----------
// def: { x, z, segs: [{ len, r0, r1, ang, flex, mid?, bow? }], foot: (grupo) => alto, footAng, footFlex }
// Devuelve las articulaciones y coloca el pivote a la altura justa para que el pie apoye en y = 0.
function buildLeg(def, side, mat, tone, uRep) {
  const joints = [], rest = [], flex = [];
  let parent = null, cum = 0, drop = 0;
  def.segs.forEach((s, i) => {
    const g = new THREE.Group();
    if (parent) { g.position.y = -def.segs[i - 1].len; parent.add(g); s.r0 = def.segs[i - 1].r1; }
    g.rotation.z = s.ang;
    g.add(M(limb(s.len, s.r0, s.r1, { tone, mid: s.mid, bow: s.bow, s0: s.s0, s1: s.s1, sm: s.sm, sides: s.sides || 12, uRep: uRep || 1.5, vRep: Math.max(1, s.len * (def.vDens || 2)) }), mat));
    joints.push(g); rest.push(s.ang); flex.push(s.flex || 0);
    cum += s.ang; drop += s.len * Math.cos(cum);
    parent = g;
  });
  const fg = new THREE.Group();
  fg.position.y = -def.segs[def.segs.length - 1].len;
  fg.rotation.z = def.footAng ?? -cum;          // por defecto, el pie queda horizontal
  parent.add(fg);
  const fh = def.foot(fg, mat, tone, def.segs[def.segs.length - 1].r1);
  joints.push(fg); rest.push(fg.rotation.z); flex.push(def.footFlex || 0);
  joints[0].position.set(def.x, drop + fh, def.z * side);
  return { root: joints[0], joints, rest, flex, len: drop + fh };
}

// Pie columnar (proboscídeos, rinocerontes): almohadilla que se ensancha y uñas al frente
function padFoot(R, h, nails, nailHex, nk = 1) {
  return (g, mat, tone, top) => {
    g.add(M(loft([S(0, top[2] * 0.5, top[0] * 0.85, top[1] * 0.85, top[2] * 0.85), S(0, 0, top[0], top[1], top[2]), S(0, -h * 0.5, R * 1.04, R * 0.99, R * 1.02), S(0, -h, R * 1.12, R * 1.0, R * 1.08), S(0, -h - 0.004, R * 0.7, R * 0.7, R * 0.7)],
      { tone, sides: 12, uRep: 1.5, vRep: 1 }), mat));
    for (let i = 0; i < nails; i++) {
      const a = (i - (nails - 1) / 2) * ((nk > 1 ? 1.9 : 1.5) / nails);
      const nl = M(solid(new THREE.SphereGeometry(R * 0.26 * nk, 8, 6).scale(0.55, 0.8, 1), nailHex), plainMat);
      nl.position.set(Math.cos(a) * R * 1.08, -h + R * 0.2, Math.sin(a) * R * 1.05);
      nl.rotation.y = -a;
      g.add(nl);
    }
    return h;
  };
}
// Pie de Anchitherium: cuartilla, casco central y dos dedos laterales más cortos
function threeToeFoot(len, r) {
  return (g, mat, tone) => {
    g.add(M(limb(len, [r, r, r], [r * 1.15, r * 1.1, r * 1.15], { tone, sides: 8, uRep: 1, vRep: 1 }), mat));
    const hoof = (hr, hh, x, y, z) => {
      const m = M(solid(new THREE.CylinderGeometry(hr * 0.8, hr * 1.15, hh, 8).translate(0, -hh / 2, 0), '#2b2520', '#3a322b'), plainMat);
      m.position.set(x, y, z); m.rotation.z = 0.25;
      g.add(m);
    };
    hoof(r * 1.25, r * 1.7, r * 0.3, -len + r * 0.2, 0);
    hoof(r * 0.7, r * 1.1, -r * 0.5, -len + r * 0.95, r * 1.25);
    hoof(r * 0.7, r * 1.1, -r * 0.5, -len + r * 0.95, -r * 1.25);
    return (len + r * 1.5) * 0.92;
  };
}
// Mano y pie de carnívoro: zarpa ancha con cuatro dedos
function pawFoot(L, w, h, hex) {
  return (g) => {
    g.add(M(solid(new THREE.SphereGeometry(1, 10, 8).scale(L * 0.62, h * 0.75, w * 0.6).translate(L * 0.3, -h * 0.55, 0), hex), plainMat));
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * w * 0.3;
      g.add(M(solid(new THREE.SphereGeometry(1, 8, 6).scale(L * 0.2, h * 0.5, w * 0.16).translate(L * (0.82 - Math.abs(i - 1.5) * 0.07), -h * 0.72, z), hex), plainMat));
    }
    return h * 1.25;
  };
}

// Cadena de segmentos (cola o trompa). angles = giro de cada uno respecto al anterior.
function chain(n, len, rA, rB, mat, tone, o = {}) {
  const segs = [];
  let parent = null;
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), t0 = i / n, t1 = (i + 1) / n;
    const ra = [0, 1, 2].map((k) => lerp(rA[k], rB[k], t0 ** (o.pow || 1))), rb = [0, 1, 2].map((k) => lerp(rA[k], rB[k], t1 ** (o.pow || 1)));
    if (parent) { g.position.y = -len; parent.add(g); }
    g.add(M(limb(len, ra, rb, { tone, sides: o.sides || 10, uRep: 1.5, vRep: 1, s0: { shade: o.ring ? 0.93 : 1 }, sm: { shade: 1 }, s1: { shade: o.ring ? 0.95 : 1 } }), mat));
    segs.push(g);
    parent = g;
  }
  return segs;
}
const setChain = (segs, angles, k = 1) => segs.forEach((g, i) => { g.rotation.z = angles[i] * k; });

// ============================================================
// Gomphotherium angustidens: ~2,5 m en la cruz. Cuerpo de proboscídeo, más compacto que el de la primera versión, con la cruz
// alta y el lomo cayendo hacia la grupa. Cabeza larga y baja, llevada alta; defensas superiores rectas, hacia abajo y delante,
// saliendo de sus alvéolos; mandíbula muy alargada y robusta con dos defensas cortas juntas en la punta; trompa corta y gruesa
// apoyada sobre la mandíbula, con la punta algo levantada. Orejas medianas, cola con borla.
// Proporciones revisadas el 8-12-2026 sobre dos reconstrucciones (paleoarte de docs/referencias y las vistas de
// docs/referencias/modelos): son referencia de forma, no medidas publicadas.
// ============================================================
function gomphotherium() {
  const tone = toner({ back: '#6e655d', belly: '#988d81', lo: -0.75, hi: 0.5, noise: 0.06, mottle: 0.04 });
  const legTone = toner({ back: '#766c63', belly: '#82776d', lo: -0.8, hi: 0.8, noise: 0.06, mottle: 0.04 });   // como el flanco, para que la pata no se vea pegada
  const mat = skinMat('pachy'), mat2 = skinMat('pachy', { side: THREE.DoubleSide });
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  // tronco: grupa redondeada, vientre hondo, cruz alta (2,5 m) y cuello corto y grueso
  body.add(M(loft([
    S(-1.5, 1.56, 0.05, 0.06, 0.05), S(-1.42, 1.53, 0.46, 0.5, 0.42), S(-1.15, 1.58, 0.71, 0.62, 0.66),
    S(-0.72, 1.64, 0.74, 0.66, 0.78), S(-0.2, 1.66, 0.75, 0.73, 0.84), S(0.3, 1.68, 0.77, 0.73, 0.83),
    S(0.72, 1.72, 0.78, 0.7, 0.76), S(1.05, 1.8, 0.68, 0.66, 0.62), S(1.3, 1.88, 0.54, 0.56, 0.48), S(1.48, 1.93, 0.24, 0.24, 0.22),
  ], { tone, sides: 22, uRep: 6, vRep: 6, smooth: 3, k: 0.9 }), mat));

  // patas columnares, con la masa del hombro y del muslo fundida en el tronco, rodilla y muñeca marcadas y uñas grandes
  const nail = '#b9ad95';
  const front = { x: 0.82, z: 0.46, vDens: 4, segs: [
    { len: 0.9, r0: [0.36, 0.38, 0.25], mid: [0.255, 0.27, 0.232], r1: [0.235, 0.245, 0.215], ang: 0.03, flex: 0.1 },
    { len: 0.52, r0: [0.2, 0.21, 0.19], mid: [0.205, 0.215, 0.198], r1: [0.215, 0.215, 0.215], ang: -0.03, flex: -0.75, s1: { shade: 0.9 } },
  ], foot: padFoot(0.235, 0.2, 5, nail, 1.15), footFlex: 0.5 };
  const hind = { x: -0.92, z: 0.47, vDens: 4, segs: [
    { len: 0.88, r0: [0.42, 0.46, 0.27], mid: [0.3, 0.32, 0.255], r1: [0.245, 0.245, 0.22], ang: 0.12, flex: 0.35 },
    { len: 0.52, r0: [0.22, 0.22, 0.2], mid: [0.21, 0.225, 0.2], r1: [0.2, 0.21, 0.2], ang: -0.15, flex: -0.7, s1: { shade: 0.9 } },
  ], foot: padFoot(0.215, 0.2, 4, nail, 1.15), footFlex: 0.35 };
  const legs = [];
  for (const [def, isFront] of [[hind, false], [front, true]]) for (const side of [1, -1]) {
    const leg = buildLeg(def, side, mat, legTone, 2);
    leg.phase = (isFront ? 0.25 : 0) + (side > 0 ? 0 : 0.5);
    body.add(leg.root); legs.push(leg);
  }

  // cabeza: cráneo bajo y largo; el hocico se ensancha donde nacen las defensas
  const head = at(new THREE.Group(), 1.4, 2.06, 0, -0.17);
  body.add(head);
  head.add(M(loft([
    S(-0.34, -0.05, 0.4, 0.46, 0.4), S(0.04, 0.05, 0.48, 0.44, 0.45), S(0.34, 0.09, 0.45, 0.41, 0.44),
    S(0.6, 0.04, 0.37, 0.38, 0.4), S(0.86, -0.07, 0.28, 0.31, 0.35), S(1.08, -0.17, 0.22, 0.23, 0.31),
    S(1.24, -0.24, 0.17, 0.16, 0.24), S(1.33, -0.28, 0.08, 0.08, 0.12),
  ], { tone, sides: 18, uRep: 4, vRep: 3, smooth: 3 }), mat));
  eyes(head, eyeMat, 0.6, 0.11, 0.368, 0.042);
  for (const s of [1, -1]) head.add(at(M(solid(new THREE.SphereGeometry(1, 10, 8).scale(0.1, 0.045, 0.05), '#6a6159'), plainMat), 0.6, 0.165, 0.35 * s, -0.25));   // arco de la ceja

  // defensas superiores: casi rectas, hacia abajo y delante, algo abiertas; salen de un alvéolo cubierto de piel
  const ivory = (c, v) => { c.set('#b3a283').lerp(C('#efe6d0'), sstep(0, 0.3, v)); };
  const path = (L, n, a0, a1, rad) => {
    const st = []; let x = 0, y = 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n, r = rad(u);
      st.push(S(x, y, r, r, r));
      const a = a0 + a1 * u; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n;
    }
    return st;
  };
  for (const s of [1, -1]) {
    const g = at(new THREE.Group(), 0.98, -0.2, 0.225 * s);
    g.rotation.y = -0.1 * s;
    g.add(M(loft(path(0.3, 4, -0.74, 0, (u) => 0.125 - 0.035 * u), { tone, sides: 10, uRep: 2, vRep: 1 }), mat));
    g.add(M(loft(path(1.02, 9, -0.74, -0.16, (u) => 0.082 * (1 - u) ** 0.7 + 0.012), { tone: ivory, sides: 10, uRep: 1, vRep: 1 }), plainMat));
    head.add(g);
  }
  // mandíbula: larga y alta, con las dos defensas inferiores juntas en la punta
  const jaw = at(new THREE.Group(), 0.3, -0.3, 0, 0.03);
  head.add(jaw);
  jaw.add(M(loft([
    S(-0.14, 0.03, 0.15, 0.15, 0.31), S(0.14, -0.01, 0.17, 0.2, 0.31), S(0.5, -0.1, 0.14, 0.18, 0.25),
    S(0.82, -0.18, 0.115, 0.155, 0.18), S(1.08, -0.25, 0.095, 0.125, 0.145), S(1.26, -0.3, 0.075, 0.09, 0.125), S(1.34, -0.32, 0.045, 0.05, 0.085),
  ], { tone, sides: 12, uRep: 3, vRep: 4, smooth: 2 }), mat));
  for (const s of [1, -1]) {
    const t = M(loft([S(0, 0, 0.042, 0.042, 0.062), S(0.24, -0.06, 0.038, 0.038, 0.056), S(0.4, -0.1, 0.024, 0.024, 0.036), S(0.46, -0.115, 0.007, 0.007, 0.011)],
      { tone: ivory, sides: 8, uRep: 1, vRep: 1 }), plainMat);
    t.position.set(1.22, -0.29, 0.064 * s); t.rotation.y = -0.05 * s;
    jaw.add(t);
  }
  // trompa: doce segmentos; corta y gruesa, descansa sobre la mandíbula y acaba algo levantada
  const trunkRoot = at(new THREE.Group(), 1.16, -0.1, 0);
  head.add(trunkRoot);
  const trunk = chain(12, 0.14, [0.2, 0.17, 0.21], [0.07, 0.066, 0.076], mat, tone, { ring: true, sides: 10, pow: 0.85 });
  trunkRoot.add(trunk[0]);
  const last = trunk[trunk.length - 1];
  last.add(at(M(solid(new THREE.SphereGeometry(1, 10, 8).scale(0.082, 0.03, 0.088), '#7a7067'), plainMat), 0, -0.145, 0));        // borde de la punta
  for (const s of [1, -1]) last.add(at(M(new THREE.SphereGeometry(0.02, 8, 6), eyeMat), 0.004, -0.168, 0.028 * s));                // orificios nasales

  // orejas: medianas, en abanico, con el lóbulo inferior en punta y algo abarquilladas
  const ears = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0.02, 0.04); sh.bezierCurveTo(-0.18, 0.2, -0.52, 0.14, -0.56, -0.16);
    sh.bezierCurveTo(-0.58, -0.44, -0.44, -0.66, -0.3, -0.7); sh.bezierCurveTo(-0.2, -0.56, -0.06, -0.3, 0.02, 0.04);
    const eg = new THREE.ShapeGeometry(sh, 12), ep = eg.attributes.position;
    for (let k = 0; k < ep.count; k++) ep.setZ(k, 0.3 * ep.getX(k) ** 2 * s);
    const g = new THREE.Group();
    g.add(M(solid(eg, '#9a8f84', '#a79b8f'), mat2));
    g.position.set(0.1, 0.2, 0.42 * s);
    head.add(g); ears.push({ g, side: s, rest: 0.36 });
  }

  // cola: cae pegada a la grupa y acaba en una borla de cerdas
  const tailRoot = at(new THREE.Group(), -1.44, 1.93, 0);
  body.add(tailRoot);
  const tail = chain(5, 0.25, [0.075, 0.075, 0.07], [0.03, 0.03, 0.028], mat, tone);
  tailRoot.add(tail[0]);
  tail[4].add(at(M(limb(0.46, [0.036, 0.036, 0.03], [0.01, 0.01, 0.008], { mid: [0.085, 0.085, 0.05],
    tone: (c, v, up, side, sc, j) => { c.set('#4a3d30').multiplyScalar(0.8 + 0.45 * hash2(j * 3.1, v * 23)); }, sides: 9 }), plainMat), 0, -0.22, 0));

  const tip = new THREE.Object3D();
  tip.position.y = -0.16;
  last.add(tip);

  return {
    root, body, legs, head, jaw, trunk, ears, tail, tip, kind: 'gomphotherium',
    A: 0.3, bob: 0.03, headRest: -0.17, headDrink: -0.56, tailRest: [-0.3, 0.1, 0.08, 0.05, 0.03],
    TRUNK: {
      rest: [1.3, 0, -0.01, -0.02, -0.03, -0.05, -0.08, -0.09, -0.04, 0.06, 0.16, 0.22],
      down: [1.27, 0, 0, 0, -0.02, -0.03, -0.12, -0.22, -0.2, -0.12, -0.06, -0.02],
      curl: [1.27, 0, 0, -0.02, -0.03, -0.05, -0.2, -0.4, -0.55, -0.7, -0.75, -0.6],
    },
  };
}

// ============================================================
// Cuadrúpedos con cuello: Anchitherium, Prosantorhinus, Amphicyon
// ============================================================
function quadruped(sp) {
  const tone = toner(sp.pal), mat = skinMat(sp.tex);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  body.add(M(loft(sp.torso, { tone: sp.torsoTone || tone, sides: 18, uRep: sp.uRep, vRep: sp.vRep, smooth: 3, k: sp.k }), mat));

  const legs = [];
  for (const [def, isFront] of [[sp.hind, false], [sp.front, true]]) for (const side of [1, -1]) {
    const leg = buildLeg(def, side, mat, tone, sp.legU);
    leg.phase = (isFront ? 0.25 : 0) + (side > 0 ? 0 : 0.5);
    body.add(leg.root); legs.push(leg);
  }
  const neck = at(new THREE.Group(), sp.neck.x, sp.neck.y, 0, sp.neck.ang);
  body.add(neck);
  neck.add(M(loft(sp.neck.st, { tone, sides: 14, uRep: sp.uRep * 0.6, vRep: sp.vRep * 0.4, smooth: 2 }), mat));
  const head = at(new THREE.Group(), sp.neck.len, 0, 0, sp.head.ang);
  neck.add(head);
  head.add(M(loft(sp.head.st, { tone, sides: 16, uRep: sp.uRep * 0.5, vRep: sp.vRep * 0.4, smooth: 3 }), mat));
  eyes(head, eyeMat, ...sp.head.eye);

  const ears = [];
  if (sp.ear) for (const s of [1, -1]) {
    const g = new THREE.Group(), e = sp.ear;
    const m = M(solid(e.geo(), e.hex, e.hex2), plainMat);
    m.rotation.z = e.tilt;
    g.add(m);
    g.position.set(e.x, e.y, e.z * s);
    head.add(g); ears.push({ g, side: s, rest: e.rest, amp: e.amp, rate: e.rate, sharp: e.sharp });
  }
  const tailRoot = at(new THREE.Group(), sp.tail.x, sp.tail.y, 0);
  body.add(tailRoot);
  const tail = chain(sp.tail.n, sp.tail.len, sp.tail.r0, sp.tail.r1, mat, sp.tail.tone ? toner(sp.tail.tone) : tone, { sides: 8 });
  tailRoot.add(tail[0]);

  const tip = new THREE.Object3D();
  tip.position.set(sp.head.st[sp.head.st.length - 1].x, sp.head.st[sp.head.st.length - 1].y - 0.02, 0);
  head.add(tip);

  const rig = { root, body, legs, neck, head, ears, tail, tip, kind: sp.kind, A: sp.A, bob: sp.bob,
    neckRest: sp.neck.ang, neckDown: sp.neck.down, headRest: sp.head.ang, headDown: sp.head.down,
    tailRest: sp.tail.rest, tailRate: sp.tail.rate };
  sp.extra?.(rig, { tone, mat });
  return rig;
}

// Anchitherium: caballo pequeño (~0,7 m en la cruz [?]) y esbelto, de tres dedos
function anchitherium() {
  const dark = C('#4d3b2a');
  const legDark = { col: dark, cw: 0.75 };
  return quadruped({
    kind: 'anchitherium', tex: 'shortfur', uRep: 3, vRep: 3, legU: 1, A: 0.42, bob: 0.012,
    pal: { back: '#a98558', belly: '#dccaa2', dark: '#4d3b2a', stripe: 0.55, lo: -0.5, hi: 0.3 },
    torso: [
      S(-0.53, 0.6, 0.03, 0.03, 0.03), S(-0.47, 0.595, 0.12, 0.14, 0.11), S(-0.33, 0.585, 0.16, 0.175, 0.145),
      S(-0.1, 0.57, 0.15, 0.19, 0.152), S(0.12, 0.57, 0.155, 0.185, 0.15), S(0.3, 0.585, 0.165, 0.17, 0.138),
      S(0.41, 0.6, 0.13, 0.155, 0.115), S(0.49, 0.61, 0.06, 0.08, 0.06),
    ],
    neck: { x: 0.33, y: 0.64, ang: 0.85, down: -0.92, len: 0.34, st: [
      S(-0.1, -0.02, 0.11, 0.13, 0.09), S(0.05, 0, 0.095, 0.115, 0.08), S(0.2, 0, 0.075, 0.085, 0.062),
      S(0.34, 0, 0.062, 0.066, 0.052), S(0.38, 0, 0.04, 0.04, 0.035),
    ] },
    head: { ang: -1.2, down: -0.25, eye: [0.085, 0.03, 0.056, 0.012], st: [
      S(-0.05, 0, 0.062, 0.058, 0.055), S(0.05, 0.012, 0.07, 0.066, 0.062), S(0.14, 0.004, 0.058, 0.06, 0.052),
      S(0.23, -0.01, 0.042, 0.05, 0.04, { shade: 0.85 }), S(0.3, -0.02, 0.036, 0.042, 0.036, { shade: 0.5 }), S(0.325, -0.022, 0.02, 0.024, 0.022, { shade: 0.42 }),
    ] },
    ear: { geo: () => new THREE.ConeGeometry(0.022, 0.085, 6).scale(1, 1, 0.5).translate(0, 0.04, 0), hex: '#8a6b47', hex2: '#3f3024', tilt: -0.25,
      x: -0.005, y: 0.062, z: 0.036, rest: 0.15, amp: 0.6, rate: 2.1, sharp: 8 },
    tail: { x: -0.51, y: 0.67, n: 3, len: 0.085, r0: [0.03, 0.03, 0.03], r1: [0.022, 0.022, 0.022], rest: [-0.55, 0.3, 0.2], rate: 2.4 },
    front: { x: 0.31, z: 0.085, vDens: 6, segs: [
      { len: 0.25, r0: [0.062, 0.068, 0.052], mid: [0.045, 0.045, 0.038], r1: [0.034, 0.034, 0.031], ang: 0.02, flex: 0.25, s1: legDark },
      { len: 0.2, r0: [0.032, 0.032, 0.029], mid: [0.026, 0.027, 0.024], r1: [0.028, 0.028, 0.026], ang: -0.02, flex: -1.0, s0: legDark },
    ], foot: threeToeFoot(0.055, 0.025), footAng: 0.3, footFlex: -0.9 },
    hind: { x: -0.37, z: 0.085, vDens: 6, segs: [
      { len: 0.17, r0: [0.095, 0.1, 0.06], r1: [0.06, 0.055, 0.042], ang: 0.32, flex: 0.35 },
      { len: 0.19, r0: [0.06, 0.055, 0.044], r1: [0.034, 0.034, 0.03], ang: -0.8, flex: -0.55, s1: legDark },
      { len: 0.19, r0: [0.032, 0.034, 0.029], mid: [0.026, 0.027, 0.024], r1: [0.028, 0.028, 0.026], ang: 0.58, flex: 0.85, s0: legDark },
    ], foot: threeToeFoot(0.055, 0.025), footAng: 0.25, footFlex: -0.6 },
    extra(rig) {
      // crin corta y erguida; cerdas de la cola
      const dk = (c) => { c.set('#3a2c20'); };
      rig.neck.add(M(loft([S(-0.02, 0.1, 0.035, 0.02, 0.012), S(0.12, 0.092, 0.045, 0.02, 0.012), S(0.26, 0.074, 0.04, 0.02, 0.011), S(0.36, 0.064, 0.018, 0.01, 0.008)],
        { tone: dk, sides: 6 }), plainMat));
      const hair = M(limb(0.3, [0.03, 0.03, 0.03], [0.008, 0.008, 0.008], { tone: dk, sides: 6 }), plainMat);
      hair.position.y = -0.07; hair.rotation.z = 0.1;
      rig.tail[2].add(hair);
    },
  });
}

// Prosantorhinus douvillei: 1,3 m en la cruz y ~2,9 m de largo, tonel sobre patas muy cortas
function prosantorhinus() {
  const nail = '#cfc6b4', fold = { shade: 0.72 };
  return quadruped({
    kind: 'prosantorhinus', tex: 'wrinkle', uRep: 5, vRep: 5, legU: 2, k: 0.92, A: 0.3, bob: 0.012,
    pal: { back: '#7d7973', belly: '#a6a29a', lo: -0.7, hi: 0.45, noise: 0.08 },
    torso: [
      S(-1.24, 0.95, 0.05, 0.05, 0.05), S(-1.1, 0.93, 0.36, 0.42, 0.38), S(-0.78, 0.9, 0.47, 0.54, 0.53),
      S(-0.62, 0.895, 0.455, 0.535, 0.52, fold), S(-0.56, 0.895, 0.475, 0.55, 0.54), S(-0.15, 0.87, 0.48, 0.57, 0.59),
      S(0.3, 0.88, 0.47, 0.55, 0.57), S(0.56, 0.9, 0.44, 0.52, 0.52), S(0.62, 0.905, 0.42, 0.495, 0.5, fold),
      S(0.7, 0.915, 0.43, 0.5, 0.5), S(0.95, 0.93, 0.34, 0.4, 0.38), S(1.12, 0.94, 0.22, 0.26, 0.24),
    ],
    neck: { x: 1.0, y: 0.97, ang: -0.1, down: -0.42, len: 0.22, st: [
      S(-0.2, 0, 0.3, 0.34, 0.3), S(0, 0, 0.28, 0.3, 0.27), S(0.1, 0, 0.265, 0.275, 0.255, fold), S(0.22, 0, 0.26, 0.26, 0.25), S(0.27, 0, 0.18, 0.18, 0.18),
    ] },
    head: { ang: -0.25, down: -0.5, eye: [0.33, 0.06, 0.2, 0.022], st: [
      S(-0.1, 0, 0.26, 0.26, 0.24), S(0.1, 0.045, 0.285, 0.25, 0.26), S(0.32, 0.005, 0.235, 0.23, 0.23),
      S(0.52, -0.05, 0.19, 0.2, 0.2), S(0.7, -0.065, 0.19, 0.19, 0.2), S(0.84, -0.1, 0.15, 0.17, 0.2, { shade: 0.9, k: 0.8 }), S(0.93, -0.125, 0.08, 0.1, 0.15, { shade: 0.8, k: 0.8 }),
    ] },
    ear: { geo: () => new THREE.ConeGeometry(0.075, 0.22, 8).scale(1, 1, 0.5).translate(0, 0.1, 0), hex: '#77736d', hex2: '#5b5853', tilt: -0.35,
      x: 0.02, y: 0.2, z: 0.185, rest: 0.45, amp: 0.45, rate: 1.7, sharp: 6 },
    tail: { x: -1.22, y: 1.03, n: 3, len: 0.15, r0: [0.05, 0.05, 0.05], r1: [0.022, 0.022, 0.022], rest: [-0.25, 0.08, 0.05], rate: 1.9 },
    front: { x: 0.72, z: 0.34, vDens: 2.5, segs: [
      { len: 0.34, r0: [0.2, 0.2, 0.17], r1: [0.125, 0.125, 0.115], ang: 0.03, flex: 0.15 },
      { len: 0.2, r0: [0.12, 0.12, 0.115], r1: [0.12, 0.125, 0.12], ang: -0.03, flex: -0.7 },
    ], foot: padFoot(0.125, 0.1, 3, nail), footFlex: 0.4 },
    hind: { x: -0.84, z: 0.34, vDens: 2.5, segs: [
      { len: 0.36, r0: [0.26, 0.28, 0.2], r1: [0.14, 0.14, 0.125], ang: 0.14, flex: 0.35 },
      { len: 0.2, r0: [0.13, 0.13, 0.12], r1: [0.12, 0.12, 0.115], ang: -0.17, flex: -0.65 },
    ], foot: padFoot(0.12, 0.1, 3, nail), footFlex: 0.35 },
    extra(rig) {
      // cuerno pequeño en la punta del hocico (o simple protuberancia) y mechón de la cola
      rig.head.add(at(M(solid(new THREE.ConeGeometry(0.06, 0.15, 8), '#6d6862', '#3f3b37'), plainMat), 0.76, 0.17, 0, -0.25));
      rig.tail[2].add(at(M(solid(new THREE.ConeGeometry(0.035, 0.14, 6), '#3d3832'), plainMat), 0, -0.2, 0, Math.PI));
    },
  });
}

// Amphicyon: carnívoro del tamaño de un león (1 m en la cruz [?]), robusto, de cola larga
function amphicyon() {
  const dark = C('#3f3023'), pale = C('#c4a983');
  const legDark = { col: dark, cw: 0.8 };
  return quadruped({
    kind: 'amphicyon', tex: 'fur', uRep: 4, vRep: 3, legU: 1.5, A: 0.4, bob: 0.015,
    pal: { back: '#6f563c', belly: '#b89c76', dark: '#3f3023', stripe: 0.35, lo: -0.55, hi: 0.25 },
    torso: [
      S(-0.86, 0.78, 0.04, 0.05, 0.04), S(-0.76, 0.77, 0.21, 0.24, 0.2), S(-0.5, 0.76, 0.27, 0.28, 0.25),
      S(-0.1, 0.73, 0.26, 0.29, 0.26), S(0.3, 0.74, 0.3, 0.34, 0.29), S(0.56, 0.77, 0.29, 0.32, 0.27),
      S(0.76, 0.81, 0.24, 0.26, 0.21), S(0.9, 0.84, 0.12, 0.14, 0.12),
    ],
    neck: { x: 0.7, y: 0.88, ang: 0.5, down: -0.5, len: 0.36, st: [
      S(-0.16, -0.02, 0.24, 0.26, 0.2), S(0.05, 0, 0.21, 0.23, 0.18), S(0.22, 0, 0.18, 0.19, 0.16), S(0.36, 0, 0.16, 0.165, 0.15), S(0.41, 0, 0.1, 0.1, 0.1),
    ] },
    head: { ang: -0.85, down: -0.4, eye: [0.2, 0.05, 0.125, 0.017], st: [
      S(-0.08, 0, 0.15, 0.14, 0.14), S(0.06, 0.025, 0.165, 0.14, 0.16), S(0.18, 0.015, 0.15, 0.13, 0.145),
      S(0.26, -0.02, 0.1, 0.1, 0.105), S(0.36, -0.03, 0.085, 0.08, 0.085, { col: pale, cw: 0.6 }),
      S(0.45, -0.035, 0.075, 0.072, 0.078, { col: pale, cw: 0.6 }), S(0.5, -0.035, 0.045, 0.05, 0.055, { shade: 0.4 }),
    ] },
    ear: { geo: () => new THREE.SphereGeometry(0.06, 8, 6).scale(0.35, 1, 0.85).translate(0, 0.035, 0), hex: '#4a382a', hex2: '#6f563c', tilt: -0.1,
      x: 0.03, y: 0.13, z: 0.11, rest: 0.2, amp: 0.45, rate: 2.3, sharp: 10 },
    tail: { x: -0.84, y: 0.86, n: 6, len: 0.17, r0: [0.09, 0.09, 0.09], r1: [0.03, 0.03, 0.03], rest: [-1.05, 0.06, 0.1, 0.12, 0.12, 0.1], rate: 1.2,
      tone: { back: '#5a4531', belly: '#7a5f43', lo: -0.5, hi: 0.3 } },
    front: { x: 0.56, z: 0.19, vDens: 5, segs: [
      { len: 0.36, r0: [0.14, 0.15, 0.11], r1: [0.08, 0.08, 0.075], ang: 0.03, flex: 0.3, s1: legDark },
      { len: 0.22, r0: [0.075, 0.075, 0.07], r1: [0.07, 0.07, 0.065], ang: -0.03, flex: -0.9, s0: legDark },
    ], foot: pawFoot(0.2, 0.16, 0.08, '#3a2c20'), footFlex: -0.6 },
    hind: { x: -0.62, z: 0.19, vDens: 5, segs: [
      { len: 0.26, r0: [0.2, 0.2, 0.13], r1: [0.11, 0.1, 0.085], ang: 0.36, flex: 0.3 },
      { len: 0.26, r0: [0.1, 0.095, 0.08], r1: [0.062, 0.06, 0.055], ang: -0.86, flex: -0.5, s1: legDark },
      { len: 0.18, r0: [0.058, 0.06, 0.055], r1: [0.055, 0.055, 0.05], ang: 0.6, flex: 0.8, s0: legDark },
    ], foot: pawFoot(0.2, 0.15, 0.08, '#3a2c20'), footFlex: -0.5 },
    extra(rig, { tone, mat }) {
      rig.head.add(at(M(solid(new THREE.SphereGeometry(0.034, 8, 6), '#17120e'), plainMat), 0.505, -0.02, 0));
      // mandíbula: entreabierta, jadeando
      const jaw = at(new THREE.Group(), 0.08, -0.1, 0, -0.03);
      jaw.add(M(loft([S(0, 0, 0.06, 0.06, 0.11), S(0.18, -0.01, 0.05, 0.045, 0.075, { col: pale, cw: 0.6 }), S(0.33, -0.015, 0.035, 0.035, 0.055, { col: pale, cw: 0.6 }), S(0.39, -0.015, 0.014, 0.014, 0.03)],
        { tone, sides: 10, uRep: 1, vRep: 1 }), mat));
      rig.head.add(jaw);
      rig.jaw = jaw; rig.jawRest = -0.03; rig.pant = true;
    },
  });
}

// Tortuga terrestre grande: en Somosaguas hay restos de quelonios; especie y tamaño sin contrastar [?]
function tortoise() {
  const seam = C('#3f3829'), scute = C('#8c7c55'), base = C('#6b5f45');
  const shell = (c, v, up, side, s, j) => {
    // placas: centro claro, juntas oscuras
    const a = (v * 5) % 1, b = ((j + 0.5) / 3.6) % 1, e = Math.min(a, 1 - a, b, 1 - b);
    c.copy(base).lerp(scute, sstep(0.08, 0.4, e)).lerp(seam, 1 - sstep(0, 0.14, e));
    if (up < -0.3) c.set('#8a8266');
    c.multiplyScalar(0.92 + 0.16 * hash2(v * 13 + j, j));
  };
  const nail = '#cfc6b0';
  const leg = (x, ang, flex) => ({ x, z: 0.26, vDens: 5, segs: [{ len: 0.09, r0: [0.075, 0.075, 0.07], r1: [0.062, 0.062, 0.058], ang, flex }], foot: padFoot(0.062, 0.045, 4, nail), footFlex: 0 });
  return quadruped({
    kind: 'tortoise', tex: 'wrinkle', uRep: 2, vRep: 2, legU: 1, k: 0.85, A: 0.28, bob: 0.004, torsoTone: shell,
    pal: { back: '#6f6a55', belly: '#8d8870', lo: -0.6, hi: 0.4 },
    torso: [
      S(-0.47, 0.2, 0.02, 0.02, 0.02), S(-0.43, 0.2, 0.14, 0.07, 0.2), S(-0.25, 0.21, 0.24, 0.1, 0.32),
      S(0, 0.22, 0.27, 0.11, 0.34), S(0.25, 0.21, 0.23, 0.1, 0.31), S(0.43, 0.2, 0.13, 0.07, 0.2), S(0.47, 0.2, 0.02, 0.02, 0.02),
    ],
    neck: { x: 0.4, y: 0.19, ang: 0.3, down: -0.45, len: 0.16, st: [S(-0.1, 0, 0.06, 0.06, 0.06), S(0.05, 0, 0.05, 0.05, 0.05), S(0.16, 0, 0.045, 0.045, 0.045), S(0.18, 0, 0.03, 0.03, 0.03)] },
    head: { ang: -0.15, down: -0.25, eye: [0.05, 0.02, 0.04, 0.008], st: [S(-0.02, 0, 0.045, 0.045, 0.042), S(0.04, 0.005, 0.05, 0.045, 0.047), S(0.1, 0, 0.04, 0.04, 0.038), S(0.13, -0.005, 0.02, 0.022, 0.022)] },
    tail: { x: -0.45, y: 0.16, n: 2, len: 0.05, r0: [0.02, 0.02, 0.02], r1: [0.008, 0.008, 0.008], rest: [-0.9, 0.2], rate: 0.6 },
    front: leg(0.27, 0.15, -0.3), hind: leg(-0.27, -0.1, 0.3),
  });
}

const BUILDERS = { gomphotherium, anchitherium, prosantorhinus, amphicyon, tortoise };

// Funde en una sola malla las piezas rígidas de cada articulación que comparten material
// (uñas con uñas, ojos con ojos, defensas…): muchas menos llamadas de dibujo.
function compact(root) {
  const groups = [];
  root.traverse((o) => { if (o.isGroup) groups.push(o); });
  for (const g of groups) {
    const by = new Map();
    for (const c of g.children) if (c.isMesh && c.children.length === 0) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); }
    for (const [mat, list] of by) {
      if (list.length < 2) continue;
      const geos = list.map((m) => { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); q.applyMatrix4(m.matrix); return q; });
      const merged = mergeGeometries(geos);
      if (!merged) continue;
      list.forEach((m) => g.remove(m));
      g.add(new THREE.Mesh(merged, mat));
    }
  }
}
export function makeAnimal(kind) {
  const rig = BUILDERS[kind]();
  compact(rig.root);
  rig.stride = (2 * rig.A * rig.legs[0].len) / 0.62;     // metros por ciclo de paso
  return rig;
}

// ---------- Animación ----------
const pulse = (c, a, b, d, e) => sstep(a, b, c) * (1 - sstep(d, e, c));

// a: { rig, mode: 'walk' | 'drink' | 'graze' | 'watch', phase, cps (ciclos de paso por segundo) }
export function animateAnimal(a, t, dt, moving) {
  const r = a.rig, p = a.phase || 0, walking = a.mode === 'walk' || moving;

  // paso: secuencia lateral, apoyo 62 % del ciclo
  if (walking) a.cycle = ((a.cycle ?? p) + dt * (a.mode === 'walk' ? a.cps : 0.75)) % 1;
  for (const leg of r.legs) {
    let swing = 0, flex = 0;
    if (walking) {
      const q = (a.cycle + leg.phase) % 1, st = 0.62;
      if (q < st) swing = lerp(r.A, -r.A, q / st);
      else { const u = (q - st) / (1 - st); swing = lerp(-r.A, r.A, u * u * (3 - 2 * u)); flex = Math.sin(Math.PI * u); }
    }
    leg.joints.forEach((j, i) => { j.rotation.z = leg.rest[i] + (i === 0 ? swing : 0) + flex * leg.flex[i]; });
  }
  r.body.position.y = walking ? r.bob * Math.sin(a.cycle * 4 * Math.PI) : 0.006 * Math.sin(t * 0.9 + p);
  r.body.rotation.x = walking ? 0.02 * Math.sin(a.cycle * 2 * Math.PI) : 0.012 * Math.sin(t * 0.33 + p * 2);

  // ciclo de beber / pastar: baja, se mantiene, vuelve
  let down = 0, up = 0;
  if (!walking && (a.mode === 'drink' || a.mode === 'graze')) {
    const c = (t / (a.period || 16) + p) % 1;
    if (r.trunk) { down = pulse(c, 0.02, 0.2, 0.42, 0.52); up = pulse(c, 0.5, 0.6, 0.74, 0.86); }
    else down = pulse(c, 0.02, 0.16, 0.74, 0.88);
  }
  a.dip = down;

  if (r.trunk) {
    r.head.rotation.z = r.headRest + (r.headDrink - r.headRest) * down + 0.1 * up + 0.015 * Math.sin(t * 0.7 + p)
      + (walking ? 0.03 * Math.sin(a.cycle * 4 * Math.PI) : 0);
    r.head.rotation.y = a.mode === 'watch' ? 0.25 * Math.sin(t * 0.3 + p) : 0.04 * Math.sin(t * 0.4 + p);
    r.jaw.rotation.z = 0.03 + 0.1 * up;
    const T = r.TRUNK;
    r.trunk.forEach((g, i) => {
      const sway = i > 6 ? 0.045 * Math.sin(t * 1.1 + p + i * 0.6) * (1 - down) : 0;
      g.rotation.z = T.rest[i] + (T.down[i] - T.rest[i]) * down + (T.curl[i] - T.rest[i]) * up + sway;
      g.rotation.x = i > 7 ? 0.05 * Math.sin(t * 0.8 + p * 3 + i) * (1 - down) : 0;
    });
  } else {
    const nibble = a.mode === 'graze' ? 0.04 * Math.sin(t * 6 + p) * down : 0;
    r.neck.rotation.z = r.neckRest + (r.neckDown - r.neckRest) * down + (walking ? 0.05 * Math.sin(a.cycle * 4 * Math.PI) : 0.02 * Math.sin(t * 0.6 + p));
    r.head.rotation.z = r.headRest + (r.headDown - r.headRest) * down + nibble;
    const look = a.mode === 'watch' ? 0.55 * Math.sin(t * 0.33 + p) + 0.2 * Math.sin(t * 0.9 + p * 2) : 0.1 * Math.sin(t * 0.4 + p) * (1 - down);
    r.neck.rotation.y = look * 0.5;
    r.head.rotation.y = look * 0.5;
    if (r.jaw) r.jaw.rotation.z = r.jawRest - (a.mode === 'graze' ? 0.08 * Math.max(0, Math.sin(t * 6 + p)) * down : 0) - (r.pant ? 0.03 + 0.025 * Math.sin(t * 5) : 0);
  }

  // orejas: aleteo o sacudidas sueltas
  for (const e of r.ears) {
    const flick = Math.max(0, Math.sin(t * (e.rate || 1.3) + p * 5 + e.side)) ** (e.sharp || 2);
    e.g.rotation.y = e.side * (e.rest + (e.amp ?? 0.3) * flick);
  }
  // cola
  r.tail.forEach((g, i) => {
    g.rotation.z = r.tailRest[i] + (walking ? 0.04 * Math.sin(a.cycle * 4 * Math.PI + i) : 0);
    g.rotation.x = (0.1 + 0.12 * i) * Math.sin(t * (r.tailRate || 1.6) + p * 4 - i * 0.5) * (0.5 + 0.5 * Math.sin(t * 0.21 + p));
  });
}

// ============================================================
// Figura humana de referencia: 1,75 m, de pie, mirando hacia +X. Tono neutro, como una
// figura de museo: sirve para dar escala, no es un personaje de la escena.
// ============================================================
export function makeHuman() {
  const root = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flat = (hex) => { const col = C(hex); return (c, v, up, side, s, j) => { c.copy(col).multiplyScalar((s.shade || 1) * (1 + (hash2(v * 31 + j, j) - 0.5) * 0.03)); }; };
  const SKIN = '#e9e2d6', SHIRT = '#f4f2ec', TROUSERS = '#b9b6ae', SHOE = '#77746e', HAIR = '#8f8b84';
  const add = (parent, geo, x = 0, y = 0, z = 0) => { const m = M(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // tronco (eje vertical: "up" = espalda, "dn" = pecho, rz = medio ancho)
  add(root, loft([
    S(0, 0.82, 0.07, 0.07, 0.1, { shade: 0.9 }), S(0, 0.9, 0.11, 0.105, 0.17, { shade: 0.9 }), S(0, 0.98, 0.115, 0.11, 0.175, { shade: 0.9 }),
  ], { tone: flat(TROUSERS), sides: 14, smooth: 2 }));
  add(root, loft([
    S(0, 0.95, 0.112, 0.108, 0.172), S(0, 1.07, 0.1, 0.105, 0.152), S(0.005, 1.24, 0.115, 0.125, 0.172),
    S(0, 1.38, 0.11, 0.115, 0.19), S(0, 1.445, 0.075, 0.075, 0.115), S(0, 1.47, 0.05, 0.05, 0.06),
  ], { tone: flat(SHIRT), sides: 14, smooth: 3 }));
  // cuello y cabeza
  add(root, loft([S(0, 1.44, 0.05, 0.052, 0.052), S(0.005, 1.53, 0.048, 0.05, 0.05)], { tone: flat(SKIN), sides: 10 }));
  add(root, loft([
    S(0.01, 1.5, 0.05, 0.055, 0.05), S(0.015, 1.545, 0.08, 0.088, 0.066), S(0.015, 1.615, 0.094, 0.098, 0.076),
    S(0.012, 1.69, 0.092, 0.09, 0.075, { shade: 0.62 }), S(0.008, 1.735, 0.062, 0.058, 0.052, { shade: 0.6 }), S(0.006, 1.75, 0.02, 0.02, 0.018, { shade: 0.6 }),
  ], { tone: flat(SKIN), sides: 14, smooth: 3 }));
  // pelo, nariz y orejas
  add(root, solid(new THREE.SphereGeometry(0.098, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1, 0.82), HAIR), -0.004, 1.655, 0).rotation.z = 0.5;
  add(root, solid(new THREE.SphereGeometry(0.016, 8, 6).scale(1.3, 1.5, 1), SKIN), 0.108, 1.6, 0);
  for (const s of [1, -1]) add(root, solid(new THREE.SphereGeometry(0.02, 8, 6).scale(0.6, 1.3, 0.5), SKIN), 0.005, 1.6, 0.078 * s);

  for (const s of [1, -1]) {
    // brazo: manga corta, antebrazo algo flexionado, mano
    const arm = new THREE.Group();
    arm.position.set(0, 1.39, 0.2 * s); arm.rotation.x = -0.09 * s; arm.rotation.z = s > 0 ? -0.05 : 0.08;
    root.add(arm);
    add(arm, limb(0.15, [0.052, 0.052, 0.05], [0.047, 0.047, 0.045], { tone: flat(SHIRT), sides: 10 }));
    add(arm, limb(0.15, [0.043, 0.043, 0.041], [0.038, 0.038, 0.036], { tone: flat(SKIN), sides: 10 }), 0, -0.14, 0);
    const fore = new THREE.Group();
    fore.position.y = -0.29; fore.rotation.z = s > 0 ? 0.2 : 0.12;
    arm.add(fore);
    add(fore, limb(0.25, [0.038, 0.038, 0.036], [0.027, 0.027, 0.025], { tone: flat(SKIN), sides: 10 }));
    add(fore, solid(new THREE.SphereGeometry(1, 8, 6).scale(0.03, 0.075, 0.018), SKIN), 0.005, -0.31, 0);
    // pierna: pantalón, zapato
    const leg = new THREE.Group();
    leg.position.set(0, 0.9, 0.092 * s); leg.rotation.x = -0.03 * s; leg.rotation.z = s > 0 ? 0.04 : -0.03;
    root.add(leg);
    add(leg, limb(0.43, [0.082, 0.085, 0.08], [0.056, 0.058, 0.054], { tone: flat(TROUSERS), sides: 12, s0: { shade: 0.9 }, s1: { shade: 0.95 } }));
    const shin = new THREE.Group();
    shin.position.y = -0.43; shin.rotation.z = s > 0 ? -0.04 : 0.03;
    leg.add(shin);
    add(shin, limb(0.4, [0.056, 0.058, 0.054], [0.042, 0.046, 0.04], { tone: flat(TROUSERS), sides: 12, mid: [0.05, 0.058, 0.05] }));
    add(shin, loft([
      S(-0.07, -0.445, 0.04, 0.03, 0.042), S(0.02, -0.44, 0.05, 0.03, 0.046), S(0.12, -0.452, 0.034, 0.022, 0.046), S(0.18, -0.46, 0.014, 0.012, 0.03),
    ], { tone: flat(SHOE), sides: 10, smooth: 2 }));
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}

// ============================================================
// Ave limícola pequeña (~0,4 m): patas largas, cuello en S y pico fino. En Somosaguas hay restos
// de aves sin determinar; la forma es inventada.
// ============================================================
export function makeWader() {
  const root = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flat = (hex, hex2) => { const a = C(hex), b = C(hex2 || hex); return (c, v, up) => { c.copy(b).lerp(a, sstep(-0.2, 0.5, up)); }; };
  for (const s of [1, -1]) root.add(at(M(solid(new THREE.CylinderGeometry(0.005, 0.006, 0.24, 5).translate(0, 0.12, 0), '#3a342c'), mat), -0.01, 0, 0.022 * s));
  const body = at(new THREE.Group(), 0, 0.25, 0);
  root.add(body);
  body.add(M(loft([S(-0.14, 0.01, 0.008, 0.008, 0.008), S(-0.07, 0.005, 0.04, 0.035, 0.03), S(0.01, 0, 0.055, 0.05, 0.045), S(0.08, 0.01, 0.038, 0.036, 0.032), S(0.12, 0.02, 0.016, 0.016, 0.016)],
    { tone: flat('#8d8a82', '#f3f1ea'), sides: 10, smooth: 2 }), mat));
  const neck = at(new THREE.Group(), 0.09, 0.02, 0, 1.15);
  body.add(neck);
  neck.add(M(loft([S(-0.02, 0, 0.02, 0.02, 0.02), S(0.07, 0, 0.014, 0.014, 0.014), S(0.15, 0, 0.012, 0.012, 0.012)], { tone: flat('#f3f1ea'), sides: 7 }), mat));
  const head = at(new THREE.Group(), 0.15, 0, 0, -1.2);
  neck.add(head);
  head.add(at(M(solid(new THREE.SphereGeometry(0.022, 8, 6), '#f3f1ea'), mat), 0.012, 0, 0));
  head.add(at(M(solid(new THREE.ConeGeometry(0.006, 0.075, 5).rotateZ(-Math.PI / 2).translate(0.065, 0, 0), '#2d2822'), mat), 0, -0.003, 0));
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, neck, head };
}
export function animateWader(w, t) {
  // picotea el fondo cada pocos segundos y, entre medias, otea
  const c = (t / w.period + w.phase) % 1, d = pulse(c, 0.0, 0.06, 0.1, 0.16) + pulse(c, 0.2, 0.26, 0.3, 0.36);
  w.rig.neck.rotation.z = 1.15 - 1.75 * d;
  w.rig.head.rotation.z = -1.2 + 0.7 * d;
  w.rig.body.rotation.z = -0.5 * d;
  w.rig.head.rotation.y = 0.5 * Math.sin(t * 0.7 + w.phase * 9) * (1 - d);
}
