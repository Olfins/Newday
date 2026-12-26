// Les tissus du chat, dessinés dans la matière (catWear.js). Chaque motif suit le corps (le tour du bras, de la jambe, du
// buste) : les mailles tournent avec la manche, les rayures font le tour. De loin, un motif trop fin se fond dans sa couleur
// au lieu de scintiller.
// La carte graphique met du temps à préparer un programme, d'autant plus qu'il sait dessiner de choses : les tissus sont
// donc rangés par familles, une par programme, et un chat ne prépare que celles qu'il porte.
// Module pur, testé dans scripts/r3dFabrics.test.mjs.
import { TILT } from './glsl.js';

// Les familles : ce qui se porte ensemble. Un tissu courant (le cuir d'un soulier, le satin) est dans plusieurs.
export const FAMILIES = [
  [], // l'uni
  [22, 23, 24, 26, 27, 29, 34, 43], // tous les jours : les pulls, la chemise, le jean, les bottes
  [25, 30, 31, 33, 35, 43, 44, 45, 46], // les pantalons, les baskets, les bonnets et les écharpes
  [28, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 47, 48], // la veste de costume, les pois, et les déguisements
  // les collections Boss
  [3, 5, 6, 34, 54, 55, 65, 66, 68], // la Riviera, et tout ce qui est en paille ou en osier
  [34, 49, 50, 51, 57, 60, 62, 64, 67], // la ville et le soir, et les tenues du Mini-boss
  [34, 52, 53, 56, 57, 59, 60, 61, 65, 66], // la campagne
  [34, 35, 57, 58, 63], // le palace, les années folles
  // la collection Skater
  [89, 90, 91, 92, 95], // le t-shirt XXL, les deux denims (le même dessin), les chaussures de skate
  [90, 94, 98, 100], // le mini t-shirt, le parachute, les plateformes et leurs chaussettes
  [93, 96, 97, 99], // la chemise de bowling et son débardeur, le sweat, le pantalon de travail
];
const UNI = [0, 20, 21]; // sans dessin : n'importe quel programme convient

// Ranger les triangles d'une forme cousue par famille, avec le moins de programmes possible. idx : ses triangles ; pat : la
// seconde couleur et le tissu de chaque point (geo.js). Rend { idx, groups: [{ start, count, f }] } ; f : la famille.
const flat = (k) => (k > 68 && k < 89 ? k - 20 : k); // (le même tissu, posé à plat : geo.js, PATS)
export function splitFabrics(idx, pat) {
  const n = idx.length, of = (i) => flat(pat[idx[i] * 4 + 3]), left = new Set(), pick = [], home = new Uint8Array(256); let was = -1;
  for (let i = 0; i < n; i += 3) { const k = of(i); if (k !== was) left.add(was = k); } for (const k of UNI) left.delete(k);
  while (left.size) {
    let best = 0, most = 0; FAMILIES.forEach((ids, f) => { const c = ids.filter((k) => left.has(k)).length; if (c > most || (c === most && c && ids.length < FAMILIES[best].length)) { most = c; best = f; } });
    if (!most) break; for (const k of FAMILIES[best]) if (left.delete(k)) home[k] = pick.length; pick.push(best);
  }
  if (pick.length < 2) return { idx, groups: [{ start: 0, count: n, f: pick[0] || 0 }] }; // (l'uni va avec la première famille)
  const out = new idx.constructor(n), groups = []; let at = 0;
  pick.forEach((f, g) => { const start = at; for (let i = 0; i < n; i += 3) if (home[of(i)] === g) { out[at++] = idx[i]; out[at++] = idx[i + 1]; out[at++] = idx[i + 2]; } groups.push({ start, count: at - start, f }); });
  return { idx: out, groups };
}

