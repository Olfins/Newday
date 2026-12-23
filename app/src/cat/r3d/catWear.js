// Les vêtements du chat pour la carte graphique : la forme cousue par wear.js, et ses tissus, dessinés dans la matière.
// Chaque motif suit le corps (le tour du bras, de la jambe, du buste) : les mailles tournent avec la manche, les rayures
// font le tour. De loin, un motif trop fin se fond dans sa couleur au lieu de scintiller.
import * as THREE from 'three';
import { COMMON, lightGLSL, PAINT, passes, TILT } from './glsl.js';
import { glassMat } from './matter.js';

const CLOTH = `${TILT}
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float thin(float x, float w, float f) { return 1.0 - smoothstep(w, w + f, abs(x)); }         // un trait
float dash(float x, float p, float f) { return smoothstep(0.32, 0.32 + f / p, abs(fract(x / p) - 0.5)); } // des points de couture
void knit(vec2 q, float f, inout vec3 alb, inout vec2 h) { // des mailles en V, des colonnes serrées
  float a = 1.0 - smoothstep(0.24, 0.62, f / 3.5), c = fract(q.x / 4.18879) - 0.5, v = fract(q.y / 3.5 + abs(c) * 1.25), s = sqrt(max(4.0 * v * (1.0 - v), 0.0)), g = smoothstep(0.5, 0.38, abs(c)) * smoothstep(0.0, 0.09, abs(c));
  alb *= mix(0.86, (0.48 + 0.60 * s) * (0.66 + 0.36 * g), a); h += vec2(sign(c) * (0.5 - v) * 0.8 + (abs(c) > 0.40 ? sign(c) * 0.5 : 0.0), (0.5 - v) * 1.5) * a;
}
void ribs(float x, float p, float f, inout vec3 alb, inout vec2 h) { float a = 1.0 - smoothstep(0.30, 0.75, f / p), t = x / p * 6.2831853; alb *= mix(0.88, 0.74 + 0.28 * cos(t), a); h.x += 0.9 * sin(t) * a; }
// k : le tissu (PATS, geo.js) ; o, no : le point et son sens au repos ; z : la part du bras, de la jambe, l'ourlet (12 : loin), la queue.
void cloth(int k, vec3 o, vec3 no, vec4 z, vec3 c2, inout vec3 alb, inout vec2 h, inout vec2 q, inout float gl) {
  float f = max(length(fwidth(o)) * 0.7, 0.03), d = z.z * 12.0, s = o.x < 0.0 ? -1.0 : 1.0; bool arm = z.x > 0.5, leg = z.y > 0.5, tail = z.w > 0.5; vec3 a = vec3(o.x * s, o.yz), base = alb; float along = 0.0;
  if (k < 43) { // où l'on est : autour du membre (q.x), et le long (q.y)
    if (arm) { vec3 D = vec3(0.6667, -0.7428, 0.0593), e = a - vec3(14.5, 79.0, 0.0); along = dot(e, D); vec3 r = e - D * along; q = vec2(atan(dot(r, vec3(0.7438, 0.6684, 0.0)), r.z) * 8.0, 79.0 - along); }
    else if (leg) q = vec2(atan(a.x - 13.7, a.z) * 8.0, o.y);
    else if (tail) q = vec2(atan(o.x, o.y - 35.1 + 0.162 * o.z) * 8.0, -o.z);
    else q = vec2(atan(o.x, o.z) * 20.0, o.y);
  }
  float f2 = f * 1.2, front = step(0.0, o.z);
  if (k == 22 || k == 23) { // le pull
    if (d < 4.7) { ribs(q.x, 2.79253, f, alb, h); alb *= 0.94; } else {
      if (k == 23 && !arm) { float R = q.y / 3.5 + abs(fract(q.x / 4.18879) - 0.5) * 1.25, r = floor(R), e = min(fract(R), 1.0 - fract(R)); if (r == 20.0 || r == 21.0 || r == 18.0) alb = c2; }
      knit(q, f, alb, h); }
  } else if (k == 24) { float y = abs(fract(q.y / 7.0) - 0.5) * 7.0; alb = mix(alb, c2, 0.92 * (1.0 - smoothstep(1.5 - f, 1.5 + f, y))); }
  else if (k == 25) { // les carreaux du bûcheron
    vec2 g = abs(fract(q / 8.37758) - 0.5) * 8.37758, e = 1.0 - smoothstep(vec2(1.75 - f), vec2(1.75 + f), g), l = 1.0 - smoothstep(vec2(0.22), vec2(0.22 + f), abs(g - 3.3)); alb = mix(alb, c2, 0.52 * e.x); alb = mix(alb, c2, 0.52 * e.y); alb = mix(alb, vec3(0.86, 0.72, 0.50), 0.32 * max(l.x, l.y)); if (!arm && front > 0.5) alb *= 1.0 - 0.45 * thin(abs(o.x) - 2.6, 0.16, f);
  } else if (k == 26) { if (!arm && front > 0.5) alb *= 1.0 - 0.30 * thin(abs(o.x) - 2.6, 0.16, f); alb *= 1.0 - 0.18 * thin(d - 1.9, 0.1, f); }
  else if (k == 27 || k == 29) { // le jean : un sergé en biais, délavé là où ça frotte, des coutures claires
    float w = texture(uPaint, o.xy * 0.019 + 0.3).a - 0.5, a1 = 1.0 - smoothstep(0.14, 0.34, f / 1.3); alb *= 1.0 + 0.7 * w + (leg ? 0.32 * smoothstep(12.0, 0.0, abs(o.y - 25.0)) * smoothstep(-1.0, 6.0, a.z) : 0.18 * smoothstep(9.0, 0.0, abs(o.x)) * front); alb *= 1.0 + 0.10 * a1 * sin((q.x + q.y) * 4.8);
    float t = 0.0; vec3 sc = k == 27 ? base * 1.9 + 0.03 : c2; t = max(t, thin(d - 1.7, 0.13, f) * dash(q.x, 1.9, f));
    if (k == 27) { if (!arm) { t = max(t, thin(o.y - 70.5, 0.13, f) * dash(o.x, 1.9, f)); t = max(t, thin(o.y - 44.5, 0.13, f) * dash(o.x, 1.9, f)); if (front > 0.5 && o.y < 53.0) { t = max(t, thin(o.x - 2.4, 0.13, f) * dash(o.y, 1.9, f)); alb *= 1.0 - 0.6 * thin(o.x + 1.2, 0.2, f); } } }
    else {
      if (leg) t = max(t, max(thin(q.x - 12.2, 0.12, f), thin(q.x - 10.9, 0.12, f)) * dash(q.y, 1.9, f)); if (!leg || o.y > 34.0) { t = max(t, thin(d - 4.0, 0.13, f) * dash(q.x, 1.9, f)); if (front > 0.5) { t = max(t, thin(o.x - 2.5 - 2.2 * smoothstep(33.0, 30.0, o.y), 0.12, f) * dash(o.y, 1.9, f) * step(30.5, o.y) * step(o.y, 39.0)); t = max(t, thin(length(vec2(a.x - 19.5, o.y - 41.0)) - 7.6, 0.13, f) * step(o.y, 39.2)); } }
      if (front < 0.5) { vec2 p = vec2(abs(a.x - 11.0) - 4.6, abs(o.y - 32.5) - 4.2); float b = max(p.x, p.y + 0.18 * abs(a.x - 11.0) * step(o.y, 32.5)); t = max(t, thin(b, 0.13, f) * dash(o.x + o.y, 1.9, f)); alb *= 1.0 - 0.12 * step(b, 0.0); }
    }
    alb = mix(alb, sc, 0.85 * t);
  } else if (k == 28) { // la veste de costume : la fente, la poche et sa pochette
    if (!arm && front > 0.5) { if (o.y < 53.5) alb *= 1.0 - 0.7 * thin(o.x + 1.4, 0.2, f); vec2 p = vec2(o.x + 11.5, o.y - 68.2 - 0.12 * o.x); float sq = step(abs(p.x), 2.9) * step(0.0, p.y) * step(p.y, 3.4 - 1.5 * abs(p.x + 0.5 * sign(p.x)) * 0.8); alb = mix(alb, vec3(0.86, 0.84, 0.80), sq); alb *= 1.0 - 0.6 * thin(p.y + 0.3, 0.45, f) * step(abs(p.x), 3.8); vec2 e = vec2(a.x - 13.0, o.y - 46.5); alb *= 1.0 - 0.45 * thin(e.y, 0.35, f) * step(abs(e.x), 4.4); }
    if (o.z < 0.0 && !arm) alb *= 1.0 - 0.4 * thin(o.x, 0.14, f);
  } else if (k == 30) { ribs(q.x, 2.0944, f, alb, h); if (!leg && d < 3.8) alb *= 0.86; }
  else if (k == 31) { if (leg) alb *= 1.0 + 0.34 * thin(q.x, 0.16, f) - 0.16 * thin(q.x - 0.8, 0.5, f); if (o.y > 30.0) alb *= 1.0 - 0.35 * thin(d - 3.8, 0.16, f); if (front > 0.5) { alb *= 1.0 - 0.3 * thin(o.x, 0.14, f) * step(33.0, o.y); alb *= 1.0 - 0.4 * thin(a.x - 12.0 - 0.5 * (40.0 - o.y), 0.2, f) * step(31.0, o.y) * step(o.y, 39.0); } }
  else if (k == 32) { if (leg || o.y < 40.0) alb = mix(alb, vec3(0.88, 0.86, 0.80), thin(abs(q.x - (leg ? 12.56 : 31.4)) - 1.3, 0.4, f) * 0.9); if (o.y > 34.0 && d < 3.6) alb *= 0.82 + 0.12 * cos(q.x * 3.0); if (front > 0.5) alb = mix(alb, vec3(0.90, 0.87, 0.80), thin(abs(o.x) - 1.6 - 0.12 * (40.0 - o.y), 0.32, f) * step(32.5, o.y) * step(o.y, 40.5)); }
  else if (k == 33) { // la basket : la semelle et le bout blancs, deux traits sur le côté, des crans dessous
    float cap = smoothstep(-f, f, a.z - 11.6 - 0.035 * (a.x - 14.2) * (a.x - 14.2)) * step(o.y, 9.0), so = 1.0 - smoothstep(3.2 - f, 3.2 + f, o.y); alb = mix(alb, c2, cap); alb = mix(alb, c2, so); alb = mix(alb, base * 0.8, so * thin(o.y - 2.0, 0.28, f) * step(-0.5, no.y));
    if (so < 0.5 && cap < 0.5) alb = mix(alb, c2, max(thin(a.z + 1.0 - 0.7 * (o.y - 6.0), 0.55, f), thin(a.z - 2.0 - 0.7 * (o.y - 6.0), 0.55, f)) * step(0.35, abs(no.x)) * 0.95); if (no.y < -0.6) alb *= 0.72 + 0.28 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.1) - 0.5) * 2.0);
  } else if (k == 34) { float so = 1.0 - smoothstep(3.2 - f, 3.2 + f, o.y); alb = mix(alb, c2, so); gl *= 1.0 - 0.7 * so; alb *= 1.0 - 0.28 * thin(d - 2.6, 0.24, f); if (no.y < -0.6) alb *= 0.70 + 0.30 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.4) - 0.5) * 2.0); }
  else if (k == 35) { if (no.y < -0.55) alb *= 0.62; alb *= 1.0 - 0.45 * (thin(a.x - 10.9, 0.3, f) + thin(a.x - 17.3, 0.3, f)) * step(14.0, a.z) * step(o.y, 7.0); }
  else if (k == 36) { // le tabard du chevalier : une croix et un galon d'or
    float cr = max(step(abs(o.x), 2.1) * step(52.0, o.y) * step(o.y, 82.0), step(abs(o.y - 71.0), 2.1) * step(abs(o.x), 8.4)); alb = mix(alb, c2, max(cr * front, 1.0 - smoothstep(1.7 - f, 1.7 + f, d)));
  } else if (k == 37) { // l'abeille
    float st = tail ? 1.0 - smoothstep(2.6 - f, 2.6 + f, abs(fract(q.y / 11.0) - 0.5) * 11.0) : 1.0 - smoothstep(3.1 - f, 3.1 + f, abs(fract((o.y - 53.6 + 0.012 * o.x * o.x * front) / 13.0) - 0.5) * 13.0), l = max(smoothstep(0.5 - 0.06, 0.5 + 0.06, z.x), smoothstep(0.5 - 0.06, 0.5 + 0.06, z.y)); alb = mix(alb, c2, max(st, l));
  } else if (k == 38 || k == 39) { // un ventre clair (grenouille), et des écailles (dinosaure)
    float r = length(vec2(o.x / 15.5, (o.y - 59.0) / 25.0)), e = (1.0 - smoothstep(0.90, 1.0, r)) * smoothstep(1.0, 5.0, o.z) * (1.0 - z.x) * (1.0 - z.y); vec3 g = o * 0.085; float n = 0.0; { vec2 u = q / (k == 39 ? 9.0 : 12.0); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 i = floor(u), v = fract(u) - 0.5 + 0.3 * (vec2(h2(i), h2(i + 3.0)) - 0.5); n = 1.0 - smoothstep(0.20 + 0.12 * h2(i + 9.0), 0.26 + 0.12 * h2(i + 9.0), length(v)); }
    alb *= 1.0 - (k == 39 ? 0.22 : 0.14) * n * step(d, 40.0) * (o.z < 2.0 || arm || leg || tail ? 1.0 : 0.0); alb = mix(alb, c2, e); if (k == 39) alb *= 1.0 - 0.26 * e * thin(fract(o.y / 6.4) * 6.4 - 3.2, 0.22, f);
  } else if (k == 40) { // la licorne : des pois aux couleurs de l'arc-en-ciel
    vec2 u = q / 10.5; u.x += 0.5 * mod(floor(u.y), 2.0); vec2 i = floor(u), v = (fract(u) - 0.5) * 10.5; float r = h2(i + 2.0); vec3 c = r < 0.25 ? vec3(0.886, 0.479, 0.527) : r < 0.5 ? vec3(0.922, 0.716, 0.323) : r < 0.75 ? vec3(0.521, 0.768, 0.578) : vec3(0.485, 0.651, 0.871); alb = mix(alb, c, (1.0 - smoothstep(1.9 - f, 1.9 + f, length(v))) * 0.9);
  } else if (k == 41) { // l'armure : la cotte de mailles, les plaques aux avant-bras et aux jambes
    bool pl = arm ? along > 15.5 : leg ? o.y < 23.0 : false; if (!pl) { vec2 u = q / vec2(2.0944, 1.9); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 v = fract(u) - 0.5; float a1 = 1.0 - smoothstep(0.28, 0.65, f / 1.9), r = abs(length(v * vec2(1.0, 1.1)) - 0.36); alb *= mix(0.62, 0.36 + 0.72 * (1.0 - smoothstep(0.05, 0.22, r)), a1); gl = mix(gl, 0.62, a1); h += v * 1.2 * a1; } else { alb *= 1.12; float e = arm ? along - 15.5 : 23.0 - o.y; alb *= 1.0 - 0.55 * (1.0 - smoothstep(0.1, 0.1 + f, e)); alb *= 1.0 - 0.35 * thin(e - 2.4, 0.16, f); }
  } else if (k == 42) { // la combinaison d'astronaute : des soufflets aux coudes et aux genoux, un liseré
    float e = arm ? abs(along - 16.5) : leg ? abs(o.y - 21.0) : 99.0; float w = 1.0 - smoothstep(4.5, 6.0, e); h.y += w * 0.9 * sin(q.y * 2.6); alb *= 1.0 - w * 0.16 * (0.5 + 0.5 * cos(q.y * 2.6)); float r = arm ? abs(along - 25.5) : leg ? abs(o.y - 29.5) : 99.0; alb = mix(alb, vec3(0.392, 0.056, 0.042), 1.0 - smoothstep(0.7, 0.7 + f, r)); if (!arm && !leg && !tail) alb *= 1.0 - 0.25 * thin(o.x, 0.16, f) * front * step(o.y, 62.0);
  } else if (k == 43) ribs(q.x, 3.2, f, alb, h);
  else if (k == 44) knit(q, f, alb, h);
  else if (k == 45) { if (abs(fract(q.x / 13.0) - 0.5) < 0.10) alb = c2; knit(q.yx * vec2(1.0, 1.0), f, alb, h); }
  else if (k == 46) { float e = -q.x; if ((e > 2.6 && e < 5.2) || (e > 7.8 && e < 10.4)) alb = c2; knit(q.yx, f, alb, h); }
  else if (k == 47) { vec2 u = q / 7.6; u.x += 0.5 * mod(floor(u.y), 2.0); alb = mix(alb, c2, 1.0 - smoothstep(1.45 - f, 1.45 + f, length(fract(u) - 0.5) * 7.6)); }
  else if (k == 48) { alb = mix(alb, c2, thin(d - 2.3, 0.6, f)); float n = texture(uPaint, o.xy * 0.11 + o.z * 0.07).r - 0.5; alb *= 1.0 + 0.5 * n; }
  else if (k == 6) { float g = q.y / 0.05, v = fract(g), a1 = 1.0 - smoothstep(0.3, 0.8, f * 0.02 / 0.05), b = fract(q.x * 9.0 + 0.5 * floor(g)); alb *= mix(0.90, 0.72 + 0.36 * sqrt(max(4.0 * v * (1.0 - v), 0.0)) - 0.10 * step(0.86, b), a1); h.y = (0.5 - v) * 0.8 * a1; }
}
// Le relief, sauf là où le motif fait le tour et recommence.
vec3 relief(vec3 n, vec3 p, vec2 q, vec2 h) { vec2 w = fwidth(q); return max(w.x, w.y) > 6.0 ? n : tilt(n, p, q, h); }`;

