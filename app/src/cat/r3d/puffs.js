// Les petits signes qui flottent dans la pièce, à leur vraie place : un cœur quand on caresse le chat, ses « z » quand il
// dort, la vapeur de sa tasse, un peu de poussière quand un meuble se pose, une étincelle de joie, une odeur s'il est
// négligé, l'eau de son arrosoir. Tous sont dans la même liste, dessinés d'un seul coup, face à nous ; un meuble devant eux les cache.
import * as THREE from 'three';
import { COMMON, PAINT } from './glsl.js';

const MAX = 56, KINDS = { heart: 0, z: 1, steam: 2, dust: 3, spark: 4, smell: 5, drop: 6 };
// k : la forme ; life (secondes) ; s : [taille au début, à la fin] ; v : la vitesse ; a : l'opacité ; g : la pesanteur ; w : le balancement
const LOOK = {
  heart: { life: 1.25, s: [0.26, 0.44], v: [0.1, 0.62, 0.15], a: 1, w: 0.12 },
  z: { life: 3.4, s: [0.15, 0.34], v: [0.17, 0.30, 0.1], a: 0.95, w: 0.07 },
  steam: { life: 2.6, s: [0.16, 0.56], v: [0, 0.34, 0.24], a: 0.72, w: 0.10 },
  dust: { life: 0.8, s: [0.20, 0.66], v: [0, 0.22, 0], a: 0.85, w: 0 },
  spark: { life: 0.95, s: [0.42, 0.10], v: [0, 0.6, 0], a: 1, w: 0, g: -1.5 },
  smell: { life: 2.6, s: [0.26, 0.34], v: [0.06, 0.16, 0.03], a: 0.7, w: 0.03 },
  drop: { life: 0.36, s: [0.075, 0.065], v: [0, 0, 0], a: 1, w: 0, g: -6 },
};
export function createPuffs(shared, rand = Math.random) {
  const pos = new Float32Array(MAX * 12), cor = new Float32Array(MAX * 8), dat = new Float32Array(MAX * 16), idx = [], list = [];
  for (let i = 0; i < MAX; i++) { [-1, -1, 1, -1, 1, 1, -1, 1].forEach((v, j) => { cor[i * 8 + j] = v; }); const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), D = new THREE.BufferAttribute(dat, 4); P.setUsage(THREE.DynamicDrawUsage); D.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', P); geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 2)); geo.setAttribute('aD', D); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `${COMMON}
attribute vec2 aCor; attribute vec4 aD; varying vec2 vU; varying vec3 vD; // aD : taille, tour, opacité, forme et graine
void main() { float c = cos(aD.y), s = sin(aD.y); vec2 q = vec2(aCor.x * c - aCor.y * s, aCor.x * s + aCor.y * c) * aD.x; vU = aCor; vD = vec3(aD.zw, aD.x); vec4 w = viewMatrix * vec4(position, 1.0); w.xy += q; gl_Position = projectionMatrix * w; }`, fragmentShader: `${COMMON}${PAINT}
uniform vec3 uAmb[6]; varying vec2 vU; varying vec3 vD;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
float heartD(vec2 p) { p.x = abs(p.x); p.y += 0.62; p /= 1.24; if (p.y + p.x > 1.0) return (sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - 0.3535534) * 1.24; vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y) * 1.24; }
void main() {
  float id = floor(vD.y), sd = fract(vD.y) * 17.0, px = fwidth(vU.x) * 1.2 + 1e-4, a = 0.0; vec3 c = vec3(1.0), am = uAmb[2] * 0.5 + uAmb[4] * 0.5; float lev = clamp(dot(am, vec3(0.4)) * 1.5 + 0.42, 0.0, 1.15);
  if (id < 0.5) { vec2 q = vU * (1.0 + 0.05 * sin(vU.yx * 7.0 + sd)); float d = heartD(q * 1.06); a = 1.0 - smoothstep(-px, px, d); float k = smoothstep(-0.15 - px, -0.15 + px, d); c = mix(mix(vec3(0.78, 0.13, 0.20), vec3(0.93, 0.32, 0.36), smoothstep(-0.7, 0.6, q.y)), vec3(0.17, 0.035, 0.06), k); c = mix(c, vec3(1.0, 0.78, 0.74), (1.0 - smoothstep(0.02, 0.06, seg(q, vec2(-0.45, 0.12), vec2(-0.30, 0.30)))) * 0.85); }
  else if (id < 1.5) { float d = min(min(seg(vU, vec2(-0.46, 0.52), vec2(0.46, 0.56)), seg(vU, vec2(0.46, 0.56), vec2(-0.48, -0.52))), seg(vU, vec2(-0.48, -0.52), vec2(0.50, -0.48))); a = 1.0 - smoothstep(0.27 - px, 0.27 + px, d); c = mix(vec3(0.90, 0.80, 0.58), vec3(0.06, 0.035, 0.06), smoothstep(0.155 - px, 0.155 + px, d)); }
  else if (id < 3.5) { vec4 t = texture(uPaint, vU * 0.16 + sd) - 0.5, t2 = texture(uPaint, vU * 0.42 + sd * 1.7) - 0.5; float r = length(vU + t.gb * 0.55); a = (1.0 - smoothstep(0.12, 0.92, r)) * (0.8 + 0.9 * t2.r); c = id < 2.5 ? vec3(0.98, 0.95, 0.90) : vec3(0.86, 0.74, 0.56); }
  else if (id < 4.5) { vec2 q = abs(vU); float d = sqrt(q.x) + sqrt(q.y); a = 1.0 - smoothstep(0.86, 0.98, d); c = vec3(1.0, 0.80, 0.34); }
  else if (id > 5.5) { float d = length(vU); a = 1.0 - smoothstep(0.88 - px, 0.88 + px, d); c = mix(mix(vec3(0.62, 0.86, 0.95), vec3(0.25, 0.55, 0.72), smoothstep(-0.5, 0.7, d + vU.y * -0.3)), vec3(1.0), 1.0 - smoothstep(0.16, 0.26, length(vU - vec2(-0.28, 0.32)))); }
  else { float y = vU.y, x = 0.24 * sin(y * 4.6 + uTime * 2.6 + sd), d = min(abs(vU.x + 0.32 - x), abs(vU.x - 0.32 - x)); a = (1.0 - smoothstep(0.07 - px, 0.075 + px, d)) * smoothstep(1.0, 0.55, abs(y)); c = vec3(0.40, 0.47, 0.11); }
  a *= vD.x; if (a < 0.004) discard; vec4 o = toScreen(c * lev, 1.0); gl_FragColor = vec4(o.rgb * a, a);
}` });
  const lerp = (a, b, t) => a + (b - a) * t;
  // kind : la forme ; at : [x, y, z] dans la pièce (z vers le fond) ; o : { v (vitesse en plus), s (échelle), d (dans combien de temps) }
  function spawn(kind, at, o = {}) { if (list.length >= MAX) list.shift(); const L = LOOK[kind], r = () => rand() - 0.5; list.push({ k: KINDS[kind], L, t: -(o.d || 0), x: at[0], y: at[1], z: -at[2], vx: L.v[0] + (o.v ? o.v[0] : 0), vy: L.v[1] + (o.v ? o.v[1] : 0), vz: L.v[2] - (o.v ? o.v[2] : 0), s: o.s || 1, r: kind === 'dust' || kind === 'steam' ? rand() * 6.28 : r() * 0.5, seed: rand() * 0.98 }); }
  // Ces signes-là n'ont plus lieu d'être (il vient d'ouvrir les yeux) : ils s'effacent tout de suite, sans disparaître d'un coup.
  const hush = (kind) => { for (const p of list) if (p.k === KINDS[kind] && !p.q) { p.q = 4; p.t = Math.max(p.t, 0.55 * p.L.life); } };
  function step(dt) {
    let n = 0;
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt * (p.q || 1); if (p.t > p.L.life) list.splice(i, 1); }
    for (const p of list) {
      if (p.t < 0) continue; const L = p.L, u = p.t / L.life; p.vy += (L.g || 0) * dt; const drag = p.k === 3 || p.k === 4 ? Math.exp(-dt * 3.4) : 1; p.vx *= drag; p.vz *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const pop = p.k === 0 || p.k === 1 ? Math.min(1, u * 7) * (1 + 0.25 * Math.max(0, 1 - Math.abs(u * 7 - 1))) : 1, s = lerp(L.s[0], L.s[1], p.k === 3 ? Math.sqrt(u) : u) * p.s * 0.5 * pop, a = L.a * Math.min(1, u * 8) * (1 - Math.max(0, (u - 0.55) / 0.45)), x = p.x + L.w * Math.sin(p.t * 2.4 + p.seed * 9), rot = p.k === 0 || p.k === 1 ? p.r + 0.12 * Math.sin(p.t * 3 + p.seed * 9) : p.k > 4 ? 0 : p.r + p.t * 0.3;
      for (let j = 0; j < 4; j++) { const q = (n * 4 + j) * 3, e = (n * 4 + j) * 4; pos[q] = x; pos[q + 1] = p.y; pos[q + 2] = p.z; dat[e] = s; dat[e + 1] = rot; dat[e + 2] = a; dat[e + 3] = p.k + p.seed; } n++;
    }
    geo.setDrawRange(0, n * 6); if (n) { P.needsUpdate = true; D.needsUpdate = true; } return n;
  }
  return { parts: [{ geo, mats: { main: mat }, order: 40 }], spawn, hush, step, count: () => list.length, lively: () => list.some((p) => p.k === 0 || p.k === 3 || p.k === 4), clear: () => { list.length = 0; }, dispose() { geo.dispose(); mat.dispose(); } };
}
