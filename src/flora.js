import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Vegetación low-poly generada por código, en metros reales. Cada especie es una
// sola geometría con colores por vértice, pensada para dibujarse por instancias.
// Las siluetas del Mioceno son licencia artística (ver docs/ficha_paleoambiental.md).

// Colorea una geometría: tono base, variación por cara y sombra hacia la base.
function paint(geo, hex, rnd, { jitter = 0.07, grad = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), c = new THREE.Color(hex);
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, dy = Math.max(1e-6, g.boundingBox.max.y - y0);
  for (let i = 0; i < n; i += 3) {
    const f = 1 + (rnd() - 0.5) * 2 * jitter;
    for (let k = 0; k < 3; k++) {
      const m = f * (1 - grad * (1 - (pos.getY(i + k) - y0) / dy));
      col[(i + k) * 3] = c.r * m; col[(i + k) * 3 + 1] = c.g * m; col[(i + k) * 3 + 2] = c.b * m;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const blob = (r, sy = 1) => new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1);
const merge = (parts) => { const g = mergeGeometries(parts); g.computeVertexNormals(); return g; };

// ---- Hoy ----
export function encina(rnd) {
  const parts = [paint(new THREE.CylinderGeometry(0.28, 0.45, 3.4, 4, 1, true).translate(0, 1.7, 0), '#5b4632', rnd)];
  const n = 3 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(), r = 2.5 + rnd() * 1.0, d = i === 0 ? 0 : 1.5 + rnd() * 0.7;
    parts.push(paint(blob(r, 0.78).rotateY(rnd() * 3).translate(Math.cos(a) * d, 5.0 + rnd() * 1.4, Math.sin(a) * d),
      pick(rnd, ['#4f6532', '#465b2c', '#5a7038', '#3f5328']), rnd, { grad: 0.3 }));
  }
  return merge(parts);
}
export function pino(rnd) {
  const lean = (rnd() - 0.5) * 0.14;
  const parts = [paint(new THREE.CylinderGeometry(0.2, 0.38, 11.5, 4, 1, true).translate(0, 5.75, 0).rotateZ(lean), '#7d5139', rnd)];
  const topX = -Math.sin(lean) * 11.5;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rnd(), d = 1.5 + rnd() * 0.8;
    parts.push(paint(blob(3.4 + rnd() * 1.2, 0.36).rotateY(rnd() * 3).translate(topX + Math.cos(a) * d, 11.6 + rnd() * 1.1, Math.sin(a) * d),
      pick(rnd, ['#2f5c38', '#3a6b3f', '#2a5233']), rnd, { grad: 0.35 }));
  }
  return merge(parts);
}
export function chopo(rnd) {
  const parts = [paint(new THREE.CylinderGeometry(0.16, 0.26, 4, 4, 1, true).translate(0, 2, 0), '#6d5a45', rnd)];
  parts.push(paint(blob(1.9, 2.3).translate(0, 7.2, 0), '#7ea24a', rnd, { grad: 0.3 }));
  parts.push(paint(blob(1.3, 2.4).rotateY(1).translate(0.3, 11.2, 0.2), '#8db254', rnd, { grad: 0.2 }));
  return merge(parts);
}

