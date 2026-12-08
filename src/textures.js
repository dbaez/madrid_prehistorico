import * as THREE from 'three';

// Texturas generadas por código (nada se descarga). Todas son repetibles.

function finish(canvas, anisotropy = 4) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grano del suelo: ruido periódico en gris claro + motas
export function detailTexture(S = 256) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S), r = rng(7);
  const lat = [8, 16, 32, 64].map((L) => ({ L, v: Float32Array.from({ length: L * L }, () => r()) }));
  const sample = ({ L, v }, x, y) => {
    const fx = (x / S) * L, fy = (y / S) * L, xi = Math.floor(fx), yi = Math.floor(fy);
    const u = fx - xi, w = fy - yi, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
    const g = (i, j) => v[((i % L) + L) % L + L * (((j % L) + L) % L)];
    return g(xi, yi) * (1 - su) * (1 - sw) + g(xi + 1, yi) * su * (1 - sw) + g(xi, yi + 1) * (1 - su) * sw + g(xi + 1, yi + 1) * su * sw;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let n = 0, a = 0.5;
    for (const l of lat) { n += a * sample(l, x, y); a *= 0.5; }
    let g = 0.8 + 0.28 * n;
    const s = r();
    if (s > 0.992) g *= 0.72; else if (s < 0.006) g *= 1.12;
    const k = (y * S + x) * 4, val = Math.max(0, Math.min(255, g * 255));
    img.data[k] = img.data[k + 1] = img.data[k + 2] = val; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finish(c);
}

// Barro cuarteado: bordes de celdas de Voronoi, repetible
export function crackTexture(S = 256, N = 46) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S), r = rng(23);
  const pts = Array.from({ length: N }, () => [r() * S, r() * S, 0.9 + r() * 0.1]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9, tone = 1;
    for (const [px, py, tn] of pts) {
      let dx = Math.abs(x - px), dy = Math.abs(y - py);
      if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
      const d = Math.hypot(dx, dy);
      if (d < d1) { d2 = d1; d1 = d; tone = tn; } else if (d < d2) d2 = d;
    }
    const e = Math.min(1, (d2 - d1) / 2.2);       // 0 en la grieta
    const g = (0.42 + 0.58 * e) * tone;
    const k = (y * S + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = g * 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finish(c);
}

// ---------- Texturas de detalle (segunda tanda) ----------
function grayCanvas(S, fn) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4, v = Math.max(0, Math.min(255, fn(x, y) * 255));
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { c, ctx };
}
function periodicNoise(S, r, cells) {
  const lat = cells.map((L) => ({ L, v: Float32Array.from({ length: L * L }, () => r()) }));
  return (x, y) => {
    let n = 0, a = 0.5, tot = 0;
    for (const { L, v } of lat) {
      const fx = (x / S) * L, fy = (y / S) * L, xi = Math.floor(fx), yi = Math.floor(fy);
      const u = fx - xi, w = fy - yi, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
      const g = (i, j) => v[(i % L) + L * (j % L)];
      n += a * (g(xi, yi) * (1 - su) * (1 - sw) + g(xi + 1, yi) * su * (1 - sw) + g(xi, yi + 1) * (1 - su) * sw + g(xi + 1, yi + 1) * su * sw);
      tot += a; a *= 0.5;
    }
    return n / tot;
  };
}

// Suelo de arena y grava: grano, manchas y cantos con su sombra. Sirve de color y de relieve.
export function soilTexture(S = 512) {
  const r = rng(41), noise = periodicNoise(S, r, [6, 12, 24, 48, 96]);
  const col = new Float32Array(S * S), hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = noise(x, y), g = (r() - 0.5);
    col[y * S + x] = 0.74 + 0.3 * n + g * 0.1;
    hgt[y * S + x] = 0.35 + 0.3 * n + g * 0.12;
  }
  for (let i = 0; i < 1400; i++) {          // cantos y gravilla
    const cx = r() * S, cy = r() * S, rad = 1 + r() * r() * 5.5, tone = 0.78 + r() * 0.4, R = Math.ceil(rad + 2);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy) / rad, k = (((cy + dy) | 0) + S) % S * S + ((((cx + dx) | 0) + S) % S);
      if (d < 1) {
        const dome = Math.sqrt(1 - d * d);
        col[k] = tone * (0.9 + 0.12 * dome);          // el volumen lo da el relieve, no la pintura
        hgt[k] = Math.max(hgt[k], 0.45 + 0.55 * dome);
      } else if (d < 1.25) col[k] *= 0.9;               // borde algo más oscuro
    }
  }
  const a = grayCanvas(S, (x, y) => col[y * S + x]), b = grayCanvas(S, (x, y) => hgt[y * S + x]);
  return { map: finish(a.c, 8), bump: finish(b.c, 4) };
}

