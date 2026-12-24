// Sa table basse et ce qu'il y a dessus, pour chaque activité du pomodoro : ce qui reste posé (benchOf), et ce qu'il tient ou
// fait bouger (TOOLS ; crafts.js dit où). Mesures : celles du chat (165 de haut debout) ; la table part de son bord, z = 0, du côté
// du chat ; le reste a son zéro là où il pose, ou là où on le tient. Module pur (testé dans scripts/r3dWorks.test.mjs).
import { CANVAS, CHEST, CUBE, DOCK, HEART, heartAt, KIT, PALETTE, TOP } from './crafts.js';
import { arc, ball, beam, BRASS, builder, drum, grid, lathe, rbox, slab, star, tube } from './geo.js';
import { mugIn } from './props.js';
import { COVER } from './soft.js';
import { rrect } from './tables.js';
import { OBJ, pot } from './things.js';

const U = 0.02, WAX = { gloss: 0.32 }, METAL = { gloss: 0.75 }, ENAMEL = { gloss: 0.5 }, FELT = { fuzz: 0.8 }, CLOTH = { fuzz: 0.5 };
const OAK = '#B97F50', DARK = '#6E4630', CREAM = '#F0E2C6', RED = '#A83E33', GOLD = '#C99A3E';
// Un atelier où l'on mesure en k : les motifs gardent leur grain.
const scaled = (B, k) => { const m = (v) => v * k, W = { add(g, o = {}) { const ax = o.axis ?? 0; B.add(g, { ...o, at: (o.at || [0, 0, 0]).map(m), scale: (o.scale || [1, 1, 1]).map(m), ...(o.pat && !o.uv ? { uv: (p, s) => (s || [p[ax], p[(ax + 1) % 3] + 0.73 * p[(ax + 2) % 3]]).map(m) } : null) }); return W; }, group(o, fn) { B.group({ ...o, at: (o.at || [0, 0, 0]).map(m) }, () => fn(W)); return W; } }; return W; };
const made = (fn) => () => { const B = builder(); fn(scaled(B, U), B); return B.out(); };
// Un objet de la pièce (en mesures de la pièce), posé ici, k fois plus grand.
const put = (B, make, at, k = 1, a = 0) => B.group({ at, rot: [0, a, 0] }, (W) => make(scaled(W, k / U)));
const paw = (B, at, r, o, rot = [0, 0, 0]) => B.group({ at, rot }, () => { B.add(ball(r, 12), { at: [0, -0.42 * r, 0], scale: [1.08, 0.86, 0.26], ...o }); for (const [x, y] of [[-1.12, 0.45], [-0.42, 1.05], [0.42, 1.05], [1.12, 0.45]]) B.add(ball(r * 0.4, 10), { at: [x * r, y * r, 0], scale: [1, 1.18, 0.42], ...o }); });
const line = (pts, r, o, closed = false, seg = 6) => [tube(pts, r, seg, closed), o];
const heart = (k, n = 40) => Array.from({ length: n }, (_, i) => heartAt(1 - (i + 0.5) / n, k)); // (sens direct)
const FISH = [...arc(0, 0, 4.4, 28, 332, 14, 2.7), [7.6, -2.7], [6.8, 0], [7.6, 2.7]]; // un poisson, nez à gauche
const egg = (B, r, at, o, seg = 14) => B.add(ball(r[0], seg), { at, ...o, scale: [1, r[1] / r[0], r[2] / r[0]] });

// ---------- La table, et le tapis dessous ----------
export const table = made((B) => {
  const W = 120, D = 38, o = { col: OAK, pat: 'bois', m: WAX }, x = W / 2 - 9;
  B.add(slab(rrect(W, D, 9), 3.2, 1.2), { at: [0, TOP - 1.6, D / 2], rot: [-90, 0, 0], ...o });
  for (const z of [5.5, D - 5.5]) B.add(rbox(W - 22, 4.6, 2.2, 0.8, [6, 1, 1], 2), { at: [0, TOP - 5.2, z], ...o, shade: 0.8 }); for (const s of [-1, 1]) B.add(rbox(2.2, 4.6, D - 13, 0.8, [1, 1, 2], 2), { at: [s * x, TOP - 5.2, D / 2], axis: 2, ...o, shade: 0.8 });
  for (const s of [-1, 1]) for (const z of [6, D - 6]) B.add(lathe([[0, 0], [2, 0], [2.3, 0.6], [3.9, 20], [4, TOP - 3.4], [0, TOP - 3.4]], 14), { at: [s * x, 0, z], col: DARK, pat: 'bois', axis: 1, m: WAX });
});
// Un tapis de laine, rond, en rangs de couleur (m.glow : pas de trait entre deux rangs) ; le trait de son bord vient d'un fond plat, dessous.
export const mat = made((B) => { const N = 9; for (let i = 0; i < N; i++) { const r = 4 + i * 8; B.add(tube(Array.from({ length: 56 }, (_, j) => { const a = (j / 56) * 2 * Math.PI; return [r * 1.02 * Math.sin(a), 0, r * 0.86 * Math.cos(a)]; }), 5, 6, true), { at: [0, -0.95, 0], scale: [1, 0.19, 1], col: [CREAM, CREAM, CREAM, CREAM, CREAM, '#C98A66', CREAM, '#86A08F', '#6E8A7C'][i], shade: 0.95 + 0.05 * (i % 2), m: { fuzz: 0.75, glow: 0.32 } }); } B.add(lathe([[0, -0.4], [73.2, -0.4], [74.2, 0], [73.2, 0.4], [0, 0.4]], 56), { at: [0, -1.4, 0], scale: [1, 1, 0.853], col: '#6E8A7C', m: { fuzz: 0.75 } }); });

