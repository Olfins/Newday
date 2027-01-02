// Les tableaux de tâches, en volume, et leurs post-it. Accrochés au mur : centrés sur leur place, le mur en z = 0. Leurs mesures
// sont celles de board.js (MODELS). Module pur, sauf ce qui se peint sur une toile (BOARD_ART, notePaint).
import { ball, BRASS, grid, lathe, rbox, slab, tube } from './geo.js';
import { COLS, MODELS, PAPERS, ROWS, SIDE, spotOf } from '../board.js';
import { curve, leaf } from './deco.js';

const SATIN = { gloss: 0.3 }, LAQUE = { gloss: 0.52 }, METAL = { gloss: 0.75 }, FINE = 0.3; // (glow FINE : trop mince pour porter un trait)
const CHENE = '#D3AC76', HETRE = '#D9B98C', TOMATE = '#D9452F', BLEU = '#35597C', BEURRE = '#EFC75A', CREME = '#F4EAD6';
const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Le contour d'un rectangle aux coins ronds.
function soft(w, h, r, n = 6) { const P = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; P.push([sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)]); } return P; }
// Une surface plate et peinte, de w × h, à la distance z du mur.
function face(B, w, h, r, x, y, z, o) { const P = soft(w, h, r), n = P.length; B.add(grid(n, 3, (u, v) => { const [a, b] = P[Math.round(u * n) % n], q = Math.max(0.0001, 1 - v); return [a * q, b * q, 0]; }, { closeU: true }), { at: [x, y, z], pat: 'image', uv: ([a, b]) => [a / w + 0.5, b / h + 0.5], col: CREME, ...o }); }
// Un cadre d'une seule pièce : sa baguette (large de e, profonde de d) fait le tour d'un rectangle aux coins ronds, et le fil du bois avec elle.
function cadre(B, w, h, e, d, r, o) {
  const P = soft(w, h, r, 7), n = P.length, k = Math.min(e, d) * 0.2, Q = [[0, 0], [0, d - k], [k * 0.3, d - k * 0.3], [k, d], [e - k, d], [e - k * 0.3, d - k * 0.3], [e, d - k], [e, 0.02]], L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
  const q = (i, off) => { const [x, y] = P[i % n], cx = Math.sign(x) * (w / 2 - r), cy = Math.sign(y) * (h / 2 - r), l = Math.hypot(x - cx, y - cy) || 1; return [x - ((x - cx) / l) * off, y - ((y - cy) / l) * off]; };
  const m = Q.length - 1; B.add(grid(n, m, (u, v) => { const [off, z] = Q[Math.round(v * m)]; return [...q(Math.round(u * n), off), z]; }, { seamU: true }), { pat: 'bois', uv: (p, [u, v]) => [L[Math.round(u * n)], Q[Math.round(v * m)][0] + Q[Math.round(v * m)][1]], ...o });
}
// Ce qui tient un post-it, la pointe en (x, y, z).
function punaise(B, x, y, z, col, r = 0.042) { B.add(lathe([[0, 0], [0.35, 0.05], [0.42, 0.5], [0.8, 0.72], [1, 1.02], [0.86, 1.4], [0.5, 1.62], [0, 1.68]].map(([a, b]) => [a * r, b * r]), 12), { at: [x, y, z], rot: [90, 0, 0], col, m: { gloss: 0.5, glow: FINE } }); }
function aimant(B, x, y, z, col, r = 0.058) { B.add(lathe([[0, 0], [1, 0], [1, 0.42], [0.86, 0.62], [0.5, 0.74], [0, 0.78]].map(([a, b]) => [a * r, b * r]), 16), { at: [x, y, z], rot: [90, 0, 0], col, m: { gloss: 0.45, glow: FINE } }); }

