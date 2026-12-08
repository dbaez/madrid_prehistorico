import * as THREE from 'three';

// Agua con profundidad real: cada vértice conoce la altura del fondo, así la orilla
// sale del propio terreno (donde el fondo queda por encima del nivel, no se pinta).

export const NRIP = 10;   // focos de ondas circulares (hocicos, trompas, patas, insectos)

const VERT = /* glsl */`
attribute float aGround;
uniform float uLevel;
uniform mat4 uReflMat;
varying float vDepth;
varying vec3 vWorld;
varying vec4 vRefl;
#include <common>
#include <fog_pars_vertex>
void main() {
  vDepth = uLevel - aGround;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vRefl = uReflMat * wp;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

// Qué simula el sombreador:
//  · oleaje de viento a varias escalas, con rachas que lo avivan y lo calman por zonas
//  · ondas circulares que nacen donde algo toca el agua y se amortiguan con la distancia
//  · absorción con la profundidad (se ve el fondo en la orilla, se enturbia hacia el centro)
//  · cáusticas sobre el fondo somero, reflejo de la escena (Fresnel), brillo del sol y borde de orilla
const FRAG = /* glsl */`
uniform float uTime, uOpacity, uAbsorb, uRipple, uReflOn;
uniform vec3 uDeep, uShallow, uSky, uSunDir, uSunCol, uFoam;
uniform vec4 uRip[${NRIP}];
uniform sampler2D uRefl;
varying float vDepth;
varying vec3 vWorld;
varying vec4 vRefl;
#include <common>
#include <fog_pars_fragment>
void main() {
  if (vDepth < 0.0) discard;
  vec2 p = vWorld.xz;
  float t = uTime;
  float dist = length(cameraPosition - vWorld);
  float gust = 0.55 + 0.45 * sin(p.x * 0.021 + t * 0.11) * sin(p.y * 0.017 - t * 0.07);
  // cada onda se apaga cuando deja de poder verse (evita el muaré a lo lejos)
  #define WAVE(d, k, sp, amp) g += d * cos(dot(p, d) * k + t * sp) * amp * (1.0 - smoothstep(250.0 / k, 600.0 / k, dist));
  vec2 g = vec2(0.0);
  WAVE(vec2(0.8, 0.6), 0.55, 0.9, 0.5)
  WAVE(vec2(-0.5, 0.86), 0.9, -1.1, 0.35)
  WAVE(vec2(0.2, -0.98), 1.7, 1.6, 0.22)
  WAVE(vec2(0.95, -0.3), 3.1, -2.0, 0.14)
  WAVE(vec2(-0.7, -0.71), 6.3, 2.6, 0.08)
  WAVE(vec2(0.35, 0.94), 11.0, -3.4, 0.05)
  g *= gust;
  // ondas circulares: ~1,1 m de longitud, se abren a ~1 m/s y pierden altura al alejarse
  float nearFade = 1.0 - smoothstep(70.0, 160.0, dist);
  for (int i = 0; i < ${NRIP}; i++) {
    vec2 dl = p - uRip[i].xy;
    float d = length(dl);
    float a = uRip[i].z * exp(-d * 0.07) / (1.0 + d * 0.22) * smoothstep(0.0, 0.35, d);
    g += (dl / max(d, 1e-3)) * cos(d * 5.6 - t * 6.2 + uRip[i].w) * a * nearFade;
  }
  // el oleaje se calma en aguas muy someras
  g *= 0.35 + 0.65 * smoothstep(0.0, 0.6, vDepth);
  vec3 n = normalize(vec3(-g.x * uRipple, 1.0, -g.y * uRipple));
  vec3 v = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(v, n), 0.0), 4.0);

  float turb = 1.0 - exp(-max(vDepth, 0.0) * uAbsorb);
  vec3 col = mix(uShallow, uDeep, turb);
  // cáusticas en el fondo somero
  vec2 q = p * 1.6 + n.xz * 2.0;
  float ca = 0.5 + 0.5 * sin(q.x * 2.3 + sin(q.y * 1.3 + t)) * sin(q.y * 2.1 - sin(q.x * 1.7 - t * 0.8));
  col += uSunCol * pow(ca, 6.0) * (1.0 - turb) * 0.16 * nearFade;

  vec3 refl = uSky;
  if (uReflOn > 0.5) {
    vec2 ruv = vRefl.xy / vRefl.w + n.xz * 0.05;
    refl = texture2D(uRefl, clamp(ruv, 0.002, 0.998)).rgb;
  }
  col = mix(col, refl, clamp(0.06 + 0.8 * fres, 0.0, 1.0));
  float spec = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 140.0);
  float sheen = pow(max(dot(reflect(-uSunDir, vec3(0.0, 1.0, 0.0)), v), 0.0), 18.0);
  col += uSunCol * (spec * 1.3 + sheen * 0.16);
  float wob = 0.03 * sin(t * 1.5 + p.x * 0.7 + p.y * 0.5) + 0.02 * g.x;
  float foam = 1.0 - smoothstep(0.0, 0.1, vDepth + wob);
  col = mix(col, uFoam, foam * 0.3);
  float a = mix(0.3, 0.98, turb) + 0.5 * fres;
  a = clamp(max(a, foam * 0.6), 0.0, 1.0) * uOpacity;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function waterMaterial(uTime, colors) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uLevel: { value: 0 }, uOpacity: { value: 1 }, uAbsorb: { value: colors.absorb || 1.2 }, uRipple: { value: colors.ripple || 0.25 },
    uDeep: { value: new THREE.Color(colors.deep) }, uShallow: { value: new THREE.Color(colors.shallow) },
    uFoam: { value: new THREE.Color(colors.foam || '#ffffff') },
    uSky: { value: new THREE.Color('#bcd9ee') }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color('#ffffff') },
    uRip: { value: Array.from({ length: NRIP }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 },
  }]);
  uniforms.uTime = uTime;   // objeto compartido { value }
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, uniforms,
  });
}

// Disco en malla polar con la altura del fondo en cada vértice
export function waterDisc({ cx, cz, radius, rings = 44, segs = 72, groundAt, material }) {
  const pos = [0, 0, 0], gr = [groundAt(cx, cz)], idx = [];
  for (let i = 1; i <= rings; i++) {
    const r = radius * (i / rings) ** 0.85;
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, 0, z); gr.push(groundAt(cx + x, cz + z));
    }
  }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = 1 + (i - 1) * segs + j, b = 1 + (i - 1) * segs + ((j + 1) % segs);
    const c = a + segs, d = b + segs;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aGround', new THREE.Float32BufferAttribute(gr, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  m.position.set(cx, 0, cz);
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}

// Cinta de río a lo largo de una curva x = f(z), con profundidad constante
export function waterRibbon({ xAt, z0, z1, step, width, y, depth, material }) {
  const pos = [], gr = [], idx = [];
  let k = 0;
  for (let z = z0; z <= z1; z += step, k++) {
    const x = xAt(z);
    pos.push(x - width / 2, 0, z, x + width / 2, 0, z);
    gr.push(y - depth * 0.02, y - depth * 0.02);
    if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  // el centro, hondo: una tercera fila
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aGround', new THREE.Float32BufferAttribute(gr.map(() => y - depth), 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  m.position.y = y;
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}
