import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, sstep } from './terrain.js';

// ---------- Cúpula de cielo: degradado horizonte → cénit y resplandor del sol ----------
export function makeSky() {
  const uniforms = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uMid, uHorizon, uSunDir, uSunCol;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.16, h));
        col = mix(col, uTop, smoothstep(0.08, 0.7, h));
        float s = max(dot(d, uSunDir), 0.0);
        col += uSunCol * (pow(s, 900.0) * 6.0 + pow(s, 40.0) * 0.35 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 24, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

// ---------- Nubes low-poly que derivan con el viento ----------
export function makeClouds(rnd, count = 70) {
  const puffs = [];
  for (const [x, y, z, r] of [[0, 0, 0, 1], [0.95, -0.08, 0.2, 0.75], [-0.9, -0.1, -0.15, 0.7], [0.3, 0.28, -0.3, 0.62], [-0.35, 0.2, 0.35, 0.55]]) {
    puffs.push(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.55, 1).translate(x, y, z));
  }
  const geo = mergeGeometries(puffs);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, emissive: '#8a939c' });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const items = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = 2500 + rnd() * 12000;
    items.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 900 + rnd() * 900, s: 180 + rnd() * 380, sy: 0.7 + rnd() * 0.5, rot: rnd() * 6 });
  }
  const d = new THREE.Object3D();
  function update(time, amount) {
    mat.opacity = Math.min(1, amount * 1.2);
    mesh.visible = amount > 0.02;
    if (!mesh.visible) return;
    items.forEach((it, i) => {
      const x = ((it.x + time * 9 + 15000) % 30000) - 15000;
      d.position.set(x, it.y, it.z);
      d.rotation.y = it.rot;
      // con poca nubosidad, solo quedan algunas y más pequeñas
      const k = i / count < amount ? 1 : 0.001;
      d.scale.set(it.s * k, it.s * it.sy * 0.7 * k, it.s * k);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, mat, update };
}

// ---------- Sierra: arco de montaña low-poly, con nieve en el presente ----------
// Rumbos en grados desde el norte (negativo = oeste). Perfil inventado; ver licencias.
export function makeSierra(rnd, baseY, o) {
  const pos = [], cA = [], cB = [], idx = [];
  const forest = new THREE.Color(o.forest), rock = new THREE.Color(o.rock), snow = new THREE.Color('#f4f7fb');
  const mioLow = new THREE.Color(o.mioLow), mioHigh = new THREE.Color(o.mioHigh), c = new THREE.Color();
  for (let i = 0; i <= o.n; i++) {
    const deg = o.b0 + (o.b1 - o.b0) * (i / o.n), b = (deg * Math.PI) / 180, u = b * 4 + o.seed;
    const ridged = (q, sd) => 1 - Math.abs(2 * fbm(q, sd) - 0.94) / 0.94;
    let k = 0.22 + 1.7 * (fbm(u * 1.5, o.seed, 5) - 0.3) + 0.13 * ridged(u * 6, o.seed + 4);
    if (o.teeth && deg > o.teeth[0] && deg < o.teeth[1]) {   // Siete Picos
      k += 0.07 * Math.max(0, Math.sin(((deg - o.teeth[0]) / (o.teeth[1] - o.teeth[0])) * 7 * Math.PI));
    }
    k = Math.max(0.12, Math.min(1.2, k)) * sstep(o.b0, o.b0 + 18, deg) * sstep(o.b1, o.b1 - 35, deg) * (1 - 0.4 * sstep(10, 60, deg));
    const H = o.hMax * k, sx = Math.sin(b), sz = -Math.cos(b);
    const rows = [
      [o.R - o.foot, -8],
      [o.R - o.foot * (0.45 + 0.15 * rnd()), H * (0.4 + 0.16 * rnd())],
      [o.R + 300 * (rnd() - 0.5), H],
    ];
    for (const [r, y] of rows) {
      pos.push(sx * r, baseY + y, sz * r);
      const rel = y / o.hMax;
      c.copy(forest).lerp(rock, sstep(0.2, 0.55, rel));
      if (y > o.snowAt * (0.92 + 0.16 * rnd())) c.copy(snow);
      cA.push(c.r, c.g, c.b);
      c.copy(mioLow).lerp(mioHigh, sstep(0.1, 0.7, rel));
      cB.push(c.r, c.g, c.b);
    }
    if (i > 0) {
      const a = (i - 1) * 3, d = i * 3;
      idx.push(a, d, a + 1, d, d + 1, a + 1, a + 1, d + 1, a + 2, d + 1, d + 2, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cA.slice(), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  const col = g.attributes.color.array;
  function setMix(t) {
    for (let i = 0; i < col.length; i++) col[i] = cA[i] + (cB[i] - cA[i]) * t;
    g.attributes.color.needsUpdate = true;
  }
  return { mesh, setMix };
}

// ---------- Aves sobre la charca (licencia: en Somosaguas hay restos de aves sin determinar) ----------
export function makeBirds(rnd, count = 14) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#2f2a25', side: THREE.DoubleSide });
  const wing = (sx) => new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0.13), new THREE.Vector3(0, 0, -0.1), new THREE.Vector3(0.8 * sx, 0, -0.02)]);
  const body = new THREE.ConeGeometry(0.06, 0.5, 4).rotateX(Math.PI / 2);
  const birds = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group(), l = new THREE.Mesh(wing(1), mat), r = new THREE.Mesh(wing(-1), mat);
    g.add(new THREE.Mesh(body, mat), l, r);
    group.add(g);
    const flock = i % 3;   // tres grupos que giran a alturas y radios distintos
    birds.push({ g, l, r, R: 16 + flock * 17 + rnd() * 9, h: 7 + flock * 6 + rnd() * 4, w: (0.16 + rnd() * 0.05) * (flock === 1 ? -1 : 1),
      ph: flock * 2.1 + rnd() * 0.9, flap: 6 + rnd() * 3, s: 1.7 + rnd() * 0.7 });
  }
  function update(time, cx, cz, baseY, k) {
    group.visible = k > 0.01;
    if (!group.visible) return;
    for (const b of birds) {
      const a = b.ph + time * b.w, glide = Math.sin(time * 0.5 + b.ph * 3) > 0.55;
      b.g.position.set(cx + Math.cos(a) * b.R, baseY + b.h + Math.sin(time * 0.4 + b.ph) * 1.5, cz + Math.sin(a) * b.R);
      b.g.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(b.w), Math.cos(a) * Math.sign(b.w));
      const f = glide ? 0.12 : Math.sin(time * b.flap + b.ph) * 0.65;
      b.l.rotation.z = f; b.r.rotation.z = -f;
      b.g.scale.setScalar(b.s * k);
    }
  }
  return { group, update };
}