// ---------- Ce qui est posé ----------
const cup = (B, at, a) => put(B, mugIn, at, 1, a);
const jar = (B, at, col) => B.group({ at }, () => { B.add(lathe([[0, 0], [5, 0], [5.6, 0.7], [5.8, 9.6], [5.5, 10.4], [5, 10.4], [4.9, 3], [0, 2.6]], 24), { col, m: ENAMEL }); B.add(tube(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 6.2832; return [5.85 * Math.sin(a), 6.6, 5.85 * Math.cos(a)]; }), 0.55, 5, true), { col: CREAM, m: ENAMEL }); });
const spool = (B, at, col, rot = [0, 0, 0]) => B.group({ at, rot }, () => { for (const y of [0, 7]) B.add(lathe(drum(3.5, 1.2, 0.5), 20), { at: [0, y, 0], col: '#D8B27C', m: WAX }); B.add(lathe([[0, 1], [2.7, 1], [2.95, 2.4], [2.95, 5.8], [2.7, 7.1], [0, 7.1]], 20), { col, m: FELT }); for (let i = 0; i < 5; i++) B.add(tube(Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * 6.2832; return [2.98 * Math.sin(a), 1.9 + i * 1.05 + 0.4 * Math.sin(a), 2.98 * Math.cos(a)]; }), 0.3, 4, true), { col, shade: 0.8, m: FELT }); });
const STILL = {
  // ses livres, sa tasse, une gomme
  ecrire(B) { put(B, OBJ.livres, [-42, 0, 18], 0.86, 16); cup(B, [43, 6.3, 17], -10); B.group({ at: [29, 1.4, 27], rot: [0, 24, 0] }, () => { B.add(rbox(5.4, 2.6, 3.4, 0.7, [1, 1, 1], 3), { at: [-1.6, 0, 0], col: '#F3EDE2', m: { fuzz: 0.2 } }); B.add(rbox(4.6, 2.8, 3.6, 0.5, [1, 1, 1], 2), { at: [2.4, 0, 0], col: '#5F8F9E', m: { gloss: 0.15 } }); }); },
  // sa tasse, une assiette de biscuits en poisson
  pc(B) {
    cup(B, [-44, 6.3, 19], 25); B.group({ at: [43, 0, 18] }, () => { B.add(lathe([[0, 0], [5.4, 0], [6, 0.5], [10.4, 1.7], [10.8, 2.2], [10.4, 2.5], [6, 1.5], [0, 1.3]], 30), { col: '#F3EEE2', m: ENAMEL }); B.add(tube(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.2832; return [10.6 * Math.sin(a), 2.15, 10.6 * Math.cos(a)]; }), 0.35, 5, true), { col: '#5B87A6', m: ENAMEL });
      for (const [x, y, z, a, k] of [[-2.5, 2.4, 1.5, 20, 1], [3.4, 2.5, -2, -140, 0.95], [0.6, 4.1, 0.4, 75, 0.95]]) B.add(slab(FISH, 1.7, 0.6), { at: [x, y, z], rot: [-90, a, 0], scale: [0.86 * k, 0.86 * k, 1], col: '#D39A55', m: { fuzz: 0.35 } }); });
  },
  // sa souris en peluche, qui écoute ; une bougie
  lire(B) {
    put(B, OBJ.souris, [-43, 0, 17], 0.9, 6); B.group({ at: [44, 0, 18] }, () => { B.add(lathe([[0, 0], [6.4, 0], [7.6, 0.6], [8.4, 2], [8, 2.2], [6.6, 1.1], [0, 1]], 28), { col: BRASS, m: METAL }); B.add(tube(arc(9.4, 0, 2.2, -160, 160, 12).map(([x, y]) => [x, y + 2.2, 0]), 0.55, 6), { col: BRASS, m: METAL });
      B.add(lathe([[0, 0.9], [3, 0.9], [3.1, 1.6], [2.9, 11], [2.5, 11.6], [1.4, 11.1], [0, 10.8]], 20), { col: '#F6EBCF', m: { gloss: 0.25 }, def: [(p) => { if (p[1] > 10) p[1] += 0.6 * Math.sin(p[0] * 1.7 + 1); }] }); for (const [a, l] of [[0.6, 4.4], [2.5, 6], [4.3, 3.2]]) B.add(tube([[2.8 * Math.sin(a), 11.2, 2.8 * Math.cos(a)], [3.05 * Math.sin(a), 11 - l * 0.6, 3.05 * Math.cos(a)], [3.02 * Math.sin(a), 11 - l, 3.02 * Math.cos(a)]], (u) => 0.42 + 0.3 * u, 6), { col: '#F6EBCF', m: { gloss: 0.25 } });
      B.add(tube([[0, 10.6, 0], [0.1, 12, 0], [0.4, 13, 0.1]], 0.2, 5), { col: '#2B2020' }); B.add(lathe([[0, 0], [0.9, 0.7], [1.35, 1.9], [1.1, 3.4], [0.5, 5.1], [0, 6.2]], 14), { at: [0.35, 12.3, 0.1], col: '#FFD27A', m: { glow: 1 } }); });
  },
  // son chevalet de table ; ses pinceaux dans un pot, ses tubes de couleur
  peindre(B) {
    const w = { col: '#B98A5A', pat: 'bois', m: WAX }, [x, y, z] = CANVAS.at, h = y - TOP, low = h - CANVAS.h / 2; B.group({ at: [x, 0, z], rot: [0, CANVAS.yaw, 0] }, () => {
      for (const s of [-1, 1]) B.add(beam([s * 10.5, 0.7, 2.6], [s * 3, h + 14.5, -5.4], 1.7, 1.7, 0.4), w); B.add(beam([0, 0.7, -12.5], [0, h + 12.5, -5.8], 1.7, 1.7, 0.4), { ...w, shade: 0.86 });
      B.add(beam([-13.5, low - 1.1, 1.9], [13.5, low - 1.1, 1.9], 3.4, 1.6, 0.5), w); B.add(beam([-13.5, low - 0.1, 3.7], [13.5, low - 0.1, 3.7], 0.7, 1.7, 0.3), { ...w, shade: 1.06 }); B.add(rbox(4.6, 2.2, 3, 0.6, [1, 1, 1], 2), { at: [0, h + 12.9, -3.9], col: BRASS, m: METAL }); });
    jar(B, [-45, 0, 21], '#5F7F8A'); for (const [a, b, l, c] of [[14, 10, 21, '#C24F3A'], [-13, 24, 19, '#E9A02F'], [6, -20, 22.5, '#5B8A55']]) B.group({ at: [-45, 2.6, 21], rot: [b, 0, a] }, () => { B.add(tube([[0, 0, 0], [0, l - 6, 0]], 0.62, 7), { col: '#C9A26B', m: WAX }); B.add(tube([[0, l - 6.4, 0], [0, l - 3.6, 0]], 0.8, 8), { col: '#C9CED6', m: METAL }); B.add(lathe([[0, 0], [0.85, 0.2], [1.15, 1.7], [0.7, 3.6], [0, 4.6]], 10), { at: [0, l - 3.8, 0], col: c, m: { fuzz: 0.5 } }); });
    for (const [x1, z1, a, c] of [[-24, 30, 24, '#C24F3A'], [-12, 32.5, -12, '#4C97A0']]) B.group({ at: [x1, 1.5, z1], rot: [0, a, 0] }, () => { B.add(tube([[-6, 0, 0], [-4.4, 0, 0], [3.4, 0, 0], [4.4, 0, 0]], (u) => (u < 0.1 ? 0.5 : 1.45), 10), { scale: [1, 0.8, 1], def: [(p) => { const k = Math.max(0, -(p[0] + 1) / 6); p[1] *= 1 - 0.75 * k; p[2] *= 1 + 0.35 * k; }], col: '#E7E2D8', m: { gloss: 0.4 } }); B.add(tube([[-1.6, 0, 0], [2.4, 0, 0]], 1.52, 10), { scale: [1, 0.82, 1.02], col: c, m: { gloss: 0.3 } }); B.add(tube([[4.2, 0, 0], [6.2, 0, 0]], 0.85, 8), { col: '#3A3438', m: { gloss: 0.3 } }); });
  },
  // le pot de sa plante, un cactus, un transplantoir
  jardiner(B) {
    put(B, (W) => pot(W, 0.155, 0.225, 0.28), [-25, 0, 17]); B.add(lathe([[0, 0], [8.4, 0], [10.8, 0.5], [11.4, 1.6], [10.8, 1.8], [0, 1.2]], 28), { at: [-25, 0, 17], col: '#9C5537', m: { fuzz: 0.18 } }); put(B, OBJ.cactus, [47, 0, 15], 0.62, 30);
    B.group({ at: [22, 1.1, 31.5], rot: [0, -16, 0] }, () => { B.add(tube([[2, 0, 0], [5, 0.3, 0], [11, 0.3, 0]], (u) => 0.9 + 0.35 * Math.sin(u * 3), 8), { col: RED, m: WAX }); B.add(tube([[3, 0.2, 0], [-1, 1, 0]], 0.45, 6), { col: '#B9C0C6', m: METAL }); B.add(grid(8, 6, (u, v) => { const x = -1 - 9.5 * u, s = (2 * v - 1) * 2.8 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.35) / 0.65) ** 2.2)); return [x, 0.9 - 0.7 * u + 0.1 * s * s, s]; }), { col: '#B9C0C6', m: METAL }); B.add(grid(8, 6, (u, v) => { const x = -1 - 9.5 * u, s = (2 * v - 1) * 2.8 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.35) / 0.65) ** 2.2)); return [x, 0.75 - 0.7 * u + 0.1 * s * s, s]; }, { flip: true }), { col: '#8F979E', m: METAL }); });
  },
  // ses bobines, sa pelote à épingles en tomate, deux petits cœurs déjà finis
  coudre(B) {
    spool(B, [47, 0, 13], '#C24F3A'); spool(B, [38, 0, 22], '#E0B23E'); spool(B, [49, 4.1, 27], '#4C97A0', [90, 0, 62]);
    B.group({ at: [-46, 0, 14] }, () => { B.add(ball(8, 24, 0.72), { at: [0, 5.6, 0], col: '#C4452F', m: FELT, def: [(p) => { const a = Math.atan2(p[0], p[2]), k = 1 - 0.07 * Math.abs(Math.cos(a * 3)) ** 6 * (1 - Math.abs(p[1]) / 9); p[0] *= k; p[2] *= k; if (p[1] > 0) p[1] -= 1.5 * Math.exp(-(p[0] * p[0] + p[2] * p[2]) / 6); }] }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 360; B.add(slab([[0, -1], [4.4, -0.7], [5.6, 0], [4.4, 0.7], [0, 1]], 0.5, 0.2, 2), { at: [0, 10.1, 0], rot: [-90, a, 0], def: [(p) => { p[2] -= 0.05 * p[0] * p[0]; }], col: '#5B8A55', m: FELT }); }
      for (const [a, b, c] of [[24, 60, '#F0E2C6'], [31, 200, '#5B87A6'], [16, 300, '#E0B23E']]) B.group({ at: [0, 5, 0], rot: [a, b, 0] }, () => { B.add(tube([[0, 4, 0], [0, 10.4, 0]], 0.2, 5), { col: '#C9CED6', m: METAL }); B.add(ball(0.95, 10), { at: [0, 10.8, 0], col: c, m: ENAMEL }); }); });
    [[-37, 6.5, 26, -34, 12, '#7F9FB5'], [-23, 2.6, 28, -90, 24, '#E0B23E']].forEach(([x, y, z, tip, a, c]) => B.group({ at: [x, y, z], rot: [tip, a, 0] }, () => { for (const f of [1, -1]) B.add(plush(0.52, f), { col: c, m: FELT }); for (let i = 0; i < 14; i++) { const p = heartAt((i + 0.25) / 14, 0.4), q = heartAt((i + 0.7) / 14, 0.4); B.add(tube([[...p, 1.7], [...q, 1.7]], 0.2, 4), { col: '#FFF6E4', m: CLOTH }); } }));
  },
  // son coffre à jouets, ouvert ; à gauche, ses anneaux à empiler
  ranger(B) {
    const { x, z, w, h, d } = CHEST, o = { col: '#4F8C8E', pat: 'bois', m: WAX }, e = 1.6, gold = { col: BRASS, m: METAL }; B.group({ at: [x, 0, z] }, () => {
      for (const s of [-1, 1]) { B.add(rbox(w, h - 0.8, e, 0.5, [4, 2, 1], 2), { at: [0, 0.8 + (h - 0.8) / 2, s * (d - e) / 2], ...o }); B.add(rbox(e, h - 0.8, d - 2 * e + 0.6, 0.5, [1, 2, 3], 2), { at: [s * (w - e) / 2, 0.8 + (h - 0.8) / 2, 0], axis: 2, ...o, shade: 0.94 }); } B.add(rbox(w - 1, 1.4, d - 1, 0.4, [2, 1, 2], 1), { at: [0, 1.3, 0], ...o, shade: 0.62 });
      for (const s of [-1, 1]) for (const t of [-1, 1]) { B.add(rbox(3, h - 0.4, 0.7, 0.3, [1, 2, 1], 1), { at: [s * (w / 2 - 1.3), h / 2 + 0.2, t * (d / 2 + 0.12)], ...gold }); B.add(rbox(0.7, h - 0.4, 3, 0.3, [1, 2, 1], 1), { at: [s * (w / 2 + 0.12), h / 2 + 0.2, t * (d / 2 - 1.3)], ...gold }); B.add(ball(1.5, 10, 0.8), { at: [s * (w / 2 - 2), 1.1, t * (d / 2 - 2)], ...gold }); }
      B.add(slab(star(5, 0.52), 1, 0.4, 2), { at: [0, h / 2, d / 2 + 0.35], col: '#F4E3B4', m: ENAMEL }); B.add(tube([[w / 2 + 0.2, h - 0.2, -d / 2 + 2], [w / 2 + 0.2, h - 0.2, d / 2 - 2]], 0.75, 8), gold); });
    B.group({ at: [-47, 0, 17] }, () => { B.add(lathe([[0, 0], [7.4, 0], [8, 0.6], [7.9, 1.6], [7.2, 2.1], [0, 2.1]], 26), { col: '#D8B27C', m: WAX }); B.add(lathe([[0, 2], [1.7, 2], [1.4, 17], [0, 17.4]], 12), { col: '#D8B27C', m: WAX }); [[6.9, 4.3, '#C24F3A'], [6, 8, '#E9A02F'], [5.1, 11.2, '#6E9A5C'], [4.2, 14, '#4C97A0']].forEach(([r, y, col]) => B.add(tube(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.2832; return [(r - 2) * Math.sin(a), y, (r - 2) * Math.cos(a)]; }), 2.05, 9, true), { scale: [1, 1, 1], col, m: ENAMEL })); B.add(ball(2.5, 14), { at: [0, 18, 0], col: '#C24F3A', m: ENAMEL }); });
  },
  // un petit canard à roulettes, qui regarde ; deux livres d'images
  cubes(B) {
    B.group({ at: [-46, 0, 15], rot: [0, -48, 0] }, () => { const y = { col: '#EFC04A', m: ENAMEL }, w = { col: '#B9563F', m: ENAMEL };
      B.add(rbox(17, 1.8, 8.4, 0.7, [3, 1, 2], 2), { at: [0, 3, 0], col: '#5B9A92', m: WAX }); for (const s of [-1, 1]) for (const t of [-1, 1]) B.group({ at: [s * 5.6, 2.3, t * 4.8], rot: [90, 0, 0] }, () => { B.add(lathe(drum(2.3, 1.5, 0.4), 16), { at: [0, -0.75, 0], ...w }); B.add(ball(0.8, 8, 0.6), { at: [0, t * 0.8, 0], col: CREAM, m: ENAMEL }); });
      egg(B, [6.6, 4.9, 4.9], [-0.4, 8.2, 0], y, 18); B.add(lathe([[0, 0], [2.6, 0.6], [2, 3], [0, 5]], 12), { at: [-5.6, 8.6, 0], rot: [0, 0, 42], scale: [1, 1, 0.8], ...y }); egg(B, [4.2, 4, 3.9], [4.4, 14.4, 0], y, 18); egg(B, [2.2, 0.9, 1.9], [8.6, 13.6, 0], { col: '#E07B34', m: ENAMEL }, 12);
      for (const t of [-1, 1]) { egg(B, [4, 2.9, 1.2], [-1.2, 8.8, t * 4.5], { ...y, shade: 0.93 }, 12); B.add(ball(0.75, 8), { at: [6.4, 15.6, t * 2.7], col: '#2B2130', m: { gloss: 0.6 } }); } });
  },
  // sa veilleuse en lune, un verre de lait et sa paille
  plier(B) {
    B.group({ at: [-46, 0, 15] }, () => { B.add(lathe([[0, 0], [6.6, 0], [7, 0.6], [6.6, 1.8], [2.4, 2.6], [0, 2.8]], 26), { col: '#C39A66', pat: 'bois', m: WAX }); B.add(grid(14, 26, (u, v) => { const a = (52 + 256 * v) / 57.3, r = 0.35 + 3.5 * Math.sin(Math.PI * v) ** 0.85, b = u * 6.2832, k = 6.6 + r * Math.cos(b); return [k * Math.cos(a), k * Math.sin(a), 0.86 * r * Math.sin(b)]; }, { closeU: true, flip: true }), { at: [1.2, 12.4, 0], rot: [0, 12, 22], col: '#F6C54E', m: { gloss: 0.25, glow: 0.42 } }); B.add(slab(star(2.4, 0.5), 1.4, 0.5, 2), { at: [6.6, 15.8, 1], rot: [0, 8, 10], col: '#FFF0B8', m: { glow: 0.8 } }); B.add(tube([[4.4, 2, 0], [6.2, 8, 0.4], [6.6, 14, 0.8]], 0.35, 5), { col: BRASS, m: METAL }); });
    B.group({ at: [46, 0, 15] }, () => { B.add(lathe([[0, 0], [5.1, 0], [5.5, 0.8], [6.1, 12.6], [6, 13.2], [5.7, 13.2], [5.6, 12.6]], 28), { glass: true, col: '#DCE9EE', m: { fuzz: 0.12 } }); B.add(lathe([[0, 0.7], [5, 0.7], [5.6, 9.8], [5.2, 10.2], [0, 10.2]], 26), { col: '#FBF6EA', m: { gloss: 0.3 } }); B.add(tube([[-1.6, 1.6, 0], [1.6, 14.4, 0], [2.2, 16, 0], [6.4, 18.4, 0]], 0.8, 8), { col: '#D9584A', c2: '#FBF3E4', pat: 'rayures', uv: (p) => [p[1] * 0.45, 0], m: ENAMEL }); paw(B, [0, 6, 5.75], 1.9, { col: '#E9A7A0', m: ENAMEL }); });
  },
  // le ber de son voilier, la boîte de ses pièces, son plan, sa colle, ses pots de peinture
  maquette(B) {
    const o = { col: '#B98550', m: WAX }, U1 = [[-6, 0], [6, 0], [6, 4.4], [4.6, 4.4], [3.4, 2.1], [0, 1.2], [-3.4, 2.1], [-4.6, 4.4], [-6, 4.4]];
    B.group({ at: [DOCK.x, 0, DOCK.z], rot: [0, DOCK.yaw, 0] }, () => { B.add(rbox(15, 1, 4, 0.3, [2, 1, 1], 1), { at: [0, 0.5, 0], ...o, pat: 'bois' }); for (const s of [-1, 1]) B.add(slab(U1, 1.5, 0.3, 1), { at: [s * 5.4, 0, 0], rot: [0, 90, 0], ...o }); });
    B.group({ at: [KIT[0], 0, KIT[1]], rot: [0, 8, 0] }, () => { const c = { col: '#E2B566', m: { fuzz: 0.35 } }, h = 8.4; for (const s of [-1, 1]) { B.add(rbox(20, h, 0.9, 0.3, [3, 2, 1], 1), { at: [0, h / 2, s * 7.2], ...c }); B.add(rbox(0.9, h, 14.4, 0.3, [1, 2, 2], 1), { at: [s * 9.6, h / 2, 0], ...c, shade: 0.93 }); B.add(rbox(4.6, 0.5, 14, 0.2, [1, 1, 1], 1), { at: [s * 11.4, h - 0.9, 0], rot: [0, 0, s * -28], ...c, shade: 1.04 }); } B.add(rbox(19, 0.9, 14, 0.3, [1, 1, 1], 1), { at: [0, 0.6, 0], ...c, shade: 0.7 });
      B.group({ at: [0, 4.2, 7.75] }, () => { B.add(rbox(15, 6.4, 0.3, 0.1, [1, 1, 1], 1), { col: '#4C97A0', m: { gloss: 0.3 } }); B.add(slab([[-4.6, -1.2], [-3.2, -2.6], [3, -2.6], [5, -1.2]], 0.4, 0.1, 1), { at: [0, 0, 0.2], col: '#D2503E', m: ENAMEL }); B.add(slab([[-0.4, -0.8], [-0.4, 2.6], [-3.8, -0.8]], 0.4, 0.1, 1), { at: [0, 0, 0.2], col: '#FFF6E4', m: ENAMEL }); B.add(slab([[0.3, 1.9], [0.3, -0.8], [3.3, -0.8]].reverse(), 0.4, 0.1, 1), { at: [0, 0, 0.2], col: '#F3C65F', m: ENAMEL }); });
      B.add(tube([[-6, 2, -3], [5, 10.4, -5]], 0.5, 6), { col: '#D8B27C', m: WAX }); B.add(tube([[4, 2, 1], [-2, 10, -2]], 0.4, 6), { col: '#D8B27C', m: WAX }); B.add(rbox(5, 1, 3, 0.3, [1, 1, 1], 1), { at: [3.4, 8, 2], rot: [18, 24, 30], col: '#C98F54', m: WAX }); });
    B.group({ at: [-6, 0.2, 13], rot: [0, 5, 0] }, () => { B.add(rbox(29, 0.3, 19, 0.14, [2, 1, 2], 1), { col: '#3F6E9E', m: { fuzz: 0.2 } }); const w = (p, r = 0.22) => B.add(tube(p.map(([x, z]) => [x, 0.16, z]), r, 4), { col: '#DCEBF5', m: { fuzz: 0.1 } });
      w([[-9, 4], [-7, 7], [6, 7], [9.5, 3.6], [-9, 4]], 0.26); w([[0, 4], [0, -7.4]]); w([[-0.8, 2.6], [-0.8, -6.6], [-7.4, 2.6], [-0.8, 2.6]]); w([[0.8, -5], [0.8, 2.4], [7.6, 2.4], [0.8, -5]]); w([[11.8, -7], [11.8, 7]]); w([[11, -7], [12.6, -7]]); w([[11, 7], [12.6, 7]]); w([[-12.6, -7.4], [-7.6, -7.4]]); w([[-12.6, -5.6], [-9, -5.6]]); });
    B.group({ at: [12, 1.5, 24], rot: [0, -24, 0] }, () => { B.add(lathe([[0, -4], [1.5, -4], [1.6, 2.6], [0.6, 3.6]], 14), { rot: [0, 0, -90], col: '#F3C65F', m: ENAMEL }); B.add(lathe([[0.6, 3.4], [0.7, 4.4], [0.35, 6.4], [0, 6.5]], 12), { rot: [0, 0, -90], col: '#C24F3A', m: ENAMEL }); });
    for (const [x, z, col] of [[51, 7, '#C24F3A'], [54, 14, '#4C97A0']]) B.group({ at: [x, 0, z] }, () => { B.add(lathe(drum(3.1, 5, 0.4), 22), { col: '#E9E2D2', m: METAL }); B.add(lathe([[0, 5.1], [2.6, 5.1]].reverse(), 20), { col, m: { gloss: 0.6 } }); B.add(lathe([[3.14, 1.2], [3.2, 1.3], [3.2, 3.6], [3.14, 3.7]], 22), { col, m: ENAMEL }); });
  },
};
// Un cœur rembourré : une face (f : 1 devant, -1 derrière), k fois la taille du grand ; uv : à plat, de 0 à 1.
function plush(k = 1, f = 1) {
  const N = 48, R = 8, g = grid(N, R, (u, v) => { const [x, y] = heartAt(f > 0 ? u : 1 - u, k * Math.sin((v * Math.PI) / 2) ** 0.9), z = HEART.d * k * Math.pow(Math.max(0, 1 - v ** 3.2), 0.5); return [x, y, f * z]; }, { closeU: true });
  for (let i = 0; i < g.P.length / 3; i++) { g.UV[i * 2] = 0.5 + g.P[i * 3] / (HEART.w * k); g.UV[i * 2 + 1] = 0.5 + g.P[i * 3 + 1] / (HEART.h * k); } return g;
}
// Tout ce qui est posé sur sa table, d'un seul tenant (y : depuis le sol).
export const benchOf = (id) => made((B) => B.group({ at: [0, TOP, 0] }, () => STILL[id](B)))();

