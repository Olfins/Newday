// Les matières de la pièce : tissu, bois, cuir, laiton, abat-jour, osier, corde (makePiece), le verre, le sol et les murs
// (makeShell), les rideaux, le paysage derrière le carreau, le tapis. Toutes reçoivent la lumière de glsl.js et la même
// touche de pinceau.
import * as THREE from 'three';
import { COMMON, lightGLSL, MOTIF, PAINT, passes, TILT } from './glsl.js';
import { linOf } from './light.js';

const col3 = (h) => new THREE.Vector3(...linOf(h));
export function geoOf(g) {
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3));
  b.setAttribute('aC', new THREE.BufferAttribute(g.col, 4, true)); b.setAttribute('aM', new THREE.BufferAttribute(g.mat, 4, true));
  if (g.uv) b.setAttribute('aUv', new THREE.BufferAttribute(g.uv, 2)); if (g.pat) b.setAttribute('aP', new THREE.BufferAttribute(g.pat, 4, true));
  b.setIndex(new THREE.BufferAttribute(g.idx, 1));
  return b;
}
// Le coussin s'enfonce autour du chat : uDent : x, z (sur le meuble), profondeur, rayon.
const DEFORM = `
attribute vec4 aC, aM; uniform vec4 uDent;
float lineK() { return aM.z > 0.68 || (aM.z > 0.25 && aM.z < 0.4) ? 0.0 : aM.z > 0.4 ? 0.8 : 1.0; }
void deform(inout vec3 p, inout vec3 n) {
  float s = aM.w; if (s <= 0.0 || abs(uDent.z) < 1e-4) return;
  vec2 d = (p.xz - uDent.xy) / uDent.w; float e = exp(-dot(d, d) * 1.6);
  p.y -= uDent.z * e * s; vec2 g = uDent.z * e * 3.2 * d / uDent.w * s; n = normalize(n + vec3(-g.x, 0.0, -g.y) * n.y);
}`;
const NONE = `attribute vec4 aC, aM; float lineK() { return 1.0; } void deform(inout vec3 p, inout vec3 n) {}`;
const VERT = (deform, extra = '', more = '') => `${COMMON}${deform}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM; ${extra}
void main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vO = position; vNo = normal; vC = aC; vM = aM; ${more} gl_Position = projectionMatrix * viewMatrix * w; }`;
const LINE_F = (ink) => `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vPw, vPo; uniform vec3 uTint; uniform vec3 uInk;
void main() { vec3 e = 0.5 * (ambOf(vec3(0.0, 1.0, 0.0)) + ambOf(vec3(0.0, 0.0, 1.0))) + 0.22; gl_FragColor = toScreen(${ink} * e, 1.0); }`;
// Le trait clair qui fait le tour d'un objet choisi (stage.js, choose).
const halo = (U, P) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: P.halo.v, fragmentShader: P.halo.f, side: THREE.DoubleSide });

