import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  SIZE, SEG, LEVEL_NOW, LEVEL_MIO, LAKE, lakeDist, POND, RIVER_LEVEL,
  sstep, fbm, edge, hNow, hMio, channelMio, inlet, straw, toY, warpX, warpZ, unwarp,
  park, eastGreen, riverX, meaquesZ,
} from './terrain.js';
import { makeAnimal, animateAnimal, makeHuman, makeWader, animateWader } from './animals.js';
import { PARADAS } from './paradas.js';
import { crackTexture, soilTexture, grassTexture, dappleTexture } from './textures.js';
import { waterMaterial, waterDisc, waterRibbon, NRIP } from './water.js';
import { makeSky, makeClouds, makeSierra, makeBirds, makeDragonflies } from './sky.js';
import * as flora from './flora.js';
import { makeMadrid } from './madrid.js';
import { makePost } from './post.js';
import { ATMOS, patchLight } from './atmos.js';
import { makeContactShadows, makeFootDust, makeDustDevil, DUST_SCALE } from './fx.js';
import { makeAmbience } from './audio.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const C = (hex) => new THREE.Color(hex);
const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HQ = new URLSearchParams(location.search).get('q') === 'high';
if (new URLSearchParams(location.search).get('clean')) document.body.classList.add('clean');   // sin interfaz   // sin rebaja automática de calidad
// Modo captura: solo la escena, sin rótulos, botones, ficha ni silueta humana (?captura o tecla H)
let clean = new URLSearchParams(location.search).has('captura');

// Estado: tCur = 0 hoy … 1 hace 14 Ma; sCur = 0 estación seca … 1 húmeda
let tCur = 0, sCur = 0, sTarget = 0;
let flightT = null;   // segundo del vuelo de dron en curso (null: no hay vuelo); activa la acción de los animales
const uTime = { value: 0 };

// Paletas: [hoy, Mioceno seco, Mioceno húmedo]
const SKY = {
  top: [C('#2f78c8'), C('#4d8fcf'), C('#4f7fa8')],
  mid: [C('#8fc0ea'), C('#a8c9de'), C('#a9bfcc')],
  hor: [C('#b9d8ee'), C('#f2d8a4'), C('#c6d6de')],
  sun: [C('#fff4dd'), C('#ffd9a0'), C('#fff0d8')],
  far: [C('#a3a48a'), C('#d0b27e'), C('#a9b56b')],
  dens: [0.00005, 0.000058, 0.00006],
  clouds: [0.75, 0.34, 0.95],
};
// Hoy: sol alto de mediodía. Mioceno: tarde de verano, sol bajo (~20°) desde el oeste-noroeste,
// que es por donde se pone en verano a esta latitud; ilumina la charca de lado y alarga las sombras.
const SUN_DIR = [V(-0.45, 0.8, 0.35).normalize(), V(-0.95, 0.36, -0.31).normalize()];
const mix3 = (out, arr, t, s) => out.copy(arr[1]).lerp(arr[2], s).lerpColors(arr[0], out.clone(), t);
const num3 = (arr, t, s) => lerp(arr[0], lerp(arr[1], arr[2], s), t);

// ---------- Render ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

let reflRT = null;   // destino del reflejo de la charca (se crea más abajo)

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, 0.00004);

