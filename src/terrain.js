// Relieve PROVISIONAL, modelado a mano. hNow imita la Casa de Campo y su entorno
// (sustituir por el MDT05 del IGN cuando esté en data/). hMio es una reconstrucción.
// Coordenadas: x = este (+), z = sur (+), metros desde el centro del parque.

export const SIZE = 8000;   // lado del terreno, m
export const SEG = 256;     // celdas por lado
export const EX = 2;        // exageración vertical
export const BASE = 585;    // cota que se dibuja como y = 0
export const LEVEL_NOW = 610;
export const LEVEL_MIO = 615;
// El lago actual y la charca del Mioceno comparten sitio: es una licencia narrativa.
// Contorno real del lago de la Casa de Campo, trazado sobre el mapa de OpenStreetMap
// (© colaboradores de OpenStreetMap, ODbL). Metros respecto al centro: x al este, z al sur.
// Superficie del polígono 80 060 m² (oficial: 80 150 m²).
const LAKE_POLY = [[244,-133],[200,-173],[179,-175],[175,-155],[167,-148],[144,-149],[138,-160],[139,-174],[23,-171],[-2,-159],[-12,-137],[-21,-134],[-31,-121],[-31,-114],[-52,-99],[-131,-85],[-137,-80],[-131,-74],[-134,-68],[-140,-68],[-143,-77],[-151,-77],[-155,-70],[-167,-66],[-177,-46],[-176,-9],[-125,123],[-92,142],[-84,153],[35,166],[67,189],[99,182],[102,126],[108,103],[108,28],[93,-59],[87,-65],[90,-91],[100,-104],[117,-111],[236,-123]];
// r: radio que envuelve el lago entero (para mallas y repartos alrededor); la forma la da poly
export const LAKE = { x: 1300, z: 500, r: 285, level: 597, poly: LAKE_POLY };
// Distancia con signo a la orilla real (negativa dentro del agua)
export function lakeSD(x, z) {
  const px = x - LAKE.x, pz = z - LAKE.z, far = Math.hypot(px, pz);
  if (far > 720) return far - LAKE.r;
  let d2 = Infinity, inside = false;
  for (let i = 0, j = LAKE_POLY.length - 1; i < LAKE_POLY.length; j = i++) {
    const ax = LAKE_POLY[j][0], az = LAKE_POLY[j][1], bx = LAKE_POLY[i][0], bz = LAKE_POLY[i][1];
    const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez)));
    const qx = px - ax - ex * t, qz = pz - az - ez * t;
    d2 = Math.min(d2, qx * qx + qz * qz);
    if ((az > pz) !== (bz > pz) && px < ax + ((pz - az) / (bz - az)) * ex) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d2);
}
// "Radio" equivalente: LAKE.r en la orilla, LAKE.r + k a k metros de ella. El terreno y el agua dibujan
// la orilla unos metros por fuera de este valor, de ahí el margen.
export const lakeDist = (x, z) => LAKE.r + lakeSD(x, z) + 7;
export const POND = { x: 1300, z: 500, r: 60, depth: 4, dry: 1.0, wet: 2.4 };
export const RIVER_LEVEL = 583;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = (x, z, cx, cz, s) =>
  Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));

// La malla se densifica alrededor del lago / charca: celdas de ~5 m allí, ~45 m lejos.
const WK = 8, WW = 220;
const warp = (v, c) => v + WK * WW * Math.tanh((v - c) / WW);
export const warpX = (x) => warp(x, POND.x);
export const warpZ = (z) => warp(z, POND.z);
export function unwarp(p, c) {
  let lo = -SIZE, hi = SIZE;
  for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (warp(m, c) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function hash(i, j) {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi);
  const c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, z * f); a *= 0.5; f *= 2; }
  return s; // ~0..0.94
}

// 0 en el interior, 1 en el borde: funde el terreno con el suelo lejano.
export function edge(x, z) {
  return sstep(SIZE / 2 - 900, SIZE / 2 - 100, Math.max(Math.abs(x), Math.abs(z)));
}

// ---------- Hoy ----------
export const riverX = (z) => 1880 + 70 * Math.sin(z / 900) + 40 * Math.sin(z / 370 + 1);
export const meaquesZ = (x) => 650 + 120 * Math.sin(x / 700);