const TOOLS = `${TILT}
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float thin(float x, float w, float f) { return 1.0 - smoothstep(w, w + f, abs(x)); }         // un trait
float dash(float x, float p, float f) { return smoothstep(0.32, 0.32 + f / p, abs(fract(x / p) - 0.5)); } // des points de couture
void knit(vec2 q, float f, inout vec3 alb, inout vec2 h) { // des mailles en V, des colonnes serrées
  float a = 1.0 - smoothstep(0.24, 0.62, f / 3.5), c = fract(q.x / 4.18879) - 0.5, v = fract(q.y / 3.5 + abs(c) * 1.25), s = sqrt(max(4.0 * v * (1.0 - v), 0.0)), g = smoothstep(0.5, 0.38, abs(c)) * smoothstep(0.0, 0.09, abs(c));
  alb *= mix(0.86, (0.48 + 0.60 * s) * (0.66 + 0.36 * g), a); h += vec2(sign(c) * (0.5 - v) * 0.8 + (abs(c) > 0.40 ? sign(c) * 0.5 : 0.0), (0.5 - v) * 1.5) * a;
}
void ribs(float x, float p, float f, inout vec3 alb, inout vec2 h) { float a = 1.0 - smoothstep(0.30, 0.75, f / p), t = x / p * 6.2831853; alb *= mix(0.88, 0.74 + 0.28 * cos(t), a); h.x += 0.9 * sin(t) * a; }
// Le pantalon repassé : le pli devant, la ceinture, la braguette, les poches.
void press(vec2 q, vec3 o, vec3 a, float d, bool leg, float front, float f, float k, inout vec3 alb) {
  if (leg) alb *= 1.0 + (0.34 * thin(q.x, 0.16, f) - 0.16 * thin(q.x - 0.8, 0.5, f)) * k; if (o.y > 30.0) alb *= 1.0 - 0.35 * thin(d - 3.8, 0.16, f);
  if (front > 0.5) { alb *= 1.0 - 0.3 * thin(o.x, 0.14, f) * step(33.0, o.y); alb *= 1.0 - 0.4 * thin(a.x - 12.0 - 0.5 * (40.0 - o.y), 0.2, f) * step(31.0, o.y) * step(o.y, 39.0); }
}
float sq(float x, float w) { return clamp(0.5 + (abs(fract(x - 0.25) - 0.5) - 0.25) / max(w, 0.02), 0.0, 1.0); } // un créneau adouci : 1 sur la première moitié, 0 sur l'autre
// Une petite patte de chat brodée, au centre de p ; e : sa taille.
float paw(vec2 p, float e, float f) { p /= e; float r = length(p * vec2(0.86, 1.05) + vec2(0.0, 0.36)) - 0.42; for (int i = 0; i < 4; i++) { float a = (float(i) - 1.5) * 0.52; r = min(r, length((p - vec2(sin(a) * 0.80, cos(a) * 0.80 - 0.18)) * vec2(1.25, 0.95)) - 0.20); } return 1.0 - smoothstep(-f / e, f / e, r); }`;
// Pour nos propres dessins (à partir de 89), et seulement eux : à quelle distance d'un trait, de a à b ; peindre l'intérieur d'une forme (d < 0).
const PEN = `
float seg(vec2 p, vec2 a, vec2 b) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0)); }
void dab(inout vec3 alb, vec3 c, float d, float w) { alb = mix(alb, c, 1.0 - smoothstep(-w, w, d)); }`;
// Les dessins : [les tissus (PATS, geo.js), leur GLSL]. f : la finesse d'un point ; q : où l'on est (autour, le long) ; d : la distance à
// l'ourlet ; a : le point, côté droit ; alb, c2 : les deux couleurs ; h : le relief ; gl : le brillant.
// À partir de 49, les collections Boss : leurs dessins tombent juste autour du buste (125,66) et des membres (50,265).
const WEAVES = [
  [[3], `// le vichy du panier
    vec2 g = step(0.5, fract(q / 2.6)); alb = mix(c2, alb, 0.5 * (g.x + g.y));`],
  [[5], `// l'osier tressé
    vec2 u = q / vec2(3.0, 1.5); float w = mod(floor(u.x) + floor(u.y), 2.0), v = fract(u.y), a1 = 1.0 - smoothstep(0.35, 0.9, f / 1.5), x = fract(u.x) - 0.5; alb *= mix(0.84, (w > 0.5 ? 0.62 : 1.0) * (0.55 + 0.55 * sqrt(max(4.0 * v * (1.0 - v), 0.0))) * (1.0 - 0.7 * x * x), a1); h += vec2((w > 0.5 ? -1.0 : 1.0) * x * 0.9, (0.5 - v) * 1.4) * a1;`],
  [[6], `float g = q.y / 0.05, v = fract(g), a1 = 1.0 - smoothstep(0.3, 0.8, f * 0.02 / 0.05), b = fract(q.x * 9.0 + 0.5 * floor(g)); alb *= mix(0.90, 0.72 + 0.36 * sqrt(max(4.0 * v * (1.0 - v), 0.0)) - 0.10 * step(0.86, b), a1); h.y = (0.5 - v) * 0.8 * a1;`],
  [[22, 23], `// le pull
    if (d < 4.7) { ribs(q.x, 2.79253, f, alb, h); alb *= 0.94; } else {
      if (k == 23 && !arm) { float R = q.y / 3.5 + abs(fract(q.x / 4.18879) - 0.5) * 1.25, r = floor(R), e = min(fract(R), 1.0 - fract(R)); if (r == 20.0 || r == 21.0 || r == 18.0) alb = c2; }
      knit(q, f, alb, h); }`],
  [[24], `float y = abs(fract(q.y / 7.0) - 0.5) * 7.0; alb = mix(alb, c2, 0.92 * (1.0 - smoothstep(1.5 - f, 1.5 + f, y)));`],
  [[25], `// les carreaux du bûcheron
    vec2 g = abs(fract(q / 8.37758) - 0.5) * 8.37758, e = 1.0 - smoothstep(vec2(1.75 - f), vec2(1.75 + f), g), l = 1.0 - smoothstep(vec2(0.22), vec2(0.22 + f), abs(g - 3.3)); alb = mix(alb, c2, 0.52 * e.x); alb = mix(alb, c2, 0.52 * e.y); alb = mix(alb, vec3(0.86, 0.72, 0.50), 0.32 * max(l.x, l.y)); if (!arm && front > 0.5) alb *= 1.0 - 0.45 * thin(abs(o.x) - 2.6, 0.16, f);`],
  [[26], `if (!arm && front > 0.5) alb *= 1.0 - 0.30 * thin(abs(o.x) - 2.6, 0.16, f); alb *= 1.0 - 0.18 * thin(d - 1.9, 0.1, f);`],
  [[27, 29], `// le jean : un sergé en biais, délavé là où ça frotte, des coutures claires
    float w = texture(uPaint, o.xy * 0.019 + 0.3).a - 0.5, a1 = 1.0 - smoothstep(0.14, 0.34, f / 1.3); alb *= 1.0 + 0.7 * w + (leg ? 0.32 * smoothstep(12.0, 0.0, abs(o.y - 25.0)) * smoothstep(-1.0, 6.0, a.z) : 0.18 * smoothstep(9.0, 0.0, abs(o.x)) * front); alb *= 1.0 + 0.10 * a1 * sin((q.x + q.y) * 4.8);
    float t = 0.0; vec3 sc = k == 27 ? base * 1.9 + 0.03 : c2; t = max(t, thin(d - 1.7, 0.13, f) * dash(q.x, 1.9, f));
    if (k == 27) { if (!arm) { t = max(t, thin(o.y - 70.5, 0.13, f) * dash(o.x, 1.9, f)); t = max(t, thin(o.y - 44.5, 0.13, f) * dash(o.x, 1.9, f)); if (front > 0.5 && o.y < 53.0) { t = max(t, thin(o.x - 2.4, 0.13, f) * dash(o.y, 1.9, f)); alb *= 1.0 - 0.6 * thin(o.x + 1.2, 0.2, f); } } }
    else {
      if (leg) t = max(t, max(thin(q.x - 12.2, 0.12, f), thin(q.x - 10.9, 0.12, f)) * dash(q.y, 1.9, f)); if (!leg || o.y > 34.0) { t = max(t, thin(d - 4.0, 0.13, f) * dash(q.x, 1.9, f)); if (front > 0.5) { t = max(t, thin(o.x - 2.5 - 2.2 * smoothstep(33.0, 30.0, o.y), 0.12, f) * dash(o.y, 1.9, f) * step(30.5, o.y) * step(o.y, 39.0)); t = max(t, thin(length(vec2(a.x - 19.5, o.y - 41.0)) - 7.6, 0.13, f) * step(o.y, 39.2)); } }
      if (front < 0.5) { vec2 p = vec2(abs(a.x - 11.0) - 4.6, abs(o.y - 32.5) - 4.2); float b = max(p.x, p.y + 0.18 * abs(a.x - 11.0) * step(o.y, 32.5)); t = max(t, thin(b, 0.13, f) * dash(o.x + o.y, 1.9, f)); alb *= 1.0 - 0.12 * step(b, 0.0); }
    }
    alb = mix(alb, sc, 0.85 * t);`],
  [[28], `// la veste de costume : la fente, la poche et sa pochette
    if (!arm && front > 0.5) { if (o.y < 53.5) alb *= 1.0 - 0.7 * thin(o.x + 1.4, 0.2, f); vec2 p = vec2(o.x + 11.5, o.y - 68.2 - 0.12 * o.x); float sq = step(abs(p.x), 2.9) * step(0.0, p.y) * step(p.y, 3.4 - 1.5 * abs(p.x + 0.5 * sign(p.x)) * 0.8); alb = mix(alb, vec3(0.86, 0.84, 0.80), sq); alb *= 1.0 - 0.6 * thin(p.y + 0.3, 0.45, f) * step(abs(p.x), 3.8); vec2 e = vec2(a.x - 13.0, o.y - 46.5); alb *= 1.0 - 0.45 * thin(e.y, 0.35, f) * step(abs(e.x), 4.4); }
    if (o.z < 0.0 && !arm) alb *= 1.0 - 0.4 * thin(o.x, 0.14, f);`],
  [[30], `ribs(q.x, 2.0944, f, alb, h); if (!leg && d < 3.8) alb *= 0.86;`],
  [[31], `press(q, o, a, d, leg, front, f, 1.0, alb);`],
  [[32], `if (leg || o.y < 40.0) alb = mix(alb, vec3(0.88, 0.86, 0.80), thin(abs(q.x - (leg ? 12.56 : 31.4)) - 1.3, 0.4, f) * 0.9); if (o.y > 34.0 && d < 3.6) alb *= 0.82 + 0.12 * cos(q.x * 3.0); if (front > 0.5) alb = mix(alb, vec3(0.90, 0.87, 0.80), thin(abs(o.x) - 1.6 - 0.12 * (40.0 - o.y), 0.32, f) * step(32.5, o.y) * step(o.y, 40.5));`],
  [[33], `// la basket : la semelle et le bout blancs, deux traits sur le côté, des crans dessous
    float cap = smoothstep(-f, f, a.z - 11.6 - 0.035 * (a.x - 14.2) * (a.x - 14.2)) * step(o.y, 9.0), so = 1.0 - smoothstep(3.2 - f, 3.2 + f, o.y); alb = mix(alb, c2, cap); alb = mix(alb, c2, so); alb = mix(alb, base * 0.8, so * thin(o.y - 2.0, 0.28, f) * step(-0.5, no.y));
    if (so < 0.5 && cap < 0.5) alb = mix(alb, c2, max(thin(a.z + 1.0 - 0.7 * (o.y - 6.0), 0.55, f), thin(a.z - 2.0 - 0.7 * (o.y - 6.0), 0.55, f)) * step(0.35, abs(no.x)) * 0.95); if (no.y < -0.6) alb *= 0.72 + 0.28 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.1) - 0.5) * 2.0);`],
  [[34], `float so = 1.0 - smoothstep(3.2 - f, 3.2 + f, o.y); alb = mix(alb, c2, so); gl *= 1.0 - 0.7 * so; alb *= 1.0 - 0.28 * thin(d - 2.6, 0.24, f); if (no.y < -0.6) alb *= 0.70 + 0.30 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.4) - 0.5) * 2.0);`],
  [[35], `if (no.y < -0.55) alb *= 0.62; alb *= 1.0 - 0.45 * (thin(a.x - 10.9, 0.3, f) + thin(a.x - 17.3, 0.3, f)) * step(14.0, a.z) * step(o.y, 7.0);`],
  [[36], `// le tabard du chevalier : une croix et un galon d'or
    float cr = max(step(abs(o.x), 2.1) * step(52.0, o.y) * step(o.y, 82.0), step(abs(o.y - 71.0), 2.1) * step(abs(o.x), 8.4)); alb = mix(alb, c2, max(cr * front, 1.0 - smoothstep(1.7 - f, 1.7 + f, d)));`],
  [[37], `// l'abeille
    float st = tail ? 1.0 - smoothstep(2.6 - f, 2.6 + f, abs(fract(q.y / 11.0) - 0.5) * 11.0) : 1.0 - smoothstep(3.1 - f, 3.1 + f, abs(fract((o.y - 53.6 + 0.012 * o.x * o.x * front) / 13.0) - 0.5) * 13.0), l = max(smoothstep(0.5 - 0.06, 0.5 + 0.06, z.x), smoothstep(0.5 - 0.06, 0.5 + 0.06, z.y)); alb = mix(alb, c2, max(st, l));`],
  [[38, 39], `// un ventre clair (grenouille), et des écailles (dinosaure)
    float r = length(vec2(o.x / 15.5, (o.y - 59.0) / 25.0)), e = (1.0 - smoothstep(0.90, 1.0, r)) * smoothstep(1.0, 5.0, o.z) * (1.0 - z.x) * (1.0 - z.y); vec3 g = o * 0.085; float n = 0.0; { vec2 u = q / (k == 39 ? 9.0 : 12.0); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 i = floor(u), v = fract(u) - 0.5 + 0.3 * (vec2(h2(i), h2(i + 3.0)) - 0.5); n = 1.0 - smoothstep(0.20 + 0.12 * h2(i + 9.0), 0.26 + 0.12 * h2(i + 9.0), length(v)); }
    alb *= 1.0 - (k == 39 ? 0.22 : 0.14) * n * step(d, 40.0) * (o.z < 2.0 || arm || leg || tail ? 1.0 : 0.0); alb = mix(alb, c2, e); if (k == 39) alb *= 1.0 - 0.26 * e * thin(fract(o.y / 6.4) * 6.4 - 3.2, 0.22, f);`],
  [[40], `// la licorne : des pois aux couleurs de l'arc-en-ciel
    vec2 u = q / 10.5; u.x += 0.5 * mod(floor(u.y), 2.0); vec2 i = floor(u), v = (fract(u) - 0.5) * 10.5; float r = h2(i + 2.0); vec3 c = r < 0.25 ? vec3(0.886, 0.479, 0.527) : r < 0.5 ? vec3(0.922, 0.716, 0.323) : r < 0.75 ? vec3(0.521, 0.768, 0.578) : vec3(0.485, 0.651, 0.871); alb = mix(alb, c, (1.0 - smoothstep(1.9 - f, 1.9 + f, length(v))) * 0.9);`],
  [[41], `// l'armure : la cotte de mailles, les plaques aux avant-bras et aux jambes
    bool pl = arm ? along > 15.5 : leg ? o.y < 23.0 : false; if (!pl) { vec2 u = q / vec2(2.0944, 1.9); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 v = fract(u) - 0.5; float a1 = 1.0 - smoothstep(0.28, 0.65, f / 1.9), r = abs(length(v * vec2(1.0, 1.1)) - 0.36); alb *= mix(0.62, 0.36 + 0.72 * (1.0 - smoothstep(0.05, 0.22, r)), a1); gl = mix(gl, 0.62, a1); h += v * 1.2 * a1; } else { alb *= 1.12; float e = arm ? along - 15.5 : 23.0 - o.y; alb *= 1.0 - 0.55 * (1.0 - smoothstep(0.1, 0.1 + f, e)); alb *= 1.0 - 0.35 * thin(e - 2.4, 0.16, f); }`],
  [[42], `// la combinaison d'astronaute : des soufflets aux coudes et aux genoux, un liseré
    float e = arm ? abs(along - 16.5) : leg ? abs(o.y - 21.0) : 99.0; float w = 1.0 - smoothstep(4.5, 6.0, e); h.y += w * 0.9 * sin(q.y * 2.6); alb *= 1.0 - w * 0.16 * (0.5 + 0.5 * cos(q.y * 2.6)); float r = arm ? abs(along - 25.5) : leg ? abs(o.y - 29.5) : 99.0; alb = mix(alb, vec3(0.392, 0.056, 0.042), 1.0 - smoothstep(0.7, 0.7 + f, r)); if (!arm && !leg && !tail) alb *= 1.0 - 0.25 * thin(o.x, 0.16, f) * front * step(o.y, 62.0);`],
  [[43], `ribs(q.x, 3.2, f, alb, h);`],
  [[44], `knit(q, f, alb, h);`],
  [[45], `if (abs(fract(q.x / 13.0) - 0.5) < 0.10) alb = c2; knit(q.yx * vec2(1.0, 1.0), f, alb, h);`],
  [[46], `float e = -q.x; if ((e > 2.6 && e < 5.2) || (e > 7.8 && e < 10.4)) alb = c2; knit(q.yx, f, alb, h);`],
  [[47], `vec2 u = q / 7.6; u.x += 0.5 * mod(floor(u.y), 2.0); alb = mix(alb, c2, 1.0 - smoothstep(1.45 - f, 1.45 + f, length(fract(u) - 0.5) * 7.6));`],
  [[48], `alb = mix(alb, c2, thin(d - 2.3, 0.6, f)); float n = texture(uPaint, o.xy * 0.11 + o.z * 0.07).r - 0.5; alb *= 1.0 + 0.5 * n;`],
  [[49], `// des rayures tirées à la craie
    alb = mix(alb, c2, (1.0 - smoothstep(0.02, 0.20 + f, abs(fract(q.x / P) - 0.5) * P)) * (0.46 + 0.9 * n1)); if (leg) alb *= 1.0 + 0.30 * thin(q.x, 0.16, f) - 0.16 * thin(q.x - 0.8, 0.5, f);`],
  [[50], `// œil-de-perdrix
    vec2 u = q / 1.39626; u.x += 0.5 * mod(floor(u.y), 2.0); float a1 = 1.0 - smoothstep(0.30, 0.75, f / 1.4); alb = mix(alb, c2, mix(0.07, 0.34 * (1.0 - smoothstep(0.16, 0.30, length(fract(u) - 0.5))), a1));`],
  [[51, 64], `// le velours : des reflets où le poil est couché (la lumière rasante : dans la matière) ; 64 : semé de petites pattes
    alb *= 1.0 + 0.9 * n1 + 0.5 * (texture(uPaint, q * 0.05).r - 0.5);
    if (k == 64) { vec2 u = q / vec2(8.37758, 7.6); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 p = (fract(u) - 0.5) * vec2(8.37758, 7.6); float s = (h2(floor(u) + 3.0) - 0.5) * 0.9; p = vec2(p.x * cos(s) - p.y * sin(s), p.x * sin(s) + p.y * cos(s)); alb = mix(alb, c2, 0.72 * paw(p, 1.5, f * 0.8)); }`],
  [[52], `// les chevrons du tweed, et ses brins de couleur
    float v = abs(fract(q.x / P) - 0.5) * P, y = (q.y + v * 1.15) / 1.25, a1 = 1.0 - smoothstep(0.30, 0.80, f / 1.25); alb = mix(alb, c2, mix(0.30, 0.62 * sq(y, f / 1.25 * 1.6), a1)); alb *= 1.0 - 0.22 * a1 * (1.0 - smoothstep(0.0, 0.16, min(v, 0.5 * P - v)));
    vec2 i = floor(q / vec2(0.8, 0.55)); float r = h2(i); if (r > 0.965) alb = mix(alb, r > 0.985 ? vec3(0.50, 0.17, 0.05) : vec3(0.62, 0.42, 0.12), 0.65 * a1); alb *= 1.0 + 0.5 * n1;`],
  [[53], `// le pied-de-poule
    vec2 u = q / (0.5 * P); float w = f / P * 2.6, a1 = 1.0 - smoothstep(0.5, 1.1, w); float T = sq(u.x + u.y, w * 1.4); alb = mix(alb, c2, mix(0.5, mix(sq(u.y * 0.5, w * 0.5), sq(u.x * 0.5, w * 0.5), T), a1));`],
  [[54], `// le lin, irrégulier
    float a1 = 1.0 - smoothstep(0.4, 1.0, f), x = texture(uPaint, q * vec2(0.011, 0.14)).r - 0.5, y = texture(uPaint, q * vec2(0.14, 0.011) + 0.4).g - 0.5; alb *= 1.0 + (0.42 * x + 0.42 * y) * mix(0.35, 1.0, a1); if (leg) press(q, o, a, d, leg, front, f, 0.6, alb);`],
  [[55], `// les gros pois d'une robe
    vec2 u = q / 8.976; u.x += 0.5 * mod(floor(u.y), 2.0); alb = mix(alb, c2, 1.0 - smoothstep(2.0 - f, 2.0 + f, length(fract(u) - 0.5) * 8.976));`],
  [[56], `// un tartan : des bandes croisées, un filet clair, un filet nuit
    vec2 g = abs(fract(q / 12.56637) - 0.5) * 12.56637, e = 1.0 - smoothstep(vec2(1.9 - f), vec2(1.9 + f), g), l = 1.0 - smoothstep(vec2(0.20), vec2(0.20 + f), abs(g - 4.2)), m = 1.0 - smoothstep(vec2(0.75 - f), vec2(0.75 + f), abs(g - 5.6)); float t = 0.85 + 0.15 * sin((q.x + q.y) * 6.0) * (1.0 - smoothstep(0.1, 0.4, f));
    alb = mix(alb, vec3(0.035, 0.045, 0.09), 0.5 * m.x * t); alb = mix(alb, vec3(0.035, 0.045, 0.09), 0.5 * m.y * t); alb = mix(alb, c2, 0.62 * e.x * t); alb = mix(alb, c2, 0.62 * e.y * t); alb = mix(alb, vec3(0.80, 0.68, 0.42), 0.62 * max(l.x, l.y));`],
  [[57], `// le satin
    gl = max(gl, 0.30); alb *= 1.0 + 0.55 * (texture(uPaint, q * vec2(0.045, 0.004)).a - 0.5);`],
  [[58], `// le matelassé : des losanges rebondis, un point doré à chaque croisée
    vec2 u = vec2(q.x + q.y * 0.86, q.x - q.y * 0.86) / 6.28319, v = fract(u) - 0.5, e = (0.5 - abs(v)) * 6.28319 * 0.76; float s = min(e.x, e.y); alb *= 0.55 + 0.45 * smoothstep(0.0, 1.5, s); vec2 r = vec2(v.x + v.y, v.x - v.y); h += r * 0.95 * smoothstep(0.0, 0.7, s); alb = mix(alb, c2, 1.0 - smoothstep(0.42 - f, 0.42 + f, length(e))); gl = max(gl, 0.34);`],
  [[59], `// des larmes de cachemire
    vec2 c = vec2(6.28319, 5.6), u = q / c; float w = mod(floor(u.y), 2.0), s = w > 0.5 ? -1.0 : 1.0; u.x += 0.5 * w; vec2 p = (fract(u) - 0.5) * c; p *= s; p.x += 0.16 * p.y * p.y - 0.1; float r = length(vec2(p.x, max(abs(p.y + 0.35) - 0.2, 0.0))) - 1.05 * (1.0 - smoothstep(0.1, 2.2, p.y)); r = p.y > 2.2 ? 9.0 : r;
    alb = mix(alb, c2, max(1.0 - smoothstep(0.16, 0.16 + f, abs(r)), 1.0 - smoothstep(0.34, 0.34 + f, length(p + vec2(0.0, 0.45)))) * 0.9); gl = max(gl, 0.2);`],
  [[60], `// les rayures d'une cravate
    float x = fract((q.x + q.y) / 4.0); alb = mix(alb, c2, 0.9 * (1.0 - smoothstep(0.075, 0.075 + f / 4.0, abs(x - 0.5)))); alb *= 1.0 - 0.18 * (1.0 - smoothstep(0.2, 0.2 + f / 4.0, abs(x - 0.5))); gl = max(gl, 0.24);`],
  [[61], `// les losanges d'une chaussette
    vec2 u = vec2(q.x / 6.28319, q.y / 7.0), v = abs(fract(u) - 0.5); alb = mix(alb, c2, 1.0 - smoothstep(0.5 - f * 0.12, 0.5 + f * 0.12, 2.0 * abs(v.x) + abs(v.y) * 1.0 + 0.0)); vec2 g = abs(fract(vec2(u.x + u.y, u.x - u.y) * 0.5 + 0.25) - 0.5) * 6.4; alb = mix(alb, vec3(0.80, 0.68, 0.42), 0.55 * (1.0 - smoothstep(0.04, 0.08 + f, min(g.x, g.y))));`],
  [[62], `// une bande de satin sur le côté
    press(q, o, a, d, leg, front, f, 0.7, alb); float e = abs(q.x - (leg ? 12.56637 : 31.41593)); if (!arm && (leg || o.y < 43.0)) { float b = 1.0 - smoothstep(1.35 - f, 1.35 + f, e); alb = mix(alb, c2, b); gl = mix(gl, 0.5, b); }`],
  [[63], `// brodé de perles : des rangs serrés, des éventails dorés
    vec2 u = q / vec2(1.0472, 0.98); u.x += 0.5 * mod(floor(u.y), 2.0); float a1 = 1.0 - smoothstep(0.35, 0.85, f), r = length(fract(u) - 0.5), t = h2(floor(u)); alb *= mix(0.92, 0.55 + 0.75 * (1.0 - smoothstep(0.22, 0.52, r)) + 0.25 * t, a1); vec2 s = q / vec2(12.56637, 8.6); s.x += 0.5 * mod(floor(s.y), 2.0); vec2 p = (fract(s) - vec2(0.5, 0.0)) * vec2(12.56637, 8.6); float R = length(p), g = 1.0 - smoothstep(0.42, 0.42 + f, min(min(abs(R - 7.6), abs(R - 5.2)), abs(R - 2.8))); alb = mix(alb, c2 * (0.7 + 0.6 * (1.0 - smoothstep(0.2, 0.5, r))), 0.85 * g); gl = max(gl, 0.42 + 0.16 * step(0.8, t) * a1);`],
  [[65, 66], `// un soulier bicolore, ou percé de petits trous : le bout en W, le talon
    float x = abs(a.x - 14.2), e = a.z - (10.2 + 2.8 * smoothstep(0.0, 2.8, x) - 11.5 * smoothstep(4.0, 9.0, x)), t = -4.2 - a.z - 0.25 * max(o.y - 6.0, 0.0), so = 1.0 - smoothstep(3.2 - f, 3.2 + f, o.y), c = max(e, t), u = x * 0.9 + a.z * 0.35 + o.y * 0.5;
    if (k == 65) alb = mix(alb, c2, smoothstep(-f, f, c)); alb *= 1.0 - 0.45 * thin(c, 0.20, f); float b = 1.0 - smoothstep(0.22, 0.22 + f, length(vec2(abs(c - 0.85), (fract(u / 1.05) - 0.5) * 1.05))); vec2 m = vec2(a.x - 14.2, (a.z - 14.9) * 1.25); for (int i = 0; i < 7; i++) { float w = float(i) * 0.8976; b = max(b, step(8.0, o.y + a.z * 0.2) * (1.0 - smoothstep(0.24, 0.24 + f, length(m - 1.35 * vec2(sin(w), cos(w)))))); } alb *= 1.0 - 0.72 * b * step(3.6, o.y); alb = mix(alb, vec3(0.055, 0.026, 0.016), so); gl *= 1.0 - 0.6 * so; if (no.y < -0.6) alb *= 0.7;`],
  [[67], `// l'écaille : brune et miel
    float n = texture(uPaint, q * 0.030 + 0.2).a, m = texture(uPaint, q * 0.017 + 0.7).a; alb = mix(alb, c2, smoothstep(0.42, 0.60, 0.6 * n + 0.4 * m)); gl = max(gl, 0.45);`],
  [[68], `press(q, o, a, d, leg, front, f, 1.5, alb); if (leg) alb *= 1.0 - 0.05 * smoothstep(-0.3, 0.3, q.x);`],
  [[89], `// notre chat tire la langue : la tête, un œil ouvert, un clin d'œil, des moustaches ; la langue ; puis, par-dessus elle, le sourire et le nez
    alb *= 1.0 + 0.45 * n1; alb *= 1.0 - 0.35 * thin(abs(d - 1.9) - 0.3, 0.09, f) * dash(q.x, 1.9, f);
    if (!arm && front > 0.5) { vec2 p = vec2(o.x, o.y - 63.0), m = vec2(abs(p.x), p.y), e = m - vec2(8.9, 12.8), l = m - vec2(2.35, -1.7); vec3 ink = alb; float w = f * 0.9, lip = length(l) - 2.35;
      dab(alb, c2, min(length(vec2(p.x * 0.8286, abs(p.y - 0.93) + 0.93)) - 8.7, max(max(dot(e, vec2(-0.667, 0.745)), dot(e, vec2(0.992, 0.129))), 0.93 - p.y)), w);
      dab(alb, ink, min(min(length(p - vec2(-4.4, 2.5)) - 1.95, seg(vec2(p.x, abs(p.y - 2.4)), vec2(2.9, 0.0), vec2(6.2, 2.3)) - 0.625), min(seg(m, vec2(7.3, 0.15), vec2(9.8, 0.65)), seg(m, vec2(7.3, -2.15), vec2(9.4, -2.45))) - 0.3), w); dab(alb, c2, length(p - vec2(-3.7, 3.2)) - 0.65, w);
      float y = p.y + 8.05, x = p.x - 0.8 * smoothstep(1.7, 8.05, -p.y), tongue = length(vec2(x, min(y, 0.0) * 1.087)) - 3.1 + 0.6 * smoothstep(0.0, 4.0, y), under = max(-lip, p.y + 1.7); dab(alb, ink, max(tongue - 0.65, under), w); dab(alb, vec3(0.775, 0.063, 0.028), max(tongue, under), w);
      dab(alb, vec3(0.397, 0.023, 0.012), seg(vec2(x, p.y), vec2(0.0, -3.2), vec2(0.0, -7.65)) - 0.3, w); dab(alb, vec3(0.947, 0.235, 0.138), seg(p, vec2(-0.95, -8.3), vec2(-0.3, -9.35)) - 0.27, w);
      vec2 s = vec2(0.8 * m.x - 0.6 * (p.y + 0.85), p.y - 0.4); float nose = min(length(max(s, 0.0)) + min(max(s.x, s.y), 0.0) - 0.3, max(m.x - 0.4, abs(p.y + 1.2) - 0.6)); dab(alb, ink, min(nose, min(max(abs(lip) - 0.475, l.y), seg(m, vec2(4.7, -1.7), vec2(4.98, -1.0)) - 0.475)), w); }`],
  [[90], `// des rayures égales, autour du bras
    alb = mix(alb, c2, sq(q.y / 5.4, f / 5.4)); alb *= 1.0 + 0.3 * n1;`],
  [[91, 95], `// le jean délavé (91), et le noir, lavé cent fois, à l'ourlet effiloché (95) : le sergé, l'usure des cuisses et des genoux, des coutures doubles, de grandes poches
    float a1 = 1.0 - smoothstep(0.14, 0.34, f / 1.3), low = leg || o.y < 38.0 ? 1.0 : 0.0; vec3 worn = alb * 0.35 + (k == 95 ? vec3(0.15, 0.15, 0.165) : vec3(0.42, 0.50, 0.58));
    alb *= 1.0 + 0.7 * n1 + 0.10 * a1 * sin((q.x + q.y) * 4.8); alb = mix(alb, worn, low * smoothstep(13.0, 1.0, abs(o.y - 26.0)) * smoothstep(3.0, 13.0, a.z) * (0.55 + 1.2 * n1));
    float t = k == 95 ? 0.0 : thin(abs(d - 1.9) - 0.35, 0.10, f) * dash(q.x, 1.9, f); if (leg) t = max(t, thin(abs(q.x - 12.2) - 0.45, 0.10, f) * dash(q.y, 1.9, f)); alb *= 1.0 - 0.35 * (leg ? thin(q.x - 13.0, 0.18, f) : 0.0);
    if (!leg || o.y > 34.0) { t = max(t, thin(d - 4.0, 0.12, f) * dash(q.x, 1.9, f)); if (front > 0.5) t = max(t, thin(o.x - 2.6 - 2.2 * smoothstep(33.0, 30.0, o.y), 0.12, f) * dash(o.y, 1.9, f) * step(30.5, o.y) * step(o.y, 39.0)); }
    if (front > 0.5) { vec3 m = k == 95 ? vec3(min(a.x - 21.0, 0.0), o.y - 36.8 - up, 7.6) : vec3(a.x - 20.5, o.y - 42.0, 6.6); t = max(t, thin(abs(length(m.xy) - m.z) - 0.35, 0.10, f) * step(m.y, k == 95 ? 0.0 : -3.0)); } else { vec2 p = vec2(abs(a.x - 12.0) - 6.0, abs(o.y - 31.0) - 5.2); float b = max(p.x, p.y + 0.2 * abs(a.x - 12.0) * step(o.y, 31.0)); t = max(t, thin(b, 0.13, f) * dash(o.x + o.y, 1.9, f)); alb *= 1.0 - 0.14 * step(b, 0.0); }
    alb = mix(alb, c2, 0.85 * t); if (k == 95 && o.y < 30.0) { float c = q.x * 3.6 + 0.5 * sin(d * 1.7 + q.x), l = 0.6 + 3.0 * h2(vec2(floor(c), 3.0)) * h2(vec2(floor(c), 5.0)); alb = mix(alb, c2, max(0.75 * smoothstep(0.9, 0.2, d), mix(0.4 * smoothstep(2.4, 0.2, d), 0.85 * smoothstep(0.0, 3.6 * f, 0.5 * (1.0 - d / l) - abs(fract(c) - 0.5)), 1.0 - smoothstep(0.10, 0.30, f)))); }`],
  [[92], `// la chaussure de skate : du daim, une semelle crème et gomme, un bout surpiqué
    float so = 1.0 - smoothstep(4.3 - f, 4.3 + f, o.y), x = abs(a.x - 14.2), cap = a.z - 13.0 - 0.02 * x * x, side = o.y - 7.2 - 0.32 * abs(a.z - 3.0); alb *= 1.0 + 0.55 * (texture(uPaint, q * 0.05).r - 0.5) + 0.4 * n1;
    alb *= 1.0 - 0.13 * step(side, 0.0) * step(cap, 0.0); alb *= 1.0 - 0.5 * max(thin(side, 0.16, f) * step(cap, 0.0), thin(cap, 0.16, f)); alb = mix(alb, vec3(1.0), 0.35 * max(thin(cap - 0.8, 0.10, f), thin(side + 0.8, 0.10, f) * step(cap, 0.0)) * dash(q.x + q.y, 1.6, f));
    alb = mix(alb, mix(c2, vec3(0.84, 0.77, 0.62), smoothstep(1.8 - f, 1.8 + f, o.y)), so); alb *= 1.0 - 0.45 * so * max(thin(o.y - 1.8, 0.16, f), thin(o.y - 3.7, 0.12, f)); if (no.y < -0.6) alb *= 0.72 + 0.28 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.1) - 0.5) * 2.0);`],
  [[93], `// le pantalon de travail : une grosse toile, des genoux doublés, des coutures triples, des points d'arrêt rouges
    float a1 = 1.0 - smoothstep(0.2, 0.5, f / 0.9), w = f * 0.9; alb *= 1.0 + 0.45 * n1 + 0.07 * a1 * sin(q.x * 7.0) * sin(o.y * 7.0); float t = thin(abs(d - 1.9) - 0.4, 0.11, f) * dash(q.x, 1.7, f) * step(o.y, 30.0), red = 9.0;
    if (leg || o.y < 34.0) { vec2 p = vec2(abs(q.x), o.y - 20.6); float b = max(p.x - 9.0, abs(p.y) - 8.2); alb *= 1.0 - 0.05 * step(b, 0.0) - 0.42 * thin(b, 0.17, f); t = max(t, thin(abs(b + 1.15) - 0.42, 0.11, f) * dash(q.x + o.y, 1.7, f)); red = seg(vec2(q.x, p.y), vec2(8.3, 7.0), vec2(8.3, 8.6)) - 0.34; }
    if (leg) { t = max(t, thin(abs(q.x - 12.4) - 0.7, 0.12, f) * dash(q.y, 1.7, f)); alb *= 1.0 - 0.32 * thin(q.x - 13.5, 0.18, f); }
    if (!leg || o.y > 34.0) { t = max(t, thin(d - 4.0, 0.12, f) * dash(q.x, 1.7, f)); if (front > 0.5) { t = max(t, thin(o.x - 2.6 - 2.2 * smoothstep(33.0, 30.0, o.y), 0.12, f) * dash(o.y, 1.7, f) * step(30.5, o.y) * step(o.y, 39.0)); alb *= 1.0 - 0.3 * thin(o.x, 0.14, f) * step(31.0, o.y); } }
    if (front > 0.5) { float b = a.x - 11.6 - 0.62 * (39.0 - o.y), i = step(30.0, o.y) * step(o.y, 39.2); alb *= 1.0 - 0.45 * thin(b, 0.17, f) * i; t = max(t, thin(abs(b + 1.0) - 0.4, 0.11, f) * dash(o.y, 1.7, f) * i); red = min(red, seg(vec2(a.x, o.y), vec2(10.7, 38.4), vec2(12.3, 38.4)) - 0.34); }
    else { vec2 p = vec2(abs(a.x - 12.0) - 5.8, abs(o.y - 31.4) - 5.0); float b = max(p.x, p.y); t = max(t, thin(abs(b + 0.7) - 0.4, 0.11, f) * dash(o.x + o.y, 1.7, f)); alb *= 1.0 - 0.40 * thin(b, 0.16, f); red = min(red, seg(vec2(abs(a.x - 12.0), o.y), vec2(5.2, 35.2), vec2(5.2, 36.4)) - 0.34); }
    alb = mix(alb, c2, 0.8 * t); dab(alb, vec3(0.775, 0.063, 0.028), red, w);`],
  [[94], `// la toile de parachute : une trame fine qui brille un peu, des fronces à la taille et aux chevilles, une grande poche sur le côté
    vec2 g = abs(fract(q / 1.6) - 0.5); float a1 = 1.0 - smoothstep(0.1, 0.3, f / 1.6), hem = smoothstep(5.4, 1.4, d), t = q.x * 3.1 + 1.6 * sin(q.x * 0.83); alb *= 1.0 + 0.5 * n1 - 0.085 * a1 * max(smoothstep(0.42, 0.46, g.x), smoothstep(0.42, 0.46, g.y));
    alb *= 1.0 - 0.26 * hem * (0.5 - 0.5 * cos(t)); h.x += 0.9 * hem * sin(t); float u = 0.50 * o.y + 0.17 * q.x + 1.3 * sin(0.16 * q.x - 0.11 * o.y), v = 0.36 * o.y - 0.24 * q.x + 1.1 * sin(0.21 * o.y); h += (1.0 - hem) * (0.8 + 3.0 * n1) * (vec2(0.35, 0.9) * cos(u) * (0.4 + 0.6 * sin(u)) + vec2(-0.6, 0.6) * cos(v) * (0.4 + 0.6 * sin(v))); alb *= 1.0 - 0.34 * thin(d - 3.0, 0.15, f);
    if (leg || o.y < 34.0) { vec2 p = vec2(q.x - 12.6, o.y - 27.0); float b = max(abs(p.x) - 6.2, abs(p.y) - 5.6), v = abs(p.y - 1.9 + 0.22 * abs(p.x)); alb *= 1.0 - 0.38 * thin(b, 0.17, f) - 0.38 * step(b, 0.0) * thin(v, 0.17, f); alb *= 1.0 + 0.07 * step(b, 0.0) * step(1.9 - 0.22 * abs(p.x), p.y); }
    if (leg) alb *= 1.0 - 0.28 * thin(q.x + 12.5, 0.15, f); gl = max(gl, 0.26);`],
  [[96], `// la chemise de bowling : un liseré le long des bords ; dans le dos, un chat roulé en boule dort devant des quilles toutes debout ; devant, une poche
    float w = f * 0.9; alb *= 1.0 + 0.35 * n1; dab(alb, c2, abs(d - 1.6) - 0.42, w); vec3 ink = vec3(0.026, 0.018, 0.022);
    if (!arm && front < 0.5) { vec2 p = vec2(o.x, o.y - 61.4 - up) * 1.1; w *= 1.1; alb *= 1.0 - 0.3 * thin(o.y - 79.4 - up + 0.02 * o.x * o.x, 0.17, f) * smoothstep(21.0, 16.0, a.x);
      for (int i = 0; i < 3; i++) { float s = float(i) - 1.0; vec2 b = p - vec2(s * 8.6, 8.6 - 1.6 * abs(s)); b = mat2(1.0, 0.05 * s, -0.05 * s, 1.0) * b; float r = min((length(b / vec2(3.1, 5.0) + vec2(0.0, 0.62)) - 1.0) * 3.1, min(max(abs(b.x) - 1.35 - 0.05 * (b.y - 3.0) * (b.y - 3.0), abs(b.y - 2.6) - 2.6), length(b - vec2(0.0, 5.7)) - 1.95)); dab(alb, ink, r - 0.6, w); dab(alb, c2, r, w); dab(alb, vec3(0.775, 0.063, 0.028), max(abs(abs(b.y - 2.7) - 0.62) - 0.3, r), w); }
      vec2 c = p - vec2(0.0, -5.2), m = vec2(abs(c.x), c.y), e = m - vec2(5.0, 7.6); float ball = min(length(c * vec2(0.94, 1.0)) - 8.8, max(max(dot(e, vec2(-0.72, 0.69)), dot(e, vec2(0.97, 0.24))) - 2.2, 1.0 - c.y)); dab(alb, c2, ball - 0.75, w); dab(alb, ink, ball, w);
      dab(alb, c2, min(max(abs(length(m - vec2(3.6, 1.3)) - 1.9) - 0.34, c.y - 1.0), min(seg(m, vec2(6.0, -1.2), vec2(8.2, -0.6)), seg(m, vec2(6.0, -2.7), vec2(8.0, -3.0))) - 0.24), w); dab(alb, vec3(0.775, 0.063, 0.028), length(m * vec2(0.8, 1.2) + vec2(0.0, 1.6)) - 0.8, w);
      dab(alb, c2, min(length(vec2(m.x - 1.35, c.y - 6.0)), length(vec2(c.x, c.y - 3.9))) - 0.62, w); }
    else if (!arm && o.x > 0.0) { vec2 p = vec2(o.x - 13.0, o.y - 62.0); float b = max(abs(p.x) - 4.6, max(-p.y - 5.0 + 0.32 * abs(p.x), p.y - 4.4)); alb *= 1.0 - 0.45 * thin(b, 0.18, f); dab(alb, c2, max(abs(p.y - 3.1) - 0.36, b), w); alb = mix(alb, c2, step(b, 0.0) * paw(p + vec2(0.0, 0.7), 2.3, f)); }`],
  [[97], `// le débardeur : des côtes fines, un bord
    ribs(q.x, 1.25, f, alb, h); alb *= 1.0 - 0.35 * thin(d - 2.05, 0.14, f);`],
  [[98], `// le mini t-shirt : des bords côtelés, une étoile qui a des yeux et des moustaches
    alb *= 1.0 + 0.35 * n1; float w = f * 0.9; if (d < 2.35 && (arm || o.y < 76.0)) { alb = c2; ribs(q.x, 1.0, f, alb, h); }
    else if (!arm && front > 0.5) { vec2 p = vec2(o.x, o.y - 68.2), m = vec2(abs(p.x), p.y), s = m, u = vec2(0.809017, -0.587785); vec3 ink = vec3(0.026, 0.018, 0.022);
      s -= 2.0 * max(dot(u, s), 0.0) * u; s -= 2.0 * max(dot(vec2(-u.x, u.y), s), 0.0) * vec2(-u.x, u.y); s.x = abs(s.x); s.y -= 8.6; vec2 g = 0.54 * vec2(0.587785, 0.809017) - vec2(0.0, 1.0); float star = length(s - g * clamp(dot(s, g) / dot(g, g), 0.0, 8.6)) * sign(s.y * g.x - s.x * g.y) - 1.3; dab(alb, c2, star, w);
      dab(alb, ink, min(length((m - vec2(2.5, 0.9)) * vec2(1.0, 0.8)) - 0.95, min(seg(m, vec2(5.0, -0.7), vec2(11.4, 0.7)), seg(m, vec2(5.0, -2.2), vec2(10.8, -3.0))) - 0.27), w); dab(alb, vec3(0.86, 0.80, 0.68), length(p - vec2(sign(p.x) * 2.5 + 0.35, 1.45)) - 0.32, w);
      dab(alb, ink, min(length(m * vec2(0.85, 1.25) + vec2(0.0, 1.5)) - 0.72, max(abs(length(m - vec2(1.1, -1.75)) - 1.1) - 0.24, p.y + 1.75)), w); }`],
  [[100], `// la montante à plateforme : de la toile, une semelle crème rainurée, un filet vert, des coutures au talon
    float so = 1.0 - smoothstep(6.3 - f, 6.3 + f, o.y), x = a.x - 14.2, a1 = 1.0 - smoothstep(0.12, 0.3, f); alb *= 1.0 + 0.45 * n1 + 0.09 * a1 * sin(q.x * 9.0) * sin(q.y * 9.0);
    float t = thin(o.y - 7.7, 0.11, f) * dash(o.x + o.z, 1.5, f); if (front < 0.5) t = max(t, thin(abs(x) - 2.6, 0.11, f) * dash(o.y, 1.5, f)); alb = mix(alb, c2, 0.8 * t * (1.0 - so)); alb *= 1.0 - 0.3 * (1.0 - so) * smoothstep(1.4, 0.0, o.y - 6.3);
    alb = mix(alb, c2 * (1.0 + 0.2 * n1), so); alb *= 1.0 - 0.42 * so * max(thin(o.y - 1.9, 0.2, f), thin(o.y - 3.5, 0.2, f)); dab(alb, vec3(0.565, 0.760, 0.073), abs(o.y - 5.2) - 0.42, f); if (no.y < -0.6) alb *= 0.72 + 0.28 * smoothstep(0.25, 0.45, abs(fract(o.z / 3.1) - 0.5) * 2.0);`],
  [[99], `// le molleton du sweat : des côtes en bas et aux poignets, une fermeture à glissière, deux poches
    if (d < 4.8) { ribs(q.x, 1.7, f, alb, h); alb *= 0.93; } else { float a1 = 1.0 - smoothstep(0.2, 0.6, f); alb *= 1.0 + 0.5 * n1 + 0.10 * a1 * (h2(floor(q * 2.2)) - 0.5); alb *= 1.0 - 0.32 * thin(d - 5.0, 0.18, f); }
    if (!arm && front > 0.5) { float x = abs(o.x), sl = (a.x - 8.6) * 0.78 + (o.y - 58.8) * 0.62, b = max(max(a.x - 15.4, 2.2 - a.x), max(o.y - 58.8, sl)), i = step(6.0, d); alb *= 1.0 - i * (0.36 * thin(b, 0.18, f) + 0.10 * step(b, 0.0)); alb *= 1.0 - 0.4 * i * step(b, 0.0) * thin(max(sl, o.y - 58.8) + 1.0, 0.10, f) * dash(o.y + o.x, 1.6, f);
      alb *= 1.0 - 0.30 * (1.0 - smoothstep(1.75 - f, 1.75 + f, x)); float t = 1.0 - smoothstep(0.72 - f, 0.72 + f, x), z = step(0.5, fract(o.y / 1.15 + (o.x > 0.0 ? 0.5 : 0.0))); alb = mix(alb, mix(vec3(0.16), vec3(0.58, 0.60, 0.63), mix(0.6, z, 1.0 - smoothstep(0.2, 0.6, f))), t); gl = max(gl, 0.5 * t); }`],
];
// Le GLSL d'une famille : cloth(), ce qui dessine le tissu, et relief().
// k : le tissu ; o, no : le point et son sens au repos ; z : la part du bras, de la jambe, l'ourlet (12 : loin), la queue ;
// up : de combien son dessin monte sur ce chat (sew.js, skin).
export const fabricGLSL = (f) => `${TOOLS}${FAMILIES[f].some((k) => k > 88) ? PEN : ''}
void cloth(int k, vec3 o, vec3 no, vec4 z, vec3 c2, inout vec3 alb, inout vec2 h, inout vec2 q, inout float gl) {
  float f = max(length(fwidth(o)) * 0.7, 0.03), d = z.z * 12.0, s = o.x < 0.0 ? -1.0 : 1.0; bool arm = z.x > 0.5, leg = z.y > 0.5, tail = z.w > 0.5; vec3 a = vec3(o.x * s, o.yz), base = alb; float along = 0.0, up = q.y;
  if (k < 43 || (k > 48 && k < 69) || k > 88) { // où l'on est : autour du membre (q.x), et le long (q.y)
    if (arm) { vec3 D = vec3(0.6667, -0.7428, 0.0593), e = a - vec3(14.5, 79.0, 0.0); along = dot(e, D); vec3 r = e - D * along; q = vec2(atan(dot(r, vec3(0.7438, 0.6684, 0.0)), r.z) * 8.0, 79.0 - along); }
    else if (leg) q = vec2(atan(a.x - 13.7, a.z) * 8.0, o.y);
    else if (tail) q = vec2(atan(o.x, o.y - 35.1 + 0.162 * o.z) * 8.0, -o.z);
    else q = vec2(atan(o.x, o.z) * 20.0, o.y);
  }
  if (k > 68 && k < 89) k -= 20; // (le même tissu, à plat : geo.js, PATS)
  float f2 = f * 1.2, front = step(0.0, o.z);${FAMILIES[f].some((k) => k > 48) ? `
  float P = 4.18879, n1 = texture(uPaint, o.xy * 0.019 + o.z * 0.013 + 0.3).a - 0.5;` : ''}
  ${WEAVES.filter(([ids]) => ids.some((k) => FAMILIES[f].includes(k))).map(([ids, code], i) => `${i ? 'else ' : ''}if (${ids.map((k) => 'k == ' + k).join(' || ')}) { ${code} }`).join('\n  ')}
}
// Le relief, sauf là où le motif fait le tour et recommence.
vec3 relief(vec3 n, vec3 p, vec2 q, vec2 h) { vec2 w = fwidth(q); return max(w.x, w.y) > 6.0 ? n : tilt(n, p, q, h); }`;