// ---------- Ce qu'il tient, ou fait bouger ----------
const leaf = (B, [x, y, z], L, W, tip, turn, col) => B.group({ at: [x, y, z], rot: [tip, turn, 0] }, () => { const f = (d, flip) => grid(6, 10, (u, v) => { const s = 2 * u - 1, w = W * Math.sin(Math.PI * Math.min(1, 0.04 + v * 0.96) ** 0.72) ** 0.8; return [s * w, L * v - 0.02 * L * v * v * 10 * 0.3 + d * 0.2, 0.22 * w * s * s + L * 0.34 * v * v + d]; }, { flip }); B.add(f(0.1, false), { col, m: { gloss: 0.22 } }); B.add(f(-0.1, true), { col, shade: 0.78, m: { gloss: 0.1 } }); B.add(tube(Array.from({ length: 6 }, (_, i) => { const v = i / 5; return [0, L * v - 0.06 * L * v * v, 0.22 + L * 0.34 * v * v]; }), (u) => 0.3 * (1 - 0.7 * u), 5), { col: '#A9C27A' }); });
const thread = made((B) => { B.add(lathe([[0, 0], [0.26, 0], [0.26, 1], [0, 1]], 6), { col: '#FFF6E4', m: CLOTH }); });
export const TOOLS = {
  // l'ordinateur : zéro au milieu de sa base ; son couvercle nous montre une patte, un poisson, un cœur
  laptop: made((B) => {
    const alu = { col: '#8793A3', m: { gloss: 0.42 } }; B.add(rbox(35, 1.7, 22, 0.75, [4, 1, 3], 3), { at: [0, 0.85, 0], ...alu }); B.add(rbox(30, 0.4, 10, 0.18, [2, 1, 1], 1), { at: [0, 1.68, 2.6], col: '#343A42', m: { gloss: 0.2 } }); B.add(rbox(9, 0.3, 5.4, 0.14, [1, 1, 1], 1), { at: [0, 1.7, -6.6], col: '#A3AEBB', m: { gloss: 0.5 } });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) B.add(rbox(2.7, 0.7, 2.5, 0.28, [1, 1, 1], 1), { at: [-13 + i * 3.25 + (r - 1) * 0.5, 2, -0.7 + r * 3.2], col: '#4B535E', m: { gloss: 0.15 } });
    B.add(tube([[-13, 1.5, 11], [13, 1.5, 11]], 0.9, 8), { col: '#8E959E', m: { gloss: 0.4 } });
    B.group({ at: [0, 1.6, 11], rot: [17, 0, 0] }, () => { B.add(rbox(35, 22, 1.3, 0.6, [4, 3, 1], 3), { at: [0, 11.4, 0], ...alu }); B.add(rbox(31.5, 18.4, 0.4, 0.15, [1, 1, 1], 1), { at: [0, 11.8, -0.6], col: '#CDE7F2', m: { gloss: 0.3 } }); const w = { col: '#F7F3EA', m: ENAMEL }; paw(B, [0, 11.2, 0.66], 3.3, w); });
    B.group({ at: [0, 1.6, 11], rot: [17, 0, 0] }, () => { B.add(slab(FISH, 0.3, 0.1, 1), { at: [-11.4, 5.6, 0.76], rot: [0, 0, 24], scale: [0.72, 0.72, 1], col: '#E88A3C', m: ENAMEL }); B.add(slab(heart(1), 0.3, 0.1, 1), { at: [12, 16.6, 0.76], rot: [0, 0, -14], scale: [0.2, 0.2, 1], col: '#C4453A', m: ENAMEL }); });
  }),
  // le gros livre, debout : zéro au bas du dos ; il s'ouvre vers le chat, on en voit la couverture
  book: made((B) => {
    const o = { col: RED, m: { fuzz: 0.25, gloss: 0.12 } }, gold = { col: GOLD, m: { gloss: 0.72 } }, H = 29; B.add(rbox(4.2, H, 2, 0.95, [1, 3, 1], 4), { at: [0, H / 2, 0.5], ...o, shade: 0.9 }); for (const y of [4, 7.6, 21.4, 25]) B.add(rbox(4.5, 0.9, 2.4, 0.4, [1, 1, 1], 2), { at: [0, y, 0.62], ...gold });
    for (const s of [-1, 1]) B.group({ at: [0, 0, 0], rot: [0, s * 16, 0] }, () => {
      B.add(rbox(24.6, H, 1.5, 0.6, [4, 4, 1], 3), { at: [s * 13, H / 2, 0], ...o }); for (let i = 0; i < 3; i++) B.add(rbox(22.4 - i * 0.5, H - 2.4, 1, 0.3, [3, 3, 1], 1), { at: [s * (12 - i * 0.2), H / 2, -1.1 - i * 0.85], col: '#F4ECD8', shade: 1 - 0.06 * (i % 2) });
      const x = s * 13.4, a = 9.4, b = 11.8, R = (k, e) => rrect((a - k) * 2, (b - k) * 2, e, 4).map(([p, q]) => [x + p, H / 2 + q, 0.85]); B.add(...line(R(0, 2.4), 0.42, gold, true)); B.add(...line(R(1.5, 1.6), 0.22, gold, true));
      if (s > 0) paw(B, [x, H / 2 + 0.4, 0.75], 4, gold); else { B.add(slab(FISH, 0.8, 0.3, 2), { at: [x + 1.2, H / 2, 0.85], rot: [0, 0, 0], scale: [1.15, 1.15, 1], ...gold }); }
    });
  }),
  // la page qu'il tourne : zéro au pli
  sheet: made((B) => { const f = (d, flip) => grid(8, 3, (u, v) => [1 + 20 * u, 1.4 + 22.5 * v, -1.8 * Math.sin(Math.PI * u) + d], { flip }); B.add(f(0.12, false), { col: '#F7F0DF' }); B.add(f(-0.12, true), { col: '#F7F0DF', shade: 0.97 }); }),
  // la toile, sur son châssis : zéro au milieu
  canvas: made((B) => {
    const { w, h } = CANVAS; B.add(rbox(w, h, 1.7, 0.5, [3, 3, 1], 2), { col: '#EFE6D2', m: { fuzz: 0.3 } }); B.add(grid(6, 6, (u, v) => [(u - 0.5) * (w - 0.9), (v - 0.5) * (h - 0.9), 0.88]), { col: '#FBF5E6', pat: 'image', uv: (p, s) => s, m: { fuzz: 0.25 } });
    for (const s of [-1, 1]) { B.add(rbox(2.2, h - 1, 0.9, 0.2, [1, 1, 1], 1), { at: [s * (w / 2 - 1.8), 0, -1.1], col: '#C39A66', pat: 'bois', axis: 1 }); B.add(rbox(w - 1, 2.2, 0.9, 0.2, [1, 1, 1], 1), { at: [0, s * (h / 2 - 1.8), -1.1], col: '#C39A66', pat: 'bois' }); }
  }),
  // la palette, à plat : zéro au milieu ; ses couleurs font le tour
  palette: made((B) => {
    const P = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * Math.PI, r = 1 - 0.3 * Math.exp(-(((a - 4.1) / 0.42) ** 2)); return [11.5 * r * Math.cos(a), 8.4 * r * Math.sin(a)]; }); B.add(slab(P, 1.1, 0.4, 2), { rot: [-90, 0, 0], col: '#C89561', pat: 'bois', m: WAX }); B.add(lathe(drum(1.5, 0.2, 0.05), 14), { at: [-3.6, 0.5, 3], col: '#5A3A28' });
    PALETTE.forEach((c, i) => { const a = -0.5 + i * 0.62; B.add(ball(1.75, 12, 0.5), { at: [8 * Math.cos(a), 0.7, -5.6 * Math.sin(a)], col: c, m: { gloss: 0.4 }, def: [(p) => { const k = 1 + 0.12 * Math.sin(Math.atan2(p[0], p[2]) * 3 + i); p[0] *= k; p[2] *= k; }] }); });
  }),
  // le pinceau, debout sur sa pointe ; ses poils prennent la couleur
  brush: made((B) => { B.add(lathe([[0, 0], [0.55, 0.9], [1.12, 2.6], [0.95, 4]], 10), { col: 'tint', m: { fuzz: 0.4, gloss: 0.1 } }); B.add(lathe([[0.95, 3.8], [1.02, 4], [0.92, 7], [0.8, 7.2]], 10), { col: '#C9CED6', m: METAL }); B.add(lathe([[0.8, 7], [1.05, 9], [0.95, 13], [0.6, 21], [0.35, 23.4], [0, 23.8]], 10), { col: '#B5473A', m: ENAMEL }); }),
  // l'arrosoir : zéro sous son fond ; le bec vers la gauche, l'anse vers la droite
  can: made((B) => {
    const o = { col: '#3E8586', m: ENAMEL }; B.add(lathe([[0, 0], [7.6, 0], [8, 0.5], [7.7, 1.4], [7, 10], [7.3, 10.6], [7.3, 11.3], [6.8, 11.4], [6.5, 10.6], [6.4, 9.4], [0, 9.2]], 30), o); B.add(tube(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.2832; return [7.62 * Math.sin(a), 4.4, 7.62 * Math.cos(a)]; }), 0.42, 5, true), { col: CREAM, m: ENAMEL });
    B.add(tube([[-6, 2.6, 0], [-9, 4, 0], [-13, 7.8, 0], [-17, 11.4, 0]], (u) => 1.9 - 0.75 * u, 10), o); B.group({ at: [-17, 11.4, 0], rot: [0, 0, 48] }, () => { B.add(lathe([[0, -0.6], [1.2, -0.4], [2.9, 1.9], [2.9, 2.5], [2.6, 2.7], [0, 3]], 18), { ...o, shade: 0.94 }); for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i ? 1.7 : 0; B.add(ball(0.28, 6), { at: [r * Math.sin(a), 2.85, r * Math.cos(a)], col: '#1E3B40' }); } });
    B.add(tube([[6.6, 10.4, 0], [9.6, 12.8, 0], [12.8, 11.4, 0], [13.2, 7.4, 0], [10.6, 4, 0], [7.4, 2.6, 0]], 0.95, 9), o); 
  }),
  // la plante : ses feuilles, de chaque côté, et sa tige ; zéro dans la terre
  leafL: made((B) => { leaf(B, [-0.6, 0, 0.8], 17, 3.9, 26, -82, '#4F8A4C'); leaf(B, [-0.4, 0, -1], 19.5, 3.7, 12, -130, '#417A45'); leaf(B, [-0.2, 0, 1.4], 14, 3.6, 40, -28, '#5E9A55'); }),
  leafR: made((B) => { leaf(B, [0.6, 0, 0.8], 16, 3.9, 30, 78, '#5E9A55'); leaf(B, [0.4, 0, -0.6], 18.5, 3.7, 14, 36, '#4F8A4C'); }),
  stem: made((B) => { B.add(tube([[0, 0, 0], [0.3, 8, 0], [0, 15, 0], [0, 21.5, 0]], (u) => 0.85 - 0.25 * u, 8), { col: '#6E9A4C', m: { gloss: 0.15 } }); leaf(B, [0.2, 11, 0], 6, 1.9, 34, 60, '#6CA75E'); }),
  flower: made((B) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) B.group({ rot: [0, (i + r * 0.5) * 40, 0] }, () => B.add(slab([[0.6, -0.7], [3, -1.75], [5.6, -1.7], [6.6, 0], [5.6, 1.7], [3, 1.75], [0.6, 0.7]], 0.55, 0.22, 2), { at: [0, 0.5 + r * 0.45, 0], rot: [-90 + (r ? 16 : 6), 0, 0], scale: r ? [0.82, 0.82, 1] : [1, 1, 1], def: [(p) => { p[2] += 0.035 * p[0] * p[0]; }], col: r ? '#FFF8EA' : '#F4E4D2', m: CLOTH })); B.add(ball(2.3, 14, 0.62), { at: [0, 1.5, 0], col: '#E5A72E', m: FELT }); B.add(lathe([[0, -1.4], [0.9, -1], [1.9, 0.2], [0, 0.6]], 10), { col: '#6E9A4C' }); }),
  // le cœur de feutre : zéro au milieu, une image des deux côtés (scenes.js)
  heart: made((B) => { for (const f of [1, -1]) B.add(plush(1, f), { col: '#FFFFFF', pat: 'image', uv: (p, s) => s, m: FELT }); }),
  // l'aiguille, debout sur sa pointe, son chas en haut
  needle: made((B) => { B.add(lathe([[0, 0], [0.36, 2.4], [0.5, 7], [0.56, 11.8]], 8), { col: '#D9DEE4', m: METAL }); B.add(tube([[0, 11.5, 0], [0.7, 12.6, 0], [0.5, 14.2, 0], [0, 14.7, 0], [-0.5, 14.2, 0], [-0.7, 12.6, 0]], 0.32, 6, true), { col: '#D9DEE4', m: METAL }); }),
  th0: thread, th1: thread, th2: thread, th3: thread,
  // ses jouets. Sa balle : zéro au milieu ; six quartiers de couleur
  balle: made((B) => { const R = 6; for (let i = 0; i < 6; i++) B.add(grid(4, 14, (u, v) => { const a = ((i + u) / 6) * 6.2832, b = (v - 0.5) * Math.PI; return [R * Math.cos(b) * Math.sin(a), R * Math.sin(b), R * Math.cos(b) * Math.cos(a)]; }), { col: ['#D2503E', '#FBF1DC', '#4C97A0', '#FBF1DC', '#E9B23F', '#FBF1DC'][i], m: ENAMEL }); for (const s of [-1, 1]) B.add(lathe(drum(1.5, 0.5, 0.2), 14), { at: [0, s * R - 0.25, 0], col: '#FBF1DC', m: ENAMEL }); }),
  // sa toupie : zéro à sa pointe
  toupie: made((B) => { const g = (p, col, o) => B.add(lathe(p, 26), { col, m: ENAMEL, ...o }); g([[0, 0], [0.5, 0.3], [1.5, 1.8], [3.6, 3.6]], '#C98F54', { m: WAX }); g([[3.6, 3.6], [5.6, 5], [6.4, 5.9]], '#E9B23F'); g([[6.4, 5.9], [6.6, 6.5], [6.4, 7.1]], '#D2503E'); g([[6.4, 7.1], [5.6, 7.8], [4.3, 8.4]], '#FBF1DC'); g([[4.3, 8.4], [2.6, 9], [1.2, 9.4], [0.95, 10.2]], '#4C97A0'); g([[0.95, 10.2], [0.85, 12.6], [1.3, 13.2], [1.2, 14.1], [0, 14.5]], '#C98F54', { m: WAX }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832; B.add(ball(0.75, 8, 0.5), { at: [5 * Math.sin(a), 8.15, 5 * Math.cos(a)], col: '#D2503E', m: ENAMEL }); } }),
  cubeJ: made((B) => B.group({ size: 0.9 }, () => block(B, 2))), cube0: made((B) => block(B, 0)), cube1: made((B) => block(B, 1)), cube2: made((B) => block(B, 2)), cube3: made((B) => block(B, 3)),
  // son doudou, un lapin tout mou : zéro sous sa robe
  doudou: made((B) => B.group({ size: 1.16 }, () => {
    const o = { col: '#EBD9C3', m: { fuzz: 1 } }, pink = { col: '#D99A98', m: { fuzz: 0.9 } }; B.add(grid(28, 7, (u, v) => { const a = u * 6.2832, r = 5.6 - 3.7 * v ** 0.8, k = 1 + 0.12 * (1 - v) * Math.sin(a * 6); return [r * k * Math.sin(a), 8.4 * v + 0.35 * (1 - v) * Math.cos(a * 6), 0.86 * r * k * Math.cos(a)]; }, { closeU: true }), { col: '#86AFA9', m: FELT }); B.add(lathe([[0, 0.5], [5, 0.4]], 28), { col: '#6E958F', scale: [1, 1, 0.86], m: FELT });
    egg(B, [4.7, 4.3, 4.3], [0, 11.6, 0.2], o, 18); for (const s of [-1, 1]) { B.group({ at: [s * 3, 15, -0.4], rot: [6, s * 12, s * -128] }, () => { egg(B, [1.75, 4.7, 1], [0, 4, 0], o, 12); egg(B, [1, 3.5, 0.4], [0, 4, 0.8], pink, 10); }); egg(B, [1.5, 2.5, 1.5], [s * 3.5, 6.2, 1.6], { ...o, shade: 0.97 }, 10); B.add(ball(0.55, 8), { at: [s * 1.6, 12.1, 4.2], col: '#2B2130', m: { gloss: 0.6 } }); egg(B, [0.9, 0.6, 0.3], [s * 2.6, 10.7, 3.9], pink, 8); }
    egg(B, [0.7, 0.5, 0.4], [0, 11.3, 4.5], { col: '#B3565A', m: ENAMEL }, 8); B.add(slab(heart(1), 0.5, 0.2, 1), { at: [0, 4.6, 3.6], rot: [-22, 0, 0], scale: [0.13, 0.13, 1], col: '#F4E3B4', m: FELT }); })),
  // le couvercle du coffre, bombé : zéro à sa charnière, à droite
  couvercle: made((B) => {
    const { w, d } = CHEST, o = { col: '#4F8C8E', m: WAX }, gold = { col: BRASS, m: METAL }, H = 5, dome = (r) => (u, v) => { const a = u * Math.PI, k = Math.sin(a) ** 0.62; return [-w / 2 - (w / 2 + 0.7 - r) * Math.cos(a) * -1, 0.6 + (H - r) * k, (v - 0.5) * (d + 1.4 - 2 * r)]; };
    B.add(grid(20, 6, dome(0), { flip: false }), { ...o, pat: 'bois', uv: (p) => [p[2], p[0]] }); B.add(grid(20, 2, dome(1.1), { flip: true }), { ...o, shade: 0.7 }); for (const s of [-1, 1]) { const P = Array.from({ length: 21 }, (_, i) => dome(0)(i / 20, 0).slice(0, 2)); B.add(slab([...P].sort((a, b) => a[0] - b[0]).reverse(), 1, 0.3, 1), { at: [0, 0, s * (d / 2 + 0.2)], ...o, shade: 0.95 }); }
    for (const z of [-d / 2 + 3, d / 2 - 3]) B.add(grid(20, 1, (u, v) => { const p = dome(-0.4)(u, 0.5); return [p[0], p[1], z + (v - 0.5) * 2.4]; }), gold); B.add(rbox(w + 1.4, 1.1, d + 1.4, 0.4, [2, 1, 2], 1), { at: [-w / 2, 0.55, 0], ...o, shade: 0.86 }); B.add(rbox(1.2, 4.4, 4.4, 0.5, [1, 1, 1], 2), { at: [-w - 1, 0.2, 0], ...gold });
  }),
  // la couverture, à plat : zéro au milieu de son bord, près de lui ; des carreaux dessus, unie dessous, un petit poisson brodé
  couverture: made((B) => {
    const { w, d, side, mid } = COVER, e = w / 2 - side, X = [0, 4, 8, 12, 15, e, e + 0.4, e + 0.8, e + 1.2, e + 1.6, e + 2, e + 3.5, e + 5.5, e + 8, e + 10.5, e + 13, w / 2], xs = [...X.slice(1).reverse().map((v) => -v), ...X], zs = [0, 2.5, 5, 7.2, 8, 8.8, 9.6, 10.4, 11.2, 12, mid, 15, 18, 21, 23.5, d], at = (L, u) => L[Math.round(u * (L.length - 1))], cloth = (y, flip) => grid(xs.length - 1, zs.length - 1, (u, v) => [at(xs, u), y, at(zs, v)], { flip });
    B.add(cloth(0.45, true), { col: '#2C7C86', c2: '#FBF3E2', pat: 'vichy', uv: (p) => [p[0] * 0.0365, p[2] * 0.0365], m: FELT }); B.add(cloth(-0.45, false), { col: '#F7DFA4', m: FELT });
    const rim = [...xs.map((x) => [x, 0, d]), ...zs.slice(1, -1).reverse().map((z) => [w / 2, 0, z]), ...[...xs].reverse().map((x) => [x, 0, 0]), ...zs.slice(1, -1).map((z) => [-w / 2, 0, z])]; B.add(tube(rim, 0.85, 6, true), { col: '#D9705E', m: { fuzz: 0.4, gloss: 0.15 } });
    B.add(slab(FISH, 0.5, 0.2, 1), { at: [-0.8, -0.65, mid / 2], rot: [90, 0, 0], scale: [0.95, 0.95, 1], col: '#D9705E', m: FELT });
  }),
};
// Sa maquette. La coque : zéro sous la quille, l'avant vers la droite ; à la distance x du milieu : sa largeur, sa quille, son bord.
const hullAt = (x) => ({ b: 4.7 * Math.max(0, 1 - Math.abs((x + 1.5) / 15.5) ** 2.7) ** 0.75, lo: 0.1 + 2.8 * Math.max(0, (x - 3) / 11) ** 2 + 0.8 * Math.max(0, (-4 - x) / 10) ** 2, hi: 5.8 + 2.6 * Math.max(0, x / 14) ** 2 + 1.4 * Math.max(0, -x / 14) ** 2 });
const rib = (x, v) => { const { b, lo, hi } = hullAt(x), a = Math.PI * v; return [x, hi - (hi - lo) * Math.max(0, Math.sin(a)) ** 0.7, -b * Math.cos(a)]; };
Object.assign(TOOLS, {
  coque: made((B) => {
    const X = (u) => -14 + 28 * u, side = (a, b, n, o) => B.add(grid(28, n, (u, v) => rib(X(u), a + (b - a) * v)), o), wood = { col: '#D8B27C', pat: 'bois', m: WAX }, tint = { col: 'tint', m: ENAMEL }, cream = { col: '#FFF6E4', m: ENAMEL };
    side(0.13, 0.87, 14, tint); side(0, 0.13, 3, cream); side(0.87, 1, 3, cream); B.add(grid(12, 1, (u, v) => { const p = rib(-14, u); return [-14, 4 + (p[1] - 4) * v, p[2] * v]; }), { ...tint, shade: 0.9 });
    B.add(grid(28, 1, (u, v) => { const x = X(u), { b, hi } = hullAt(x); return [x, hi - 0.9, b * 0.95 * (1 - 2 * v)]; }), { ...wood, uv: (p) => [p[0], p[2]] }); const rail = Array.from({ length: 25 }, (_, i) => X(i / 24)); B.add(tube([...rail.map((x) => rib(x, 0)), ...rail.slice(0, -1).reverse().map((x) => rib(x, 1))], 0.46, 7, true), { col: '#A56A3E', m: WAX });
    B.add(rbox(6.6, 3.4, 4.6, 0.6, [2, 1, 1], 2), { at: [-6.4, 7.4, 0], ...cream }); B.add(rbox(7.6, 0.9, 5.6, 0.4, [2, 1, 1], 2), { at: [-6.4, 9.4, 0], ...tint }); for (const s of [-1, 1]) for (const x of [-8, -4.9]) B.add(ball(0.85, 10, 0.4), { at: [x, 7.6, s * 2.3], rot: [s * 90, 0, 0], col: '#6FB4C6', m: { gloss: 0.7 } });
    B.add(tube([[12.6, 7.4, 0], [17, 9, 0]], (u) => 0.5 - 0.25 * u, 7), { col: '#D8B27C', m: WAX }); B.add(lathe(drum(1.1, 0.9, 0.2), 14), { at: [1.5, 4.7, 0], col: BRASS, m: METAL });
  }),
  // son mât et sa bôme : zéro à son pied
  mat: made((B) => { const o = { col: '#D8B27C', m: WAX }; B.add(lathe([[0, 0], [0.62, 0], [0.55, 12], [0.42, 23], [0, 23.3]], 12), o); B.add(tube([[0, 3.6, 0], [-11.8, 4.3, 0]], 0.4, 7), o); B.add(lathe(drum(0.95, 1.1, 0.2), 12), { at: [0, 3, 0], col: BRASS, m: METAL }); }),
  // la grand-voile et le foc : zéro au pied du mât ; ils se déplient de part et d'autre
  voiles: made((B) => {
    const cloth = (f, o) => { for (const s of [-1, 1]) B.add(grid(8, 10, (u, v) => { const p = f(u, v); return [p[0], p[1], p[2] + 0.14 * s]; }, { flip: s < 0 }), o); }, belly = (u, v, k) => k * Math.sin(Math.PI * (0.12 + 0.8 * u)) * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * v)) ** 0.8;
    cloth((u, v) => { const w = 0.5 + 10.2 * (1 - v) ** 0.82; return [-0.8 - w * (1 - u), 4.8 + 17 * v + 0.5 * (1 - u) * (1 - v), belly(1 - u, v, 2.3)]; }, { col: '#FFF6E4', c2: '#DB5B4B', pat: 'rayures', uv: (p) => [p[1] * 0.176 + 0.1, 0], m: { fuzz: 0.35 } });
    cloth((u, v) => [2.1 - 1.2 * v + (9.4 - 9.2 * v) * u, 4.4 + 14.4 * v - 0.5 * u * (1 - v), belly(u, v, 1.6)], { col: '#F6CD6A', m: { fuzz: 0.35 } }); B.add(tube([[0.2, 21.4, 0], [14.6, 3.6, 0]], 0.13, 4), { col: '#8A6A4C', m: CLOTH });
  }),
  // le fanion, tout en haut : zéro au bas de sa hampe
  fanion: made((B) => { B.add(lathe([[0, 0], [0.3, 0], [0.24, 4.8], [0.55, 5], [0.5, 5.7], [0, 5.9]], 10), { col: BRASS, m: METAL }); for (const s of [-1, 1]) B.add(grid(8, 3, (u, v) => { const h = 1.5 * (1 - u) + 0.08; return [-0.2 - 6.4 * u, 3.2 + h * (2 * v - 1), 0.55 * u * Math.sin(u * 5.2) + 0.08 * s]; }, { flip: s > 0 }), { col: '#D2503E', m: CLOTH }); }),
});
// Un cube de bois peint, une image sur chaque face : zéro au milieu.
const SIGNS = [['#4C97A0', (B, o) => paw(B, [0, -0.2, 0], 1.75, o)], ['#E3AE38', (B, o) => B.add(slab(star(3.1, 0.52), 0.5, 0.2, 1), o)], ['#C9503D', (B, o) => B.add(slab(heart(1), 0.5, 0.2, 1), { ...o, scale: [0.22, 0.22, 1] })], ['#6E9A5C', (B, o) => B.add(slab(FISH, 0.5, 0.2, 1), { ...o, at: [-0.7, 0, 0], scale: [0.55, 0.62, 1] })]];
function block(B, i) { const h = CUBE / 2, [col, sign] = SIGNS[i], o = { col: '#FFF3DC', m: ENAMEL }; B.add(rbox(CUBE, CUBE, CUBE, 1.15, [1, 1, 1], 3), { col, m: { gloss: 0.36 } }); for (const [at, rot] of [[[0, 0, h], [0, 0, 0]], [[h, 0, 0], [0, 90, 0]], [[-h, 0, 0], [0, -90, 0]], [[0, h, 0], [-90, 0, 0]], [[0, -h, 0], [90, 0, 0]]]) B.group({ at, rot }, () => sign(B, o)); }