// 1 dentro del parque, 0 fuera (borde suave e irregular)
export function park(x, z) {
  const n = (fbm(x / 600 + 3, z / 600) - 0.47) * 500;
  return Math.min(
    sstep(-3400, -3150, x + n), sstep(riverX(z) - 90, riverX(z) - 170, x),
    sstep(-2750, -2500, z + n), sstep(2600, 2350, z + n));
}
// Franja verde de la orilla este: Parque del Oeste y Campo del Moro
export function eastGreen(x, z) {
  const d = x - riverX(z);
  return sstep(50, 110, d) * sstep(560, 470, d) * sstep(-2700, -2500, z) * sstep(1050, 950, z);
}
export function urban(x, z) {
  return park(x, z) < 0.5 && eastGreen(x, z) < 0.5 && Math.abs(x - riverX(z)) > 120;
}

export function hNow(x, z) {
  let h = 637 - 0.026 * clamp(x, -2600, 1500);
  h += 35 * gauss(x, z, -200, -700, 450);            // cerro Garabitas
  h += 14 * gauss(x, z, -1500, 300, 600);
  h -= 18 * Math.exp(-(((z - meaquesZ(x)) / 220) ** 2));   // arroyo Meaques
  const zAntequina = -150 + 100 * Math.sin(x / 600 + 1);
  h -= 10 * Math.exp(-(((z - zAntequina) / 180) ** 2));
  h += (fbm(x / 400, z / 400) - 0.47) * 16;
  // Valle del Manzanares y cornisa de la ciudad al este
  const d = x - riverX(z);
  if (d < 0) h += (RIVER_LEVEL - h) * (1 - sstep(110, 420, -d));
  else h = RIVER_LEVEL + 52 * sstep(150, 650, d) + (fbm(x / 300, z / 300) - 0.47) * 6 * sstep(400, 900, d);
  // Lago
  const dl = lakeDist(x, z);
  h += (LAKE.level - 1.5 - h) * (1 - sstep(LAKE.r, LAKE.r + 60, dl));
  return h + (LEVEL_NOW - h) * edge(x, z);
}

// ---------- Hace 14 Ma ----------
// Cauces secos trenzados que bajan de la sierra hacia el sureste. 1 en el eje, 0 fuera.
export function channelMio(x, z) {
  const w = 3 * fbm(x / 700, z / 700);
  const c1 = Math.abs(Math.sin((x * 0.8 - z * 0.6) / 180 + w));
  const c2 = Math.abs(Math.sin((x * 0.8 - z * 0.6) / 97 + w * 1.7 + 2));
  return Math.max(sstep(0.16, 0, c1), 0.6 * sstep(0.1, 0, c2) * sstep(0.2, 0.5, c1));
}
// Cauce que entra en la charca desde el noroeste
export function inlet(x, z) {
  const u = (x - POND.x) * 0.6 + (z - POND.z) * 0.8;
  const v = (x - POND.x) * 0.8 - (z - POND.z) * 0.6;
  return Math.exp(-(((v - 25 * Math.sin(u / 90)) / 9) ** 2)) * sstep(-650, -450, u) * (1 - sstep(-45, 5, u));
}
// Manchas de pasto seco (0..1): la usan el color del suelo y la colocación de las matas
export const straw = (x, z) => sstep(0.45, 0.62, fbm(x / 220 + 31, z / 220 + 7));

export function hMio(x, z) {
  let h = LEVEL_MIO - 0.004 * clamp(x, -3000, 3000) - 0.007 * clamp(z, -3000, 3000);
  h += (fbm(x / 900, z / 900) - 0.47) * 9 + (fbm(x / 260 + 5, z / 260) - 0.47) * 3;
  h -= 2.6 * channelMio(x, z) * sstep(70, 130, Math.hypot(x - POND.x, z - POND.z));
  h -= 1.8 * inlet(x, z);
  h -= POND.depth * gauss(x, z, POND.x, POND.z, POND.r * 0.7);
  return h + (LEVEL_MIO - h) * edge(x, z);
}

export const toY = (h) => (h - BASE) * EX;
