import * as THREE from 'three';
import { LAKE, RIVER_LEVEL, riverX, urban, toY, SIZE } from './terrain.js';
import { facadeTexture, tileTexture } from './textures.js';

// El Madrid actual que rodea la Casa de Campo: caserío con tejados rojos, hitos
// reconocibles del perfil de la ciudad y teleférico.
// Posiciones aproximadas; tamaños y alturas reales (HS = 1). El relieve del terreno sí va exagerado.

const HS = 1;
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o });
const C = (h) => new THREE.Color(h);

export function makeMadrid({ rnd, groundNow, farY }) {
  const group = new THREE.Group();
  const yAt = (x, z) => (Math.abs(x) < SIZE / 2 - 20 && Math.abs(z) < SIZE / 2 - 20 ? groundNow(x, z) : farY);
  const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------- Hitos ----------
  const marks = new THREE.Group();
  group.add(marks);
  const footprints = [];
  function landmark(x, z, r, rot = 0) {
    const g = new THREE.Group();
    g.position.set(x, yAt(x, z), z);
    g.rotation.y = rot;
    marks.add(g);
    footprints.push([x, z, r]);
    return g;
  }
  // caja con fachada: tex = [columnas, plantas] de ventanas, o 'glass' para muro cortina
  const plainTop = (geo) => { const uv = geo.attributes.uv; for (let i = 8; i < 12; i++) uv.setXY(i, 0.02, 0.985); return geo; };
  const box = (g, w, h, d, color, x = 0, y = 0, z = 0, tex = null) => {
    const map = tex === 'glass' ? facadeTexture(6, 22, true) : tex ? facadeTexture(tex[0], tex[1]) : null;
    const m = shadow(new THREE.Mesh(plainTop(new THREE.BoxGeometry(w, h, d)), lam(map ? C(color).multiplyScalar(1.25) : color, { map })));
    m.position.set(x, y + h / 2, z);
    g.add(m);
    return m;
  };
  const cyl = (g, r0, r1, h, color, x = 0, y = 0, z = 0, seg = 10) => {
    const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), lam(color)));
    m.position.set(x, y + h / 2, z);
    g.add(m);
    return m;
  };

  // Palacio Real, en el borde de la cornisa, con la plaza de la Armería al sur
  const PAL = { x: 2640, z: 250 };
  {
    const g = landmark(PAL.x, PAL.z, 190), H = 33 * HS, stone = '#ece7db';
    box(g, 176, 14, 176, '#d6d0c2', 0, -8, 0);
    box(g, 150, H, 150, stone, 0, 0, 0, [17, 4]);
    box(g, 142, 3, 142, '#7b8088', 0, H, 0);
    box(g, 60, 3.5, 60, '#4f5358', 0, H, 0);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(g, 28, H + 9, 28, stone, sx * 64, 0, sz * 64, [3, 5]);
    for (const sx of [1, -1]) box(g, 16, 17 * HS, 112, '#e2dccf', sx * 70, 0, 131, [12, 2]);
  }
  // Catedral de la Almudena: nave, crucero, cúpula y dos torres hacia el palacio
  {
    const g = landmark(PAL.x, PAL.z + 262, 80), H = 30 * HS, stone = '#d9d4c8', slate = '#66727e';
    box(g, 40, H, 104, stone, 0, 0, 0, [9, 3]);
    box(g, 84, H, 28, stone, 0, 0, 18, [7, 3]);
    cyl(g, 14, 14, 11 * HS, stone, 0, H, 18, 12);
    const dome = shadow(new THREE.Mesh(new THREE.SphereGeometry(15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(slate)));
    dome.position.set(0, H + 11 * HS, 18);
    g.add(dome);
    cyl(g, 2.2, 2.6, 9, slate, 0, H + 11 * HS + 14, 18, 6);
    for (const sx of [1, -1]) {
      box(g, 13, 58 * HS, 13, stone, sx * 18, 0, -48);
      const cap = shadow(new THREE.Mesh(new THREE.ConeGeometry(9.5, 16, 4), lam(slate)));
      cap.position.set(sx * 18, 58 * HS + 8, -48); cap.rotation.y = Math.PI / 4;
      g.add(cap);
    }
  }
  // Plaza de España: Edificio España (escalonado) y Torre de Madrid
  {
    const g = landmark(2990, -300, 120, 0.5), brick = '#c07a5c', cream = '#e3d5bd';
    box(g, 36, 117 * HS, 26, cream, 0, 0, 0, [6, 26]);
    for (const sx of [1, -1]) {
      box(g, 22, 96 * HS, 26, brick, sx * 29, 0, 0, [4, 22]);
      box(g, 22, 72 * HS, 26, brick, sx * 51, 0, 0, [4, 16]);
      box(g, 20, 50 * HS, 24, brick, sx * 72, 0, 0, [4, 11]);
    }
    box(g, 16, 9, 12, cream, 0, 117 * HS, 0);
    const t = landmark(2900, -440, 40, 0.3);
    box(t, 34, 142 * HS, 30, '#efebe3', 0, 0, 0, [6, 32]);
    box(t, 22, 10, 20, '#d9d4ca', 0, 142 * HS, 0);
  }
  // Telefónica (Gran Vía)
  {
    const g = landmark(3720, -70, 50, 0.4);
    box(g, 46, 58 * HS, 46, '#dbcfb9', 0, 0, 0, [7, 13]);
    box(g, 26, 89 * HS, 26, '#e3d8c4', 0, 0, 0, [4, 20]);
    cyl(g, 1.2, 1.2, 22, '#8a8a8a', 0, 89 * HS, 0, 5);
  }
  // Faro de Moncloa
  {
    const g = landmark(2300, -1900, 30);
    cyl(g, 3.2, 4.4, 100 * HS, '#b4bac0');
    cyl(g, 14, 9, 7, '#8c949c', 0, 100 * HS - 4, 0, 14);
    cyl(g, 14.5, 14.5, 2, '#d7dce0', 0, 100 * HS + 3, 0, 14);
  }
  // Cuatro Torres (hoy cinco) y torres inclinadas de Plaza de Castilla, al fondo
  {
    const g = landmark(5200, -7300, 400, 0.35);
    const hs = [250, 249, 236, 224, 181], cs = ['#9fb3c6', '#8ea1b3', '#b3c4d2', '#7f93a6', '#bcc8d2'];
    hs.forEach((h, i) => {
      if (i === 2) cyl(g, 26, 26, h * HS, cs[i], (i - 2) * 120, 0, 0, 7);
      else box(g, 44, h * HS, 44, cs[i], (i - 2) * 120, 0, (i % 2) * 30, 'glass');
    });
    const k = landmark(4850, -6450, 120, 0.2);
    for (const sx of [1, -1]) {
      const m = box(k, 36, 114 * HS, 36, '#4d535b', sx * 62, 0, 0, 'glass');
      m.rotation.z = sx * 0.26;
      m.position.x -= sx * 20;
    }
  }
  // Torrespaña, "el Pirulí"
  {
    const g = landmark(7300, 900, 40);
    cyl(g, 5, 7, 150 * HS, '#cbc7bf');
    cyl(g, 12, 9, 24 * HS, '#b9b5ad', 0, 118 * HS, 0, 12);
    cyl(g, 1.4, 2, 80 * HS, '#d8d4cc', 0, 150 * HS, 0, 5);
  }
  // Puentes sobre el Manzanares
  for (const [z, w, d] of [[PAL.z, 120, 12], [760, 140, 20]]) {
    const g = new THREE.Group();
    g.position.set(riverX(z), toY(RIVER_LEVEL), z);
    marks.add(g);
    box(g, w, 3, d, '#d9d2c2', 0, 7, 0);
    for (let i = -2; i <= 2; i++) box(g, 5, 8, d * 0.8, '#cfc8b8', i * (w / 5.5), 0, 0);
  }

  // ---------- Caserío: bloques con tejado de teja ----------
  const blocks = [];
  const free = (x, z) => footprints.every(([fx, fz, r]) => Math.hypot(x - fx, z - fz) > r);
  function fill(x0, x1, z0, z1, step, p, hMin, hMax, rot) {
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
      const bx = x + (rnd() - 0.5) * step * 0.35, bz = z + (rnd() - 0.5) * step * 0.35;
      if (rnd() > p || !urban(bx, bz) || !free(bx, bz)) continue;
      const center = Math.max(0, 1 - Math.hypot(bx - 3600, bz + 200) / 2600);   // más alto hacia el centro
      blocks.push({
        x: bx, z: bz, w: step * (0.5 + rnd() * 0.3), d: step * (0.5 + rnd() * 0.3),
        h: (hMin + rnd() * (hMax - hMin)) * (1 + center * 0.5) * HS * (bx < 2700 && bz > 600 && bz < 1700 ? 0.6 : 1), rot: rot + (rnd() - 0.5) * 0.12,
      });
    }
  }
  fill(1980, 7200, -5200, 4600, 74, 0.8, 14, 26, 0.3);       // ciudad al este del río
  fill(1980, 9000, -9600, -5200, 88, 0.78, 13, 24, 0.25);    // hacia el norte, hasta las Cuatro Torres y más allá
  fill(7200, 10200, -5200, 5200, 100, 0.6, 12, 22, 0.2);     // este
  fill(1980, 9000, 4600, 7600, 100, 0.55, 11, 20, -0.1);     // sureste
  fill(-3600, 1980, 2500, 5600, 84, 0.62, 12, 22, -0.2);     // barrios del sur
  fill(-2200, 1980, -5600, -2600, 96, 0.4, 10, 20, 0.1);     // norte: Moncloa, Aravaca
  fill(-6200, -3400, -3500, 3500, 110, 0.25, 7, 12, 0);      // oeste: Pozuelo, Somosaguas

  const walls = ['#eadfc8', '#dbc6a4', '#d1ab8d', '#cb9378', '#e8e2d6', '#c3ac90', '#d7b99e', '#e6d2b0'].map((c) => new THREE.Color(c));
  const tiles = ['#b9603f', '#a9563a', '#c26a45', '#9f5238'].map((c) => new THREE.Color(c));
  const body = shadow(new THREE.InstancedMesh(plainTop(new THREE.BoxGeometry(1, 1, 1)).translate(0, 0.5, 0), lam(C('#ffffff').multiplyScalar(1.25), { map: facadeTexture(5, 7) }), blocks.length));
  const roof = shadow(new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), lam(C('#ffffff').multiplyScalar(1.2), { map: tileTexture() }), blocks.length));
  const d = new THREE.Object3D();
  blocks.forEach((b, i) => {
    const y = yAt(b.x, b.z) - 3;
    d.position.set(b.x, y, b.z); d.rotation.y = b.rot; d.scale.set(b.w, b.h + 3, b.d); d.updateMatrix();
    body.setMatrixAt(i, d.matrix);
    body.setColorAt(i, walls[Math.floor(rnd() * walls.length)]);
    const flat = b.h > 46 * HS;
    d.position.y = y + b.h + 3; d.scale.set(b.w, flat ? 0.01 : 4 + rnd() * 4, b.d); d.updateMatrix();
    roof.setMatrixAt(i, d.matrix);
    roof.setColorAt(i, tiles[Math.floor(rnd() * tiles.length)]);
  });
  body.frustumCulled = roof.frustumCulled = false;
  group.add(body, roof);

  // ---------- Teleférico: de Rosales al cerro Garabitas ----------
  const A = new THREE.Vector3(2360, 0, -1000), B = new THREE.Vector3(-200, 0, -700), NP = 8;
  const pts = [];
  for (let i = 0; i <= NP; i++) {
    const p = A.clone().lerp(B, i / NP);
    const ground = yAt(p.x, p.z), end = i === 0 || i === NP;
    p.y = ground + (end ? 10 : 40 * HS);
    pts.push(p);
    if (!end) {
      const pyl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.4, 40 * HS, 5), lam('#c9ccd0'));
      pyl.position.set(p.x, ground + 20 * HS, p.z);
      group.add(pyl);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 14), lam('#c9ccd0'));
      arm.position.set(p.x, p.y, p.z); arm.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
      group.add(arm);
    } else {
      const st = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 18), lam('#e4ded2'));
      st.position.set(p.x, ground + 6, p.z);
      group.add(st);
    }
  }
  const sideV = new THREE.Vector3(B.z - A.z, 0, -(B.x - A.x)).normalize();
  for (const s of [5, -5]) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().addScaledVector(sideV, s))),
      new THREE.LineBasicMaterial({ color: '#3b3f44' }));
    group.add(line);
  }
  const NC = 14;
  const cabins = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 5.5, 5), lam('#ffffff'), NC);
  cabins.frustumCulled = false;
  const cabCols = ['#2f6fb3', '#f2f2f2', '#d24b3e'].map((c) => new THREE.Color(c));
  for (let i = 0; i < NC; i++) cabins.setColorAt(i, cabCols[i % 3]);
  group.add(cabins);
  const along = (u) => {
    const f = u * NP, i = Math.min(NP - 1, Math.floor(f));
    return pts[i].clone().lerp(pts[i + 1], f - i);
  };

  function update(time) {
    for (let i = 0; i < NC; i++) {
      const dirSign = i % 2 ? 1 : -1;
      let u = (time * 0.01 + i / NC) % 1;
      if (dirSign < 0) u = 1 - u;
      const p = along(u).addScaledVector(sideV, dirSign * 5);
      d.position.set(p.x, p.y - 6, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix();
      cabins.setMatrixAt(i, d.matrix);
    }
    cabins.instanceMatrix.needsUpdate = true;
  }

  // Rótulos del presente: ayudan a reconocer el lugar antes del viaje
  const labels = [
    ['Lago de la Casa de Campo', new THREE.Vector3(LAKE.x, toY(LAKE.level) + 30, LAKE.z)],
    ['Palacio Real y la Almudena', new THREE.Vector3(PAL.x, yAt(PAL.x, PAL.z) + 33 * HS + 60, PAL.z + 60)],
    ['Plaza de España', new THREE.Vector3(2960, yAt(2960, -350) + 142 * HS + 50, -360)],
    ['Río Manzanares', new THREE.Vector3(riverX(1500), toY(RIVER_LEVEL) + 25, 1500)],
    ['Teleférico', along(0.45).add(new THREE.Vector3(0, 30, 0))],
    ['Faro de Moncloa', new THREE.Vector3(2300, yAt(2300, -1900) + 100 * HS + 40, -1900)],
    ['Cuatro Torres', new THREE.Vector3(5200, farY + 250 * HS + 90, -7300)],
  ];
  return { group, update, labels };
}
