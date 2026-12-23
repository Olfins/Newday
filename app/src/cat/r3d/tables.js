// Les tables, le bureau et les commodes en volume : du bois plein aux bords doux, de vrais tiroirs, du laiton. Repère de
// models.js : [u, v, t]. Le dessus de chacun est à la hauteur où la physique pose les objets (SURF, dans models.js).
import { arc, BRASS, lathe, puff, rbox, slab, ss, tube } from './geo.js';

const OAK = '#B97F50', DARK = '#6E4630', CHAIR = '#6A4431', LINEN = '#D8B36A';
const WAX = { gloss: 0.32 }, METAL = { gloss: 0.75 }, TINT = { col: 'tint', pat: 'bois', m: WAX };
// Un rectangle aux coins ronds, centré ; à plat (couché) il fait un plateau.
export const rrect = (w, h, r, n = 6) => [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([x, y, a]) => arc(x * (w / 2 - r), y * (h / 2 - r), r, a, a + 90, n));
const board = (B, [u, v, t], w, d, th, r, o) => B.add(slab(rrect(w, d, r), th, Math.min(0.045, th * 0.4)), { at: [u, v - th / 2, t], rot: [-90, 0, 0], ...o });
// Un pied fuselé, un peu écarté : su, st disent vers où.
const leg = (B, u, t, h, r, su, st, o) => B.group({ at: [u, h, t], rot: [st * 4, 0, -su * -4] }, () => B.add(lathe([[0, -h], [r * 0.55, -h], [r * 0.62, -h + 0.02], [r, -0.06], [r, 0], [0, 0]], 14), o));
// Un bouton de tiroir, tourné vers l'avant ; oval : étiré en hauteur, sur une petite plaque.
function knob(B, u, v, t, r = 0.05, oval = 1) { B.add(lathe([[0, 0], [r * 1.05, 0], [r * 1.05, 0.008], [r * 0.45, 0.014], [r * 0.4, 0.035], [r * 0.85, 0.05], [r, 0.07], [r * 0.8, 0.092], [r * 0.35, 0.103], [0, 0.105]], 14), { at: [u, v, t], rot: [90, 0, 0], scale: [1, 1, 1], def: [(p) => { p[2] *= oval; }], col: BRASS, m: METAL }); }
// Un tiroir : une rainure sombre, puis la façade, à peine bombée.
function drawer(B, u0, u1, v0, v1, t, { knobs = 1, r = 0.05, oval = 1, o = TINT } = {}) {
  const w = u1 - u0, h = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  B.add(rbox(w + 0.035, h + 0.035, 0.02, 0.008, [1, 1, 1], 1), { at: [cu, cv, t + 0.002], ...o, shade: 0.42 });
  B.add(rbox(w - 0.01, h - 0.01, 0.075, 0.028, [6, 3, 1], 2), { at: [cu, cv, t + 0.018], ...o, shade: 1.07, def: [puff(2, 0.022, [w, h, 0.075], 1)] });
  for (let i = 0; i < knobs; i++) knob(B, knobs > 1 ? cu + (i ? 1 : -1) * w * 0.27 : cu, cv, t + 0.07, r, oval);
}
// Le corps d'une commode, de v0 à v1 : côtés et dos à panneau creusé, pour ne pas être nu quand on la tourne.
function carcass(B, w, d, v0, v1, o = TINT) {
  const h = v1 - v0, cv = (v0 + v1) / 2; B.add(rbox(w, h, d, 0.035, [3, 3, 2], 2), { at: [w / 2, cv, d / 2], ...o, shade: 0.96, axis: 1 });
  for (const s of [0, 1]) { B.add(rbox(0.02, h - 0.3, d - 0.28, 0.008, [1, 1, 1], 1), { at: [s ? w : 0, cv, d / 2], ...o, shade: 0.62, axis: 1 }); B.add(rbox(0.05, h - 0.35, d - 0.33, 0.02, [1, 3, 2], 2), { at: [s ? w - 0.004 : 0.004, cv, d / 2], ...o, shade: 0.99, axis: 1 }); }
  const n = Math.max(1, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const c = (w * (i + 0.5)) / n, pw = w / n - 0.2; B.add(rbox(pw, h - 0.3, 0.02, 0.008, [1, 1, 1], 1), { at: [c, cv, 0], ...o, shade: 0.6, axis: 1 }); B.add(rbox(pw - 0.05, h - 0.35, 0.05, 0.02, [2, 3, 1], 2), { at: [c, cv, 0.004], ...o, shade: 0.94, axis: 1 }); }
}