// Pradera: manchas de verdor y briznas
export function grassTexture(S = 512) {
  const r = rng(77), noise = periodicNoise(S, r, [5, 10, 20, 40]);
  const { c, ctx } = grayCanvas(S, (x, y) => 0.66 + 0.34 * noise(x, y) + (r() - 0.5) * 0.08);
  for (let i = 0; i < 16000; i++) {
    const x = r() * S, y = r() * S, l = 3 + r() * 8, a = -Math.PI / 2 + (r() - 0.5) * 1.2, g = 110 + Math.floor(r() * 145);
    ctx.strokeStyle = `rgba(${g},${g},${g},0.4)`; ctx.lineWidth = 0.7 + r() * 0.7;
    for (const [ox, oy] of [[0, 0], [S, 0], [0, S], [-S, 0], [0, -S]]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); ctx.stroke();
    }
  }
  return finish(c, 8);
}

// Follaje y corteza: moteado de luces y sombras
export function dappleTexture(S = 256) {
  const r = rng(13), noise = periodicNoise(S, r, [4, 8, 16, 32]);
  const { c, ctx } = grayCanvas(S, (x, y) => 0.7 + 0.3 * noise(x, y));
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = r() * S, rad = 1.5 + r() * 5, g = 90 + Math.floor(r() * 165);
    ctx.fillStyle = `rgba(${g},${g},${g},0.35)`;
    for (const [ox, oy] of [[0, 0], [S, 0], [0, S], [-S, 0], [0, -S]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, rad, 0, 6.3); ctx.fill(); }
  }
  return finish(c, 2);
}

// Fachada: filas de ventanas, algunas con reflejo, y planta baja
const facades = {};
export function facadeTexture(cols = 5, rows = 7, glass = false) {
  const key = `${cols}x${rows}${glass}`;
  if (facades[key]) return facades[key];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), r = rng(cols * 31 + rows);
  ctx.fillStyle = glass ? '#cfdbe4' : '#f3efe6'; ctx.fillRect(0, 0, S, S);
  const m = 10, cw = (S - 2 * m) / cols, ch = (S - 2 * m) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = m + i * cw, y = m + j * ch, ground = j === rows - 1 && !glass;
    if (glass) {
      const g = 120 + Math.floor(r() * 70);
      ctx.fillStyle = `rgb(${g - 30},${g},${g + 25})`; ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
    } else {
      const lit = r() < 0.18, g = lit ? 150 + Math.floor(r() * 50) : 60 + Math.floor(r() * 40);
      ctx.fillStyle = ground ? '#6b5f55' : `rgb(${g - 12},${g},${g + 16})`;
      ctx.fillRect(x + cw * (ground ? 0.12 : 0.28), y + ch * 0.2, cw * (ground ? 0.76 : 0.44), ch * (ground ? 0.8 : 0.58));
      if (!ground) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x + cw * 0.24, y + ch * 0.14, cw * 0.52, ch * 0.06);   // dintel
        if (r() < 0.6) { ctx.fillStyle = 'rgba(40,36,32,0.55)'; ctx.fillRect(x + cw * 0.2, y + ch * 0.76, cw * 0.6, ch * 0.05); } // balcón
      }
    }
  }
  if (!glass) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, S - 5, S, 5); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 3, S, 4); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (facades[key] = t);
}

// Tejado de teja: hileras
export function tileTexture(S = 128) {
  const r = rng(3);
  const { c } = grayCanvas(S, (x, y) => (0.78 + 0.22 * Math.abs(Math.sin((y / S) * Math.PI * 14))) * (0.9 + 0.2 * r()));
  return finish(c, 2);
}
