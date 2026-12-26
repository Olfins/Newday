// Le chat pour la carte graphique : sa peau, son pelage (peint une fois dans un petit volume de couleurs : les rayures
// tournent vraiment autour du corps), ses yeux, sa truffe, sa bouche et ses moustaches. Mesures : catBody.js.
import * as THREE from 'three';
import { fabricMat, makeWear } from './catWear.js';
import { splitFabrics } from './fabrics.js';
import { forgeCat } from './forge.js';
import { COMMON, lightGLSL, PAINT, passes } from './glsl.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INK = '#33201F';

// Ce qui suit la tête (le visage, les moustaches) : les points de forge.js, tous accrochés à son os.
function onHead(V, head) {
  const g = new THREE.BufferGeometry(), n = V.pos.length / 3, sI = new Uint8Array(n * 4), sW = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { sI[i * 4] = head; sW[i * 4] = 255; }
  g.setAttribute('position', new THREE.BufferAttribute(V.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(V.nor, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(V.uv, 2)); if (V.kind) g.setAttribute('aKind', new THREE.BufferAttribute(V.kind, 1));
  g.setAttribute('aI', new THREE.BufferAttribute(sI, 4, true)); g.setAttribute('aW', new THREE.BufferAttribute(sW, 4, true)); g.setIndex(new THREE.BufferAttribute(V.idx, 1));
  return g;
}

// ---------- Les matières ----------
const BONES = 43;
const SKIN = `
uniform vec4 uBones[${BONES * 3}]; uniform vec2 uOff; attribute vec4 aI, aW; // uOff : le sac, les lunettes (0 : ôtés)
void deform(inout vec3 p, inout vec3 n) {
  vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0);
  for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.0) continue; int k = int(aI[i] * 255.0 + 0.5) * 3; a += uBones[k] * w; b += uBones[k + 1] * w; c += uBones[k + 2] * w; }
  float t = dot(aW, vec4(1.0)); if (t < 0.75) { t = (t > 0.35 ? uOff.x : uOff.y) / t; a *= t; b *= t; c *= t; }
  vec4 q = vec4(p, 1.0); p = vec3(dot(a, q), dot(b, q), dot(c, q)); n = normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)) + vec3(0.0, 1e-9, 0.0));
}`;
const DEFORM = `${SKIN.replace('void deform(', 'void skinOf(')}
uniform float uRough; // le poil ébouriffé : des mèches qui se dressent, partout sauf sur le visage
void deform(inout vec3 p, inout vec3 n) {
  if (uRough > 0.0) { float q = sin(p.x * 0.62 + 1.5 * sin(p.y * 0.41)) * sin(p.y * 0.70 + p.z * 0.55 + 0.7 * sin(p.x * 0.33)), face = max(smoothstep(12.0, 20.0, p.z) * smoothstep(88.0, 92.0, p.y) * (1.0 - smoothstep(24.0, 31.0, abs(p.x))), 1.0 - smoothstep(9.0, 17.0, p.y)); q = max(q, 0.0); p += normalize(n + vec3(0.0, -0.4, 0.0)) * uRough * (1.0 - face) * 2.0 * q * q; }
  skinOf(p, n);
}
float lineK() { // entre l'oreille et le front, presque pas de trait : sur le dessin, ils ne font qu'un
  float x = abs(position.x), brow = (1.0 - smoothstep(13.0, 24.0, length(vec2(x - 24.0, position.y - 128.0)))) * smoothstep(-2.0, 5.0, position.z);
  float cup = (1.0 - smoothstep(9.0, 16.0, length(vec2(x - 26.0, position.y - 132.0)))) * smoothstep(-8.0, -4.0, position.z) * (1.0 - smoothstep(0.3, 0.7, normal.x * sign(position.x)));
  return max(1.0 - 1.15 * max(brow, cup), 0.004);
}
float lineZ() { // là où il s'efface (l'oreille), et dans le pli de la nuque, le trait passe derrière
  float nape = smoothstep(77.0, 84.0, position.y) * (1.0 - smoothstep(96.0, 104.0, position.y)) * (1.0 - smoothstep(6.0, 16.0, position.z));
  return max((1.0 - lineK()) * 0.12, nape * 0.07);
}`;
const COAT = `
precision highp sampler3D;
uniform sampler3D uCoat; uniform vec3 uCo, uCs; uniform vec2 uCare; // le volume du pelage : son coin, sa taille ; uCare : terne, abîmé
float bald(vec3 r, vec3 c, float s) { vec3 q = (r - c) / s; q.xy += 0.22 * sin(r.yx * 1.3 + c.xy); return 1.0 - smoothstep(0.62, 1.0, length(q)); }
vec3 coat(vec3 r) {
  vec3 c = texture(uCoat, (r - uCo) / uCs).rgb;
  if (uCare.x > 0.0) { c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.6 * uCare.x); c = mix(c, vec3(0.545, 0.522, 0.482), 0.3 * uCare.x); }
  if (uCare.y > 0.0) { // quelques plaques où la peau se voit, un bobo sur la joue
    float k = max(max(bald(r, vec3(-12.0, 50.0, 19.0), 7.4), bald(r, vec3(11.0, 38.0, 20.0), 6.4)), max(bald(r, vec3(24.0, 134.0, 20.0), 8.0), max(bald(r, vec3(-9.0, 62.0, -17.0), 8.2), bald(r, vec3(23.0, 46.0, -4.0), 7.0))));
    c = mix(c, vec3(0.851, 0.663, 0.604), k * 0.92 * uCare.y); float w = length((r - vec3(-24.0, 95.0, 24.0)) * vec3(1.0, 1.05, 0.4)); c = mix(c, vec3(0.76, 0.337, 0.298), (1.0 - smoothstep(2.0, 3.6, w)) * uCare.y); c = mix(c, vec3(0.953, 0.886, 0.776), (1.0 - smoothstep(0.5, 1.4, w)) * uCare.y);
  }
  return lin(c);
}`;

// shared : les réglages communs (la lumière, la peinture) ; wear : ce qu'il porte (wearOf, home.js). Renvoie de quoi le dessiner :
// { parts: [{ geo, mats: { main, round, flat, depth, line } }], u (ses réglages : os, yeux…), mount, fold (voir wear.js), dispose }.
// (stage : son étape ; F : ce qu'a rendu forge.js, s'il est déjà prêt)
export function makeCat(look, weight, shared, wear = null, stage = null, F = forgeCat(look, weight, wear, {}, stage)) {
  const { skin, head, worn } = F, vol = F.coat;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(skin.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(skin.nor, 3));
  geo.setAttribute('aI', new THREE.BufferAttribute(skin.skI, 4, true)); geo.setAttribute('aW', new THREE.BufferAttribute(skin.skW, 4, true)); geo.setAttribute('aReg', new THREE.BufferAttribute(skin.reg, 4, true));
  geo.setIndex(new THREE.BufferAttribute(skin.idx, 1));
  const tex = new THREE.Data3DTexture(vol.data, ...vol.dim); tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const u = {
    uBones: { value: new Float32Array(BONES * 12) }, uCoat: { value: tex }, uCo: { value: new THREE.Vector3(...vol.o.map((v) => v - vol.g / 2)) }, uCs: { value: new THREE.Vector3(...vol.dim.map((v) => v * vol.g)) },
    uEyeL: { value: new THREE.Color().setStyle(F.eyes[0], THREE.LinearSRGBColorSpace) }, uEyeR: { value: new THREE.Color().setStyle(F.eyes[1], THREE.LinearSRGBColorSpace) }, uNose: { value: new THREE.Color().setStyle(F.nose, THREE.LinearSRGBColorSpace) },
    uLid: { value: new THREE.Vector2(0, 0) }, uGaze: { value: new THREE.Vector4(0, 0, 0, 0) }, uPupil: { value: 1 }, uGlad: { value: 0 }, uCool: { value: 0 }, uSmirk: { value: 0 }, uMouth: { value: 0 }, uShape: { value: look.eye === 'amande' ? 1 : look.eye === 'endormis' ? 2 : 0 },
    uLine: { value: 1.25 }, uLift: { value: 0.12 }, uLineF: { value: new THREE.Vector3(0.09, 0.07, 0.11) }, uSide: { value: new THREE.Vector3(1, 0, 0) }, uOff: { value: new THREE.Vector2(1, 1) }, uCare: { value: new THREE.Vector2(0, 0) }, uRough: { value: 0 }, uRest: { value: new THREE.Vector3(0, -999, 0) },
  };
  const U = { ...shared, ...u }, P = passes(DEFORM, 'lineZ()'), light = lightGLSL(), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const vert = (extra, body2) => `${COMMON}${DEFORM}\nattribute vec4 aReg; varying vec3 vP, vN, vO; varying vec4 vR; ${extra}\nvoid main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vO = position; vR = aReg; ${body2} gl_Position = projectionMatrix * viewMatrix * w; }`;
  const main = mat(vert('', ''), `${COMMON}${light}${PAINT}${COAT}
varying vec3 vP, vN, vO; varying vec4 vR;
void main() {
  vec3 n0 = normalize(vN); vec4 b = brush(vO, normalize(vec3(abs(n0.x), 0.35, abs(n0.z))), 0.0125), c = brush(vO, n0, 0.034);
  vec3 alb = coat(vO); alb *= 1.0 + 0.34 * b.r + 0.16 * c.r + 0.12 * b.a;
  Surf s; s.alb = alb; s.Ng = n0; s.N = normalize(n0 + (b.gbr - vec3(0.0, 0.0, b.r)) * 0.30 + vec3(c.g, c.b, 0.0) * 0.12);
  s.wrap = 0.22; s.fuzz = 0.75; s.gloss = 0.0; s.metal = 0.0; s.emi = vec3(0.0); s.thin = vR.y * 0.35; s.thinC = vec3(0.9, 0.32, 0.22);
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}`);
  const face = mat(vert('attribute vec2 aUv; attribute float aKind; uniform vec3 uSide; varying vec2 vU; varying float vK; varying vec2 vV;', 'vU = aUv; vK = aKind; vec3 toE = normalize(uEye - w.xyz); vec3 sx = normalize(uSide); vec3 up = normalize(cross(vN, sx)); vV = vec2(dot(toE, normalize(cross(up, vN))), dot(toE, up));'), `${COMMON}${light}${PAINT}${COAT}
varying vec3 vP, vN, vO; varying vec4 vR; varying vec2 vU, vV; varying float vK;
uniform vec3 uEyeL, uEyeR, uNose; uniform vec2 uLid; uniform vec4 uGaze; uniform float uPupil, uMouth, uShape, uGlad, uCool, uSmirk;
const vec3 INK = vec3(0.033, 0.0143, 0.0137);
float edge(float d, float w) { float a = fwidth(d) * 0.75 + 1e-4; return 1.0 - smoothstep(w - a, w + a, d); }
void main() {
  vec3 n0 = normalize(vN); Surf s; s.Ng = n0; s.N = n0; s.wrap = 0.25; s.fuzz = 0.0; s.gloss = 0.0; s.metal = 0.0; s.emi = vec3(0.0); s.thin = 0.0; s.thinC = vec3(0.0); float a = 1.0;
  if (vK < 1.5) {
    float side = vK < 0.5 ? -1.0 : 1.0; vec2 q = vU * 1.05; float lid = vK < 0.5 ? uLid.x : uLid.y, r = length(q);
    if (uShape > 0.5 && uShape < 1.5) { vec2 z = vec2(q.x * side, q.y); z.y -= z.x * 0.16; r = length(vec2(z.x, z.y * (1.0 + 0.55 * z.x * z.x))); }
    a = edge(r, 0.985);
    vec3 iris = lin(vK < 0.5 ? uEyeL : uEyeR);
    vec2 g = uGaze.xy * 0.20 + vV * vec2(-0.085, -0.085) + vec2(-side * 0.03, 0.0); // un œil bombé : l'iris est un peu plus profond
    vec2 z = q - g; float ri = length(z);
    vec3 col = iris * mix(0.42, 1.45, smoothstep(0.55, -0.85, q.y)) * (1.0 + 0.25 * smoothstep(0.55, 0.9, ri));
    col *= 0.9 + 0.2 * sin(atan(z.y, z.x) * 21.0) * smoothstep(0.35, 0.8, ri);
    float pu = length(z / (vec2(0.62, 0.745) * uPupil)); col = mix(col, vec3(0.006, 0.005, 0.006), edge(pu, 1.0));
    float ring = 0.845 - 0.05 * clamp(q.y, -0.2, 1.0); col = mix(col, INK, smoothstep(ring - 0.045, ring + 0.03, r));
    float hi = edge(length((q - g * 0.45 - vec2(-0.30, 0.34)) / vec2(0.285, 0.30)), 1.0), h2 = edge(length((q - g * 0.45 - vec2(0.27, -0.36)) / vec2(0.15, 0.145)), 1.0);
    // les paupières : le même poil que le front ; fermées, il reste une courbe tranquille
    // (mi-closes, elles restent rondes et tombent un peu vers le dehors : l'air doux, jamais fâché ; de joie, elles rient ;
    // quand le Mini-boss prend la pose, elles sont droites : uCool)
    float x2 = q.x * q.x, arch = 1.0 - x2, shut = mix(-0.30 - 0.36 * arch, -0.50 + 0.66 * arch, uGlad), L = mix(mix(1.35, -0.20, lid) + smoothstep(0.0, 0.25, lid) * (0.30 * arch - 0.17 * q.x * side) * (1.0 - uCool), shut, smoothstep(0.68, 1.0, lid)), l2 = mix(-1.5, shut - 0.05, lid * lid);
    if (uShape > 1.5) L = min(L, 0.42 - 0.06 * x2 - 0.26 * uCool);
    float up = smoothstep(L - 0.03, L + 0.03, q.y), dn = 1.0 - smoothstep(l2 - 0.03, l2 + 0.03, q.y), fur = max(up, dn);
    float ln2 = edge(abs(q.y - L), 0.085) * step(0.02, max(lid, uShape - 1.0)) * smoothstep(1.02, 0.86, abs(q.x));
    vec3 cf = coat(vO); hi *= 1.0 - fur; h2 *= 1.0 - fur;
    s.alb = mix(mix(col, cf, fur), INK, ln2); s.wrap = mix(0.8, 0.25, fur); s.gloss = 0.0; s.fuzz = 0.0;
    float open = 1.0 - max(fur, ln2);
    vec3 c = lit(vP, s); vec3 am = ambOf(vec3(0.0, 0.3, 0.95)); float lev = clamp(dot(am, vec3(0.4)) * 1.6 + 0.35, 0.0, 1.3);
    c += open * iris * (1.0 - edge(pu, 1.0)) * (1.0 - smoothstep(0.78, 0.85, r)) * 0.18 * lev; // les yeux gardent un peu de lumière
    c = mix(c, vec3(1.0, 0.97, 0.9) * lev * 1.5, hi * 0.96); c = mix(c, vec3(1.0, 0.97, 0.9) * lev, h2 * 0.8);
    if (fur > 0.98 && ln2 < 0.02) a *= smoothstep(1.0, 0.86, r);
    gl_FragColor = toScreen(c, a); return;
  }
  if (vK < 2.5) {
    vec2 q = vec2(vU.x * 12.0, vU.y * 7.4 - 0.4); float ax = abs(q.x), px = max(fwidth(q.x), fwidth(q.y)), w = max(0.62, px * 0.62);
    // (uSmirk : le sourire en coin, un côté qui monte, l'autre qui se détend)
    float sk = uSmirk * step(0.0, q.x), far = max(ax - 6.2, 0.0), mo = max(uMouth, 0.0), sad = clamp(-uMouth, 0.0, 1.0), yn = max(mo - 1.0, 0.0), ln = mix(7.3, 5.0, sad) + 3.0 * sk, am2 = mix(1.65, 1.15, sad) * (1.0 - 0.35 * (uSmirk - sk));
    float f = -am2 * sin(3.14159 * ax / 6.2) - sad * 0.05 * ax * ax, sl = 0.84 * cos(3.14159 * ax / 6.2); if (far > 0.0) { f = mix(f, 0.836 * far - 0.06 * far * far, sk); sl = mix(sl, 0.836 - 0.12 * far, sk); }
    float d = ax < ln ? abs(q.y - f) / sqrt(1.0 + sl * sl) : length(vec2(ax - ln, q.y - mix(mix(0.87, 2.45, sk), -1.6, sad)));
    float d2 = ax < 0.01 ? 0.0 : ax; d2 = q.y > 0.0 && q.y < 3.6 ? ax : 9.0;
    float k = 1.0 - smoothstep(w - px * 0.5, w + px * 0.5, min(d, d2));
    vec2 o = (q - vec2(0.0, -1.55)) / vec2(3.1 + 1.0 * yn, 3.0 * max(mo, 0.001)); float open = mo > 0.03 ? (1.0 - smoothstep(0.86, 1.06, length(o))) * step(q.y, f + 0.2) : 0.0;
    float tg = 1.0 - smoothstep(0.8, 1.05, length((q - vec2(0.0, -1.7 - 2.1 * mo)) / vec2(2.1 + 0.7 * yn, 1.5 * max(mo, 0.01))));
    if (sad > 0.05) { vec2 z = (q - vec2(0.0, -3.0)) / vec2(2.3, 2.0 * sad); float r2 = length(z); open = max(open, 1.0 - smoothstep(0.86, 1.06, r2)); tg = max(tg, 1.0 - smoothstep(0.5, 0.72, length(z + vec2(0.0, 0.35)))); }
    s.alb = mix(mix(lin(vec3(0.42, 0.16, 0.16)), lin(vec3(0.89, 0.60, 0.57)), tg), INK, k); a = max(k * 0.92, open); if (a < 0.01) discard;
    gl_FragColor = toScreen(lit(vP, s), a); return;
  }
  s.alb = lin(uNose) * mix(0.8, 1.25, smoothstep(-0.6, 0.9, vU.y)); s.gloss = 0.35; s.wrap = 0.3;
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const line = mat(P.line.v, `${COMMON}${lightGLSL()}${PAINT}${COAT}
varying vec3 vPw, vPo;
void main() { vec3 c = mix(coat(vPo) * 0.16, vec3(0.033, 0.0143, 0.0137), 0.62); vec3 e = 0.55 * (ambOf(vec3(0.0, 1.0, 0.0)) + ambOf(vec3(0.0, 0.0, 1.0))) + 0.25; gl_FragColor = toScreen(c * e, 1.0); }`, { side: THREE.BackSide });
  const wh = mat(`${COMMON}${DEFORM}\nattribute vec2 aUv; varying vec3 vP; varying float vT;
void main() { vec3 p = position, n = vec3(0.0, 0.0, 1.0), q = position + normal * 4.0; deform(p, n); deform(q, n); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vT = aUv.y; vec4 a = projectionMatrix * viewMatrix * w, b = projectionMatrix * viewMatrix * modelMatrix * vec4(q, 1.0); vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uRes.xy + 1e-5); a.xy += vec2(-d.y, d.x) / uRes.xy * aUv.x * uRes.z * mix(0.72, 0.30, vT) * a.w; gl_Position = a; }`, `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vP; varying float vT;
void main() { Surf s; s.N = s.Ng = vec3(0.0, 0.5, 0.86); s.wrap = 0.8; s.fuzz = 0.0; s.gloss = 0.0; s.metal = 0.0; s.emi = vec3(0.0); s.thin = 0.0; s.thinC = vec3(0.0); s.alb = vec3(0.92, 0.84, 0.70); gl_FragColor = toScreen(lit(vP, s), 0.78 * (1.0 - vT * vT * 0.6)); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mats = { main, line, round: mat(P.round.v, P.round.f, { side: THREE.DoubleSide }), flat: mat(P.flat.v, P.flat.f, { side: THREE.DoubleSide }), depth: mat(P.depth.v, P.depth.f) };
  const parts = [{ geo, mats }, { geo: onHead(F.face, head), mats: { main: face }, order: 3 }, { geo: onHead(F.whiskers, head), mats: { main: wh }, order: 4 }]; if (worn) parts.push(...makeWear(worn.geo, U, SKIN));
  return { parts, u, head, top: F.top, mount: worn ? worn.mount : {}, skirt: worn ? worn.skirt : null, stance: worn ? worn.stance : 0, toe: worn ? worn.toe : 0, open: worn ? worn.open : 0, fold: worn ? worn.fold : 0, twist: worn ? worn.twist : 0, verts: skin.pos.length / 3, dispose() { tex.dispose(); for (const p of parts) { p.geo.dispose(); Object.values(p.mats).flat().forEach((m) => m.dispose()); } } };
}
// Les matières qu'il faut à une forme cousue (wear.js), à préparer d'avance : stage.js, learn.
export const fabricsOf = (geo) => splitFabrics(geo.idx, geo.pat).groups.map(({ f }) => ['tissu ' + f, (shared) => fabricMat(f, shared, SKIN)]);
