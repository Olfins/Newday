// Ce que chaque point de l'image reçoit ou non : l'ombre de contact et des creux, et l'ombre douce de chaque source.
// Calculé sur une image plus petite que l'écran, à partir de la profondeur : une petite passe par source allumée (éteinte,
// elle ne coûte rien) ; puis on lisse, sans déborder d'un objet à l'autre. Toutes les matières lisent ce résultat
// (maskAt, glsl.js) : les ombres sont lisses, identiques partout, et suivent tout ce qui bouge, sans réglage par objet.
// Changer de finesse ne change que des nombres : aucun programme à refaire pendant qu'un téléphone peine déjà.
import * as THREE from 'three';
import { SOURCES } from './glsl.js';

const VERT = 'out vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float; precision highp sampler2D; in vec2 vU; layout(location = 0) out vec4 o0;\n';
const GEO = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); return g; };
// Préparer les programmes d'une scène sans figer la page. Là où la carte graphique ne sait pas dire quand ils sont prêts
// (Safari, parfois), on les lance simplement : three.js attendrait pareil, avec un avertissement dans la console.
export const compiled = (gl, scene, cam) => (gl.extensions.has('KHR_parallel_shader_compile') ? gl.compileAsync(scene, cam) : (gl.compile(scene, cam), new Promise((done) => setTimeout(done, 10))));
function pass(geo, frag, uniforms, o = {}) {
  const scene = new THREE.Scene(), cam = new THREE.Camera(), mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3, ...o }), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m);
  return { draw: (gl) => gl.render(scene, cam), warm: (gl) => compiled(gl, scene, cam), dispose: () => mat.dispose() };
}
// Retrouver la place et le sens d'un point d'après la profondeur ; tourner un peu les prélèvements d'un point à l'autre.
const POINT = `
uniform sampler2D uD, uN; uniform vec4 uP; uniform vec2 uNF, uSz; uniform mat4 uCam; uniform int uTaps, uLook;
float zAt(vec2 u) { float z = textureLod(uD, u, 0.0).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }
vec3 at(vec2 u) { float d = zAt(u); vec2 n = u * 2.0 - 1.0; return vec3((n.x + uP.z) * d / uP.x, (n.y + uP.w) * d / uP.y, -d); }
vec3 facing() { return normalize(textureLod(uN, vU, 0.0).xyz * 2.0 - 1.0); }
vec2 start() { float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853; return vec2(cos(a), sin(a)); }
const mat2 GOLD = mat2(-0.7373688, 0.6754903, -0.6754903, -0.7373688); // l'angle d'or : les prélèvements se répartissent en tournesol
`;
// Une ombre douce : ce qui bouche la lumière venue de la source uL (rayon uR). La carte range les distances autour de la
// source, à plat (projection stéréographique autour de l'axe uB[1]) ; un point près de ce qui le cache a une ombre nette,
// un point éloigné une ombre large.
const ROUND = `${HEAD}${POINT}
uniform sampler2D uMap; uniform vec2 uSlot; uniform float uSC, uRange, uR, uBias; uniform vec3 uL; uniform mat3 uB; uniform vec4 uCh;
void main() {
  o0 = vec4(1.0); vec3 Q = at(vU); if (-Q.z > uNF.y * 0.97) discard;
  vec3 N = mat3(uCam) * facing(), P = (uCam * vec4(Q, 1.0)).xyz + N * 0.012, d = (P - uL) * uB; float dist = length(d); vec3 w = d / dist; if (w.y < (uCh.g > 0.5 ? 0.0 : -0.72)) discard; // (dans l'embrasure, le ciel vient du carreau, juste à côté)
  vec2 c = w.xz / (1.0 + w.y), v = start(); float J = 0.5 * (1.0 + dot(c, c)); vec3 n = N * uB; float h = dot(d, n), bias = uBias + dist * 0.006, sr = min(0.30, 1.3 * uR / dist) * J, zb = 0.0, nb = 0.0, s = 0.0, pen = sr; if (h > 0.05 * dist) discard;
  // deux tours : d'abord chercher ce qui cache (à quelle distance ?), puis mesurer l'ombre, plus ou moins large
  for (int k = 0; k < 2; k++) {
    int m = k == 0 ? uLook : uTaps;
    for (int i = 0; i < m; i++) {
      v = GOLD * v; vec2 q = c + v * sqrt((float(i) + 0.5) / float(m)) * pen; float q2 = dot(q, q), z = textureLod(uMap, vec2(uSlot.x + (q.x / uSC * 0.5 + 0.5) * uSlot.y, q.y / uSC * 0.5 + 0.5), 0.0).r * uRange;
      float den = dot(vec3(2.0 * q.x, 1.0 - q2, 2.0 * q.y), n) / (1.0 + q2), e = (den < -0.02 ? min(h / den, dist + 0.5) : dist - bias) - bias;
      if (k == 0) { if (z < e) { zb += z; nb += 1.0; } } else s += z < e ? 0.0 : 1.0;
    }
    if (k == 0) { if (nb < 0.5) discard; zb /= nb; pen = clamp(uR * max(dist - zb, 0.0) / (dist * max(zb, 0.25)), 0.012, 0.30) * J; }
  }
  o0 = mix(vec4(1.0), vec4(s / float(uTaps)), uCh);
}`;
// L'ombre des choses sur le chemin du soleil (la tache du carreau est à part : paneAt).
const SUN = `${HEAD}${POINT}${SOURCES}
uniform sampler2D uSunMap; uniform mat4 uSunM; uniform vec2 uSunK; // la carte du soleil : sa place, sa largeur et sa profondeur
void main() {
  o0 = vec4(1.0); vec3 Q = at(vU); if (-Q.z > uNF.y * 0.97) discard;
  vec3 N = mat3(uCam) * facing(), P = (uCam * vec4(Q, 1.0)).xyz + N * 0.012; if (dot(N, uSun) < -0.3 || paneAt(P) < 0.004) discard;
  // q : la place dans la carte (0 à 1) ; q.z : la distance. g : la pente du receveur, pour qu'il ne se fasse pas d'ombre.
  vec3 q = (uSunM * vec4(P, 1.0)).xyz, n = mat3(uSunM) * N; float kk = uSunK.x / uSunK.y; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;
  vec2 g = n.z < -1e-5 ? clamp(-n.xy / n.z * kk * kk, -4.0 * kk, 4.0 * kk) : vec2(0.0), v = start(); float bias = 0.035 / uSunK.y, pen = 0.30 / uSunK.x, zb = 0.0, nb = 0.0, s = 0.0;
  for (int k = 0; k < 2; k++) {
    int m = k == 0 ? uLook : uTaps;
    for (int i = 0; i < m; i++) { v = GOLD * v; vec2 o = v * sqrt((float(i) + 0.5) / float(m)) * pen; float z = textureLod(uSunMap, q.xy + o, 0.0).r, e = q.z + dot(g, o) - bias; if (k == 0) { if (z < e) { zb += z; nb += 1.0; } } else s += z < e ? 0.0 : 1.0; }
    if (k == 0) { if (nb < 0.5) discard; pen = clamp((q.z - zb / nb) * uSunK.y * 0.045, 0.012, 0.30) / uSunK.x; }
  }
  o0 = vec4(s / float(uTaps), 1.0, 1.0, 1.0);
}`;
// Les creux et les contacts, deux tailles à la fois : le petit creux où l'on touche, et le dessous des meubles. Rangée à
// côté : la profondeur, pour lisser sans déborder.
const HOLLOW = `${HEAD}${POINT}
void main() {
  vec3 P = at(vU); float d = -P.z, z = clamp(d / uNF.y, 0.0, 1.0) * 255.0; o0 = vec4(1.0, floor(z) / 255.0, fract(z), 1.0); if (uTaps == 0 || d > uNF.y * 0.97) return;
  vec3 N = facing(); float s = 0.0, s2 = 0.0; const float R = 0.42, R2 = 1.35; vec2 k = vec2(uSz.y / uSz.x, 1.0) * uP.y * 0.5 / d, v = start();
  for (int i = 0; i < uTaps; i++) {
    v = GOLD * v; float a = (float(i) + 0.5) / float(uTaps); bool big = (i & 1) == 1; float RR = big ? R2 : R;
    vec3 w = at(vU + v * k * RR * (big ? a : sqrt(a))) - P; float vv = dot(w, w), vn = dot(w, N) - 0.012 - 0.0015 * d, f = max(RR * RR - vv, 0.0) / (RR * RR), e = f * f * max(vn / (0.012 + vv), 0.0);
    if (big) s2 += e * RR; else s += e * RR;
  }
  o0.r = exp(-(s * 1.9 + s2 * 1.15) * 2.0 / float(uTaps));
}`;
// Lisser : les voisins (5 × 5), en ne mêlant que ceux de la même surface.
const BLUR = `${HEAD}layout(location = 1) out vec4 o1; uniform sampler2D uA, uS;
void main() { ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(uA, 0) - 1; vec4 o = texelFetch(uA, c, 0), q = vec4(0.0); float z = o.g + o.b / 255.0, s = 0.0, k = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { ivec2 e = clamp(c + ivec2(i, j), ivec2(0), m); vec4 t = texelFetch(uA, e, 0); float w = exp(-float(i * i + j * j) * 0.17) / (0.0016 + abs(t.g + t.b / 255.0 - z)); s += t.r * w; q += texelFetch(uS, e, 0) * w; k += w; }
  o0 = vec4(s / k, o.g, o.b, 1.0); o1 = q / k; }`;