// Un meuble : { geo, mats, u, glass (sa part de verre, dessinée après tout le reste) }. tint : sa couleur ; line : l'épaisseur
// de son trait ; lift : de combien ce trait passe devant le sol, sous un pied ; pic : son image peinte (cadran, étiquette, portrait) ; glowY : la hauteur de l'ampoule, et jusqu'où elle éclaire l'abat-jour.
export function makePiece(shape, shared, { tint = '#8E3F36', ink = '#2E1A1C', line = 1.1, lift = 0.12, pic = null, glowY = [3.12, 0.34] } = {}) {
  const geo = geoOf(shape), u = { uPic: { value: pic }, uGlowY: { value: new THREE.Vector2(...glowY) }, uTint: { value: col3(tint) }, uGlow: { value: new THREE.Vector3(0, 0, 0) }, uDent: { value: new THREE.Vector4(0, 0, 0, 1) }, uInk: { value: col3(ink) }, uLine: { value: line }, uLift: { value: lift }, uLineF: { value: new THREE.Vector3(3.1, 2.3, 2.7) } };
  const U = { ...shared, ...u }, P = passes(DEFORM), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const main = mat(VERT(DEFORM, 'attribute vec2 aUv; attribute vec4 aP; varying vec2 vU; varying vec4 vK;', 'vU = aUv; vK = aP;'), `${COMMON}${lightGLSL()}${PAINT}${MOTIF}${TILT}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM, vK; varying vec2 vU; uniform vec3 uTint, uGlow; uniform vec2 uGlowY;
void main() {
  vec3 n0 = normalize(vN); vec4 b = brush(vO, vNo, 0.42), c = brush(vO + 3.7, vNo, 1.15);
  float fz = vM.x, gl = vM.y, glow = vM.z; int k = int(vK.a * 255.0 + 0.5); vec2 h = vec2(0.0);
  vec3 alb = mix(lin(vC.rgb), uTint * lin(vC.rgb) / 0.585, vC.a); if (k > 0) motif(k, vU, lin(vK.rgb), alb, h);
  alb *= 1.0 + (0.34 * b.r + 0.18 * c.r + 0.22 * b.a) * mix(k == 1 ? 0.45 : k == 8 ? 0.35 : 0.7, 1.0, fz);
  vec3 n1 = tilt(n0, vP, vU, h);
  Surf s; s.alb = alb; s.Ng = n0; s.N = normalize(n1 + vec3(b.g, b.b, -b.g) * mix(0.16, 0.34, fz) + vec3(c.b, 0.0, c.g) * 0.10);
  s.wrap = 0.10 + 0.16 * fz; s.fuzz = fz; s.gloss = gl; s.metal = step(0.6, gl); s.thin = 0.0; s.thinC = vec3(0.0); s.emi = vec3(0.0);
  if (glow > 0.01) { // l'abat-jour : plus clair vers l'ampoule
    float e = exp(-pow((vO.y - uGlowY.x) / uGlowY.y, 2.0)); s.emi = uGlow * (glow > 0.95 ? 3.0 : glow > 0.7 ? 0.75 + 0.9 * e : glow * (0.22 + 0.95 * e)) * (1.0 + 0.3 * b.r);
    if (glow > 0.6 && glow < 0.7) s.emi *= 2.2 * alb / (max(alb.r, max(alb.g, alb.b)) + 0.02); } // un abat-jour de verre teinté
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}`);
  const mats = { main, round: mat(P.round.v, P.round.f, { side: THREE.DoubleSide }), flat: mat(P.flat.v, P.flat.f, { side: THREE.DoubleSide }), depth: mat(P.depth.v, P.depth.f) };
  if (line > 0) Object.assign(mats, { line: mat(P.line.v, LINE_F('uInk'), { side: THREE.BackSide }), halo: halo(U, P) });
  // (veil : la place du verre, sans rien peindre : le trait clair fait le tour du bocal, pas de ce qu'il contient)
  const G = passes(NONE); return { geo, mats, u, glass: shape.glass ? { geo: geoOf(shape.glass), mats: { main: glassMat(U), veil: mat(G.flat.v, G.flat.f, { side: THREE.DoubleSide, colorWrite: false, depthWrite: false }), halo: halo(U, G) }, order: 20 } : null };
}
// Le verre : ce qu'on voit au travers, plus le reflet de la fenêtre, des lampes et de la pièce, et un bord plus sombre, comme un trait.
// Sa couleur est celle du point ; sa première matière (fuzz) dit combien il est teinté (l'eau de l'aquarium), la deuxième (gloss)
// combien il renvoie moins les lampes (les verres de ses lunettes : un reflet ne doit pas cacher ses yeux).
export function glassMat(U, deform = NONE) {
  return new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT(deform), fragmentShader: `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM;
void main() {
  float f = gl_FrontFacing ? 1.0 : -1.0; vec3 n = normalize(vN) * f, V = normalize(uEye - vP), R = reflect(-V, n); float nv = max(dot(n, V), 0.0), fr = pow(1.0 - nv, 3.0), k = f > 0.0 ? 1.0 : 0.45; vec4 b = brush(vO, vNo, 0.8);
  vec3 L = ambOf(R) * (0.05 + 0.40 * fr);
  float t = R.z < -0.02 ? (WZ - vP.z) / R.z : -1.0; vec2 H = vP.xy + R.xy * t; if (t > 0.0) { float cu = 0.5 * (uWin.x + uWin.y), cv = mix(uWin.z, uWin.w, 0.62); L += uSky * (0.05 + 0.34 * fr) * box1(H.x, uWin.x, uWin.y, 0.15) * box1(H.y, uWin.z, uWin.w, 0.15) * (1.0 - 0.7 * box1(H.x, cu - 0.09, cu + 0.09, 0.08)) * (1.0 - 0.7 * box1(H.y, cv - 0.09, cv + 0.09, 0.08)); }
  L += uSunC * paneAt(vP) * pow(max(dot(n, normalize(uSun + V)), 0.0), 120.0) * 1.2;
  for (int i = 0; i < uLN; i++) { vec3 d = uLP[i].xyz - vP; float r2 = dot(d, d); L += uLC[i] * pow(max(dot(n, normalize(d / sqrt(r2) + V)), 0.0), 140.0) * 0.6 * (1.0 - vM.y) / (r2 + 0.5); }
  float rim = smoothstep(0.34, 0.10, nv) * 0.55 * k, a = clamp(vM.x + 0.10 * fr, 0.0, 1.0) * k; vec3 E = 0.55 * (ambOf(vec3(0.0, 1.0, 0.0)) + ambOf(vec3(0.0, 0.0, 1.0))) + uSky * 0.05;
  vec3 body = toScreen(lin(vC.rgb) * E * (1.0 + 0.5 * b.r), 1.0).rgb, ink = toScreen(vec3(0.035, 0.03, 0.045) * E * 2.0, 1.0).rgb;
  vec3 add = toScreen(L * k + 0.22, 1.0).rgb - toScreen(vec3(0.22), 1.0).rgb; // ce que le reflet ajoute à ce qu'on voit au travers
  gl_FragColor = vec4(add * (1.0 - rim) + body * a + ink * rim, clamp(a + rim, 0.0, 1.0));
}` });
}
// Une image peinte par du code (cadran, portrait, globe) en texture : draw(g, w, h).
export function drawn(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }

