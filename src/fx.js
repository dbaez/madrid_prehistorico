// Efectos pequeños que asientan la escena: sombra de contacto bajo cada animal, polvo al caminar
// y un remolino de polvo que cruza a lo lejos de vez en cuando (ambientación, ver la ficha).
import * as THREE from 'three';

// ---------- Sombra de contacto: mancha oscura y difusa bajo el cuerpo ----------
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.45, 'rgba(0,0,0,0.65)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}
export function makeContactShadows(animals) {
  const tex = blobTexture();
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const group = new THREE.Group();
  const box = new THREE.Box3(), size = new THREE.Vector3();
  const items = animals.map((a) => {
    a.root.updateMatrixWorld(true);
    box.setFromObject(a.root); box.getSize(size);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 1;
    group.add(m);
    // el cuerpo mira hacia +X: largo en X, ancho en Z
    return { a, m, L: Math.max(size.x, size.z) * 0.95, W: Math.min(size.x, size.z) * 1.25 };
  });
  function update(groundY, waterY, k) {
    group.visible = k > 0.01;
    if (!group.visible) return;
    for (const it of items) {
      const p = it.a.root.position, s = it.a.s * k;
      const y = groundY(p.x, p.z);
      const dry = y > waterY - 0.05;
      it.m.visible = dry;
      if (!dry) continue;
      it.m.position.set(p.x, y + 0.03, p.z);
      it.m.rotation.y = it.a.root.rotation.y;
      it.m.scale.set(it.L * s, 1, it.W * s);
      // bajando la cabeza a beber, el cuerpo apenas se mueve: la sombra se mantiene
    }
  }
  return { group, update };
}

// ---------- Partículas de polvo (puntos con textura suave) ----------
const DUST_VS = /* glsl */`
  attribute float aLife, aSize;
  varying float vA;
  uniform float uScale;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z;
    vA = aLife;
  }`;
const DUST_FS = /* glsl */`
  uniform vec3 uCol;
  uniform float uOpacity;
  varying float vA;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d = dot(q, q) * 4.0;
    if (d > 1.0) discard;
    float a = (1.0 - d) * (1.0 - d) * vA * uOpacity;
    gl_FragColor = vec4(uCol, a);
  }`;
// Píxeles por metro a un metro de distancia; main.js lo actualiza al cambiar el tamaño de la ventana
export const DUST_SCALE = { value: 600 };
function dustMaterial(col, opacity) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(col) }, uOpacity: { value: opacity }, uScale: DUST_SCALE },
    vertexShader: DUST_VS,
    fragmentShader: DUST_FS, transparent: true, depthWrite: false, fog: false,
  });
}

// Polvo que levantan los pies al caminar: nubecillas que suben, crecen y se desvanecen
export function makeFootDust(max = 260) {
  const pos = new Float32Array(max * 3), life = new Float32Array(max), size = new Float32Array(max);
  const vel = new Float32Array(max * 3), age = new Float32Array(max).fill(1e9), dur = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = dustMaterial('#d9bf8f', 0.33);
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  let next = 0;
  function spawn(x, y, z, scale = 1) {
    const i = next; next = (next + 1) % max;
    pos[i * 3] = x + (Math.random() - 0.5) * 0.4 * scale; pos[i * 3 + 1] = y + 0.05; pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4 * scale;
    vel[i * 3] = (Math.random() - 0.5) * 0.5 * scale; vel[i * 3 + 1] = (0.15 + Math.random() * 0.3) * scale; vel[i * 3 + 2] = (Math.random() - 0.5) * 0.5 * scale;
    age[i] = 0; dur[i] = 1.6 + Math.random() * 1.4; size[i] = 0.5 * scale;
  }
  function update(dt, wind) {
    for (let i = 0; i < max; i++) {
      if (age[i] > dur[i]) { life[i] = 0; continue; }
      age[i] += dt;
      const u = age[i] / dur[i];
      pos[i * 3] += (vel[i * 3] + wind.x * 0.12) * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += (vel[i * 3 + 2] + wind.y * 0.12) * dt;
      vel[i * 3 + 1] *= 0.97;
      size[i] += dt * 0.9;
      life[i] = Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aLife.needsUpdate = true; geo.attributes.aSize.needsUpdate = true;
  }
  return { points, spawn, update, mat };
}

// Remolino de polvo lejano: columna que gira, se inclina con el viento y cruza la llanura
export function makeDustDevil(n = 600) {
  const pos = new Float32Array(n * 3), life = new Float32Array(n), size = new Float32Array(n);
  const seed = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = dustMaterial('#d6b07c', 0.5);
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const H = 70;
  // base: dónde está y hacia dónde va; groundY se pasa en update
  function update(time, base, heading, fade, groundY) {
    points.visible = fade > 0.01;
    if (!points.visible) return;
    const gy = groundY(base.x, base.z);
    for (let i = 0; i < n; i++) {
      const [a, b, c] = seed[i];
      const h = ((time * (0.05 + 0.04 * b) + a) % 1);           // sube y vuelve a empezar
      const y = h * h * H;
      const r = 1.2 + y * 0.16 + c * 2.5 * h;
      const ang = time * (2.6 - 1.4 * h) + a * 40;
      const lean = y * 0.12;                                       // se inclina con el viento
      pos[i * 3] = base.x + Math.cos(ang) * r + Math.cos(heading) * lean;
      pos[i * 3 + 1] = gy + y;
      pos[i * 3 + 2] = base.z + Math.sin(ang) * r + Math.sin(heading) * lean;
      life[i] = fade * (1 - h) * Math.min(1, h * 6) * (0.6 + 0.4 * c);
      size[i] = 5 + 14 * h + 6 * c;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aLife.needsUpdate = true; geo.attributes.aSize.needsUpdate = true;
  }
  return { points, update, mat };
}