// La table basse : un plateau de chêne aux coins ronds, des pieds de noyer fuselés.
function basse(B) {
  const w = 2, d = 1.45, o = { col: OAK, pat: 'bois', m: WAX };
  board(B, [w / 2, 1.08, d / 2], w, d, 0.15, 0.26, o);
  for (const t of [0.2, d - 0.2]) B.add(rbox(w - 0.62, 0.15, 0.06, 0.02, [3, 1, 1], 2), { at: [w / 2, 0.86, t], ...o, shade: 0.8 }); for (const u of [0.2, w - 0.2]) B.add(rbox(0.06, 0.15, d - 0.62, 0.02, [1, 1, 2], 2), { at: [u, 0.86, d / 2], axis: 2, ...o, shade: 0.8 });
  for (const su of [-1, 1]) for (const st of [-1, 1]) leg(B, w / 2 + su * (w / 2 - 0.24), d / 2 + st * (d / 2 - 0.22), 0.94, 0.085, su, st, { col: DARK, pat: 'bois', axis: 1, m: WAX });
}
// Une chaise à dossier rond, avec sa galette ; elle regarde vers l'avant (t). u, t : le milieu de l'assise ; le dessus : à 0,95.
function chair(B, u, t) {
  const o = { col: CHAIR, pat: 'bois', m: WAX };
  board(B, [u, 0.88, t], 0.82, 0.8, 0.09, 0.2, o);
  B.add(rbox(0.7, 0.12, 0.66, 0.055, [6, 1, 6], 3), { at: [u, 0.9, t + 0.02], col: LINEN, m: { fuzz: 0.6, soft: 0.5 }, def: [puff(1, 0.012, [0.7, 0.12, 0.66], 1)] });
  for (const su of [-1, 1]) for (const st of [-1, 1]) leg(B, u + su * 0.31, t + st * 0.3, 0.82, 0.055, su, st, { ...o, axis: 1 });
  // le dossier : deux montants, une planche arrondie, trois barreaux
  for (const s of [-1, 1]) B.add(tube([[u + s * 0.33, 0.84, t - 0.33], [u + s * 0.35, 1.3, t - 0.37], [u + s * 0.35, 1.8, t - 0.41]], 0.042, 8), { ...o, axis: 1 });
  for (const s of [-0.17, 0, 0.17]) B.add(tube([[u + s, 0.86, t - 0.34], [u + s * 1.04, 1.4, t - 0.4], [u + s * 1.06, 1.75, t - 0.42]], 0.025, 7), { ...o, shade: 0.94, axis: 1 });
  const P = [[-0.42, 0], [0.42, 0], [0.43, 0.22], ...arc(0, 0.16, 0.43, 12, 168, 12, 0.34), [-0.43, 0.22]]; B.add(slab(P, 0.09, 0.035), { at: [u, 1.72, t - 0.43], rot: [-5, 0, 0], ...o, shade: 1.06, def: [(p) => { p[2] += 0.10 * (p[0] / 0.43) ** 2; }] });
}
// Le bureau : deux tiroirs d'un côté, deux pieds de l'autre, une chaise derrière.
function bureau(B) {
  const w = 2.6, d = 1.2; chair(B, w / 2, -0.58);
  board(B, [w / 2, 1.75, d / 2], w + 0.1, d + 0.04, 0.14, 0.1, TINT);
  B.add(rbox(0.85, 1.5, d - 0.08, 0.03, [2, 3, 2], 2), { at: [0.445, 0.87, d / 2], ...TINT, shade: 0.95, axis: 1 }); B.add(rbox(0.77, 0.14, d - 0.18, 0.02, [1, 1, 1], 1), { at: [0.445, 0.07, d / 2], ...TINT, shade: 0.6 });
  B.add(rbox(0.02, 1.24, d - 0.34, 0.008, [1, 1, 1], 1), { at: [0.02, 0.86, d / 2], ...TINT, shade: 0.6 }); B.add(rbox(0.04, 1.19, d - 0.39, 0.016, [1, 2, 2], 2), { at: [0.022, 0.86, d / 2], ...TINT, axis: 1 });
  drawer(B, 0.11, 0.78, 0.92, 1.5, d - 0.05); drawer(B, 0.11, 0.78, 0.2, 0.83, d - 0.05);
  B.add(rbox(w - 1.0, 0.18, 0.05, 0.015, [3, 1, 1], 2), { at: [w / 2 + 0.4, 1.52, d - 0.12], ...TINT, shade: 0.9 }); B.add(rbox(w - 1.0, 0.18, 0.05, 0.015, [3, 1, 1], 2), { at: [w / 2 + 0.4, 1.52, 0.12], ...TINT, shade: 0.9 }); B.add(rbox(0.05, 0.18, d - 0.3, 0.015, [1, 1, 2], 2), { at: [w - 0.1, 1.52, d / 2], axis: 2, ...TINT, shade: 0.9 });
  for (const t of [0.13, d - 0.13]) B.add(rbox(0.13, 1.62, 0.13, 0.03, [1, 3, 1], 2), { at: [w - 0.1, 0.81, t], ...TINT, shade: 0.97, axis: 1, def: [(p) => { const k = 0.7 + 0.3 * ss(-0.8, 0.5, p[1]); p[0] *= k; p[2] *= k; }] });
  B.add(tube([[w - 0.1, 0.3, 0.13], [w - 0.1, 0.3, d - 0.13]], 0.032, 8), { ...TINT, shade: 0.9, axis: 2 });
}
// La table ronde : un pied tourné, un tabouret derrière.
function ronde(B) {
  const u = 0.9, t = 0.9, o = { col: '#AC7044', pat: 'bois', m: WAX }, s = { col: DARK, pat: 'bois', m: WAX };
  B.add(lathe([[0, 1.45], [0.83, 1.45], [0.875, 1.465], [0.9, 1.5], [0.905, 1.54], [0.89, 1.58], [0.855, 1.598], [0.8, 1.6], [0, 1.6]], 44), { at: [u, 0, t], ...o, shade: 1.04 });
  B.add(lathe([[0, 1.36], [0.42, 1.36], [0.47, 1.4], [0.47, 1.46]], 28), { at: [u, 0, t], ...o, shade: 0.8 });
  B.add(lathe([[0, 0], [0.5, 0], [0.55, 0.03], [0.55, 0.07], [0.5, 0.115], [0.3, 0.15], [0.17, 0.2], [0.13, 0.27], [0.125, 0.33], [0.17, 0.4], [0.19, 0.5], [0.175, 0.62], [0.13, 0.76], [0.105, 0.92], [0.1, 1.05], [0.14, 1.09], [0.14, 1.14], [0.11, 1.17], [0.13, 1.27], [0.24, 1.37], [0.3, 1.4]], 26), { at: [u, 0, t], axis: 1, ...o, shade: 0.94 });
  const c = -0.55; B.add(lathe([[0, 0.79], [0.35, 0.79], [0.395, 0.81], [0.4, 0.84], [0.38, 0.87], [0, 0.875]], 30), { at: [u, 0, c], ...s });
  B.add(lathe([[0, 0.86], [0.3, 0.86], [0.355, 0.875], [0.37, 0.905], [0.35, 0.935], [0.25, 0.952], [0, 0.955]], 28), { at: [u, 0, c], col: LINEN, m: { fuzz: 0.6, soft: 0.5 } });
  for (const [a, b] of [[-0.24, -0.16], [0.24, -0.16], [0, 0.27]]) B.add(tube([[u + a, 0.82, c + b], [u + a * 1.45, 0, c + b * 1.4]], (q) => 0.05 - 0.018 * q, 10), { ...s, axis: 1 });
  B.add(tube(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * Math.PI; return [u + 0.31 * Math.sin(a), 0.36, c + 0.31 * Math.cos(a)]; }), 0.02, 6, true), s);
}
// La table de verre : un plateau fumé posé sur un cadre de laiton.
function verre(B) {
  const w = 2.4, d = 1.4, o = { col: BRASS, m: METAL }, e = 0.1;
  for (const u of [e, w - e]) for (const t of [e, d - e]) { B.add(rbox(0.075, 1.18, 0.075, 0.02, [1, 2, 1], 2), { at: [u, 0.6, t], ...o }); B.add(rbox(0.11, 0.03, 0.11, 0.012, [1, 1, 1], 1), { at: [u, 0.015, t], ...o, shade: 0.8 }); }
  for (const t of [e, d - e]) { B.add(rbox(w - 0.2, 0.065, 0.05, 0.015, [2, 1, 1], 2), { at: [w / 2, 1.155, t], ...o }); B.add(rbox(w - 0.2, 0.035, 0.035, 0.01, [2, 1, 1], 1), { at: [w / 2, 0.28, t], ...o, shade: 0.92 }); }
  for (const u of [e, w - e]) { B.add(rbox(0.05, 0.065, d - 0.2, 0.015, [1, 1, 2], 2), { at: [u, 1.155, d / 2], ...o }); B.add(rbox(0.035, 0.035, d - 0.2, 0.01, [1, 1, 2], 1), { at: [u, 0.28, d / 2], ...o, shade: 0.92 }); }
  board(B, [w / 2, 1.3, d / 2], w + 0.12, d + 0.12, 0.1, 0.14, { glass: true, col: '#5A4C3A', m: { fuzz: 0.5 } });
}
// La commode classique : six tiroirs bombés, une corniche, des pieds découpés.
function classique(B) {
  const w = 2.6, d = 1.2; carcass(B, w, d, 0.24, 2.56);
  board(B, [w / 2, 2.68, d / 2 + 0.01], w + 0.1, d + 0.08, 0.09, 0.07, { ...TINT, shade: 1.04 }); board(B, [w / 2, 2.6, d / 2 + 0.01], w + 0.02, d + 0.02, 0.06, 0.05, { ...TINT, shade: 0.82 });
  B.add(rbox(w + 0.04, 0.1, d + 0.04, 0.03, [3, 1, 2], 2), { at: [w / 2, 0.27, d / 2], ...TINT, shade: 0.9 });
  // le bas : un bandeau festonné entre les pieds
  const skirt = (L) => [[-L / 2, 0], [-L / 2 + 0.2, 0], [-L / 2 + 0.24, 0.07], ...arc(-L / 2 + 0.4, 0.07, 0.12, 180, 90, 4, 0.09), [0, 0.13], ...arc(L / 2 - 0.4, 0.07, 0.12, 90, 0, 4, 0.09), [L / 2 - 0.24, 0.07], [L / 2 - 0.2, 0], [L / 2, 0], [L / 2, 0.25], [-L / 2, 0.25]];
  for (const t of [0.03, d - 0.03]) B.add(slab(skirt(w), 0.07, 0.015, 2), { at: [w / 2, 0, t], ...TINT, shade: 0.88 }); for (const u of [0.035, w - 0.035]) B.add(slab(skirt(d), 0.07, 0.015, 2), { at: [u, 0, d / 2], rot: [0, 90, 0], ...TINT, shade: 0.88 });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) drawer(B, 0.1 + i * (w / 2 - 0.05), w / 2 - 0.05 + i * (w / 2 - 0.05), 0.4 + r * 0.72, 1.05 + r * 0.72, d, { oval: 1.7, r: 0.045 });
}
// Le buffet : bas et long, deux portes à claire-voie, deux tiroirs, des pieds fins.
function buffet(B) {
  const w = 3.6, d = 1.1, q = w / 4, o = TINT, pale = { ...TINT, shade: 1.1 }; carcass(B, w, d, 0.5, 1.56);
  board(B, [w / 2, 1.62, d / 2], w + 0.06, d + 0.05, 0.08, 0.08, { ...o, shade: 1.05 });
  for (const [a, b, k] of [[0.08, q - 0.03, 1], [3 * q + 0.03, w - 0.08, -1]]) { const W = b - a, n = 9; B.add(rbox(W + 0.03, 0.93, 0.02, 0.008, [1, 1, 1], 1), { at: [(a + b) / 2, 1.04, d + 0.002], ...o, shade: 0.42 }); for (let i = 0; i < n; i++) B.add(rbox((W / n) * 0.72, 0.88, 0.06, 0.022, [1, 2, 1], 2), { at: [a + (W * (i + 0.5)) / n, 1.04, d + 0.02], ...pale, axis: 1 }); knob(B, k > 0 ? b - 0.075 : a + 0.075, 1.12, d + 0.045, 0.04); }
  drawer(B, q + 0.05, 3 * q - 0.05, 1.08, 1.49, d, { knobs: 2, r: 0.04 }); drawer(B, q + 0.05, 3 * q - 0.05, 0.6, 1.01, d, { knobs: 2, r: 0.04 });
  for (const su of [-1, 1]) for (const st of [-1, 1]) leg(B, w / 2 + su * (w / 2 - 0.3), d / 2 + st * (d / 2 - 0.2), 0.52, 0.07, su, st, { ...TINT, shade: 0.7, axis: 1 });
  B.add(rbox(w - 0.5, 0.08, d - 0.3, 0.02, [2, 1, 1], 1), { at: [w / 2, 0.49, d / 2], ...o, shade: 0.6 });
}
// La commode haute : cinq tiroirs, deux boutons chacun.
function haute(B) {
  const w = 1.6, d = 1.1; carcass(B, w, d, 0.2, 3.8);
  board(B, [w / 2, 3.92, d / 2 + 0.01], w + 0.14, d + 0.11, 0.08, 0.06, { ...TINT, shade: 1.05 }); board(B, [w / 2, 3.85, d / 2 + 0.01], w + 0.04, d + 0.04, 0.07, 0.05, { ...TINT, shade: 0.82 });
  B.add(rbox(w + 0.04, 0.12, d + 0.04, 0.03, [2, 1, 2], 2), { at: [w / 2, 0.24, d / 2], ...TINT, shade: 0.88 }); for (const u of [0.13, w - 0.13]) for (const t of [0.13, d - 0.13]) B.add(lathe([[0, 0], [0.07, 0], [0.1, 0.03], [0.115, 0.09], [0.1, 0.15], [0.09, 0.2], [0, 0.2]], 14), { at: [u, 0, t], ...TINT, shade: 0.7 });
  for (let r = 0; r < 5; r++) drawer(B, 0.11, w - 0.11, 0.36 + r * 0.685, 0.98 + r * 0.685, d, { knobs: 2, r: 0.042 });
}
export const TABLES = { basse, bureau, ronde, verre }, STORES = { classique, buffet, haute };
