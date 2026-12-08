// Posproceso: la escena se pinta en un búfer (con antialias y profundidad) y luego se le aplica
// la reverberación del calor y, al final, el tono y el color de salida.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Reverberación del aire caliente: ondas finas que suben, solo sobre lo lejano (suelo cerca del horizonte
// y sierra) y apenas sobre el cielo. Lo cercano, como los animales en primer plano, no se deforma.
class HeatHazePass extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.uniforms = {
      tDiffuse: { value: null }, tDepth: { value: null },
      uTime: { value: 0 }, uStrength: { value: 0 }, uNear: { value: 1 }, uFar: { value: 1000 },
      uAspect: { value: 1 },
    };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        #include <packing>
        uniform sampler2D tDiffuse, tDepth;
        uniform float uTime, uStrength, uNear, uFar, uAspect;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        // Cuánto se deforma un píxel según su distancia: nada de cerca, todo a partir de unos cientos de metros
        float mask(vec2 uv) {
          float d = texture2D(tDepth, uv).x;
          if (d > 0.99999) return 0.3;   // cielo
          float z = -perspectiveDepthToViewZ(d, uNear, uFar);
          return smoothstep(110.0, 650.0, z);
        }
        void main() {
          float m = mask(vUv) * uStrength;
          vec2 uv = vUv;
          if (m > 0.001) {
            vec2 p = vec2(vUv.x * uAspect, vUv.y);
            float n1 = noise(vec2(p.x * 160.0, p.y * 60.0 - uTime * 2.1)) + 0.5 * noise(vec2(p.x * 320.0, p.y * 130.0 - uTime * 3.3));
            float n2 = noise(vec2(p.x * 120.0 + 17.0, p.y * 50.0 - uTime * 1.7));
            vec2 off = vec2((n1 / 1.5 - 0.5) * 0.0019, (n2 - 0.5) * 0.0013) * m;
            // si el desplazamiento cae sobre algo cercano, no se toma su color
            if (mask(vUv + off) > 0.05) uv += off;
          }
          gl_FragColor = texture2D(tDiffuse, uv);
        }`,
      depthTest: false, depthWrite: false,
    }));
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    this.uniforms.uNear.value = this.camera.near;
    this.uniforms.uFar.value = this.camera.far;
    this.uniforms.uAspect.value = this.camera.aspect;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  dispose() { this.quad.dispose(); }
}

// Etalonaje final, ya en el espacio de color de pantalla: curva de contraste, saturación,
// sombras algo más frías y luces más cálidas, viñeta y un grano muy fino que evita las bandas del cielo.
class GradePass extends Pass {
  constructor() {
    super();
    this.uniforms = {
      tDiffuse: { value: null }, uTime: { value: 0 },
      uContrast: { value: 0.18 }, uSat: { value: 1.12 }, uWarm: { value: 1 }, uVignette: { value: 0.32 },
    };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uTime, uContrast, uSat, uWarm, uVignette;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          // curva en S suave alrededor del gris medio
          vec3 s = c * c * (3.0 - 2.0 * c);
          c = mix(c, s, uContrast);
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(l), c, uSat);
          // tono partido: sombras hacia azul verdoso, luces hacia ámbar
          vec3 shadowT = vec3(-0.012, 0.0, 0.02), lightT = vec3(0.025, 0.008, -0.022);
          c += uWarm * (shadowT * (1.0 - smoothstep(0.0, 0.45, l)) + lightT * smoothstep(0.45, 1.0, l));
          // viñeta
          vec2 q = vUv - 0.5;
          c *= 1.0 - uVignette * smoothstep(0.25, 0.85, dot(q, q) * 2.2);
          // grano
          float g = fract(sin(dot(vUv * 1000.0 + fract(uTime) * 37.0, vec2(12.9898, 78.233))) * 43758.5453);
          c += (g - 0.5) * 0.012;
          gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        }`,
      depthTest: false, depthWrite: false,
    }));
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  dispose() { this.quad.dispose(); }
}

export function makePost(renderer, scene, camera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  rt.depthTexture = new THREE.DepthTexture(size.x, size.y);
  rt.depthTexture.type = THREE.UnsignedIntType;
  const composer = new EffectComposer(renderer, rt);
  const haze = new HeatHazePass(camera);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(haze);
  // brillo suave solo en lo muy luminoso: el disco del sol y los destellos del agua
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.32, 0.55, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new GradePass();
  composer.addPass(grade);
  return {
    composer, haze, bloom, grade,
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
  };
}