// ---- Hace 14 Ma ----
// Árbol de copa plana, tipo acacia: tronco que se abre en ramas, cada una con su parasol
export function parasol(rnd, big = true) {
  const parts = [], h = big ? 3.2 + rnd() * 0.8 : 2.2, lean = (rnd() - 0.5) * 0.2;
  parts.push(paint(new THREE.CylinderGeometry(0.17, 0.33, h, 5).translate(0, h / 2, 0).rotateZ(lean), '#6b5139', rnd));
  const tx = -Math.sin(lean) * h, ty = Math.cos(lean) * h;
  const greens = ['#7c8a3e', '#8b9746', '#6f7f38', '#96a04c'];
  const disc = (r, x, y, z) => parts.push(paint(
    new THREE.CylinderGeometry(r, r * 0.62, 0.75, 7).rotateZ((rnd() - 0.5) * 0.16).rotateY(rnd() * 3).translate(x, y, z),
    pick(rnd, greens), rnd, { grad: 0.4 }));
  if (!big) { disc(2.4, tx, ty + 0.5, 0); return merge(parts); }
  const nb = 3 + Math.floor(rnd() * 2);
  let topY = 0;
  for (let i = 0; i < nb; i++) {
    const az = (i / nb) * Math.PI * 2 + rnd() * 0.6, tilt = 0.75 + rnd() * 0.3, len = 2.6 + rnd() * 1.0;
    parts.push(paint(new THREE.CylinderGeometry(0.08, 0.15, len, 4).translate(0, len / 2, 0).rotateZ(-tilt).rotateY(az).translate(tx, ty - 0.1, 0), '#6b5139', rnd));
    const ex = Math.sin(tilt) * len, ey = Math.cos(tilt) * len;
    const x = tx + Math.cos(az) * ex, z = -Math.sin(az) * ex, y = ty + ey;
    disc(2.6 + rnd() * 1.0, x, y + 0.3, z);
    topY = Math.max(topY, y);
  }
  disc(3.2 + rnd() * 0.8, tx, topY + 1.0, 0);
  return merge(parts);
}
export function deadTree(rnd) {
  const parts = [paint(new THREE.CylinderGeometry(0.1, 0.3, 4.2, 5).translate(0, 2.1, 0).rotateZ(0.08), '#8f8375', rnd)];
  for (let i = 0; i < 5; i++) {
    const len = 1.4 + rnd() * 1.6, y = 2.2 + rnd() * 1.8;
    parts.push(paint(new THREE.CylinderGeometry(0.03, 0.09, len, 4).translate(0, len / 2, 0)
      .rotateZ(-(0.6 + rnd() * 0.7)).rotateY(rnd() * 6.3).translate(0, y, 0), '#9a8e80', rnd));
  }
  return merge(parts);
}
export function shrub(rnd, tall = false) {
  const parts = [], n = tall ? 2 : 3 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.3, d = i === 0 ? 0 : 0.45 + rnd() * 0.4, r = tall ? 0.5 + rnd() * 0.2 : 0.55 + rnd() * 0.35;
    parts.push(paint(blob(r, tall ? 1.5 : 0.72).rotateY(rnd() * 3).translate(Math.cos(a) * d, r * (tall ? 1.3 : 0.6), Math.sin(a) * d),
      pick(rnd, ['#8a8f58', '#7d8450', '#9a9a62', '#727a48']), rnd, { grad: 0.35 }));
  }
  return merge(parts);
}
export function fallenLog(rnd) {
  const parts = [paint(new THREE.CylinderGeometry(0.16, 0.26, 4.6, 5).rotateZ(Math.PI / 2).translate(0, 0.2, 0), '#8f8172', rnd, { jitter: 0.1 })];
  for (let i = 0; i < 3; i++) {
    const len = 0.7 + rnd() * 0.9;
    parts.push(paint(new THREE.CylinderGeometry(0.04, 0.09, len, 4).translate(0, len / 2, 0).rotateX((rnd() - 0.5) * 1.6).translate(-1.6 + i * 1.5, 0.25, 0), '#9a8e80', rnd));
  }
  return merge(parts);
}
export function rock(rnd) {
  return merge([paint(new THREE.DodecahedronGeometry(0.5, 0).scale(1, 0.6, 0.8).rotateY(rnd() * 3).translate(0, 0.18, 0), '#a39684', rnd, { jitter: 0.12 })]);
}

// Mata de hojas finas (pasto seco o carrizo). Normales hacia arriba: luz uniforme.
export function tuft(rnd, { blades, hMin, hMax, width, spread, base, tip }) {
  const pos = [], col = [], nor = [], cb = new THREE.Color(base), ct = new THREE.Color(tip);
  for (let i = 0; i < blades; i++) {
    const a = rnd() * 6.3, d = rnd() * spread, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = hMin + rnd() * (hMax - hMin), az = rnd() * 6.3, lean = 0.1 + rnd() * 0.35;
    const wx = Math.cos(az) * width, wz = Math.sin(az) * width;
    const tx = x + Math.cos(az + 1.57) * h * lean, tz = z + Math.sin(az + 1.57) * h * lean, f = 0.85 + rnd() * 0.3;
    pos.push(x - wx, 0, z - wz, x + wx, 0, z + wz, tx, h, tz);
    col.push(cb.r * f, cb.g * f, cb.b * f, cb.r * f, cb.g * f, cb.b * f, ct.r * f, ct.g * f, ct.b * f);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

// Material con colores por vértice y balanceo por el viento (más cuanto más alto).
export function foliageMaterial(uTime, sway, o = {}) {
  const m = new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: !o.smooth, side: o.doubleSide ? THREE.DoubleSide : THREE.FrontSide, map: o.map || null,
  });
  if (o.map) m.color.setScalar(1.6);   // compensa el oscurecimiento medio de la textura
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swPh = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
        float swA = ${sway.toFixed(4)} * max(transformed.y, 0.0);
        transformed.x += sin(uTime * 1.3 + swPh) * swA;
        transformed.z += cos(uTime * 1.05 + swPh * 1.3) * swA * 0.6;
      #endif`);
  };
  m.customProgramCacheKey = () => 'sway' + sway + (o.map ? 'm' : '');
  return m;
}