// geo : clothes().geo ; U : les réglages du chat (ses os, la lumière) ; skinning : comment sa peau suit ses os (catMesh.js).
export function makeWear(geo, U, skinning) {
  const D = `attribute vec4 aC, aM; float lineK() { return aM.z > 0.25 && aM.z < 0.4 ? 0.0 : 1.0; }${skinning}`, P = passes(D), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const geoOf = (g) => { const b = new THREE.BufferGeometry(), put = (n, a, s, u) => b.setAttribute(n, new THREE.BufferAttribute(a, s, u)); put('position', g.pos, 3); put('normal', g.nor, 3); put('aC', g.col, 4, true); put('aM', g.mat, 4, true); put('aUv', g.uv, 2); put('aP', g.pat, 4, true); put('aZ', g.zone, 4, true); put('aI', g.skI, 4, true); put('aW', g.skW, 4, true); b.setIndex(new THREE.BufferAttribute(g.idx, 1)); return b; };
  const main = mat(`${COMMON}${D}
attribute vec2 aUv; attribute vec4 aP, aZ; varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM, vK, vZ; varying vec2 vU;
void main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vO = position; vNo = normal; vC = aC; vM = aM; vK = aP; vZ = aZ; vU = aUv; gl_Position = projectionMatrix * viewMatrix * w; }`, `${COMMON}${lightGLSL()}${PAINT}${CLOTH}
varying vec3 vP, vN, vO, vNo; varying vec4 vC, vM, vK, vZ; varying vec2 vU;
void main() {
  vec3 n0 = normalize(vN); vec4 b = brush(vO, vNo, 0.0125), c = brush(vO + 37.0, vNo, 0.034);
  float fz = vM.x, gl = vM.y; int k = int(vK.a * 255.0 + 0.5); vec2 h = vec2(0.0), q = vU; vec3 alb = lin(vC.rgb);
  if (k > 0) cloth(k, vO, normalize(vNo), vZ, lin(vK.rgb), alb, h, q, gl);
  alb *= 1.0 + (0.32 * b.r + 0.16 * c.r + 0.20 * b.a) * mix(0.7, 1.0, fz); alb *= mix(0.42, 1.0, smoothstep(0.0, 0.075, vZ.z)); // le bord de l'ourlet, comme un trait
  Surf s; s.alb = alb; s.Ng = n0; s.N = normalize(relief(n0, vP, q, h) + vec3(b.g, b.b, -b.g) * mix(0.14, 0.32, fz) + vec3(c.b, 0.0, c.g) * 0.10);
  s.wrap = 0.10 + 0.16 * fz; s.fuzz = fz; s.gloss = gl; s.metal = step(0.6, gl); s.emi = vec3(0.0); s.thin = 0.0; s.thinC = vec3(0.0);
  gl_FragColor = toScreen(lit(vP, s), 1.0);
}`);
  const line = mat(P.line.v, `${COMMON}${lightGLSL()}${PAINT}
varying vec3 vPw, vPo; void main() { vec3 e = 0.55 * (ambOf(vec3(0.0, 1.0, 0.0)) + ambOf(vec3(0.0, 0.0, 1.0))) + 0.25; gl_FragColor = toScreen(vec3(0.033, 0.0143, 0.0137) * e, 1.0); }`, { side: THREE.BackSide });
  const parts = [{ geo: geoOf(geo), mats: { main, line, round: mat(P.round.v, P.round.f, { side: THREE.DoubleSide }), flat: mat(P.flat.v, P.flat.f, { side: THREE.DoubleSide }), depth: mat(P.depth.v, P.depth.f) } }];
  if (geo.glass) parts.push({ geo: geoOf(geo.glass), mats: { main: glassMat(U, D) }, order: 21 });
  return parts;
}