const DOWN = new THREE.Matrix3().set(1, 0, 0, 0, -1, 0, 0, 0, 1), INTO = new THREE.Matrix3().set(1, 0, 0, 0, 0, 1, 0, 1, 0);
// shared : les réglages de la lumière ; proj, near, far : la caméra. render(gl, pre, T, cam) : pre, la profondeur en petit ;
// T : { a, b (les calculs), out (le résultat : deux images) }.
export function createMask(shared, proj, near, far) {
  const geo = GEO(), v = (value) => ({ value }), at = { uD: v(null), uN: v(null), uP: v(proj), uNF: v(new THREE.Vector2(near, far)), uSz: v(new THREE.Vector2()), uCam: v(new THREE.Matrix4()) }, taps = { uTaps: v(16), uLook: v(9) }, hollow = v(12);
  // chaque source n'écrit que dans sa case : on garde le plus sombre
  const min = { blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, own = { uMap: v(null), uSlot: v(new THREE.Vector2()), uSC: v(1), uRange: v(1), uR: v(1), uL: v(new THREE.Vector3()), uB: v(DOWN), uCh: v(new THREE.Vector4()) };
  const A = pass(geo, HOLLOW, { ...at, uTaps: hollow, uLook: v(0) }), B = pass(geo, ROUND, { ...at, ...taps, ...own, uBias: shared.uBias }, min), C = pass(geo, SUN, { ...shared, ...at, ...taps }, min), io = { uA: v(null), uS: v(null) }, Z = pass(geo, BLUR, io), all = [A, B, C, Z];
  function round(gl, map, sx, sw, sc, range, r, B3, ch) { own.uMap.value = map; own.uSlot.value.set(sx, sw); own.uSC.value = sc; own.uRange.value = range; own.uR.value = r; own.uB.value = B3; own.uCh.value.set(0, ch === 1 ? 1 : 0, ch === 2 ? 1 : 0, ch === 3 ? 1 : 0); B.draw(gl); }
  return {
    setQuality(q) { taps.uTaps.value = q.taps; taps.uLook.value = q.look; hollow.value = q.aoTaps; },
    render(gl, pre, T, cam) {
      at.uD.value = pre.depthTexture; at.uN.value = pre.texture; at.uSz.value.set(pre.width, pre.height); at.uCam.value.copy(cam.matrixWorld);
      gl.setRenderTarget(T.a); A.draw(gl);
      gl.setRenderTarget(T.b); gl.setClearColor(0xffffff, 1); gl.clear();
      const w = shared.uWin.value, S = shared.uSunC.value, L = shared.uLP.value, K = shared.uLK.value;
      if (S.x + S.z > 0.004) C.draw(gl);
      if (shared.uSky.value.y > 0.02) { own.uL.value.set((w.x + w.y) / 2, (w.z + w.w) / 2, -8); round(gl, shared.uSkyMap.value, 0, 1, 1.1, 16, 1.15, INTO, 1); }
      for (let i = 0; i < Math.min(2, shared.uLN.value); i++) if (K[i].w > -0.5) { own.uL.value.set(L[i].x, L[i].y, L[i].z); round(gl, shared.uLampMap.value, i / 2, 0.5, 2.3, L[i].w, 0.3, DOWN, 2 + i); }
      gl.setRenderTarget(T.out); io.uA.value = T.a.texture; io.uS.value = T.b.texture; Z.draw(gl);
    },
    warm: (gl) => Promise.all(all.map((p) => p.warm(gl))), dispose() { geo.dispose(); all.forEach((p) => p.dispose()); },
  };
}