// Liège du matin : un cadre de chêne profond, et une marqueterie de trois lièges : un soleil qui se lève.
function liege(B) {
  const { w, h } = MODELS.liege, e = 0.1, d = 0.18;
  B.add(slab(soft(w - 0.06, h - 0.06, 0.1), 0.1, 0.01), { at: [0, 0, 0.055], col: '#8A5F38' }); face(B, w - 2 * e + 0.03, h - 2 * e + 0.03, 0.06, 0, 0, 0.116, { m: { fuzz: 0.55 } });
  cadre(B, w, h, e, d, 0.12, { col: CHENE, m: SATIN });
  // trois punaises d'avance, piquées sur la baguette du bas
  [[0.94, BEURRE], [1.04, TOMATE], [1.14, BLEU]].forEach(([x, c], i) => punaise(B, x, -h / 2 + 0.05 + (i % 2) * 0.012, d - 0.004, c, 0.032));
}
// Page blanche : une tôle laquée aux coins ronds, qui flotte devant un cadre de hêtre ; la traverse du bas fait plumier.
function blanc(B) {
  const { w, h } = MODELS.blanc, e = 0.075, wood = { col: HETRE, pat: 'bois', m: SATIN }, yb = -h / 2 + 0.05;
  cadre(B, w, h, e, 0.13, 0.17, { col: HETRE, m: SATIN }); B.add(slab(soft(w - 0.06, h - 0.06, 0.15), 0.03, 0.006), { at: [0, 0, 0.018], col: '#B7996D', pat: 'bois' });
  B.add(rbox(w - 0.02, 0.1, 0.34, 0.03, [6, 1, 1], 3), { at: [0, yb, 0.17], ...wood }); B.add(rbox(w - 0.06, 0.07, 0.03, 0.012, [6, 1, 1], 2), { at: [0, yb + 0.07, 0.318], ...wood, shade: 0.97 }); // (son rebord retient les feutres)
  const W = w - 0.25, H = h - 0.34, y = 0.085; B.add(slab(soft(W, H, 0.13), 0.05, 0.016), { at: [0, y, 0.088], col: '#EFEDE6', m: LAQUE }); face(B, W - 0.03, H - 0.03, 0.115, 0, y, 0.1142, { m: LAQUE });
  // trois feutres, une brosse, deux aimants d'avance
  const pen = (x, c, r) => B.group({ at: [x, yb + 0.096, 0.2], rot: [0, r, 0] }, () => { B.add(tube([[-0.21, 0, 0], [0.1, 0, 0]], 0.036, 10), { col: '#F3F0E8', m: SATIN }); B.add(tube([[0.09, 0, 0], [0.22, 0, 0]], 0.041, 10), { col: c, m: SATIN }); B.add(tube([[-0.235, 0, 0], [-0.2, 0, 0]], 0.037, 10), { col: c, m: SATIN }); });
  pen(-1.08, BLEU, 4); pen(-0.56, TOMATE, -5); pen(-0.06, '#4F7D5B', 3);
  B.add(rbox(0.44, 0.09, 0.17, 0.03, [2, 1, 1], 3), { at: [0.98, yb + 0.15, 0.19], col: HETRE, pat: 'bois', m: SATIN }); B.add(rbox(0.42, 0.055, 0.155, 0.014, [2, 1, 1], 2), { at: [0.98, yb + 0.08, 0.19], col: '#4A4F58', m: { fuzz: 0.9 } });
  for (const [x, c] of [[0.42, BEURRE], [0.56, BLEU]]) B.add(lathe([[0, 0], [1, 0], [1, 0.42], [0.86, 0.62], [0.5, 0.74], [0, 0.78]].map(([a, b]) => [a * 0.062, b * 0.062]), 16), { at: [x, yb + 0.05, 0.2], col: c, m: { gloss: 0.45 } });
}
// Ardoise du jour : l'ardoise d'un bistrot, son cadre vert bouteille un peu usé, un fronton, un poisson doré, et la craie au bout d'une ficelle.
const VERT = '#2A4A3D', OCRE = '#C79A52';
function ardoise(B) {
  const { w, h } = MODELS.ardoise, H = h - 0.24, yc = -0.12, e = 0.12, d = 0.16, worn = ([x, y, z]) => 1 + 0.16 * sin(x * 7 + y * 5) * sin(y * 11 - x * 3) + (z > d - 0.015 ? 0.07 : 0), wood = { col: VERT, pat: 'bois', m: SATIN, paint: worn };
  B.group({ at: [0, yc, 0] }, () => { B.add(slab(soft(w - 0.06, H - 0.06, 0.11), 0.07, 0.01), { at: [0, 0, 0.04], col: '#2B3330' }); face(B, w - 2 * e + 0.03, H - 2 * e + 0.03, 0.02, 0, 0, 0.086, { m: { fuzz: 0.5 } }); cadre(B, w, H, e, d, 0.125, wood); B.add(tube(soft(w - 2 * e + 0.01, H - 2 * e + 0.01, 0.03, 2).map(([x, y]) => [x, y, 0.118]), 0.017, 6, true), { col: OCRE, m: METAL }); });
  // le fronton : une vague, et son jonc doré
  const y0 = yc + H / 2 - 0.05, top = Array.from({ length: 25 }, (_, i) => { const x = 1.12 * (1 - i / 12); return [x, y0 + 0.05 + 0.235 * (0.5 + 0.5 * cos((Math.PI * x) / 1.12)) ** 0.85]; });
  B.add(slab([[-1.12, y0], [1.12, y0], ...top], 0.12, 0.02), { at: [0, 0, 0.066], ...wood }); B.add(tube(top.map(([x, y]) => [x, y + 0.004, 0.112]), 0.02, 7), { col: OCRE, m: METAL });
  const fish = (i, n, a, b) => { const t = (i / n) * TAU; return [a * cos(t) + 0.03, b * sin(t) * (1 - 0.18 * cos(t))]; }, yf = y0 + 0.125;
  B.add(slab(Array.from({ length: 24 }, (_, i) => fish(i, 24, 0.17, 0.062)), 0.03, 0.012), { at: [0, yf, 0.132], col: OCRE, m: METAL }); B.add(slab([[-0.11, 0], [-0.215, -0.066], [-0.185, 0], [-0.215, 0.066]].reverse(), 0.024, 0.008), { at: [0, yf, 0.13], col: OCRE, m: METAL }); B.add(ball(0.011, 8), { at: [0.135, yf + 0.014, 0.148], col: '#22302A', m: { glow: FINE } });
  // la tablette, deux craies, et celle qui pend
  B.add(rbox(w - 0.16, 0.055, 0.2, 0.018, [6, 1, 1], 2), { at: [0, -h / 2 + 0.05, 0.2], ...wood }); B.add(rbox(w - 0.2, 0.03, 0.022, 0.009, [6, 1, 1], 2), { at: [0, -h / 2 + 0.09, 0.286], ...wood });
  const chalk = (x, z, r, c, l = 0.2) => B.add(tube([[-l / 2, 0, 0], [l / 2, 0, 0]], 0.027, 9), { at: [x, -h / 2 + 0.105, z], rot: [0, r, 0], col: c, m: { fuzz: 0.5 } }); chalk(-0.72, 0.19, 8, '#F4F1E8'); chalk(-0.46, 0.22, -6, '#E7A79B', 0.15); chalk(0.72, 0.21, 4, '#F4F1E8', 0.17);
  const X = w / 2 - e / 2; B.add(ball(0.024, 10), { at: [X, 0.3, d + 0.012], col: BRASS, m: METAL }); B.add(tube(curve([[X, 0.29, d + 0.018], [X + 0.018, -0.2, d + 0.02], [X - 0.005, -0.7, d + 0.024], [X - 0.1, -0.985, d + 0.07], [X - 0.3, -0.992, d + 0.07], [0.8, -0.994, 0.21]], 5), 0.0095, 5), { col: '#D8C39A', m: { fuzz: 0.8, glow: FINE } });
}
// Fil d'or : une arche de fil de laiton, sans fond ; une mini étagère en bas, avec trois bricoles.
const archTop = (x, W, H, R) => { const a = Math.max(0, Math.abs(x) - (W / 2 - R)); return H / 2 - R + Math.sqrt(Math.max(0, R * R - a * a)); };
function or(B) {
  const { w, h } = MODELS.or, t = 0.034, W = w - 2 * t, H = h - 2 * t, R = 0.6, r = 0.08, gold = { col: '#AE8139', m: METAL }, P = [];
  for (const [sx, sy, q, a0] of [[1, 1, R, 0], [-1, 1, R, 90], [-1, -1, r, 180], [1, -1, r, 270]]) for (let i = 0; i <= 12; i++) { const a = ((a0 + (90 * i) / 12) * Math.PI) / 180; P.push([sx * (W / 2 - q) + q * cos(a), sy * (H / 2 - q) + q * sin(a), 0.055]); }
  B.add(tube(P, t, 9, true), gold); const wire = { ...gold, m: { ...METAL, glow: FINE } };
  const nx = 10, ny = 9; for (let i = 1; i < nx; i++) { const x = -W / 2 + (W * i) / nx; B.add(tube([[x, -H / 2, 0.046], [x, archTop(x, W, H, R), 0.046]], 0.0125, 6), wire); }
  for (let i = 1; i < ny; i++) { const y = -H / 2 + (H * i) / ny, b = Math.max(0, y - (H / 2 - R)), x = W / 2 - R + Math.sqrt(R * R - b * b); B.add(tube([[-x, y, 0.066], [x, y, 0.066]], 0.0125, 6), wire); }
  for (const [x, y] of [[-W / 2 + 0.3, H / 2 - 0.2], [W / 2 - 0.3, H / 2 - 0.2], [-W / 2, -H / 2 + 0.3], [W / 2, -H / 2 + 0.3]]) B.add(lathe([[0, 0], [0.05, 0], [0.05, 0.012], [0.02, 0.02], [0.018, 0.05], [0, 0.05]], 12), { at: [x, y, 0], rot: [90, 0, 0], ...gold });
  // l'étagère : un plateau de laiton et sa rambarde
  const S = 1.5, D = 0.26, y = -H / 2 + 0.012, z0 = 0.085; B.add(rbox(S, 0.022, D, 0.008, [4, 1, 1], 2), { at: [0, y, z0 + D / 2], ...gold, shade: 0.94 });
  const rail = [[-S / 2, y + 0.1, z0], [-S / 2, y + 0.1, z0 + D - 0.03], [-S / 2 + 0.03, y + 0.1, z0 + D], [S / 2 - 0.03, y + 0.1, z0 + D], [S / 2, y + 0.1, z0 + D - 0.03], [S / 2, y + 0.1, z0]]; B.add(tube(rail, 0.013, 7), wire); for (const x of [-S / 2 + 0.02, -S / 4, 0, S / 4, S / 2 - 0.02]) B.add(tube([[x, y, z0 + D - 0.004], [x, y + 0.1, z0 + D - 0.004]], 0.009, 6), wire);
  // une bougie dans son pot, deux blocs de post-it, une carte postale
  const fl = y + 0.011; B.add(lathe([[0, 0], [0.07, 0], [0.078, 0.01], [0.078, 0.125], [0.068, 0.13], [0.066, 0.1], [0, 0.1]], 18), { at: [0.5, fl, z0 + 0.13], col: '#3A2F2C', m: { gloss: 0.5 } }); B.add(lathe([[0, 0.098], [0.065, 0.1], [0, 0.104]], 14), { at: [0.5, fl, z0 + 0.13], col: '#F3E8D2' }); B.add(tube([[0.5, fl + 0.1, z0 + 0.13], [0.504, fl + 0.135, z0 + 0.13]], 0.007, 5), { col: '#3A2A22', m: { glow: FINE } });
  [[0.045, 0, '#F0ABB6', 7], [0.035, 0.045, '#F7DF83', -9]].forEach(([q, a, c, turn]) => B.add(rbox(0.19, q, 0.17, 0.006, [1, 1, 1], 1), { at: [0.14, fl + a + q / 2, z0 + 0.13], rot: [0, turn, 0], col: c, m: { fuzz: 0.25 } }));
  B.add(slab(soft(0.26, 0.19, 0.008, 2), 0.01, 0.003), { at: [-0.36, fl + 0.1, z0 + 0.1], rot: [-10, 6, 0], col: CREME }); B.add(grid(1, 1, (u, v) => [(u - 0.5) * 0.24, (v - 0.5) * 0.17, 0]), { at: [-0.36, fl + 0.1, z0 + 0.1072], rot: [-10, 6, 0], pat: 'image', m: { glow: FINE } });
}
// L'atelier : un panneau perforé en bouleau, ses tourillons, une tablette et un pothos qui retombe.
const TROU = 0.2, BOULEAU = '#E2C392';
function atelier(B) {
  const { w, h } = MODELS.atelier, r = 0.14, rnd = rand(31); [['#C79E66', 0.016], [BOULEAU, 0.04], ['#C79E66', 0.064], [BOULEAU, 0.088]].forEach(([c, z]) => B.add(slab(soft(w, h, r), 0.024, 0.004, 2), { at: [0, 0, z], col: c, m: SATIN })); // (les plis du contreplaqué se voient sur la tranche)
  face(B, w - 0.02, h - 0.02, r - 0.01, 0, 0, 0.1012, { m: SATIN });
  const dowel = (x, y, l = 0.2, q = 0.03) => B.add(lathe([[0, 0], [q, 0], [q, l - 0.012], [q * 0.7, l], [0, l]], 12), { at: [x, y, 0.09], rot: [90, 0, 0], col: CHENE, m: { ...SATIN, glow: FINE } });
  const ys = -0.6, xs = 0.9; for (const x of [0.6, 1.2]) dowel(x, ys - 0.052, 0.27); B.add(rbox(0.84, 0.045, 0.29, 0.015, [3, 1, 1], 2), { at: [xs, ys, 0.25], col: BOULEAU, pat: 'bois', m: { ...SATIN, glow: FINE } });
  for (const [x, y] of [[0.6, -0.8], [1.2, -0.8]]) dowel(x, y, 0.13, 0.026); B.add(tube(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return [1.2 + 0.062 * sin(a), -0.85 + 0.075 * cos(a), 0.15]; }), 0.016, 6, true), { col: '#D9765A', m: { fuzz: 0.6, glow: FINE } }); // (une boucle de ficelle, en attente)
  // le pot, son pothos
  const y0 = ys + 0.023, px = 0.74, pz = 0.215; B.add(lathe([[0, 0], [0.072, 0], [0.098, 0.13], [0.108, 0.132], [0.108, 0.165], [0.092, 0.168], [0.088, 0.14], [0, 0.14]], 18), { at: [px, y0, pz], col: '#C9744F', m: { fuzz: 0.18, glow: FINE } });
  const green = ['#5E8F55', '#7BA565', '#4F7F4E'], blade = (p, tip, a, L) => B.group({ at: p, rot: [tip, a, 0] }, () => leaf(B, L, L * 0.78, { col: green[Math.floor(rnd() * 3)], m: { gloss: 0.2 } }, 0.3, 4));
  for (let i = 0; i < 9; i++) blade([px + 0.03 * sin(i * 2.4), y0 + 0.15, pz + 0.03 * cos(i * 2.4)], -52 + (i % 3) * 20, i * 137, 0.13 + rnd() * 0.04);
  for (const [dx, l, k] of [[-0.11, 0.27, 5], [0.05, 0.2, 4], [0.13, 0.13, 3]]) { const V = curve([[px + dx * 0.5, y0 + 0.15, pz + 0.05], [px + dx, y0 + 0.13, pz + 0.1], [px + dx * 1.25, y0 - 0.06, pz + 0.125], [px + dx * 1.1, y0 - l, pz + 0.1]], 5); B.add(tube(V, 0.008, 5), { col: '#5E8F55', m: { glow: FINE } }); for (let i = 0; i < k; i++) blade(V[Math.min(V.length - 1, 5 + Math.round((i * (V.length - 6)) / (k - 1)))], 38 + rnd() * 16, (i % 2 ? 62 : -62) + rnd() * 20, 0.115); }
  // un gobelet de crayons
  const cx = 1.13; B.add(lathe([[0, 0], [0.06, 0], [0.064, 0.008], [0.064, 0.125], [0.054, 0.125], [0.052, 0.03], [0, 0.03]], 16), { at: [cx, y0, pz], col: '#F1ECE0', m: { gloss: 0.45, glow: FINE } });
  [['#D9452F', 12, 0], ['#35597C', -11, 20], ['#EFC75A', 3, -14]].forEach(([c, a, q], i) => B.group({ at: [cx + (i - 1) * 0.018, y0 + 0.03, pz], rot: [q * 0.5, 0, a] }, () => { B.add(tube([[0, 0, 0], [0, 0.17, 0]], 0.0125, 6), { col: c, m: { ...SATIN, glow: FINE } }); B.add(lathe([[0.0125, 0], [0.004, 0.028], [0, 0.034]], 6), { at: [0, 0.17, 0], col: '#E9CFA0', m: { glow: FINE } }); }));
}
// Petit nuage : deux feutres épais l'un sur l'autre, le clair cousu sur le bleu.
const LOBES = [[-0.1, 0.28, 0.82], [-0.7, 0.26, 0.62], [0.68, 0.3, 0.6], [-0.97, -0.12, 0.53], [0.99, -0.1, 0.51], [-0.86, -0.6, 0.5], [0.88, -0.61, 0.49], [-0.3, -0.5, 0.6], [0.34, -0.5, 0.6]];
// Son contour : le plus loin qu'on aille dans chaque direction, depuis le milieu. off : de combien on reste en dedans.
const cloud = (off = 0, n = 180) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, c = cos(a), s = sin(a), y0 = -0.15; let L = 0; for (const [x, y, R] of LOBES) { const q = c * x + s * (y - y0), k = (R - off) ** 2 - (x * x + (y - y0) ** 2 - q * q); if (k > 0) L = Math.max(L, q + Math.sqrt(k)); } return [c * L, y0 + s * L]; });
function nuage(B) {
  const felt = { fuzz: 1 }, n = 180, pad = (off, z, d, col, o = {}) => { const P = cloud(off, n), up = [[1, 0], [1.0, 0.45], [0.985, 0.78], [0.955, 0.95], [0.9, 1], [0.45, 1.02], [0.0001, 1.02]]; B.add(grid(n, up.length - 1, (u, v) => { const [x, y] = P[Math.round(u * n) % n], [q, e] = up[Math.round(v * (up.length - 1))]; return [x * q, -0.15 + (y + 0.15) * q, z + d * e]; }, { closeU: true }), { col, m: felt, ...o }); };
  pad(0, 0, 0.07, '#9DBBD0'); pad(0.06, 0.05, 0.08, '#F1E8D8', { pat: 'image', uv: ([x, y]) => [x / 3 + 0.5, y / 2.2 + 0.5] });
  // la couture : de longs points de coton, tout autour
  const P = cloud(0.15, 400), L = [0]; for (let i = 1; i <= P.length; i++) L.push(L[i - 1] + Math.hypot(P[i % 400][0] - P[i - 1][0], P[i % 400][1] - P[i - 1][1]));
  const at = (l) => { let i = 0; while (i < 399 && L[i + 1] < l) i++; const k = (l - L[i]) / (L[i + 1] - L[i] || 1), a = P[i], b = P[(i + 1) % 400]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, m = Math.round(L[400] / 0.125), step = L[400] / m;
  for (let i = 0; i < m; i++) { const a = at(i * step), b = at((i + 0.58) * step), c = at((i + 0.29) * step); B.add(tube([[...a, 0.126], [...c, 0.137], [...b, 0.126]], 0.0125, 5), { col: '#7FA6C2', m: { fuzz: 0.7, glow: FINE } }); }
}
export const BOARDS = { liege, blanc, ardoise, or, atelier, nuage };

// ---------- Ce qui se peint : [largeur, hauteur, dessin(g, w, h)] ----------
function lieges(g, w, h) {
  const r = rand(23), grain = (fn, base, dark, light, n, k) => { g.save(); g.beginPath(); fn(); g.clip(); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = (2 + r() * 6) * k; g.fillStyle = r() < 0.5 ? dark : light; g.globalAlpha = 0.16 + r() * 0.34; g.beginPath(); g.ellipse(x, y, a, a * (0.45 + r() * 0.4), r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore(); };
  grain(() => g.rect(0, 0, w, h), '#D6A464', '#A06F38', '#EBC78C', 1900, 1);
  // le soleil : trois demi-ronds de lièges plus ou moins grillés, posés sur le bord du bas
  const cx = w * 0.66, cy = h, arc = (q) => () => g.arc(cx, cy, q * h, 0, 7), line = (q) => { g.strokeStyle = 'rgba(74,44,20,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, q * h, 0, 7); g.stroke(); };
  grain(arc(0.74), '#C48A4C', '#8E5B2B', '#DDAE6E', 1500, 1); grain(arc(0.52), '#A96C38', '#744420', '#C78D55', 1500, 0.9); grain(arc(0.3), '#7C4B29', '#54301A', '#A06A40', 1400, 0.8); for (const q of [0.74, 0.52, 0.3]) line(q);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(50,26,8,.34)'); s.addColorStop(0.05, 'rgba(50,26,8,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); // l'ombre du cadre
}
function page(g, w, h) { // presque bien effacé : des ronds, une flèche, trois mots fantômes
  g.fillStyle = '#F7F6F1'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; const ink = (c, l, fn) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); fn(); g.stroke(); };
  g.filter = 'blur(6px)'; for (const [x, y, a, b] of [[0.2, 0.3, 90, 24], [0.62, 0.66, 130, 30], [0.84, 0.24, 60, 20]]) { g.fillStyle = 'rgba(92,128,172,.10)'; g.beginPath(); g.ellipse(x * w, y * h, a, b, -0.2, 0, 7); g.fill(); } g.filter = 'none';
  ink('rgba(74,112,160,.20)', 4, () => { g.arc(w * 0.79, h * 0.62, 34, 0.4, 6.2); }); ink('rgba(74,112,160,.17)', 4, () => { g.moveTo(w * 0.5, h * 0.8); g.quadraticCurveTo(w * 0.6, h * 0.88, w * 0.7, h * 0.76); g.lineTo(w * 0.675, h * 0.78); g.moveTo(w * 0.7, h * 0.76); g.lineTo(w * 0.7, h * 0.82); });
  for (const [x, y, n] of [[0.1, 0.5, 5], [0.38, 0.28, 4], [0.1, 0.84, 6]]) ink('rgba(74,112,160,.15)', 3.4, () => { g.moveTo(w * x, h * y); for (let i = 0; i < n; i++) g.bezierCurveTo(w * x + i * 15 + 3, h * y - 18, w * x + i * 15 + 9, h * y + 12, w * x + i * 15 + 15, h * y - 1); });
  const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0.3, 'rgba(255,255,255,0)'); s.addColorStop(0.42, 'rgba(255,255,255,.55)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
}
function slate(g, w, h) { // de l'ardoise, le voile d'une éponge, et le dessin du jour
  const r = rand(61); g.fillStyle = '#343B38'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? '#FFFFFF' : '#000000'; g.globalAlpha = 0.02 + r() * 0.04; g.fillRect(r() * w, r() * h, 1 + r() * 16, 1); } g.globalAlpha = 1;
  g.filter = 'blur(9px)'; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(226,232,224,${0.05 + r() * 0.07})`; g.lineWidth = 16 + r() * 26; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 60, y - 40 + r() * 60, x + 110 + r() * 80, y - 10 + r() * 30); g.stroke(); } g.filter = 'none'; g.lineCap = g.lineJoin = 'round';
  const craie = (a, l, fn, c = '238,236,224') => { for (const [k, q] of [[1, 1], [0.45, 2.1]]) { g.strokeStyle = `rgba(${c},${a * k})`; g.lineWidth = l * q; g.beginPath(); fn(); g.stroke(); } };
  craie(0.5, 1.8, () => { g.roundRect(13, 13, w - 26, h - 26, 16); }); craie(0.34, 1.2, () => { g.roundRect(20, 20, w - 40, h - 40, 11); });
  const cx = w * 0.5, cy = h * 0.68; craie(0.5, 3, () => { g.moveTo(cx - 34, cy); g.quadraticCurveTo(cx - 30, cy + 40, cx, cy + 41); g.quadraticCurveTo(cx + 30, cy + 40, cx + 34, cy); g.closePath(); g.moveTo(cx + 33, cy + 8); g.bezierCurveTo(cx + 62, cy + 2, cx + 54, cy + 34, cx + 25, cy + 28); g.moveTo(cx - 46, cy + 50); g.quadraticCurveTo(cx, cy + 58, cx + 46, cy + 50); }); // une tasse qui fume (tableau vide : sa fumée devient une patte)
  for (const d of [-14, 2, 18]) craie(0.34, 2.6, () => { g.moveTo(cx + d, cy - 12); g.bezierCurveTo(cx + d - 12, cy - 26, cx + d + 12, cy - 34, cx + d, cy - 50); }, '240,196,182');
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(0.06, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
}
function carte(g, w, h) { g.fillStyle = '#F0B79A'; g.fillRect(0, 0, w, h); g.fillStyle = '#F7E3BE'; g.beginPath(); g.arc(w * 0.66, h * 0.42, h * 0.2, 0, 7); g.fill(); g.fillStyle = '#4F6F7C'; g.beginPath(); g.moveTo(0, h * 0.72); g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.74); g.quadraticCurveTo(w * 0.8, h * 0.58, w, h * 0.7); g.lineTo(w, h); g.lineTo(0, h); g.fill(); } // (une carte postale : un soleil sur des collines)
function bouleau(g, w, h) { // le fil du bois, puis ses trous, bien réguliers
  const M = MODELS.atelier, u = w / (M.w - 0.02), r = rand(47); g.fillStyle = '#E6C998'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const y = (i / 46) * h + r() * 6, a = 3 + r() * 9, f = r() * 6; g.strokeStyle = r() < 0.6 ? '#B98A52' : '#F7E6C2'; g.globalAlpha = 0.14 + r() * 0.24; g.lineWidth = 0.8 + r() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 12) g[x ? 'lineTo' : 'moveTo'](x, y + a * Math.sin(x / (w * 0.24) + f) * Math.sin(x / (w * 0.6) + i * 0.12)); g.stroke(); } g.globalAlpha = 1;
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const x = w / 2 + i * TROU * u, y = h / 2 + j * TROU * u, q = 0.027 * u; g.fillStyle = 'rgba(255,246,222,.75)'; g.beginPath(); g.arc(x, y + q * 0.28, q * 1.14, 0, 7); g.fill(); g.fillStyle = '#4E3118'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = 'rgba(160,108,58,.9)'; g.beginPath(); g.arc(x, y + q * 0.42, q * 0.62, 0, 7); g.fill(); }
}
function feutre(g, w, h) { // une laine foulée : des fibres dans tous les sens, et quelques brins bleus
  const r = rand(83); g.fillStyle = '#F2EADB'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, a = r() * 7, l = 4 + r() * 13, b = r() * 1.6; g.strokeStyle = i % 37 === 0 ? '#7FA6C2' : r() < 0.5 ? '#CBB998' : '#FFFFFF'; g.globalAlpha = i % 37 === 0 ? 0.4 : 0.12 + r() * 0.2; g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * Math.cos(a), y + l * Math.sin(a), x + l * 1.6 * Math.cos(a + b), y + l * 1.6 * Math.sin(a + b)); g.stroke(); } g.globalAlpha = 1;
}
export const BOARD_ART = { 'board:liege': [520, 360, lieges], 'board:blanc': [560, 360, page], 'board:ardoise': [512, 374, slate], 'board:or': [96, 68, carte], 'board:atelier': [560, 420, bouleau], 'board:nuage': [512, 376, feutre] };

// ---------- Les post-it ----------
// Un post-it, droit, son milieu en (0, 0) : collé en haut, il se soulève vers le bas, et un coin du bas encore plus.
const curl = (u, v, side) => { const d = 1 - v, c = (side ? u : 1 - u) * d; return 0.008 + 0.022 * d * d + 0.085 * c ** 2.6; };
const cell = (slot, u, v) => [((slot % COLS) + 0.02 + u * 0.96) / COLS, 1 - (Math.floor(slot / COLS) + 0.02 + (1 - v) * 0.96) / ROWS]; // sa case dans la peinture (notePaint)
function paper(B, n, z, o = {}) { const side = n.pen % 2; B.add(grid(5, 5, (u, v) => [(u - 0.5) * SIDE, (v - 0.5) * SIDE, z + curl(u, v, side)]), { pat: 'image', uv: (p, [u, v]) => (o.blank ? cell(n.slot, 0.04 + u * 0.92, 0.94) : cell(n.slot, u, v)), col: '#FFFFFF', m: { fuzz: 0.25, glow: o.line ? 0 : FINE }, shade: o.shade || 1, at: o.at, rot: o.rot }); }
const HOLD = {
  punaise: (B, c, z) => punaise(B, 0, SIDE * 0.4, z + 0.006, c), aimant: (B, c, z) => aimant(B, 0, SIDE * 0.39, z + 0.008, c),
  ruban: (B, c, z, n) => B.add(grid(6, 1, (u, v) => [(u - 0.5) * 0.24, (v - 0.5) * 0.075, 0.004 * sin(u * 9)]), { at: [0.01, SIDE * 0.49, z + 0.017], rot: [0, 0, n.tilt > 0 ? -7 : 6], col: c, m: { fuzz: 0.35, glow: FINE } }), // (un bout de ruban en papier, posé de travers)
  pince: (B, c, z) => B.group({ at: [0, SIDE * 0.5 - 0.045, z + 0.012] }, () => { B.add(slab([[-0.085, 0], [0.085, 0], [0.06, 0.085], [-0.06, 0.085]], 0.05, 0.012, 2), { col: c, m: METAL }); B.add(tube([[-0.034, 0.05, 0.026], [-0.04, 0.12, 0.03], [-0.022, 0.155, 0.03], [0.022, 0.155, 0.03], [0.04, 0.12, 0.03], [0.034, 0.05, 0.026]], 0.0105, 6), { col: '#B98C45', m: { ...METAL, glow: FINE } }); }),
  // un tourillon, et la pince à linge qui y pend
  bois: (B, c, z) => { B.add(lathe([[0, 0], [0.03, 0], [0.03, 0.095], [0.022, 0.105], [0, 0.105]], 10), { at: [0, SIDE * 0.5 + 0.065, z - 0.03], rot: [90, 0, 0], col: CHENE, m: SATIN }); B.group({ at: [0, SIDE * 0.5 - 0.04, z + 0.03] }, () => { for (const s of [-1, 1]) B.add(rbox(0.05, 0.19, 0.022, 0.008, [1, 1, 1], 1), { at: [0, 0, s * 0.014], rot: [s * 2, 0, 0], col: c, m: SATIN }); B.add(tube([[-0.031, 0.018, 0.028], [0.031, 0.018, 0.028]], 0.0095, 6), { col: '#A9A59C', m: { ...METAL, glow: FINE } }); }); },
  // une grosse épingle en forme de patte
  coussinet: (B, c, z) => B.group({ at: [0, SIDE * 0.33, z + 0.018], size: 1.12 }, () => { const o = { col: c, m: { gloss: 0.42, glow: FINE } }; B.add(ball(0.04, 10), { at: [0, -0.012, 0], scale: [1.12, 0.84, 0.62], ...o }); for (const [x, y] of [[-0.05, 0.02], [-0.019, 0.046], [0.019, 0.046], [0.05, 0.02]]) B.add(ball(0.0175, 8), { at: [x, y, 0], scale: [1, 1.2, 0.8], ...o }); }),
};
// Un post-it et ce qui le tient ; more : un petit paquet.
export function note(B, k, n) {
  const M = MODELS[k], up = n.more ? 0.05 : 0;
  if (n.more) for (const [i, a, x] of [[0, 9, 0.02], [1, -7, -0.015], [2, 4, 0.01]]) paper(B, n, i * 0.014, { blank: true, shade: 0.86 + i * 0.04, rot: [0, 0, a], at: [x, -0.01, 0] });
  paper(B, n, up); HOLD[M.hold](B, M.pins[n.pen], up, n);
}
// Une patte toute simple, quand il n'y a plus rien à faire.
function patte(B, k) { const M = MODELS[k], o = { col: M.ink, m: { glow: FINE, gloss: k === 'or' ? 0.75 : 0 } }, [x0, y] = M.paw || [0, M.notes.y]; const pad = (x, v, a, b, r = 0) => B.add(slab(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * TAU; return [a * cos(t), b * sin(t)]; }), 0.006, 0.002, 1), { at: [x0 + x, y + v, M.z - 0.004], rot: [0, 0, r], ...o }); pad(0, -0.1, 0.17, 0.13); pad(-0.2, 0.06, 0.06, 0.085, 22); pad(-0.075, 0.15, 0.062, 0.09, 6); pad(0.075, 0.15, 0.062, 0.09, -6); pad(0.2, 0.06, 0.06, 0.085, -22); }
// Tous les post-it posés, d'un seul morceau.
export function notes(B, k, list) { if (!list.length) { patte(B, k); return; } for (const n of list) { const [x, y] = spotOf(k, n); B.group({ at: [x, y, MODELS[k].z], rot: [0, 0, n.tilt] }, () => note(B, k, n)); } }
// Leur papier : une case par place ; de l'écriture qu'on devine (le texte se lit dans la vue en grand), ou « +4 ».
export const NOTE_ART = [384, 288];
export const notePaint = (list) => (g, w, h) => {
  const c = w / COLS;
  for (const n of list) {
    const x = (n.slot % COLS) * c, y = Math.floor(n.slot / COLS) * c, r = rand(77 + n.pen * 13 + n.paper); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, c, c); g.clip(); g.fillStyle = PAPERS[n.paper]; g.fillRect(0, 0, c, c);
    const s = g.createLinearGradient(0, 0, 0, c); s.addColorStop(0, 'rgba(70,45,20,.13)'); s.addColorStop(0.2, 'rgba(70,45,20,.02)'); s.addColorStop(0.75, 'rgba(255,255,255,.18)'); s.addColorStop(1, 'rgba(255,255,255,.34)'); g.fillStyle = s; g.fillRect(0, 0, c, c);
    if (n.more) { g.fillStyle = '#3B332E'; g.font = '700 ' + Math.round(c * (n.more > 9 ? 0.44 : 0.54)) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + Math.min(99, n.more), c / 2, c * 0.58); } else {
      g.strokeStyle = 'rgba(52,44,40,.74)'; g.lineWidth = c * 0.046; g.lineCap = g.lineJoin = 'round'; const rows = 2 + (n.pen % 2);
      for (let i = 0; i < rows; i++) { const Y = c * (0.42 + i * 0.185), L = c * (i === rows - 1 ? 0.3 + r() * 0.18 : 0.6 + r() * 0.12), X = c * 0.15, f = r() * 6; g.beginPath(); for (let q = 0; q <= L; q += 2) { const y2 = Y + c * 0.03 * Math.sin(q / (c * 0.022) + f) * (0.55 + 0.45 * Math.sin(q / (c * 0.07) + f * 2)); if (q) g.lineTo(X + q, y2); else g.moveTo(X, y2); } g.stroke(); } }
    g.restore();
  }
};