const camera = new THREE.PerspectiveCamera(45, 1, 1, 60000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 6500;
controls.maxPolarAngle = 1.52;

// Posproceso (calor y salida de color). Si el dispositivo no llega, se pinta directo.
const post = makePost(renderer, scene, camera);
let usePost = true;

const hemi = new THREE.HemisphereLight('#dbe9ff', '#9a7b55', 1.1);
const sun = new THREE.DirectionalLight(0xffffff, 3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(HQ ? 4096 : 2048, HQ ? 4096 : 2048);
sun.shadow.camera.near = 500;
sun.shadow.camera.far = 7000;
sun.shadow.bias = -0.0004;
scene.add(hemi, sun, sun.target);
const sunDir = SUN_DIR[0].clone();

const sky = makeSky();
scene.add(sky.mesh);

// ---------- Terreno (malla densificada alrededor del lago / charca) ----------
const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
const n = pos.count, N1 = SEG + 1;
const P0x = warpX(-SIZE / 2), CPx = (warpX(SIZE / 2) - P0x) / SEG;
const P0z = warpZ(-SIZE / 2), CPz = (warpZ(SIZE / 2) - P0z) / SEG;
for (let k = 0; k <= SEG; k++) {
  const x = unwarp(P0x + k * CPx, POND.x), z = unwarp(P0z + k * CPz, POND.z);
  for (let j = 0; j <= SEG; j++) { pos.setX(k + N1 * j, x); pos.setZ(j + N1 * k, z); }
}
const yNow = new Float32Array(n), yMio = new Float32Array(n);
const cNow = new Float32Array(n * 3), cMio = new Float32Array(n * 3), cWet = new Float32Array(n * 3);
const aMud = new Float32Array(n);
geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
geo.setAttribute('aMud', new THREE.BufferAttribute(aMud, 1));
const pondDist = (x, z) => Math.hypot(x - POND.x, z - POND.z);

{
  // Hoy
  const grass = C('#86a04c'), dryGrass = C('#b3ad62'), grove = C('#58703a'), urbanC = C('#b9b3a8');
  const egGreen = C('#6f9346'), bank = C('#6a8f4a'), path = C('#dccfa6'), shore = C('#cdbf98'), bed = C('#3d6a66');
  // Hace 14 Ma
  const ochre = C('#cf9a5e'), red = C('#bd7c4e'), sand = C('#e6cf9c'), strawC = C('#d8c583'), pale = C('#ecdcb0');
  const damp = C('#8f9a56'), mud = C('#b89c78'), wetMud = C('#6a5540'), green = C('#7fa648');
  const c = new THREE.Color(), uv = geo.attributes.uv;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i), e = edge(x, z), dp = pondDist(x, z), dl = lakeDist(x, z);
    yNow[i] = toY(hNow(x, z));
    yMio[i] = toY(hMio(x, z));
    uv.setXY(i, x / 9, z / 9);

    // ---- Hoy: praderas y encinar del parque, ciudad alrededor ----
    const pk = park(x, z), eg = eastGreen(x, z), dr = Math.abs(x - riverX(z));
    c.copy(grass).lerp(dryGrass, sstep(0.35, 0.6, fbm(x / 300 + 7, z / 300)));
    c.lerp(grove, 0.5 * sstep(0.44, 0.52, fbm(x / 500, z / 500)));
    c.lerp(bank, 0.5 * Math.exp(-(((z - meaquesZ(x)) / 90) ** 2)));
    const ang = Math.atan2(z - LAKE.z, x - LAKE.x);
    const spoke = (1 - sstep(4, 9, Math.abs(Math.sin(1.5 * ang + 0.4)) * dl)) * sstep(LAKE.r + 30, LAKE.r + 40, dl);
    const ring = 1 - sstep(3.5, 7.5, Math.abs(dl - (LAKE.r + 32)));
    c.lerp(path, Math.max(spoke, ring) * 0.9);
    c.lerpColors(urbanC, c.clone(), pk);
    c.lerp(egGreen, eg * (0.75 + 0.25 * fbm(x / 200, z / 200)));
    c.lerp(bank, 0.85 * (1 - sstep(70, 150, dr)));
    c.lerp(shore, 1 - sstep(LAKE.r + 3, LAKE.r + 16, dl));
    c.lerp(bed, 1 - sstep(LAKE.r - 14, LAKE.r + 3, dl));
    c.lerp(SKY.far[0], e);
    c.toArray(cNow, i * 3);

    // ---- Estación seca: ocres y arena, pasto seco, cauces claros, barro cuarteado ----
    const ch = Math.max(channelMio(x, z) * sstep(70, 130, dp), inlet(x, z));
    c.copy(ochre).lerp(red, sstep(0.35, 0.6, fbm(x / 500, z / 500 + 3)));
    c.lerp(sand, 0.7 * sstep(0.5, 0.7, fbm(x / 140 + 9, z / 140)));
    c.lerp(strawC, 0.6 * straw(x, z));
    c.lerp(damp, 0.45 * (1 - sstep(60, 170, dp)));
    c.lerp(pale, 0.85 * ch);
    c.lerp(mud, 1 - sstep(58, 72, dp));
    c.lerp(wetMud, 1 - sstep(31, 39, dp));
    c.lerp(SKY.far[1], e);
    c.toArray(cMio, i * 3);
    aMud[i] = Math.max((1 - sstep(60, 74, dp)) * sstep(29, 36, dp), 0.55 * ch) * (0.45 + 0.55 * sstep(0.3, 0.6, fbm(x / 11, z / 11)));

    // ---- Estación húmeda: reverdece, más cerca del agua ----
    c.fromArray(cMio, i * 3).lerp(green, 0.5 + 0.3 * (1 - sstep(70, 260, dp)));
    c.lerp(wetMud, 0.5 * ch);
    c.lerp(wetMud, 1 - sstep(56, 66, dp));
    c.lerp(SKY.far[2], e);
    c.toArray(cWet, i * 3);
  }
}
// Textura del suelo: hierba en el presente, arena y grava en el Mioceno, cada una a dos escalas
// (detalle de cerca y manchas de lejos) para que no se note la repetición. La grava da además relieve.
const soil = soilTexture();
const uMud = { value: 0 }, uCrack = { value: crackTexture() }, uGrass = { value: grassTexture() }, uEra = { value: 0 };
// Orilla de la charca: nivel del agua y cuánto se nota (solo en el Mioceno)
const uLevel = { value: 0 }, uWetK = { value: 0 }, uPondC = { value: new THREE.Vector2(POND.x, POND.z) };
const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: soil.map, bumpMap: soil.bump, bumpScale: 0 });
terrMat.onBeforeCompile = (sh) => {
  sh.uniforms.uMud = uMud; sh.uniforms.uCrack = uCrack; sh.uniforms.uGrass = uGrass; sh.uniforms.uEra = uEra;
  Object.assign(sh.uniforms, { uLevel, uWetK, uPondC });
  sh.vertexShader = 'attribute float aMud;\nvarying float vMud, vTY;\nvarying vec2 vWxz;\n'
    + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMud = aMud; vWxz = position.xz; vTY = position.y;');
  sh.fragmentShader = 'uniform float uMud, uEra, uLevel, uWetK;\nuniform vec2 uPondC;\nuniform sampler2D uCrack, uGrass;\nvarying float vMud, vTY;\nvarying vec2 vWxz;\n'
    + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 sN = texture2D(map, vMapUv).rgb, sF = texture2D(map, vMapUv * 0.083 + 0.37).rgb;
      vec3 gN = texture2D(uGrass, vMapUv * 1.3).rgb, gF = texture2D(uGrass, vMapUv * 0.11 + 0.2).rgb;
      vec3 tex = mix(gN * (0.5 + 0.9 * gF), sN * (0.5 + 0.9 * sF), uEra);
      diffuseColor.rgb *= tex * 1.75;
      diffuseColor.rgb *= mix(vec3(1.0), texture2D(uCrack, vWxz / 3.4).rgb, clamp(vMud * uMud, 0.0, 1.0));
      // Orilla: franja de barro mojado justo sobre el agua y, algo más arriba, barro pisoteado con huellas
      float above = vTY - uLevel;
      float nearP = (1.0 - smoothstep(110.0, 160.0, length(vWxz - uPondC))) * uWetK;
      float damp = (1.0 - smoothstep(0.02, 0.55, above)) * nearP;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.58, 0.56, 0.55), damp);
      float band = (1.0 - smoothstep(0.4, 2.4, above)) * step(-0.05, above) * nearP;
      if (band > 0.01) {
        vec2 cl = floor(vWxz / 0.8), fr = fract(vWxz / 0.8);
        float h1 = fract(sin(dot(cl, vec2(41.3, 289.1))) * 15731.7), h2 = fract(sin(dot(cl, vec2(12.9, 78.2))) * 43758.5);
        float an = h1 * 6.283;
        vec2 dq = mat2(cos(an), -sin(an), sin(an), cos(an)) * (fr - vec2(0.25 + 0.5 * h2, 0.25 + 0.5 * h1));
        float rr = length(dq * vec2(1.0, 1.3)), rad = 0.11 + 0.09 * h2, has = step(0.42, h1);
        float pit = (1.0 - smoothstep(rad * 0.55, rad, rr)) * has;
        float lip = smoothstep(rad * 0.85, rad, rr) * (1.0 - smoothstep(rad, rad * 1.4, rr)) * has;
        diffuseColor.rgb *= 1.0 - band * (0.3 * pit - 0.1 * lip);
      }`);
};
terrMat.customProgramCacheKey = () => 'terrain';
patchLight(terrMat, { key: 'terrain' });
// Normales suaves de cada época: con el sol bajo, las caras planas se veían como dientes de sierra.
const nNow = new Float32Array(n * 3), nMio = new Float32Array(n * 3);
for (const [ys, out] of [[yNow, nNow], [yMio, nMio]]) {
  for (let i = 0; i < n; i++) pos.setY(i, ys[i]);
  geo.computeVertexNormals();
  out.set(geo.attributes.normal.array);
}
const terrain = new THREE.Mesh(geo, terrMat);
terrain.receiveShadow = true;
scene.add(terrain);

// Altura de la malla en un punto (no la función analítica): así nada flota ni se hunde.
function gridY(arr, x, z) {
  const fx = Math.min(SEG - 1e-4, Math.max(0, (warpX(x) - P0x) / CPx));
  const fz = Math.min(SEG - 1e-4, Math.max(0, (warpZ(z) - P0z) / CPz));
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const a = arr[ix + N1 * iz], b = arr[ix + N1 * (iz + 1)];
  const c = arr[ix + 1 + N1 * (iz + 1)], d = arr[ix + 1 + N1 * iz];
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}
const groundY = (x, z) => lerp(gridY(yNow, x, z), gridY(yMio, x, z), tCur);

// Suelo lejano: disco con un hueco cuadrado donde va el terreno.
const farShape = new THREE.Shape().absarc(0, 0, 30000, 0, Math.PI * 2);
const hole = SIZE / 2 - 60;
farShape.holes.push(new THREE.Path()
  .moveTo(-hole, -hole).lineTo(-hole, hole).lineTo(hole, hole).lineTo(hole, -hole).closePath());
const farGround = new THREE.Mesh(
  new THREE.ShapeGeometry(farShape, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial());
farGround.receiveShadow = true;
scene.add(farGround);

// ---------- Semilla y utilidades de reparto ----------
let seed = 14;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const item = (x, z, s0 = 0.75, s1 = 1.35) => ({ x, z, s: s0 + rnd() * (s1 - s0), rot: rnd() * 6.3, yNow: gridY(yNow, x, z), yMio: gridY(yMio, x, z) });
function ringScatter(tries, r0, r1, accept, cx = POND.x, cz = POND.z, s0, s1) {
  const out = [];
  for (let i = 0; i < tries; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0));
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (accept(x, z, r)) out.push(item(x, z, s0, s1));
  }
  return out;
}
function boxScatter(tries, x0, x1, z0, z1, accept, s0, s1) {
  const out = [];
  for (let i = 0; i < tries; i++) {
    const x = lerp(x0, x1, rnd()), z = lerp(z0, z1, rnd());
    if (accept(x, z)) out.push(item(x, z, s0, s1));
  }
  return out;
}

// ---------- Agua ----------
const lakeMat = waterMaterial(uTime, { shallow: '#5c9fb4', deep: '#1c5f8c', absorb: 0.9, ripple: 0.16 });
const lake = waterDisc({ cx: LAKE.x, cz: LAKE.z, radius: LAKE.r + 70, rings: 64, segs: 128, groundAt: (x, z) => gridY(yNow, x, z) + 80 * sstep(LAKE.r + 6, LAKE.r + 24, lakeDist(x, z)), material: lakeMat });
lakeMat.uniforms.uLevel.value = toY(LAKE.level);
const riverMat = waterMaterial(uTime, { shallow: '#5f9a9c', deep: '#2c6d83', absorb: 1.2, ripple: 0.16 });
const river = waterRibbon({ xAt: riverX, z0: -3950, z1: 3950, step: 50, width: 46, y: toY(RIVER_LEVEL) + 1.6, depth: 3, material: riverMat });
riverMat.uniforms.uLevel.value = toY(RIVER_LEVEL) + 1.6;
const pondMat = waterMaterial(uTime, { shallow: '#8f8558', deep: '#39584f', absorb: 1.3, ripple: 0.17, foam: '#e4dcc4' });
// agua turbia en la sequía, más limpia y azulada tras las lluvias
const POND_COL = { shallow: [C('#94875a'), C('#7f9a82')], deep: [C('#3f5a48'), C('#2a5a66')], absorb: [1.5, 0.95] };
const pond = waterDisc({ cx: POND.x, cz: POND.z, radius: 100, rings: 48, segs: 80, groundAt: (x, z) => gridY(yMio, x, z), material: pondMat });
scene.add(lake, river, pond);
const lakeY = [toY(LAKE.level), toY(hMio(LAKE.x, LAKE.z)) - 2];
const pondBase = hMio(POND.x, POND.z);
const levelY = (s) => toY(pondBase + lerp(POND.dry, POND.wet, s));
const pondNowY = toY(LAKE.level);
function shoreR(theta, yLevel) {
  for (let r = 4; r < 94; r += 0.5) {
    if (gridY(yMio, POND.x + Math.cos(theta) * r, POND.z + Math.sin(theta) * r) > yLevel + 0.05) return r;
  }
  return 94;
}

// ---------- Cielo lejano: sierra y nubes ----------
const sierras = [
  makeSierra(rnd, 0, { R: 15500, b0: -100, b1: 118, n: 190, hMax: 1900, foot: 3600, seed: 3.1, snowAt: 1180, teeth: [-14, -6], forest: '#4b6266', rock: '#77849a', mioLow: '#a08768', mioHigh: '#b7a08a' }),
  makeSierra(rnd, 0, { R: 12600, b0: -105, b1: 124, n: 150, hMax: 380, foot: 2000, seed: 9.7, snowAt: 1e9, forest: '#5d7868', rock: '#74857e', mioLow: '#b39068', mioHigh: '#c2a47e' }),
];
sierras.forEach((s) => scene.add(s.mesh));
const clouds = makeClouds(rnd);
const birds = makeBirds(rnd);
scene.add(clouds.mesh, birds.group);

// ---------- Madrid actual ----------
const madrid = makeMadrid({ rnd, groundNow: (x, z) => gridY(yNow, x, z), farY: toY(LEVEL_NOW) });
scene.add(madrid.group);

// ---------- Vegetación (instancias) ----------
const kinds = [];
function addKind(geometry, material, era, items, o = {}) {
  // Árboles altos del Mioceno: fuera del pasillo de la cámara de escena, para que no tapen el primer plano.
  // Se filtra aquí, ya repartidos, para no alterar la secuencia aleatoria del resto de la escena.
  if (era === 'mio') {
    geometry.computeBoundingBox();
    if (geometry.boundingBox.max.y > 3) items = items.filter((it) => !inCameraLane(it.x, it.z));
  }
  if (!items.length) return;
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  mesh.userData = { era, items, base: material.color.clone(), tint: o.tint ? C(o.tint).multiply(material.color) : null };
  mesh.frustumCulled = false;
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = true;
  scene.add(mesh);
  kinds.push(mesh);
}
// Reparte los elementos entre varias geometrías distintas de la misma especie
function addVariants(make, count, material, era, items, o) {
  const groups = Array.from({ length: count }, () => []);
  items.forEach((it) => groups[Math.floor(rnd() * count)].push(it));
  groups.forEach((g) => addKind(make(), material, era, g, o));
}
const dapple = dappleTexture();
const treeMat = flora.foliageMaterial(uTime, 0.011, { map: dapple });
const bushMat = flora.foliageMaterial(uTime, 0.02, { map: dapple });
const rockMat = flora.foliageMaterial(uTime, 0, { map: dapple });
const grassMat = flora.foliageMaterial(uTime, 0.11, { smooth: true, doubleSide: true });
const reedMat = flora.foliageMaterial(uTime, 0.06, { smooth: true, doubleSide: true });
const mioTreeMat = flora.foliageMaterial(uTime, 0.012, { map: dapple });
const mioBushMat = flora.foliageMaterial(uTime, 0.021, { map: dapple });
const mioGrassMat = flora.foliageMaterial(uTime, 0.111, { smooth: true, doubleSide: true });
// sombras de nubes también sobre la vegetación (cada material con su propio programa, por su balanceo)
for (const m of [treeMat, bushMat, rockMat, grassMat, reedMat, mioTreeMat, mioBushMat, mioGrassMat]) patchLight(m, { key: m.uuid });

// Hoy: encinar adehesado, pinos piñoneros, chopos junto al agua y arbolado de la orilla este
{
  const dry = (x, z) => park(x, z) > 0.6 && lakeDist(x, z) > LAKE.r + 44;
  const encinas = [
    ...boxScatter(22000, -3400, 1800, -2700, 2600, (x, z) => dry(x, z) && fbm(x / 500, z / 500) > 0.44, 1.2, 2.0),
    ...boxScatter(9000, -3400, 1800, -2700, 2600, (x, z) => dry(x, z) && rnd() < 0.35, 1.2, 2.0),
  ];
  addVariants(() => flora.encina(rnd), 4, treeMat, 'now', encinas);
  const pinos = [
    ...boxScatter(14000, -3400, 1800, -2700, 2600, (x, z) => dry(x, z) && fbm(x / 450 + 20, z / 450) > 0.5, 1.1, 1.8),
    ...ringScatter(380, 60, LAKE.r + 260, (x, z) => park(x, z) > 0.6 && lakeDist(x, z) > LAKE.r + 50, LAKE.x, LAKE.z, 1.1, 1.7),
    ...boxScatter(2600, 1900, 2560, -2700, 720, (x, z) => eastGreen(x, z) > 0.7 && rnd() < 0.5, 1.1, 1.8),
  ];
  addVariants(() => flora.pino(rnd), 4, treeMat, 'now', pinos);
  const chopos = [
    ...boxScatter(2600, -3200, 1700, -400, 1200, (x, z) => dry(x, z) && Math.abs(z - meaquesZ(x)) < 45 && rnd() < 0.5),
    ...ringScatter(900, 40, LAKE.r + 70, (x, z) => { const d = lakeDist(x, z) - LAKE.r; return d > 40 && d < 62 && rnd() < 0.8; }, LAKE.x, LAKE.z),   // chopos siguiendo la orilla
    ...boxScatter(2400, 1900, 2560, -2700, 720, (x, z) => eastGreen(x, z) > 0.7 && rnd() < 0.5, 1.1, 1.8),
    ...boxScatter(900, 1700, 2100, -3900, 3900, (x, z) => Math.abs(Math.abs(x - riverX(z)) - 60) < 22, 1.1, 1.7),
  ];
  addVariants(() => flora.chopo(rnd), 3, treeMat, 'now', chopos);
}

// Hace 14 Ma. Las siluetas son licencia artística (ver docs/ficha_paleoambiental.md).
const TH = Math.PI * 0.6;            // dirección desde la charca hacia la cámara de escena (sur-suroeste)
// Franja entre la charca y la cámara de escena (88 m en horizontal, hasta ~150 m en vertical)
function inCameraLane(x, z) {
  const dx = x - POND.x, dz = z - POND.z;
  const u = dx * Math.cos(TH) + dz * Math.sin(TH), v = -dx * Math.sin(TH) + dz * Math.cos(TH);
  return u > 60 && u < 170 && Math.abs(v) < 32;
}
// Cauce seco para la parada del suelo: el punto con más cauce a cierta distancia de la charca
const sueloPt = (() => {
  let best = null, bv = -1;
  for (let a = TH + 0.3; a < TH + 1.5; a += 0.02) for (let r = 270; r < 420; r += 5) {
    const x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r, v = channelMio(x, z);
    if (v > bv) { bv = v; best = [x, z]; }
  }
  return best;
})();
// Zonas sin árboles ni matorral: el cauce de la parada del suelo y donde se colocan los animales
const clearings = [[sueloPt[0], sueloPt[1] + 6, 30]];
const isClear = (x, z) => clearings.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r);
const M45 = (m) => m / 45; // metros a lo largo de la orilla → ángulo
const thM = TH + 1.9, thR = TH - 0.45, thH = TH - 1.75, thA = TH + 3.5;
for (const [th, r, rad] of [[thM - M45(8), 62, 30], [thH, 58, 26], [thR, 50, 22], [thA, 88, 16]]) {
  clearings.push([POND.x + Math.cos(th) * r, POND.z + Math.sin(th) * r, rad]);
}
const wetShore = (x, z) => gridY(yMio, x, z) > levelY(1) + 0.3;   // fuera del agua incluso en estación húmeda

const bosquete = ringScatter(120, 74, 175, (x, z) => isClear(x, z) && wetShore(x, z));
{
  const lejos = [
    ...boxScatter(5200, -3300, 3600, -3300, 3600, (x, z) => pondDist(x, z) > 175 && isClear(x, z) && channelMio(x, z) > 0.35 && rnd() < 0.5),
    ...boxScatter(160, -3300, 3600, -3300, 3600, (x, z) => pondDist(x, z) > 200 && isClear(x, z)),
  ];
  addVariants(() => flora.parasol(rnd), 4, mioTreeMat, 'mio', [...bosquete, ...lejos], { tint: '#cfff9f' });
  const jovenes = [
    ...ringScatter(70, 70, 260, (x, z) => isClear(x, z) && wetShore(x, z)),
    ...boxScatter(1500, -3300, 3600, -3300, 3600, (x, z) => pondDist(x, z) > 260 && isClear(x, z) && channelMio(x, z) > 0.2 && rnd() < 0.5),
  ];
  addVariants(() => flora.parasol(rnd, false), 2, mioTreeMat, 'mio', jovenes, { tint: '#cfff9f' });
  addVariants(() => flora.deadTree(rnd), 2, mioTreeMat, 'mio', ringScatter(34, 80, 520, isClear));
  const matas = [
    ...ringScatter(800, 68, 330, (x, z) => isClear(x, z) && wetShore(x, z)),
    ...boxScatter(6500, -3300, 3600, -3300, 3600, (x, z) => pondDist(x, z) > 330 && isClear(x, z) && rnd() < 0.35 + 0.5 * straw(x, z)),
  ];
  addVariants(() => flora.shrub(rnd), 3, mioBushMat, 'mio', matas.filter((_, i) => i % 4), { tint: '#c4ffa6' });
  addVariants(() => flora.shrub(rnd, true), 2, mioBushMat, 'mio', matas.filter((_, i) => !(i % 4)), { tint: '#c4ffa6' });
  // Matorral de emboscada: matas altas a 35 m de los caballos, de donde sale el perro-oso en el vuelo de dron.
  // Usa su propio azar para no mover el resto de la vegetación.
  {
    let sd = 7; const lr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const [bx, bz] = ambushXZ(), mat = [];
    for (let i = 0; i < 14; i++) {
      const an = (i / 14) * 6.283 + lr() * 0.3, r = 2.6 + lr() * 3.2, x = bx + Math.cos(an) * r, z = bz + Math.sin(an) * r;
      mat.push({ x, z, s: 1.5 + lr() * 0.8, rot: lr() * 6.3, yNow: gridY(yNow, x, z), yMio: gridY(yMio, x, z) });
    }
    addKind(flora.shrub(lr, true), mioBushMat, 'mio', mat, { tint: '#c4ffa6' });
  }
  const piedras = [
    ...ringScatter(260, 40, 420, () => true, POND.x, POND.z, 0.4, 2.2),
    ...boxScatter(2600, 300, 2400, -600, 1700, (x, z) => channelMio(x, z) > 0.5 && rnd() < 0.4, 0.4, 2.4),
  ];
  addVariants(() => flora.rock(rnd), 3, rockMat, 'mio', piedras);
  addVariants(() => flora.fallenLog(rnd), 2, rockMat, 'mio', ringScatter(16, 44, 130, (x, z) => isClear(x, z) && wetShore(x, z), POND.x, POND.z, 0.8, 1.3));
  const pasto = [
    ...ringScatter(14000, 40, 460, (x, z, r) => wetShore(x, z) && (r > 70 ? rnd() < 0.2 + 0.8 * straw(x, z) : rnd() < 0.07), POND.x, POND.z, 0.7, 1.5),
    ...ringScatter(2600, 62, 190, (x, z) => wetShore(x, z) && rnd() < 0.75, POND.x, POND.z, 0.9, 1.7),
    ...ringScatter(6000, 460, 1400, (x, z) => rnd() < straw(x, z), POND.x, POND.z, 0.9, 1.9),
  ];
  const mkPasto = () => flora.tuft(rnd, { blades: 14, hMin: 0.4, hMax: 1.05, width: 0.045, spread: 0.5, base: '#b89e5c', tip: '#ead795' });
  addVariants(mkPasto, 3, mioGrassMat, 'mio', pasto, { tint: '#9be07a', cast: false });
}

// ---------- Fauna alrededor de la charca ----------
const dir = (th) => V(Math.cos(th), 0, Math.sin(th));
// Punto de emboscada del perro-oso en el vuelo: en la línea entre su sitio habitual y los caballos, a 35 m de ellos
function ambushXZ() {
  const h0 = anchor(thH, 0.5)[0], a0 = [POND.x + Math.cos(thA) * 88, POND.z + Math.sin(thA) * 88], L = Math.hypot(h0[0] - a0[0], h0[1] - a0[1]);
  return [h0[0] - ((h0[0] - a0[0]) / L) * 35, h0[1] - ((h0[1] - a0[1]) / L) * 35];
}
// Punto a "extra" metros de la orilla (negativo = dentro del agua), en estación seca y húmeda.
function anchor(theta, extra) {
  return [0, 1].map((s) => {
    const r = Math.max(4, shoreR(theta, levelY(s)) + extra);
    return [POND.x + Math.cos(theta) * r, POND.z + Math.sin(theta) * r];
  });
}
const fixed = (theta, r) => { const p = [POND.x + Math.cos(theta) * r, POND.z + Math.sin(theta) * r]; return [p, p]; };

const herd = new THREE.Group();
scene.add(herd);
const animals = [];
function add(kind, opts) {
  const rig = makeAnimal(kind);
  herd.add(rig.root);
  const a = { rig, root: rig.root, s: 1, phase: 0, mode: 'watch', ...opts };
  // cadencia del paso acorde con la velocidad real, para que los pies no patinen
  if (a.mode === 'walk') a.cps = (Math.abs(a.w) * a.R) / (rig.stride * a.s);
  animals.push(a);
  return a;
}
const gompho = (o) => add('gomphotherium', o);
const quad = (sp, o) => add(sp, o);

// mastodontes
const leadM = gompho({ mode: 'drink', anc: anchor(thM, 1.4) });
gompho({ mode: 'drink', s: 0.93, phase: 0.45, anc: anchor(thM - M45(14), 1.3) });
gompho({ mode: 'walk', s: 0.45, phase: 1, gait: 3.6, anc: anchor(thM - M45(7), 10), R: 4, w: 0.16, ang: 0 });
gompho({ mode: 'walk', s: 0.72, phase: 2, gait: 2.3, anc: anchor(thM - M45(20), 22), R: 9, w: -0.07, ang: 2 });
// rinocerontes, dentro del agua y en la orilla
const leadR = quad('prosantorhinus', { mode: 'drink', period: 18, anc: anchor(thR, -3), wades: true });
quad('prosantorhinus', { mode: 'watch', s: 0.92, phase: 1.3, anc: anchor(thR + M45(9), -5), wades: true });
quad('prosantorhinus', { mode: 'graze', s: 0.95, phase: 0.5, anc: anchor(thR - M45(12), 7) });
// caballos de tres dedos
const leadH = quad('anchitherium', { mode: 'drink', period: 11, anc: anchor(thH, 0.5) });
quad('anchitherium', { mode: 'drink', s: 0.92, phase: 0.3, period: 13, anc: anchor(thH + M45(3), 0.6) });
quad('anchitherium', { mode: 'graze', s: 1.05, phase: 0.6, anc: anchor(thH - M45(5), 9) });
quad('anchitherium', { mode: 'graze', s: 0.95, phase: 0.15, anc: anchor(thH + M45(8), 13) });
quad('anchitherium', { mode: 'walk', s: 0.85, phase: 2, gait: 5.5, anc: anchor(thH + M45(1), 20), R: 7, w: 0.12, ang: 1 });
// perro-oso, apartado, mirando a los caballos
const leadA = quad('amphicyon', { mode: 'watch', anc: fixed(thA, 88), faceTo: leadH.anc[0] });
// tortugas: una bebiendo y otra que se acerca despacio (restos de quelonios en Somosaguas; especie y tamaño [?])
quad('tortoise', { mode: 'drink', period: 24, phase: 0.2, anc: anchor(TH + 0.95, 0.45) });
quad('tortoise', { mode: 'walk', s: 0.85, phase: 3, anc: anchor(TH - 0.95, 9), R: 5, w: 0.012, ang: 0 });
herd.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
// Fauna: sombras de nubes y un borde de luz que separa la silueta del suelo
{
  const mats = new Set();
  herd.traverse((o) => { if (o.isMesh && o.material.isMeshLambertMaterial) mats.add(o.material); });
  mats.forEach((m) => patchLight(m, { rim: 0.55, key: m.uuid }));
}
const contact = makeContactShadows(animals);
const footDust = makeFootDust();
const devil = makeDustDevil();
scene.add(contact.group, footDust.points, devil.points);

// Vida menuda de la charca: limícolas en la orilla y libélulas sobre el carrizo (formas inventadas)
const waders = [[TH + 0.5, 0.2], [TH + 0.62, 0.7], [TH + 2.9, 0.4], [TH - 2.6, 0.9], [TH - 1.1, 0.05]].map(([th, phase], i) => {
  const rig = makeWader();
  herd.add(rig.root);
  return { rig, anc: anchor(th, -1.1), th, phase, period: 5 + i * 1.3 };
});
const dragonflies = makeDragonflies(rnd, Array.from({ length: 12 }, () => {
  const th = rnd() * Math.PI * 2, r = shoreR(th, levelY(0)) + (rnd() - 0.3) * 6;
  return [POND.x + Math.cos(th) * r, POND.z + Math.sin(th) * r];
}));
scene.add(dragonflies.group);

const xz = (a) => [lerp(a.anc[0][0], a.anc[1][0], sCur), lerp(a.anc[0][1], a.anc[1][1], sCur)];

function updateAnimals(time, dt) {
  const k = sstep(0.6, 1, tCur);
  herd.visible = k > 0.01;
  if (!herd.visible) return;
  const moving = Math.abs(sCur - sTarget) > 0.01 && sCur > 0.02 && sCur < 0.98;
  for (const a of animals) {
    let [x, z] = xz(a);
    let dx = (a.faceTo ? a.faceTo[0] : POND.x) - x, dz = (a.faceTo ? a.faceTo[1] : POND.z) - z;
    const sc = flightT !== null && a.script ? a.script(flightT) : null;   // acción del vuelo de dron
    if (sc) {
      x = sc.x; z = sc.z;
      if (sc.face) { dx = sc.face[0]; dz = sc.face[1]; } else if (sc.v > 0.05) { dx = sc.dx; dz = sc.dz; }
    } else if (a.mode === 'walk') {
      a.ang += dt * a.w;
      x += Math.cos(a.ang) * a.R;
      z += Math.sin(a.ang) * a.R;
      dx = -Math.sin(a.ang) * Math.sign(a.w);
      dz = Math.cos(a.ang) * Math.sign(a.w);
    }
    a.root.position.set(x, groundY(x, z), z);
    a.root.rotation.y = -Math.atan2(dz, dx);
    a.root.scale.setScalar(a.s * k);
    if (sc) {   // corre o espera quieto: se anima como paso rápido (los pies patinan; es una previsualización)
      const m = a.mode, c = a.cps;
      a.mode = sc.v > 0.05 ? 'walk' : 'watch'; a.cps = Math.min(sc.v / (a.rig.stride * a.s), 2.6);
      animateAnimal(a, time, dt, false);
      a.mode = m; a.cps = c;
    } else animateAnimal(a, time, dt, moving && a.anc[0] !== a.anc[1]);
    // polvo al caminar, sobre todo en la estación seca
    if ((a.mode === 'walk' || moving || (sc && sc.v > 1)) && sCur < 0.7) {
      a.dustT = (a.dustT || 0) + dt * (a.cps || 0.75) * 2;
      if (a.dustT > 1) {
        a.dustT = 0;
        const L = a.s * (a.rig.trunk ? 3 : 1.4), off = (Math.random() - 0.5) * L, h = a.root.rotation.y;
        footDust.spawn(x + Math.cos(h) * off, groundY(x, z), z - Math.sin(h) * off, a.s * (a.rig.trunk ? 2.2 : 1));
      }
    }
  }
  contact.update(groundY, levelY(sCur), k);
  for (const w of waders) {
    const [x, z] = xz(w);
    w.rig.root.position.set(x, groundY(x, z), z);
    w.rig.root.rotation.y = -(w.th + Math.PI / 2 + 0.6 * Math.sin(time * 0.13 + w.phase * 7));   // a lo largo de la orilla
    w.rig.root.scale.setScalar(k);
    animateWader(w, time);
  }
}

// Figura humana de referencia (1,75 m). Solo visible dentro de una parada de fauna; mira al animal.
const human = makeHuman();
human.visible = false;
scene.add(human);

// ---------- Paradas: dónde mira cada una ----------
const PC = V(POND.x, 0, POND.z);
const ground = (x, z) => V(x, gridY(yMio, x, z), z);
// Árbol para la parada de flora: el del bosquete más cercano a un punto de la orilla lejana
const tree = (() => {
  const want = PC.clone().addScaledVector(dir(TH + 2.75), 100);
  return bosquete.reduce((b, it) => (Math.hypot(it.x - want.x, it.z - want.z) < Math.hypot(b.x - want.x, b.z - want.z) ? it : b));
})();

// Encuadre de una parada de fauna: lateral al animal, algo por fuera de la orilla
function animalView(a, side, out, h, ty, hd) {
  return () => {
    const [x, z] = xz(a);
    const f = ground(x, z), o = V(x - POND.x, 0, z - POND.z).normalize(), s = V(-o.z, 0, o.x);
    const target = f.clone().setY(f.y + ty);
    const cam = f.clone().addScaledVector(s, side).addScaledVector(o, out);
    cam.y = Math.max(gridY(yMio, cam.x, cam.z) + 1.0, levelY(sCur) + 0.8, f.y + h);
    const vd = V(f.x - cam.x, 0, f.z - cam.z).normalize();
    const hp = f.clone().addScaledVector(V(-vd.z, 0, vd.x), hd).addScaledVector(vd, 0.4);
    return { target, cam, human: ground(hp.x, hp.z), mark: f.clone().setY(f.y + ty + 3) };
  };
}
const VIEWS = {
  suelo: () => {
    const f = ground(sueloPt[0], sueloPt[1]);
    // mirando cauce arriba, hacia la sierra
    return { target: V(f.x - 9, f.y + 0.6, f.z - 12), cam: V(f.x + 9, f.y + 3.4, f.z + 12), mark: f.clone().setY(f.y + 4) };
  },
  clima: () => {
    const y = levelY(sCur), c = PC.clone().addScaledVector(dir(TH), 82);
    return { target: V(POND.x, y, POND.z), cam: c.setY(y + 24), mark: V(POND.x, y + 5, POND.z) };
  },
  flora: () => {
    const f = ground(tree.x, tree.z);
    // De las posiciones posibles alrededor del árbol, la más despejada de otros árboles
    let cam = null, best = -1;
    for (let k = 0; k < 12; k++) {
      const c = f.clone().addScaledVector(dir(k * Math.PI / 6), 17);
      const free = bosquete.reduce((m, it) => (it === tree ? m : Math.min(m, Math.hypot(it.x - c.x, it.z - c.z))), 1e9);
      if (free > best) { best = free; cam = c; }
    }
    cam.y = gridY(yMio, cam.x, cam.z) + 2.6;
    return { target: f.clone().setY(f.y + 4.5), cam, mark: f.clone().setY(f.y + 12) };
  },
  mastodontes: animalView(leadM, 15, 7, 3.2, 1.6, 5.2),
  anchitherium: animalView(leadH, 5.5, 3.5, 1.3, 0.6, 1.7),
  rinoceronte: animalView(leadR, 7, 6, 2.0, 0.8, -3.0),
  amphicyon: animalView(leadA, 5.5, -4, 1.4, 0.75, 2.2),
};
const HAS_HUMAN = new Set(['mastodontes', 'anchitherium', 'rinoceronte', 'amphicyon']);

// Carrizo en la orilla de la estación seca (en la húmeda queda con los pies en el agua)
{
  // ni encima de los animales ni entre la cámara de una parada y lo que enseña
  const lines = [...HAS_HUMAN].map((id) => VIEWS[id]());
  const distSeg = (x, z, p, q) => {
    const dx = q.x - p.x, dz = q.z - p.z, u = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - p.x - dx * u, z - p.z - dz * u);
  };
  const cerca = (x, z) => animals.some((a) => Math.hypot(x - a.anc[0][0], z - a.anc[0][1]) < 5.5)
    || lines.some((v) => distSeg(x, z, v.cam, v.target) < 3.5 || Math.hypot(x - v.cam.x, z - v.cam.z) < 7);
  const items = [];
  for (let i = 0; i < 420; i++) {
    const th = rnd() * Math.PI * 2, r = shoreR(th, levelY(0)) + 0.4 + rnd() * rnd() * 14;
    const x = POND.x + Math.cos(th) * r, z = POND.z + Math.sin(th) * r;
    if (!cerca(x, z) && fbm(x / 14, z / 14) > 0.4) items.push(item(x, z, 0.8, 1.5));
  }
  const mk = () => flora.tuft(rnd, { blades: 11, hMin: 1.1, hMax: 2.3, width: 0.045, spread: 0.45, base: '#66803f', tip: '#b3b866' });
  addVariants(mk, 3, reedMat, 'mio', items, { cast: false });
}

// Vista de toda la escena de la charca, y vista aérea del Madrid actual
// (en vertical la cámara se aleja para que la charca quepa entera)
const sceneView = () => {
  const k = Math.max(1, 1.3 / camera.aspect);
  return {
    p: PC.clone().addScaledVector(dir(TH), 88 * k).setY(gridY(yMio, POND.x, POND.z) + 21 * k),
    t: PC.clone().addScaledVector(dir(TH), -14).setY(gridY(yMio, POND.x, POND.z) + 6),
  };
};
const AERIAL = (() => {
  const p = PC.clone().addScaledVector(dir(Math.PI * 0.68), 1250).setY(430), t = V(1800, 40, 200);
  return { p, t, p2: p.clone().lerp(t, 0.1) };
})();
camera.position.copy(AERIAL.p);
controls.target.copy(AERIAL.t);

// ---------- Aplicar época y estación ----------
const dummy = new THREE.Object3D();
const tmpC = new THREE.Color(), white = C('#ffffff'), cloudWet = C('#c9ced4');
let lastT = -1;
function apply() {
  const t = tCur, s = sCur;
  const kNow = 1 - sstep(0, 0.6, t), kMio = sstep(0.4, 1, t), kCity = 1 - sstep(0.04, 0.5, t);
  const kLake = 1 - sstep(0.08, 0.5, t), kPond = sstep(0.35, 0.85, t);

  const col = geo.attributes.color.array;
  for (let i = 0; i < n * 3; i++) col[i] = lerp(cNow[i], lerp(cMio[i], cWet[i], s), t);
  geo.attributes.color.needsUpdate = true;
  uMud.value = kMio * (1 - s);
  uWetK.value = kMio; uLevel.value = levelY(s);
  uEra.value = sstep(0.25, 0.75, t);
  terrMat.bumpScale = 1.0 * uEra.value;

  // cielo, niebla y luz
  mix3(sky.uniforms.uTop.value, SKY.top, t, s);
  mix3(sky.uniforms.uHorizon.value, SKY.hor, t, s);
  mix3(sky.uniforms.uMid.value, SKY.mid, t, s);
  mix3(sky.uniforms.uSunCol.value, SKY.sun, t, s);
  scene.fog.color.copy(sky.uniforms.uHorizon.value);
  scene.fog.density = num3(SKY.dens, t, s);
  renderer.setClearColor(scene.fog.color);
  sunDir.copy(SUN_DIR[0]).lerp(SUN_DIR[1], t).normalize();
  sky.uniforms.uSunDir.value.copy(sunDir);
  sun.color.copy(sky.uniforms.uSunCol.value);
  ATMOS.uRimCol.value.copy(sun.color);
  // En el Mioceno, más sol y menos luz de relleno: sombras más marcadas
  sun.intensity = lerp(3.0, 3.7, t) * (1 - 0.25 * s * t);
  hemi.color.copy(sky.uniforms.uHorizon.value).lerp(white, 0.4);
  hemi.intensity = lerp(1.1, 0.72, t) + 0.3 * s * t;
  mix3(farGround.material.color, SKY.far, t, s);
  const farY = toY(lerp(LEVEL_NOW, LEVEL_MIO, t));
  farGround.position.y = farY - 0.5;
  sierras.forEach((m) => { m.setMix(t); m.mesh.position.y = farY; });
  clouds.mat.color.copy(white).lerp(cloudWet, s * t);
  clouds.amount = num3(SKY.clouds, t, s);
  ATMOS.uCloudK.value = Math.min(1, 0.4 + clouds.amount);

  // agua
  for (const m of [lakeMat, riverMat, pondMat]) {
    m.uniforms.uSky.value.copy(sky.uniforms.uTop.value).lerp(sky.uniforms.uHorizon.value, 0.3);
    m.uniforms.uSunDir.value.copy(sunDir);
    m.uniforms.uSunCol.value.copy(sky.uniforms.uSunCol.value);
  }
  lakeMat.uniforms.uOpacity.value = kLake; lake.visible = kLake > 0.01;
  lake.position.y = lerp(lakeY[0], lakeY[1], t);
  riverMat.uniforms.uOpacity.value = kNow; river.visible = kNow > 0.01;
  pondMat.uniforms.uOpacity.value = kPond; pond.visible = kPond > 0.01;
  pondMat.uniforms.uLevel.value = levelY(s);
  pondMat.uniforms.uShallow.value.copy(POND_COL.shallow[0]).lerp(POND_COL.shallow[1], s);
  pondMat.uniforms.uDeep.value.copy(POND_COL.deep[0]).lerp(POND_COL.deep[1], s);
  pondMat.uniforms.uAbsorb.value = lerp(POND_COL.absorb[0], POND_COL.absorb[1], s);
  pond.position.y = lerp(pondNowY, levelY(s), t);

  madrid.group.visible = kCity > 0.01;
  madrid.group.scale.y = Math.max(kCity, 0.001);

  for (const mesh of kinds) {
    const { tint, base } = mesh.userData;
    if (tint) mesh.material.color.copy(base).lerp(tint, s);
  }
  if (t === lastT) return;   // lo que sigue solo depende de la época
  lastT = t;

  const p = pos.array;
  for (let i = 0; i < n; i++) p[i * 3 + 1] = lerp(yNow[i], yMio[i], t);
  pos.needsUpdate = true;
  const nr = geo.attributes.normal.array;
  for (let i = 0; i < n * 3; i += 3) {
    const x = lerp(nNow[i], nMio[i], t), y = lerp(nNow[i + 1], nMio[i + 1], t), z = lerp(nNow[i + 2], nMio[i + 2], t);
    const l = 1 / Math.hypot(x, y, z);
    nr[i] = x * l; nr[i + 1] = y * l; nr[i + 2] = z * l;
  }
  geo.attributes.normal.needsUpdate = true;
  geo.computeBoundingSphere();

  for (const mesh of kinds) {
    const { era, items } = mesh.userData;
    const k = era === 'now' ? kNow : kMio;
    mesh.visible = k > 0.01;
    if (!mesh.visible) continue;
    items.forEach((it, i) => {
      dummy.position.set(it.x, lerp(it.yNow, it.yMio, t), it.z);
      dummy.rotation.y = it.rot;
      dummy.scale.setScalar(it.s * k);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------- Cámara: vuelos y doble toque ----------
let fly = null;
const ease = (k) => k * k * (3 - 2 * k);
function flyTo(p1, t1, dur = 1.8, then) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), dur: dur * 1000, then };
  controls.enabled = false;
}
const raycaster = new THREE.Raycaster();
let lastTap = { time: 0, x: 0, y: 0 }, down = null;
let lastUser = 0;
for (const ev of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(ev, () => { lastUser = performance.now(); amb.unlock(); }, { capture: true });
canvas.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY };
  if (auto) { auto = null; controls.enabled = true; }   // tocar la escena detiene el viaje automático
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
  const now = performance.now();
  const isDouble = now - lastTap.time < 350 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
  lastTap = { time: now, x: e.clientX, y: e.clientY };
  if (!isDouble || fly) return;
  raycaster.setFromCamera(
    new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1), camera);
  const hit = raycaster.intersectObject(terrain)[0];
  if (!hit) return;
  const off = camera.position.clone().sub(controls.target);
  off.setLength(Math.max(12, off.length() * 0.4));
  flyTo(hit.point.clone().add(off), hit.point.clone(), 1.0);
});

// ---------- Interfaz ----------
const slider = $('time'), title = $('era'), bar = $('bar'), ficha = $('ficha'), overlay = $('overlay');
let active = -1, eraAnim = false, auto = null;

function onTime() {
  tCur = slider.value / 1000;
  apply();
  title.textContent =
    tCur < 0.02 ? 'Casa de Campo, hoy'
    : tCur > 0.98 ? 'Casa de Campo, hace 14 millones de años'
    : `Hace ${(14 * tCur).toFixed(1).replace('.', ',')} millones de años`;
  $('tour').hidden = tCur < 0.98;
}
slider.addEventListener('input', () => { if (auto) { auto = null; controls.enabled = true; } onTime(); });

// Al cargar: unos segundos sobre el Madrid actual y, en un solo movimiento,
// viaje a hace 14 Ma mientras la cámara baja hasta la charca.
function playTravel(hold = 4.5) {
  slider.value = 0;
  sCur = sTarget = 0;
  seasonLabel();
  onTime();
  fly = null;
  camera.position.copy(AERIAL.p);
  controls.target.copy(AERIAL.t);
  controls.enabled = false;
  auto = { start: null, hold: hold * 1000, dur: 13000 };   // el reloj arranca con el primer fotograma
}
$('replay').addEventListener('click', () => playTravel(3));

// Etiquetas ancladas a un punto del mundo
const tags = [];
function addTag(text, cls, getPos, show, onClick) {
  const el = document.createElement(onClick ? 'button' : 'div');
  el.className = 'tag ' + cls;
  el.textContent = text;
  if (onClick) el.addEventListener('click', onClick);
  overlay.appendChild(el);
  tags.push({ el, getPos, show });
}
const v3 = new THREE.Vector3();
function placeTags() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const g of tags) {
    const ok0 = g.show();
    if (ok0) v3.copy(g.getPos()).project(camera);
    const ok = ok0 && v3.z > -1 && v3.z < 1;
    g.el.style.display = ok ? '' : 'none';
    if (ok) g.el.style.transform =
      `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px)`;
  }
}
PARADAS.forEach((p, i) => {
  addTag(`${i + 1} · ${p.marcador}`, 'marker',
    () => VIEWS[p.id]().mark,
    () => active < 0 && !fly && !auto && tCur > 0.98,
    () => openStop(i));
});
addTag('1,75 m', 'scale',
  () => v3.set(human.position.x, human.position.y + 2.0, human.position.z).clone(),
  () => human.visible && !fly);
madrid.labels.forEach(([text, p]) => addTag(text, 'place', () => p, () => active < 0 && tCur < 0.06));
addTag('Sierra de Guadarrama', 'place', () => V(15500 * Math.sin(0.32), 1500, -15500 * Math.cos(0.32)), () => active < 0 && tCur < 0.06);

// ---------- Sonido y narración ----------
const amb = makeAmbience();
function soundLabel() { $('sound').textContent = amb.isOn() ? '🔊' : '🔇'; $('sound').setAttribute('aria-label', amb.isOn() ? 'Quitar el sonido' : 'Poner el sonido'); }
$('sound').addEventListener('click', () => { amb.setOn(!amb.isOn()); soundLabel(); });
soundLabel();
// Narración con la voz del sistema (en el iPad funciona sin conexión si hay voz española instalada)
const narr = { on: false, voice: null };
const canSpeak = 'speechSynthesis' in window;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  narr.voice = vs.find((v) => /^es[-_]ES/i.test(v.lang) && /monica|mónica|lucia|lucía|jorge|google/i.test(v.name))
    || vs.find((v) => /^es[-_]ES/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang)) || null;
}
if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } else $('narr-row').hidden = true;
function speakStop(p) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (!narr.on || !p) { amb.duck(false); return; }
  const text = [p.nombre + (p.cientifico ? `. ${p.cientifico}` : '') + '.', p.resumen, ...p.bloques.map((b) => `${b.titulo}. ${b.texto}`)].join(' ');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES'; if (narr.voice) u.voice = narr.voice; u.rate = 0.97;
  u.onstart = () => amb.duck(true); u.onend = u.onerror = () => amb.duck(false);
  speechSynthesis.speak(u);
}
$('narr').addEventListener('change', (e) => { narr.on = e.target.checked; speakStop(active >= 0 ? PARADAS[active] : null); });

function openStop(i) {
  const p = PARADAS[i];
  active = i;
  auto = null;
  if (tCur < 1) eraAnim = true;
  $('f-num').textContent = `Parada ${i + 1} de ${PARADAS.length}`;
  $('f-nombre').textContent = p.nombre;
  $('f-cient').textContent = p.cientifico || '';
  $('f-cient').hidden = !p.cientifico;
  $('f-resumen').textContent = p.resumen;
  $('f-bloques').replaceChildren(...p.bloques.map((b) => {
    const s = document.createElement('section');
    const h = document.createElement('h3'); h.textContent = b.titulo;
    const t = document.createElement('p'); t.textContent = b.texto;
    s.append(h, t);
    return s;
  }));
  const chip = (text, cls) => { const c = document.createElement('li'); c.className = cls; c.textContent = text; return c; };
  $('f-evid').replaceChildren(...p.evidencia.map((t) => chip(t, 'ev')));
  $('f-lic').replaceChildren(...p.licencia.map((t) => chip(t, 'li')));
  $('season').hidden = p.id !== 'clima';
  $('escala-row').hidden = !HAS_HUMAN.has(p.id);
  $('prev').disabled = i === 0;
  $('next').textContent = i === PARADAS.length - 1 ? 'Ver toda la escena' : 'Siguiente →';
  ficha.hidden = false;
  ficha.scrollTop = 0;
  bar.hidden = true;
  const view = VIEWS[p.id]();
  human.visible = HAS_HUMAN.has(p.id) && $('escala').checked && !clean;
  if (view.human) {
    human.position.copy(view.human);
    human.rotation.y = -Math.atan2(view.target.z - view.human.z, view.target.x - view.human.x);
  }
  controls.maxDistance = 220;
  viewOffset();
  flyTo(view.cam, view.target, 2.2);
  speakStop(p);
}
function closeStop() {
  active = -1;
  speakStop(null);
  ficha.hidden = true;
  bar.hidden = false;
  human.visible = false;
  controls.maxDistance = 6500;
  viewOffset();
  const v = sceneView();
  flyTo(v.p, v.t, 2.0);
}
$('volver').addEventListener('click', closeStop);
$('prev').addEventListener('click', () => { if (active > 0) openStop(active - 1); });
$('next').addEventListener('click', () => { if (active < PARADAS.length - 1) openStop(active + 1); else closeStop(); });
$('tour').addEventListener('click', () => openStop(0));
function showHuman() { human.visible = !clean && active >= 0 && HAS_HUMAN.has(PARADAS[active].id) && $('escala').checked; }
$('escala').addEventListener('change', showHuman);
function seasonLabel() { $('season').textContent = sTarget ? 'Volver a la estación seca' : 'Ver la estación húmeda'; }
$('season').addEventListener('click', () => { sTarget = sTarget ? 0 : 1; seasonLabel(); });

// Con la ficha abierta, desplaza el encuadre para que la escena no quede bajo el panel.
function viewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  if (active < 0 || clean) { camera.clearViewOffset(); return; }
  const r = ficha.getBoundingClientRect();
  if (r.height > h * 0.7) camera.setViewOffset(w, h, r.width / 2, 0, w, h);
  else camera.setViewOffset(w, h, 0, r.height / 2, w, h);
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  if (typeof post !== 'undefined') post.setSize(w, h);
  if (reflRT) {   // reflejo a ~60 % de la resolución de pantalla
    const k = Math.min(0.6 * renderer.getPixelRatio(), 1600 / w);
    reflRT.setSize(Math.round(w * k), Math.round(h * k));
  }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewOffset();
  DUST_SCALE.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
window.addEventListener('resize', resize);
resize();

// Modo captura. Teclas: H lo activa o desactiva; 1–7 abren cada parada; 0 o Esc vuelven a toda la escena;
// R repite el viaje desde el presente; S cambia de estación.
function setClean(on) {
  clean = on;
  document.body.classList.toggle('limpio', clean);
  showHuman();
  viewOffset();
}
setClean(clean);
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'h') setClean(!clean);
  else if (k >= '1' && k <= String(PARADAS.length)) openStop(+k - 1);
  else if ((k === '0' || k === 'escape') && active >= 0) closeStop();
  else if (k === 'r') { if (active >= 0) closeStop(); playTravel(3); }
  else if (k === 's') $('season').click();
  else if (k === 'm') $('sound').click();
});
// En el iPad, sin teclado: un toque con tres dedos activa o desactiva el modo captura.
canvas.addEventListener('touchstart', (e) => { if (e.touches.length === 3) setClean(!clean); });
playTravel();

// Un instante del viaje automático: u = 0 sobre el Madrid actual … 1 junto a la charca
function travelFrame(u) {
  const v = sceneView(), e = ease(u);
  slider.value = 1000 * ease(Math.min(1, u / 0.72));
  onTime();
  camera.position.lerpVectors(AERIAL.p2, v.p, e);
  camera.position.y = lerp(AERIAL.p2.y, v.p.y, e * e * (3 - 2 * e) * 0.5 + e * 0.5);
  controls.target.lerpVectors(AERIAL.t, v.t, e);
}

// ---------- Reflejo de la charca ----------
// La escena se dibuja una segunda vez, a media resolución, desde una cámara espejada bajo el agua
// y recortada por el plano de la lámina. El agua la muestrea deformándola con el oleaje.
reflRT = new THREE.WebGLRenderTarget(1024, 640);
reflRT.texture.colorSpace = THREE.SRGBColorSpace;
const reflCam = new THREE.PerspectiveCamera();
const reflPlane = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
const reflBias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
pondMat.uniforms.uRefl.value = reflRT.texture;
let reflections = true;
resize();
function renderReflection() {
  const L = pond.position.y, u = pondMat.uniforms;
  const on = reflections && pond.visible && tCur > 0.9 && camera.position.y > L + 0.3
    && Math.hypot(camera.position.x - POND.x, camera.position.z - POND.z) < 420;
  u.uReflOn.value = on ? 1 : 0;
  if (!on) return;
  reflCam.fov = Math.min(100, camera.fov * 1.25); reflCam.aspect = camera.aspect; reflCam.near = 0.5; reflCam.far = 40000;
  reflCam.updateProjectionMatrix();
  reflCam.position.set(camera.position.x, 2 * L - camera.position.y, camera.position.z);
  reflCam.lookAt(controls.target.x, 2 * L - controls.target.y, controls.target.z);
  reflCam.updateMatrixWorld();
  u.uReflMat.value.copy(reflBias).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
  reflPlane[0].constant = -(L + 0.02);
  const skyPos = sky.mesh.position.clone(), hv = human.visible;
  sky.mesh.position.copy(reflCam.position);
  pond.visible = false;
  renderer.clippingPlanes = reflPlane;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(reflRT);
  renderer.render(scene, reflCam);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true;
  renderer.clippingPlanes = [];
  pond.visible = true;
  human.visible = hv;
  sky.mesh.position.copy(skyPos);
}

// ---------- Ondas: dónde se toca el agua ----------
// Hocicos y trompas al beber, animales metidos en la charca y pequeños toques sueltos (insectos).
const rip = pondMat.uniforms.uRip.value, tipV = new THREE.Vector3();
const drops = Array.from({ length: 3 }, (_, i) => ({ t0: -10 - i * 2, dur: 4, x: 0, z: 0 }));
function updateRipples(time) {
  let k = 0;
  const inWater = (x, z) => gridY(yMio, x, z) < levelY(sCur) - 0.02;
  for (const a of animals) {
    if (k >= NRIP - drops.length) break;
    if (a.wades) {                                   // con las patas dentro: onda suave y constante
      const [x, z] = xz(a);
      if (inWater(x, z)) rip[k++].set(x, z, 0.45 + 0.25 * Math.sin(time * 0.7 + a.phase * 9), a.phase * 7);
    } else if (a.rig.tip && (a.dip || 0) > 0.05) {     // bebiendo
      a.rig.tip.getWorldPosition(tipV);
      if (inWater(tipV.x, tipV.z)) rip[k++].set(tipV.x, tipV.z, 1.3 * a.dip, a.phase * 5);
    }
  }
  for (const d of drops) {
    if (time > d.t0 + d.dur) {                      // nuevo toque en un punto al azar de la charca
      const an = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * shoreR(an, levelY(sCur)) * 0.85;
      d.x = POND.x + Math.cos(an) * r; d.z = POND.z + Math.sin(an) * r; d.t0 = time + rnd() * 3; d.dur = 3 + rnd() * 3;
    }
    const u = (time - d.t0) / d.dur;
    rip[k++].set(d.x, d.z, u > 0 && u < 1 ? 0.8 * Math.sin(Math.PI * u) : 0, d.t0);
  }
  for (; k < NRIP; k++) rip[k].z = 0;
}

// La sombra cubre lo que se mira: zona pequeña y nítida de cerca, amplia desde el aire.
// El cuadro de la sombra se adelanta hacia donde mira la cámara, para cubrir también el fondo.
const shadowC = new THREE.Vector3();
function updateShadow() {
  const d = clamp(camera.position.distanceTo(controls.target) * 2.2, 110, 1500), sc = sun.shadow.camera;
  shadowC.subVectors(controls.target, camera.position).setY(0);
  if (shadowC.lengthSq() > 1e-6) shadowC.setLength(d * 0.3);
  shadowC.add(controls.target);
  sun.target.position.copy(shadowC);
  sun.position.copy(shadowC).addScaledVector(sunDir, 3000);
  if (Math.abs(sc.right - d) > d * 0.02) {
    sc.left = -d; sc.right = d; sc.top = d; sc.bottom = -d;
    sc.updateProjectionMatrix();
    sun.shadow.normalBias = (d / sun.shadow.mapSize.x) * 3.5;
  }
}

// Si el dispositivo no llega, se rebaja la calidad por pasos (resolución, luego sombras).
let frames = 0, tAcc = 0, qStep = 0;
function watchQuality(dt) {
  if (HQ || document.hidden) return;
  frames++; tAcc += dt;
  if (frames < 90) return;
  const fps = frames / tAcc;
  frames = 0; tAcc = 0;
  if (fps > 26 || qStep >= 3) return;
  qStep++;
  if (qStep === 1) { renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25)); post.bloom.enabled = false; }
  if (qStep === 2) { reflections = false; usePost = false; sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.setPixelRatio(1); }
  if (qStep === 3) { renderer.shadowMap.enabled = false; sun.castShadow = false; }
  resize();
}

// ---------- Vuelo de dron: del viaje en el tiempo, visto desde arriba, a la persecución (docs/video/storyboard) ----------
// Referencia de cámara, posiciones y acción para el vídeo. Vista aérea fija mientras se retrocede 14 Ma; después baja en un
// arco, pasa entre las patas del mastodonte que bebe, cruza la charca junto a los rinocerontes y llega a los caballos, que ya
// están inquietos; el perro-oso sale de un matorral, los persigue, y el dron se eleva y se aleja.
const FLIGHT = (() => {
  const D = Math.PI / 180;
  // Los puntos guardan en "y" la altura sobre el suelo o el agua de hace 14 Ma
  const XZ = (x, z, h) => V(x, h, z);
  const surface = (x, z) => Math.max(gridY(yMio, x, z), levelY(0));
  const abs = (v) => XZ(v.x, v.z, v.y - surface(v.x, v.z));                             // de altura absoluta a altura sobre el suelo
  const P = (th, r, h) => XZ(POND.x + Math.cos(th) * r, POND.z + Math.sin(th) * r, h);
  const S = (th, off, h) => P(th, Math.max(2, shoreR(th, levelY(0)) + off), h);       // respecto a la orilla (off < 0: sobre el agua)
  const at = (a, h) => XZ(a.anc[0][0], a.anc[0][1], h);
  const mv = (p, v, k, h) => XZ(p.x + v[0] * k, p.z + v[1] * k, h ?? p.y);
  const mix = (a, b, k) => a.clone().lerp(b, k);

  // --- Acción: caballos inquietos, el perro-oso sale del matorral, huida ---
  const T_ALERT = 31.5, T_RUN = 35.5, T_BOLT = 36.1, T_TIRE = T_RUN + 11.5;
  const H0 = leadH.anc[0], A0 = ambushXZ();
  const L1 = Math.hypot(H0[0] - A0[0], H0[1] - A0[1]), d1 = [(H0[0] - A0[0]) / L1, (H0[1] - A0[1]) / L1], side = [-d1[1], d1[0]];
  // Huida: salen hacia fuera y rodean la charca por el sur, siempre a la vista; cada tabla guarda un punto por metro
  const spiral = (p0, rT) => {
    const pts = [], r0 = Math.hypot(p0[0] - POND.x, p0[1] - POND.z);
    let th = Math.atan2(p0[1] - POND.z, p0[0] - POND.x);
    for (let q = 0; q <= 460; q++) { const r = r0 + (rT - r0) * (1 - Math.exp(-q / 60)); pts.push([POND.x + Math.cos(th) * r, POND.z + Math.sin(th) * r]); th += 0.8 / r; }
    return (q) => { const k = clamp(q, 0, 459.99), i = Math.floor(k), fr = k - i; return [lerp(pts[i][0], pts[i + 1][0], fr), lerp(pts[i][1], pts[i + 1][1], fr)]; };
  };
  const chase = spiral(H0, 76);
  const line = (q) => (q < L1 ? [A0[0] + d1[0] * q, A0[1] + d1[1] * q] : chase(q - L1));
  const path = (q) => { const r = Math.min(7, q), a = line(q - r), b = line(q), c = line(q + r); return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; };
  const run = (tau, vmax, acc) => (tau <= 0 ? 0 : tau < acc ? (0.5 * vmax * tau * tau) / acc : vmax * (tau - acc / 2));
  const bearS = (t) => { const x = clamp(t - T_TIRE, 0, 3.4); return run(Math.min(t, T_TIRE) - T_RUN, 11, 1.2) + 11 * x - 1.6 * x * x; };   // al final se rinde
  const bear = (t) => path(bearS(t));
  const scripted = (posAt) => (t) => {
    const p = posAt(t), q = posAt(t + 0.05), dx = q[0] - p[0], dz = q[1] - p[1], v = Math.hypot(dx, dz) / 0.05;
    return v > 0.05 ? { x: p[0], z: p[1], dx, dz, v } : { x: p[0], z: p[1], v: 0 };
  };
  leadA.script = scripted(bear);                                   // antes de salir espera dentro del matorral
  const horses = animals.filter((a) => a.rig.kind === 'anchitherium');
  const horseAt = horses.map((a, i) => {
    const wait = [0, 0.2, 0.45, 0.3, 0.6][i % 5], p0 = a.anc[0], ph = i * 1.7, tb = T_BOLT + wait;
    // inquietos: dejan de beber, miran al matorral y dan pasos cortos de lado, apartándose
    const alert = (t) => {
      const k = clamp(t - T_ALERT - wait, 0, T_BOLT - T_ALERT), sw = 0.5 * Math.min(1, k / 1.2) * Math.sin(1.9 * k + ph), bk = 0.22 * k;
      return [p0[0] + side[0] * sw + d1[0] * bk, p0[1] + side[1] * sw + d1[1] * bk];
    };
    const flee = spiral(alert(tb), [80, 86, 74, 92, 83][i % 5]);
    const pos = (t) => (t < tb ? alert(t) : flee(run(t - tb, 12.5, 0.9)));
    const sc = scripted(pos);
    a.script = (t) => {
      if (t < T_ALERT + wait) return a.mode === 'walk' ? { x: p0[0], z: p0[1], v: 0 } : null;
      const r = sc(t); if (t < tb) r.face = [A0[0] - r.x, A0[1] - r.z]; return r;
    };
    return pos;
  });
  const horse = horseAt[horses.indexOf(leadH)];
  const A = (t, h) => { const p = bear(t); return XZ(p[0], p[1], h); };
  const Hh = (t, h) => { const p = horse(t); return XZ(p[0], p[1], h); };

  // --- Cámara ---
  const AP = abs(AERIAL.p), AT = abs(AERIAL.t), B0 = XZ(A0[0], A0[1], 0.8);
  const M1 = at(leadM, 1.5), R = at(leadR, 0.8), R2 = at(animals[5], 0.8), H = at(leadH, 0.9);
  const f = [Math.cos(thM + Math.PI), Math.sin(thM + Math.PI)], nrm = [-f[1], f[0]];   // el mastodonte mira al agua; nrm: su costado
  const out = mv(M1, f, 8, 1.0);
  const Q = (k, h) => XZ(H0[0] + d1[0] * k, H0[1] + d1[1] * k, h);   // en la línea matorral → caballos, k metros más allá de ellos
  const C = (q, off, h) => { const c = chase(q), L = Math.hypot(POND.x - c[0], POND.z - c[1]); return XZ(c[0] + ((POND.x - c[0]) / L) * off, c[1] + ((POND.z - c[1]) / L) * off, h); };   // junto al camino de la huida, off metros hacia la charca
  const keys = [   // [segundo, cámara, punto al que mira]
    [0, AP, AT],                                                   // A: vista aérea fija; el viaje en el tiempo se ve desde arriba
    [9.5, AP.clone(), AT.clone()],
    [12, P(150 * D, 560, 190), M1],                                // B: baja en un arco amplio y se alinea por detrás del mastodonte que bebe
    [14.5, P(185 * D, 230, 60), M1],
    [16.5, P(205 * D, 128, 26), M1],                               //    por encima de las copas hasta el claro de los mastodontes
    [17.4, P(213 * D, 88, 9), M1],
    [18, mv(M1, f, -26, 2.2), M1],
    [19.9, mv(M1, f, -8.5, 1.0), mv(M1, f, 1, 0.8)],              // C: entre las patas traseras, bajo el vientre,
    [21.1, mv(M1, f, -2.4, 0.5), mv(M1, f, 4, 0.55)],
    [22.1, mv(M1, f, 0.2, 0.48), mv(mv(M1, f, 5), nrm, 1.6, 0.8)],
    [22.8, mv(mv(M1, f, 2.3), nrm, 1.25, 0.6), mv(mv(M1, f, 9), nrm, 3, 0.9)],   //    y sale junto a la cabeza y las defensas
    [23.5, mv(out, nrm, 2.2, 1.0), R2],                            // D: cruza la charca a ras de agua hacia los rinocerontes
    [25.9, mix(out, S(thR + 18 * D, -10, 1.5), 0.6), R2],
    [27.5, S(thR + 18 * D, -10, 1.5), R2],
    [28.5, S(thR + 3 * D, -9.5, 1.5), R],
    [30.5, S(thR - 28 * D, -9, 1.7), H],                           // E: llega a los caballos, que ya han dejado de beber y miran al matorral
    [32.3, Q(9, 1.2), H],
    [34, Q(7.5, 1.15), mix(H, B0, 0.3)],
    [35.5, Q(7, 1.15), mix(H, B0, 0.5)],                           //    el perro-oso sale del matorral
    [36.6, Q(6, 1.1), mix(Hh(36.6, 1), A(36.6, 0.9), 0.5)],       //    los caballos salen en estampida junto a la cámara
    [37.6, Q(5, 1.1), mix(Hh(37.6, 1), A(37.6, 0.9), 0.65)],
    [38.6, C(5, 4, 1.2), A(38.6, 0.8)],                            // F: la cámara arranca por delante del perro-oso, en su misma dirección,
    [39.6, C(12, 4.5, 1.3), A(39.6, 0.8)],                         //    y él la va adelantando: el giro es lento
    [40.6, C(19, 5, 1.5), A(40.6, 0.8)],
    [41.6, C(25, 5.5, 1.8), mix(A(41.6, 0.8), Hh(41.6, 1), 0.15)],
    [42.6, C(31, 6, 2.6), mix(A(42.6, 0.8), Hh(42.6, 1), 0.3)],
    [44.7, C(44, 7, 6), mix(A(44.7, 0.5), Hh(44.7, 0.5), 0.5)],    // G: el dron afloja, se eleva y se aleja; los caballos escapan
    [46.2, C(54, 6, 8), mix(A(46.2, 0.5), Hh(46.2, 0.5), 0.5)],    //    rodeando la charca y el perro-oso se rinde
    [48.2, C(60, 3, 13), mix(A(48.2, 0.5), Hh(48.2, 0.5), 0.6)],
    [50, C(54, -6, 24), mix(A(50, 0.5), Hh(50, 0.5), 0.7)],
  ];
  const T = keys.map((k) => k[0]), n = keys.length;
  // interpolación cúbica monótona (sin rebotes) y con velocidad nula en los extremos
  const pchip = (ys) => {
    const h = [], d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { h[i] = T[i + 1] - T[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
    return (t) => {
      let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
      const q = clamp((t - T[i]) / h[i], 0, 1), q2 = q * q, q3 = q2 * q;
      return (2 * q3 - 3 * q2 + 1) * ys[i] + (q3 - 2 * q2 + q) * h[i] * m[i] + (-2 * q3 + 3 * q2) * ys[i + 1] + (q3 - q2) * h[i] * m[i + 1];
    };
  };
  const curve = new THREE.CatmullRomCurve3(keys.map((k) => k[1]), false, 'centripetal');
  const DIV = (n - 1) * 240;
  curve.arcLengthDivisions = DIV;
  const lens = curve.getLengths(DIV), total = lens[DIV];
  const sAt = pchip(keys.map((_, i) => lens[i * 240]));           // metros recorridos en cada instante
  const tx = pchip(keys.map((k) => k[2].x)), th = pchip(keys.map((k) => k[2].y)), tz = pchip(keys.map((k) => k[2].z));
  const dur = T[n - 1];
  const real = (p) => { p.y += surface(p.x, p.z); return p; };
  const rawP = (t) => curve.getPointAt(clamp(sAt(clamp(t, 0, dur)) / total, 0, 1));
  const rawT = (t) => { t = clamp(t, 0, dur); return V(tx(t), th(t), tz(t)); };
  // Suavizado: cada instante promedia los de alrededor (gaussiana). La posición apenas cambia (SP);
  // la dirección de la mirada se promedia en una ventana ancha (SD), así los giros son lentos y sin tirones.
  const SP = 0.3, SD = 0.8, TAPS = [-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4], WG = TAPS.map((k) => Math.exp(-0.5 * k * k));
  const pose = (t) => {
    const p = V(0, 0, 0), dsum = V(0, 0, 0); let wp = 0;
    TAPS.forEach((k, i) => { p.addScaledVector(rawP(t + k * SP), WG[i]); wp += WG[i]; });
    real(p.multiplyScalar(1 / wp));
    TAPS.forEach((k, i) => { const a = real(rawP(t + k * SD)), b = real(rawT(t + k * SD)); dsum.addScaledVector(b.sub(a).normalize(), WG[i]); });
    const dist = real(rawT(t)).distanceTo(p);
    return { p, t: p.clone().addScaledVector(dsum.normalize(), Math.max(1, dist)) };
  };
  return {
    dur,
    tramos: [['A', 'viaje_atras', 0, 8], ['B', 'descenso', 8, 18], ['C', 'mastodonte', 18, 24], ['D', 'rinocerontes', 24, 31], ['E', 'caballos', 31, 38], ['F', 'persecucion', 38, 45], ['G', 'subida', 45, 50]],
    era: (t) => ease(clamp((t - 1.5) / 5.5, 0, 1)),               // 0 hoy … 1 hace 14 Ma
    at: (t) => pose(clamp(t, 0, dur)),
  };
})();
// Coloca época y cámara del vuelo en el segundo t
function flightPose(t) {
  flightT = t;
  const e = Math.round(FLIGHT.era(t) * 1000);
  if (+slider.value !== e) { slider.value = e; onTime(); }
  const c = FLIGHT.at(t); camera.position.copy(c.p); controls.target.copy(c.t);
}

const clock = new THREE.Clock();
let manual = false, flightPlay = null;   // manual: los fotogramas los pide __app.flight (captura fotograma a fotograma)
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (manual) return;
  if (flightPlay !== null) flightPose(Math.max(0, ((clock.elapsedTime - flightPlay) % (FLIGHT.dur + 3)) - 1.5));   // ?vuelo: en bucle, a tiempo real
  frame(dt, clock.elapsedTime);
});
function frame(dt, time) {
  uTime.value = time;

  if (auto && active < 0) {
    if (auto.start === null) auto.start = performance.now();
    const el = performance.now() - auto.start;
    if (el < auto.hold) {
      camera.position.lerpVectors(AERIAL.p, AERIAL.p2, el / auto.hold);
    } else {
      const u = Math.min(1, (el - auto.hold) / auto.dur);
      travelFrame(u);
      if (u >= 1) { auto = null; controls.enabled = true; }
    }
  }
  if (eraAnim) {
    slider.value = Math.min(1000, +slider.value + dt * 900);
    onTime();
    if (+slider.value >= 1000) eraAnim = false;
  }
  if (sCur !== sTarget) {
    sCur = sTarget > sCur ? Math.min(sTarget, sCur + dt / 3.5) : Math.max(sTarget, sCur - dt / 3.5);
    apply();
  }
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.start) / fly.dur), e = ease(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (k >= 1) { const then = fly.then; fly = null; controls.enabled = true; if (then) then(); }
  }
  if (flightT !== null) camera.lookAt(controls.target);   // en el vuelo la cámara puede mirar hacia arriba: sin los límites de la órbita
  else controls.update();
  const minY = groundY(camera.position.x, camera.position.z) + (flightT !== null ? 0.3 : 1.0);
  if (camera.position.y < minY) camera.position.y = minY;
  const near = flightT !== null ? clamp((camera.position.y - groundY(camera.position.x, camera.position.z)) * 0.25, 0.12, 25)   // en el vuelo, según la altura: a ras de suelo no recorta lo cercano
    : clamp(camera.position.distanceTo(controls.target) * 0.02, 0.3, 25);
  if (Math.abs(camera.near - near) > near * 0.05) { camera.near = near; camera.updateProjectionMatrix(); }
  sky.mesh.position.copy(camera.position);

  updateAnimals(time, dt);
  madrid.update(time);
  clouds.update(time, clouds.amount ?? 0.7);
  birds.update(time, POND.x, POND.z, levelY(sCur), sstep(0.7, 1, tCur));
  dragonflies.update(time, levelY(sCur), tCur);
  updateShadow();
  updateRipples(time);
  placeTags();
  renderReflection();
  // Calor: solo en el Mioceno, menos en la estación húmeda y menos visto desde el aire
  const hz = post.haze.uniforms, alt = camera.position.y - groundY(camera.position.x, camera.position.z);
  const kMioNow = sstep(0.4, 1, tCur), kNowNow = 1 - sstep(0, 0.6, tCur);
  ATMOS.uTime.value = time;
  footDust.update(dt, ATMOS.uWind.value);
  // remolino de polvo: cruza la llanura al otro lado de la charca cada ~80 s (estación seca)
  {
    const cyc = (time + 25) / 80, u = cyc % 1, life = Math.min(1, u / 0.65);
    const side = Math.floor(cyc) % 2 ? 1 : -1, perp = dir(TH + Math.PI / 2);
    const base = PC.clone().addScaledVector(dir(TH), -(520 + 160 * (Math.floor(cyc) % 3))).addScaledVector(perp, side * (-450 + 900 * life));
    const fade = (u < 0.65 ? Math.sin(Math.PI * life) : 0) * kMioNow * (1 - sCur);
    devil.update(time, base, TH + Math.PI / 2 * side, fade, groundY);
  }
  post.grade.uniforms.uTime.value = time;
  post.grade.uniforms.uWarm.value = lerp(0.35, 1, tCur);
  // sonido: cada capa según la época, la estación y dónde está la cámara
  {
    const pd = Math.hypot(camera.position.x - POND.x, camera.position.z - POND.z);
    const near = (a) => 1 - sstep(14, 70, camera.position.distanceTo(a.root.position));
    const low = 1 - sstep(60, 700, alt);
    amb.update({
      wind: 0.55 + 0.45 * sstep(30, 500, alt),
      city: kNowNow,
      birdsNow: kNowNow * (1 - sstep(300, 1200, alt)),
      insects: kMioNow * (1 - 0.7 * sCur) * low,
      water: kMioNow * (1 - sstep(20, 110, pd)) * (1 - sstep(15, 150, alt)),
      birdsMio: kMioNow * low,
      mast: kMioNow * near(leadM),
      horse: kMioNow * near(leadH),
    }, time);
  }
  // cámara documental: si nadie toca la pantalla, la vista gira muy despacio, a un lado y a otro
  if (tCur > 0.98 && !fly && !auto && !manual && flightPlay === null && performance.now() - lastUser > 4000) {
    const w = (active >= 0 ? 0.022 : 0.012) * Math.sin(time * 0.045) * dt;
    camera.position.sub(controls.target).applyAxisAngle(V(0, 1, 0), w).add(controls.target);
  }
  hz.uStrength.value = sstep(0.4, 1, tCur) * (1 - 0.65 * sCur) * lerp(1, 0.35, sstep(40, 500, alt));
  post.haze.enabled = hz.uStrength.value > 0.01;
  if (usePost) post.composer.render(dt); else renderer.render(scene, camera);
  if (!manual) watchQuality(dt);
}

// Para pruebas automáticas (tools/)
window.__app = {
  openStop, closeStop, clean: setClean, audio: amb, devil, camera, controls, lead: leadM.root, animals, human, waders, pond: POND, info: () => ({ ...renderer.info.render }),
  skip: () => { auto = null; controls.enabled = true; slider.value = 1000; onTime(); const v = sceneView(); camera.position.copy(v.p); controls.target.copy(v.t); },
  today: () => { auto = null; controls.enabled = true; slider.value = 0; onTime(); camera.position.copy(AERIAL.p); controls.target.copy(AERIAL.t); },
  era: (t) => { auto = null; slider.value = t * 1000; onTime(); },
  season: (s) => { sTarget = s; seasonLabel(); },
  travel: (u) => { auto = null; controls.enabled = false; travelFrame(u); },
  // encuadre de una parada, sin ficha ni figura humana (para fotogramas de vídeo)
  shot: (id) => { auto = null; controls.enabled = true; slider.value = 1000; onTime(); const v = VIEWS[id](); camera.position.copy(v.cam); controls.target.copy(v.target); human.visible = false; },
  view: (p, t) => { auto = null; controls.enabled = true; camera.position.set(...p); controls.target.set(...t); },
  // vuelo de dron, fotograma a fotograma: coloca la cámara en el segundo t y avanza la escena dt (tools/vuelo.py)
  flight: (t, dt = 1 / 24) => {
    manual = true; auto = null; fly = null; controls.enabled = false; human.visible = false;
    flightPose(t);
    frame(dt, 53.5 + t);
  },
  flightInfo: () => ({ dur: FLIGHT.dur, tramos: FLIGHT.tramos, fov: camera.fov, orilla: [thH, thR, thM, thA].map((th) => +shoreR(th, levelY(0)).toFixed(1)) }),
};
if (new URLSearchParams(location.search).has('vuelo')) {   // index.html?vuelo&clean=1 : ver el vuelo en bucle
  auto = null; controls.enabled = false; human.visible = false; flightPlay = 0;
}
