// Luz compartida por terreno, vegetación y fauna: sombras de nubes que derivan con el viento
// (solo quitan la luz directa del sol) y un borde de luz suave que separa las siluetas del fondo.
import * as THREE from 'three';

export const ATMOS = {
  uTime: { value: 0 },
  uCloudK: { value: 0 },                      // 0 sin sombras de nubes … 1 con todas
  uWind: { value: new THREE.Vector2(9, 3) },  // m/s
  uRimCol: { value: new THREE.Color('#ffe2b8') },
};

const NOISE = /* glsl */`
  float atH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float atN(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(atH(i), atH(i + vec2(1, 0)), f.x), mix(atH(i + vec2(0, 1)), atH(i + vec2(1, 1)), f.x), f.y);
  }
  float atF(vec2 p) { return 0.55 * atN(p) + 0.3 * atN(p * 2.1 + 3.7) + 0.15 * atN(p * 4.3 + 9.1); }
  // 1 al sol … ~0.25 bajo una nube
  float cloudShadow(vec2 xz) {
    float n = atF((xz - uWind * uTime) / 520.0);
    return 1.0 - 0.75 * uCloudK * smoothstep(0.56, 0.68, n);
  }`;

// Añade a un material Lambert (con o sin instancias) las sombras de nubes y, si rim > 0, el borde de luz.
export function patchLight(mat, { rim = 0, key = 'x' } = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, { uTime: ATMOS.uTime, uCloudK: ATMOS.uCloudK, uWind: ATMOS.uWind, uRimCol: ATMOS.uRimCol });
    sh.vertexShader = 'varying vec3 vAtW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 atW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        atW = instanceMatrix * atW;
      #endif
      vAtW = (modelMatrix * atW).xyz;`);
    sh.fragmentShader = 'uniform float uTime, uCloudK;\nuniform vec2 uWind;\nuniform vec3 uRimCol;\nvarying vec3 vAtW;\n' + NOISE + '\n'
      + sh.fragmentShader
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directDiffuse *= cloudShadow(vAtW.xz);`)
        .replace('#include <opaque_fragment>', `
          ${rim > 0 ? `{
            float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
            outgoingLight += uRimCol * diffuseColor.rgb * pow(fr, 3.0) * ${rim.toFixed(3)} * cloudShadow(vAtW.xz);
          }` : ''}
          #include <opaque_fragment>`);
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|atmos' + key + rim;
  mat.needsUpdate = true;
  return mat;
}