// ---------- Libélulas sobre el carrizo (licencia: los insectos no se han conservado) ----------
// Se quedan suspendidas y cambian de sitio de golpe. Van algo agrandadas para que se vean.
export function makeDragonflies(rnd, homes) {
  const group = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const bodies = ['#2f6fb0', '#b0402f', '#3f8a5a'].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const bodyGeo = new THREE.CylinderGeometry(0.006, 0.003, 0.13, 5).rotateX(Math.PI / 2);
  const wingGeo = new THREE.PlaneGeometry(0.2, 0.035).rotateX(-Math.PI / 2);
  const flies = homes.map(([hx, hz], i) => {
    const g = new THREE.Group(), w1 = new THREE.Mesh(wingGeo, wingMat), w2 = new THREE.Mesh(wingGeo, wingMat);
    w1.position.z = 0.02; w2.position.z = -0.02;
    g.add(new THREE.Mesh(bodyGeo, bodies[i % 3]), w1, w2);
    g.scale.setScalar(1.6);
    group.add(g);
    return { g, w1, w2, hx, hz, from: new THREE.Vector3(hx, 0.8, hz), to: new THREE.Vector3(hx, 0.8, hz), t0: 0, wait: rnd() * 3, ph: rnd() * 6 };
  });
  const v = new THREE.Vector3();
  function update(time, baseY, k) {
    group.visible = k > 0.5;
    if (!group.visible) return;
    for (const f of flies) {
      const el = time - f.t0;
      if (el > 0.35 + f.wait) {            // nuevo salto
        f.from.copy(f.to);
        f.to.set(f.hx + (rnd() - 0.5) * 7, 0.35 + rnd() * 1.3, f.hz + (rnd() - 0.5) * 7);
        f.t0 = time; f.wait = 0.8 + rnd() * 3.5;
      }
      const u = Math.min(1, Math.max(0, (time - f.t0) / 0.35)), e = u * u * (3 - 2 * u);
      v.lerpVectors(f.from, f.to, e);
      f.g.position.set(v.x, baseY + v.y + 0.03 * Math.sin(time * 9 + f.ph), v.z);
      if (u < 1) f.g.rotation.y = Math.atan2(f.to.x - f.from.x, f.to.z - f.from.z);
      const flap = 0.5 * Math.sin(time * 70 + f.ph);
      f.w1.rotation.z = flap; f.w2.rotation.z = -flap;
    }
  }
  return { group, update };
}