// ---------- Le sol, les murs, le plafond ----------
export const XW = 6.6, HC = 10, ZF = 10; // demi-largeur, hauteur ; la pièce continue de 10 vers nous (en grand, on voit le sol jusque-là)
// paper : le papier peint (paper.js), ou null pour un mur uni.
export function makeShell(shared, { wall = '#5F8A76', floor = '#9C6B45', paper = null } = {}) {
  const pos = [], nor = [], col = [], mat4 = [], idx = [];
  const quad = (o, a, b, n, kind) => { const k = pos.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(o[0] + a[0] * i + b[0] * j, o[1] + a[1] * i + b[1] * j, o[2] + a[2] * i + b[2] * j); nor.push(...n); col.push(255, 255, 255, kind); mat4.push(0, 0, 0, 0); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  quad([-XW, 0, ZF], [2 * XW, 0, 0], [0, 0, -8 - ZF], [0, 1, 0], 0);
  quad([-XW, 0, -8], [2 * XW, 0, 0], [0, HC, 0], [0, 0, 1], 85);
  quad([-XW, 0, ZF], [0, 0, -8 - ZF], [0, HC, 0], [1, 0, 0], 85); quad([XW, 0, -8], [0, 0, 8 + ZF], [0, HC, 0], [-1, 0, 0], 85);
  quad([-XW, HC, -8], [2 * XW, 0, 0], [0, 0, 8 + ZF], [0, -1, 0], 170);
  const geo = geoOf({ pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(col), mat: new Uint8Array(mat4), idx: new Uint16Array(idx) });
  const u = { uWall: { value: null }, uFloor: { value: col3(floor) }, uPap: { value: null }, uPapK: { value: null }, uPapG: { value: 0 } };
  // changer de mur sans rien refaire : sa couleur, son papier
  const paint = (c, p) => { u.uWall.value = col3(c); u.uPap.value = p ? p.tex : null; u.uPapK.value = p ? new THREE.Vector4(1 / p.w, 1 / p.h, p.top || 99, p.depth) : new THREE.Vector4(0, 0, 0, 0); u.uPapG.value = p ? p.gloss : 0; }; paint(wall, paper);
  const U = { ...shared, ...u }, P = passes(NONE), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const main = mat(VERT(NONE), `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM; uniform vec3 uWall, uFloor, uBulb; uniform sampler2D uPap; uniform vec4 uPapK; uniform float uPapG;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 n = vN; Surf s; s.Ng = n; s.N = n; s.wrap = 0.0; s.fuzz = 0.0; s.gloss = 0.0; s.metal = 0.0; s.thin = 0.0; s.thinC = vec3(0.0); s.emi = vec3(0.0);
  if (vC.a < 0.2) { // le parquet : des lames d'une unité, posées vers le fond
    float ix = floor(vP.x), off = h1(vec2(ix, 3.0)) * 4.0, iz = floor((vP.z + off) / 3.6), id = h1(vec2(ix, iz)), fx = fract(vP.x), fz = fract((vP.z + off) / 3.6) * 3.6;
    vec4 g = texture(uPaint, vec2(vP.z * 0.11 + id * 7.0, vP.x * 0.62)) - 0.5, g2 = texture(uPaint, vec2(vP.z * 0.31 + id * 3.0, vP.x * 1.9)) - 0.5;
    s.alb = uFloor * (0.80 + 0.36 * id) * (1.0 + 0.36 * g.r + 0.22 * g2.r + 0.25 * g.a); s.alb = mix(s.alb, s.alb * vec3(1.12, 0.98, 0.84), h1(vec2(iz, ix)) * 0.5);
    float dx = min(fx, 1.0 - fx), wx = fwidth(vP.x), dz = min(fz, 3.6 - fz), wz = fwidth(vP.z), gap = max(1.0 - smoothstep(0.012, 0.018 + wx, dx), 1.0 - smoothstep(0.010, 0.014 + wz, dz));
    float bev = max(1.0 - smoothstep(0.0, 0.09, dx), 0.0) * 0.16; s.alb *= 1.0 - bev; s.alb = mix(s.alb, uFloor * 0.17, gap * 0.8);
    s.N = normalize(n + vec3(g2.g * 0.10 + (fx < 0.5 ? -1.0 : 1.0) * 0.12 * smoothstep(0.07, 0.0, dx), 0.0, g.b * 0.12)); s.gloss = 0.30 * (1.0 - gap) * (0.75 + g.r);
  } else {
    if (vC.a < 0.5 && n.z > 0.5 && vP.x > HOLE.x && vP.x < HOLE.y && vP.y > HOLE.z && vP.y < HOLE.w) discard;
    vec4 b = brush(vP, n, 0.105), c = brush(vP + 2.3, n, 0.36);
    vec3 base = uWall; vec2 rel = vec2(0.0); float pat = 0.0;
    if (uPapK.x > 0.0 && vC.a < 0.5 && vP.y < uPapK.z) { vec2 q = vec2(n.z > 0.5 ? vP.x : n.x * vP.z, vP.y) * uPapK.xy; vec4 t = texture(uPap, q); base = lin(t.rgb); pat = 1.0; s.gloss = uPapG * t.a;
      if (uPapK.w > 0.0) { vec2 e = vec2(0.016, 0.0); rel = vec2(texture(uPap, q + e.xy * uPapK.xy).a - texture(uPap, q - e.xy * uPapK.xy).a, texture(uPap, q + e.yx * uPapK.xy).a - texture(uPap, q - e.yx * uPapK.xy).a) * uPapK.w * 0.55; } }
    s.alb = base * (1.0 + (0.30 * b.r + 0.12 * c.r + 0.30 * b.a) * mix(1.0, 0.7, pat)); if (vC.a > 0.5) s.alb *= 1.12;
    s.N = normalize(n + (n.y < -0.5 ? vec3(b.g, 0.0, b.b) : n.z > 0.5 ? vec3(b.g, b.b, 0.0) : vec3(0.0, b.b, b.g)) * 0.16 - (n.z > 0.5 ? vec3(rel, 0.0) : vec3(0.0, rel.y, n.x * rel.x)));
  }
  vec3 cr = lit(vP, s);
  if (vP.y > 6.5 && vP.z < -5.0 && uBulb.r > 0.0) { // chaque ampoule de la guirlande éclaire le mur, tout près d'elle
    float i0 = floor(((vP.x + 6.5) * 60.0 / 13.0 - 2.0) / 4.0 + 0.5); vec3 e = vec3(0.0);
    for (int k = -2; k <= 2; k++) { float i = i0 + float(k); if (i < 0.0 || i > 14.0) continue; float x = -6.5 + (i * 4.0 + 2.0) * 13.0 / 60.0; vec3 q = vec3(x, 9.35 - 0.55 * abs(sin((x + 6.6) * 0.72)) - 0.14, -7.86) - vP; float r2 = dot(q, q) + 0.012; e += uBulb * max(dot(n, q), 0.0) / (r2 * sqrt(r2)); }
    cr += s.alb * e;
  }
  // les coins de la pièce : la lumière y entre moins
  vec3 d = vec3(${N1(XW)} - abs(vP.x), min(vP.y, ${N1(HC)} - vP.y), vP.z + 8.0); vec3 m = 1.0 - (1.0 - abs(n)) * 0.42 * exp(-d * vec3(0.95, 0.95, 0.95));
  cr *= mix(vec3(1.0), vec3(1.0, 0.94, 0.92), 1.0 - m.x * m.y * m.z) * m.x * m.y * m.z;
  gl_FragColor = toScreen(cr, 1.0);
}`);
  return { geo, mats: { main, depth: mat(P.depth.v, P.depth.f) }, u, paint };
}
function N1(v) { return v.toFixed(3); }

// ---------- Le dehors, vu par le carreau ----------
export function makeView(shared) {
  const geo = new THREE.PlaneGeometry(1, 1), u = { uDay: { value: null }, uDusk: { value: null }, uNight: { value: null }, uMix: { value: new THREE.Vector3(1, 0, 0) }, uOne: { value: 1 }, uSpan: { value: new THREE.Vector2(3.4, 1.7) }, uMD: { value: new THREE.Matrix3() }, uMN: { value: new THREE.Matrix3() }, uAD: { value: new THREE.Vector3() }, uAN: { value: new THREE.Vector3() } };
  const main = new THREE.ShaderMaterial({ uniforms: { ...shared, ...u }, vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `${COMMON}${PAINT} varying vec2 vU; uniform sampler2D uDay, uDusk, uNight; uniform vec3 uMix, uAD, uAN; uniform mat3 uMD, uMN; uniform float uOne; uniform vec2 uSpan;
void main() {
  // de face, juste l'image ; vue de côté, elle continue en miroir au lieu de s'arrêter net (mais il n'y a qu'une lune)
  vec2 q = (vU - 0.5) * uSpan + 0.5, m = abs(mod(q + 1.0, 2.0) - 1.0); float in1 = step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
  vec3 d = texture(uDay, m).rgb, c = d * uMix.x; vec4 k = texture(uDusk, m), n = texture(uNight, m); if (uOne > 0.5) { k *= in1; n *= in1; }
  // une seule image, dont les couleurs passent au soir et à la nuit ; par-dessus, la lune et les lumières (ou trois dessins)
  c += mix(k.rgb, (uMD * d + uAD) * (1.0 - k.a) + k.rgb, uOne) * uMix.y + mix(n.rgb, (uMN * d + uAN) * (1.0 - n.a) + n.rgb, uOne) * uMix.z;
  gl_FragColor = vec4(c, 1.0); }` });
  return { geo, mats: { main }, u };
}

// ---------- Les rideaux : un voile que la lumière traverse ----------
export function makeCloth(shape, shared, { color = '#EFE2C4' } = {}) {
  const geo = geoOf(shape), u = { uTint: { value: col3(color) }, uWind: { value: 0 } };
  const U = { ...shared, ...u }, D = `attribute vec4 aC, aM; uniform float uWind; void deform(inout vec3 p, inout vec3 n) { float k = aM.w * uWind; p.z += k * 0.05 * sin(uTime * 0.9 + p.y * 1.3 + p.x * 2.0); p.x += k * 0.02 * sin(uTime * 0.7 + p.y * 1.7); }`;
  const P = passes(D), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const main = mat(VERT(D), `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM; uniform vec3 uTint;
void main() {
  vec3 n0 = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); vec4 b = brush(vO, vec3(0.0, 0.0, 1.0), 0.3);
  Surf s; s.alb = uTint * lin(vC.rgb) * (1.0 + 0.16 * b.r + 0.12 * b.a); s.Ng = n0; s.N = normalize(n0 + vec3(b.g, b.b, 0.0) * 0.18); s.wrap = 0.35; s.fuzz = 0.2; s.gloss = 0.0; s.metal = 0.0; s.emi = vec3(0.0); s.thin = 0.62; s.thinC = uTint * vec3(1.0, 0.86, 0.66);
  gl_FragColor = toScreen(lit(vec3(vP.xy, vP.z - (vO.z - 0.48) * 0.92), s), 1.0); // (éclairé comme une étoffe à plat : sinon le bord du soleil zigzague dans les plis)
}`, { side: THREE.DoubleSide });
  return { geo, mats: { main, round: mat(P.round.v, P.round.f, { side: THREE.DoubleSide }), flat: mat(P.flat.v, P.flat.f, { side: THREE.DoubleSide }), depth: mat(P.depth.v, P.depth.f, { side: THREE.DoubleSide }) }, u };
}

// ---------- Le tapis : une vraie épaisseur, un dessin tissé ----------
// Un tapis se couche sur ceux qu'il recouvre : uUn : combien ; uQ : leur place (x, z, cosinus, sinus) ; uS : la taille de leur trace et leur
// épaisseur ; uT0 à uT2 : leurs traces (rugShape.js). aM.x : une nappe de longs poils, aM.y : sa hauteur.
const HEAP = `
attribute vec4 aC, aM; uniform int uUn; uniform vec4 uQ[3], uS[3]; uniform sampler2D uT0, uT1, uT2;
float lineK() { return aM.x > 0.5 ? 0.0 : 1.0; }
float heap(vec2 w) {
  float h = 0.0;
  for (int i = 0; i < 3; i++) if (i < uUn) { vec4 q = uQ[i], s = uS[i]; vec2 d = vec2(w.x - q.x, -w.y - q.y), e = vec2(d.x * q.z + d.y * q.w, d.x * q.w - d.y * q.z) * s.xy + 0.5; h += s.z * (i == 0 ? textureLod(uT0, e, 0.0).r : i == 1 ? textureLod(uT1, e, 0.0).r : textureLod(uT2, e, 0.0).r); }
  return h;
}
void deform(inout vec3 p, inout vec3 n) {
  if (uUn == 0) return; vec2 w = (modelMatrix * vec4(p, 1.0)).xz; float h = heap(w), e = 0.07; vec2 g = (vec2(heap(w + vec2(e, 0.0)), heap(w + vec2(0.0, e))) - h) / e;
  p.y += h; n = normalize(n - (transpose(mat3(modelMatrix)) * vec3(g.x, 0.0, g.y)) * n.y);
}`;
// relief : combien la lumière creuse le fil (la quatrième case de tex dit sa hauteur) ; long : à longs poils ; px : la taille d'un point de tex.
export function makeRug(shape, shared, tex, { relief = 0, long = false, px = [0, 0] } = {}) {
  const geo = geoOf(shape), four = () => Array.from({ length: 3 }, () => new THREE.Vector4()), u = { uTex: { value: tex }, uRel: { value: relief }, uLong: { value: long ? 1 : 0 }, uPx: { value: new THREE.Vector2(...px) }, uUn: { value: 0 }, uQ: { value: four() }, uS: { value: four() }, uT0: { value: null }, uT1: { value: null }, uT2: { value: null }, uInk: { value: col3('#4A3324') }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLine: { value: 0.9 }, uLineF: { value: new THREE.Vector3(2.3, 0, 1.9) } };
  const U = { ...shared, ...u }, P = passes(HEAP), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const main = mat(VERT(HEAP, 'attribute vec2 aUv; varying vec2 vU;', 'vU = aUv;'), `${COMMON}${lightGLSL()}${PAINT}${TILT}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM; varying vec2 vU; uniform sampler2D uTex; uniform vec3 uTint; uniform float uRel, uLong; uniform vec2 uPx;
void main() {
  vec3 n0 = normalize(vN); vec4 b = texture(uPaint, vO.xz * 0.34) - 0.5, c = texture(uPaint, vO.zx * 1.3) - 0.5; vec2 w = b.gb * 0.010 + c.gb * 0.004; // les fils bougent un peu
  if (uRel > 0.0) w *= 0.3; vec4 tx = texture(uTex, vU + w); bool nap = vM.x > 0.5; if (nap && tx.a < vM.y) discard;
  vec3 alb = vC.a > 0.5 ? lin(tx.rgb) * uTint : lin(vC.rgb), n1 = n0;
  if (uLong > 0.5) alb *= nap ? 0.62 + 0.55 * vM.y : 0.42; // au fond des poils, il fait sombre
  if (uRel > 0.0 && vC.a > 0.5) n1 = tilt(n0, vP, vU, (vec2(texture(uTex, vU + w + vec2(uPx.x, 0.0)).a, texture(uTex, vU + w + vec2(0.0, uPx.y)).a) - tx.a) * uRel);
  Surf s; s.alb = alb * (1.0 + 0.26 * b.r + 0.22 * c.r + 0.16 * b.a); s.Ng = n0; s.N = normalize(n1 + vec3(b.g + c.g * 0.8, 0.0, b.b + c.b * 0.8) * 0.30); s.wrap = 0.22 + 0.12 * uLong; s.fuzz = 0.45 + 0.35 * uLong; s.gloss = 0.0; s.metal = 0.0; s.emi = vec3(0.0); s.thin = 0.0; s.thinC = vec3(0.0);
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}`);
  return { geo, mats: { main, line: mat(P.line.v, LINE_F('uInk'), { side: THREE.BackSide }), halo: halo(U, P), depth: mat(P.depth.v, P.depth.f) }, u };
}
