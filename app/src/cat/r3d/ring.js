// Le cercle de rotation, posé au sol autour du meuble qu'on fait tourner : des pointillés clairs, et un cran à chaque quart
// de tour. Il est dans la pièce : ce qui est devant lui le cache. Son trait garde la même épaisseur, de près ou de loin.
// (g : ce que rend engine.js, ring() : sa place, son rayon, le cran le plus proche, et si le meuble y est calé.)
import * as THREE from 'three';
import { COMMON } from './glsl.js';

const N = 144, DASHES = 40, NOTCH = 0.24; // les morceaux du cercle, ses pointillés, la demi-longueur d'un cran
export function createRing(st, shared) {
  const L = [], S = [], idx = [], pair = (th, o, th2, o2, kind) => { for (const side of [-1, 1]) { L.push(th, o, th2, o2); S.push(side, kind); } }, quad = (k) => idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  for (let i = 0; i <= N; i++) { const th = (i / N) * 2 * Math.PI; if (i < N) quad(i * 2); pair(th, 0, th + 0.02, 0, 0); }
  for (let i = 0; i < 4; i++) { const th = (i * Math.PI) / 2; quad(L.length / 4); pair(th, -NOTCH, th, -NOTCH + 0.1, 1); pair(th, NOTCH, th, NOTCH + 0.1, 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((L.length / 4) * 3), 3)); geo.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(L), 4)); geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(S), 2)); geo.setIndex(idx);
  const u = { uR: { value: 1 }, uK: { value: 0 }, uSnap: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...shared, ...u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `${COMMON}
attribute vec4 aL; attribute vec2 aS; uniform float uR; varying vec3 vS; varying float vT; // aL : ce point (angle, écart au cercle), puis le suivant ; aS : le côté du trait, sa sorte
vec4 at(vec2 q) { float r = uR + q.y; return projectionMatrix * viewMatrix * modelMatrix * vec4(r * cos(q.x), 0.0, -r * sin(q.x), 1.0); }
void main() { vec4 a = at(aL.xy), b = at(aL.zw); vec2 d = (b.xy / b.w - a.xy / a.w) * uRes.xy; d /= max(length(d), 1e-5);
  float w = uRes.z * mix(0.95, 1.5, aS.y), o = w + 1.6 * uRes.z; a.xy += vec2(-d.y, d.x) * aS.x * o * 2.0 / uRes.xy * a.w; vS = vec3(aS.x * o, w, aS.y); vT = aL.x; gl_Position = a; }`, fragmentShader: `${COMMON}
uniform float uK, uSnap; varying vec3 vS; varying float vT;
void main() { float x = abs(vS.x), px = uRes.z, core = 1.0 - smoothstep(vS.y - 0.5, vS.y + 0.5, x), edge = 1.0 - smoothstep(vS.y + 0.2 * px, vS.y + 1.5 * px, x);
  float dash = vS.z > 0.5 ? 1.0 : smoothstep(0.13, 0.19, abs(fract(vT * ${(DASHES / (2 * Math.PI)).toFixed(6)}) - 0.5));
  vec3 c = mix(vec3(0.98, 0.94, 0.85), vec3(1.0, 0.83, 0.45), uSnap); float a = max(core * mix(0.88, 1.0, uSnap), edge * 0.42) * dash * uK; if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.16, 0.09, 0.08), c, core) * a, a); }` });
  const obj = { parts: [{ geo, mats: { main: mat }, order: 30 }] }, node = st.add(obj); st.show(obj, false);
  let k = 0, s = 0, last = null; const soft = (v) => v * v * (3 - 2 * v);
  return {
    set(g, dt) {
      if (!g && k <= 0) return;
      if (g) last = g;
      k = Math.max(0, Math.min(1, k + (g ? dt / 0.12 : -dt / 0.2))); st.show(obj, k > 0); s += ((last.snap ? 1 : 0) - s) * Math.min(1, dt * 22);
      u.uK.value = soft(k); u.uSnap.value = s; u.uR.value = last.r * (0.93 + 0.07 * soft(k)); node.position.set(last.x, last.y + 0.06, -last.z); node.rotation.y = last.mark;
    },
    busy: () => k > 0 && k < 1,
    clear() { k = 0; s = 0; st.show(obj, false); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
