// Visor de un animal suelto, sobre fondo neutro, para revisar el modelo desde vistas fijas.
// Compilar: esbuild tools/modelo/modelo.js --bundle --outfile=tools/modelo/out/modelo.js   ·   Vistas: python3 tools/modelo/vistas.py <ruta a tools/modelo> <prefijo>
// Uso: modelo.html?animal=gomphotherium  ·  window.__m.vista('lado'|'frente'|'detras'|'arriba'|'abajo'|'tres'|'bajo_vientre')  ·  __m.pose('reposo'|'beber'|'paso')
import * as THREE from 'three';
import { makeAnimal, animateAnimal } from '../../src/animals.js';

const q = new URLSearchParams(location.search), kind = q.get('animal') || 'gomphotherium';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#3c3c3c');
scene.add(new THREE.HemisphereLight('#ffffff', '#5a5148', 1.5));
const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.position.set(4, 9, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(sun);
const fill = new THREE.DirectionalLight('#cfe0ff', 0.7); fill.position.set(-5, 3, -6); scene.add(fill);
const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.35 }));
ground.receiveShadow = true; scene.add(ground);

const rig = makeAnimal(kind);
rig.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
scene.add(rig.root);
const a = { rig, mode: 'idle', phase: 0, cps: 0.5 };
const camera = new THREE.PerspectiveCamera(16, innerWidth / innerHeight, 0.1, 200);

const box = () => new THREE.Box3().setFromObject(rig.root);
function vista(n) {
  const b = box(), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), R = Math.max(s.x, s.y, s.z), D = R * 2.9;
  ground.visible = n !== 'abajo' && n !== 'bajo_vientre';
  camera.up.set(0, 1, 0); camera.fov = 16;
  const V = { lado: [0, 0.05, 1], frente: [1, 0.03, 0], detras: [-1, 0.03, 0], tres: [0.75, 0.22, 0.75], tras_tres: [-0.75, 0.22, 0.75], arriba: [0, 1, 0], abajo: [0, -1, 0] }[n];
  if (n === 'cabeza' || n === 'cabeza_tres' || n === 'cabeza_frente') {   // primer plano de la cabeza
    const h = new THREE.Vector3(); rig.head.getWorldPosition(h); h.x += 0.95; h.y -= 0.45;
    const d = n === 'cabeza' ? [0, 0.03, 1] : n === 'cabeza_tres' ? [0.8, 0.12, 0.7] : [1, -0.05, 0.12];
    camera.fov = 22; camera.position.set(h.x + d[0] * 9, h.y + d[1] * 9, h.z + d[2] * 9); camera.lookAt(h);
  } else if (n === 'bajo_vientre') {            // cámara de dron: bajo el vientre, mirando hacia delante y algo arriba
    camera.fov = 70; camera.position.set(c.x - s.x * 0.12, s.y * 0.2, 0.05); camera.lookAt(c.x + s.x * 0.45, s.y * 0.42, 0);
  } else {
    if (n === 'arriba' || n === 'abajo') camera.up.set(0, 0, n === 'arriba' ? 1 : -1);   // cabeza a la izquierda, como en la referencia
    camera.position.set(c.x + V[0] * D, c.y + V[1] * D, c.z + V[2] * D); camera.lookAt(c);
  }
  camera.updateProjectionMatrix(); renderer.render(scene, camera);
}
function pose(p, t = 0) {
  a.mode = p === 'beber' ? 'drink' : p === 'paso' ? 'walk' : 'idle'; a.cycle = undefined; a.period = 16;
  // beber: c = t/16 en la meseta (0,3); paso: un instante del ciclo
  const tt = p === 'beber' ? 0.3 * 16 : t;
  if (p === 'paso') { a.cycle = t; animateAnimal(a, 0, 0, true); } else animateAnimal(a, tt, 0, false);
  rig.root.updateMatrixWorld(true);
}
pose('reposo'); vista('lado');
window.__m = { vista, pose, rig, THREE, scene, camera, renderer, tris: () => renderer.info.render.triangles };
