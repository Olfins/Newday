// Les petites décos, en volume : ce qui s'accroche aux murs (MUR), ce qui se pose sur un meuble (OBJETS), ce qui va au sol (SOL).
// Au sol et sur un meuble : posé en son milieu, x vers la droite, y vers le haut, z vers son avant. Au mur : centré sur sa place,
// le mur en z = 0. Leurs mesures sont celles de shapes.js et de free.js (PICS). Module pur, sauf PEINT : ce qui se peint sur une toile.
import { arc, ball, BRASS, grid, lathe, rbox, sheet, slab, ss, tube, turned } from './geo.js';
import { rrect } from './tables.js';
import { circle, disc, egg, pot, rand } from './things.js';

const METAL = { gloss: 0.75 }, SATIN = { gloss: 0.3 }, GLAZE = { gloss: 0.5 }, CLAY = { fuzz: 0.18 }, WOOL = { fuzz: 1 }, STONE = { fuzz: 0.12, gloss: 0.16 };
const LIN = '#E9DEC8', JUTE = '#C2A06B', TERRE = '#B9603F', OLIVE = '#6E7447', TRAV = '#CDB898', NOIR = '#2E2927', BORDEAUX = '#6A2430', CIEL = '#8FB8D8', TOMATE = '#D9452F', BEURRE = '#F2D479', CELERI = '#B7C668', CREME = '#F4EAD6', CHENE = '#B98A55';
const FINE = 0.3; // (glow : trop petit ou trop mince pour porter un trait)
const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
// Un fil souple par quelques points (il passe par chacun).
export const curve = (P, n = 5) => { const Q = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], t = k / n; Q.push(b.map((v, j) => 0.5 * (2 * v + (d[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * t * t + (3 * v - a[j] - 3 * d[j] + e[j]) * t ** 3))); } Q.push(P.at(-1)); return Q; };
// Une feuille, dessus et dessous : longue de L, large de W, qui retombe de bow ; elle part de (0, 0, 0) vers z.
export function leaf(B, L, W, o0, bow = 0.2, nv = 3) {
  const o = { ...o0, m: { ...o0.m, glow: FINE } };
  const f = (dy) => (u, v) => { const x = (u - 0.5) * W * sin(Math.PI * Math.min(1, 0.06 + v * 0.94) ** 0.7) ** 0.8; return [x, dy + Math.abs(x) * 0.35 - bow * L * v * v, L * v]; };
  B.add(grid(2, nv, f(0.003), { flip: true }), o); B.add(grid(2, nv, f(-0.003)), { ...o, shade: (o.shade || 1) * 0.82 });
}
// La pierre : de fines strates, un peu de travers (paint : la force de la couleur en chaque point).
const strata = (k = 9) => ([x, y, z]) => 1 + 0.055 * sin(y * k * 3.1 + x * 2.3 + sin(z * 5) * 0.8) + 0.035 * sin(y * k * 8.7 + x * 5 + 1);
// Une flamme et sa mèche, au sommet d'une bougie.
function flame(B, x, y, z, k = 1) {
  B.add(tube([[x, y - 0.01, z], [x + 0.004, y + 0.035 * k, z]], 0.006, 5), { col: '#3A2A22' });
  B.add(lathe([[0, 0], [0.018, 0.012], [0.027, 0.034], [0.022, 0.066], [0.009, 0.102], [0, 0.125]].map(([r, h]) => [r * k, h * k]), 12), { at: [x, y + 0.022 * k, z], col: '#FFE2A0', m: { glow: 1 } });
}

// ---------- Aux murs ----------
function tenture(B) {
  const top = 0.98, w = 1.56, h = 1.28, wood = { col: CHENE, pat: 'bois', m: SATIN };
  B.add(tube([[-0.86, top, 0.07], [0.86, top, 0.07]], 0.036, 10), wood); for (const s of [-1, 1]) B.add(ball(0.055, 12), { at: [s * 0.89, top, 0.07], col: CHENE, m: SATIN });
  B.add(tube([[-0.78, top + 0.02, 0.07], [0, top + 0.3, 0.03], [0.78, top + 0.02, 0.07]], 0.011, 5), { col: JUTE, m: { fuzz: 0.5 } }); B.add(ball(0.026, 8), { at: [0, top + 0.3, 0.03], col: BRASS, m: METAL });
  // l'étoffe : tissée (peinte), elle ondule à peine
  B.add(grid(18, 14, (u, v) => { const x = (u - 0.5) * w, y = top - 0.02 - (1 - v) * h; return [x, y, 0.06 + 0.012 * sin(x * 5 + 1) + 0.006 * sin(y * 9)]; }), { col: LIN, pat: 'image', uv: (p, s) => s, m: { fuzz: 0.9 } });
  // ce qui tient le tissage à la baguette, puis deux rangs de laine épaisse, en boucles
  for (let i = 0; i < 21; i++) { const x = (i / 20 - 0.5) * (w - 0.04); B.add(tube(circle(0.05, 8).map(([a, , b]) => [x, top + a, 0.07 + b]), 0.013, 5, true), { col: LIN, m: { fuzz: 1, glow: FINE }, shade: 0.94 + (i % 3) * 0.04 }); }
  const puffs = (y, r, col, n) => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w; egg(B, [w / n / 1.45, r, r * 0.8], [x, y + 0.012 * (i % 2 ? 1 : -1), 0.095], { col, m: { fuzz: 1, glow: FINE }, seg: 8, shade: 0.88 + ((i * 7) % 4) * 0.05, rot: [0, 0, i % 2 ? 16 : -16] }); } };
  puffs(0.12, 0.062, CREME, 15); puffs(0.03, 0.062, CREME, 15); puffs(top - h + 0.03, 0.05, TERRE, 17);
  // les franges, plus longues au milieu
  const r = rand(31); for (let i = 0; i < 33; i++) { const u = i / 32 - 0.5, x = u * (w - 0.05), L = 0.86 - Math.abs(u) * 0.95 + r() * 0.05, y = top - h - 0.01, c = [LIN, LIN, JUTE, LIN, TERRE, LIN, OLIVE, LIN][i % 8]; B.add(tube([[x, y, 0.07], [x + 0.012 * sin(i), y - L * 0.5, 0.075], [x + 0.02 * sin(i * 2.3), y - L, 0.055]], (q) => 0.021 - 0.005 * q, 5), { col: c, m: { fuzz: 1, glow: FINE }, shade: 0.92 + r() * 0.14 }); }
}
// Cinq assiettes : [x, y, rayon, sa case dans la peinture, son bord].
const PLATES = [[-0.45, 0.4, 0.51, 0, TERRE], [0.5, 0.52, 0.38, 1, LIN], [0.59, -0.43, 0.4, 2, OLIVE], [-0.34, -0.56, 0.37, 3, JUTE], [0.09, -0.12, 0.175, 4, TERRE]];
function assiettes(B) {
  for (const [x, y, r, n, rim] of PLATES) B.group({ at: [x, y, 0.02], rot: [90, 0, 0] }, () => {
    B.add(lathe([[0, 0], [r * 0.55, 0], [r * 0.62, 0.02], [r * 0.97, 0.075], [r, 0.09], [r * 0.985, 0.102], [r * 0.95, 0.1]], 40), { col: rim, m: GLAZE });
    B.add(grid(36, 4, (u, v) => { const a = u * TAU, q = 1 - v; return [r * 0.96 * q * sin(a), 0.04 + 0.06 * ss(0.5, 1, q), r * 0.96 * q * cos(a)]; }, { closeU: true }), { col: CREME, pat: 'image', uv: ([a, , b]) => [(n + 0.5 + (a / r) * 0.5) / 5, 0.5 - (b / r) * 0.5], m: GLAZE });
  });
}
// Le contour du miroir : un ovale droit, dont le bord ondule.
const wavy = (a, k = 1) => { const c = cos(a), s = sin(a), e = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6), q = k * (1 + 0.055 * cos(a * 11)); return [0.63 * e * c * q, 1.11 * e * s * q]; };
function miroir(B) {
  const n = 132, ring = (k, z) => Array.from({ length: n }, (_, i) => { const [x, y] = wavy((i / n) * TAU, k); return [x, y, z]; });
  B.add(grid(66, 5, (u, v) => { const [x, y] = wavy(u * TAU, Math.max(0.0001, 1 - v)); return [x, y, 0.052]; }, { closeU: true }), { col: '#C9D2D0', pat: 'image', uv: ([x, y]) => [0.5 + x / 1.4, 0.5 + y / 2.4], m: { gloss: 0.42 } });
  B.add(tube(ring(1.0, 0.05), 0.066, 10, true), { col: '#B98B45', m: METAL }); B.add(tube(ring(0.935, 0.078), 0.014, 6, true), { col: '#D8B26A', m: METAL });
}
function applique(B) {
  const brass = { col: '#A98042', m: METAL }; B.add(slab(arc(0, 0, 0.17, 0, 340, 17, 0.36), 0.05, 0.016), { at: [0, -0.04, 0.025], ...brass });
  // une demi-coupe d'albâtre, veinée ; l'ampoule est au creux, la lumière monte
  const vein = ([x, y, z]) => 1 - 0.34 * Math.max(0, 1 - Math.abs(sin(x * 6.2 + y * 5.4 + 1.1 * sin(y * 7 + z * 5))) * 4) - 0.2 * Math.max(0, 1 - Math.abs(sin(x * 4 - y * 9 + 2)) * 6), P = [[0.03, -0.34], [0.14, -0.31], [0.25, -0.22], [0.325, -0.08], [0.36, 0.08], [0.372, 0.22]];
  const prof = curve(P.map(([r, y]) => [r, y, 0]), 5), bowl = (k, flip) => grid(48, 25, (u, v) => { const a = (u - 0.5) * Math.PI, [r, y] = prof[Math.round(v * 25)]; return [(r - k) * sin(a), y + k, 0.03 + (r - k) * 0.9 * cos(a)]; }, { flip });
  B.add(bowl(0, false), { col: '#EFD9B2', paint: vein, m: { glow: 0.65, gloss: 0.2 } }); B.add(bowl(0.022, true), { col: '#F7EAD0', m: { glow: 0.8 } });
  const half = (r, y, k, o) => B.add(tube(Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.5) * Math.PI; return [r * sin(a), y, 0.03 + r * 0.9 * cos(a)]; }), k, 7), o); half(0.366, 0.226, 0.017, brass); half(0.256, -0.222, 0.012, brass);
  B.add(lathe([[0, -0.012], [0.05, 0], [0.07, 0.03], [0.05, 0.045], [0, 0.05]], 18), { at: [0, -0.362, 0.045], ...brass }); B.add(ball(0.032, 12), { at: [0, -0.385, 0.045], ...brass }); B.add(ball(0.075, 12), { at: [0, 0.12, 0.13], col: '#FFF4DC', m: { glow: 1 } });
}
function affiche(B) {
  const w = 1.7, h = 2.3, e = 0.055, m = SATIN;
  for (const [x, y, L, r] of [[0, h / 2 - e / 2, w, 0], [0, -h / 2 + e / 2, w, 0], [-w / 2 + e / 2, 0, h, 90], [w / 2 - e / 2, 0, h, 90]]) B.add(rbox(L, e, 0.08, 0.014, [4, 1, 1], 2), { at: [x, y, 0.04], rot: [0, 0, r], col: '#C79A62', pat: 'bois', m });
  B.add(sheet(w - e, h - e, 4, 6), { at: [0, 0, 0.03], col: CREME, pat: 'image', uv: ([x, y]) => [x / (w - e) + 0.5, y / (h - e) + 0.5], m: { fuzz: 0.1 } });
}
function etagere(B) {
  const y0 = -0.1, wood = { col: '#C08F58', pat: 'bois', m: SATIN }, z = 0.2, r = rand(12);
  B.add(rbox(2.3, 0.075, 0.38, 0.022, [6, 1, 1], 2), { at: [0, y0, 0.19], ...wood });
  for (const x of [-0.8, 0.8]) { B.add(tube(curve([[x, y0 - 0.03, 0.33], [x, y0 - 0.1, 0.27], [x, y0 - 0.2, 0.1], [x, y0 - 0.27, 0.03]], 4), 0.02, 7), { col: TOMATE, m: GLAZE }); B.add(tube([[x, y0 - 0.03, 0.025], [x, y0 - 0.3, 0.025]], 0.02, 7), { col: TOMATE, m: GLAZE }); }
  const top = y0 + 0.037;
  // les livres debout ; le dernier s'appuie sur eux
  let x = -1.05; for (const [w, h, col, band] of [[0.13, 0.62, TOMATE, CREME], [0.1, 0.55, BEURRE, TOMATE], [0.15, 0.66, '#4F7D9E', BEURRE], [0.09, 0.52, CREME, CELERI], [0.12, 0.6, '#7E9444', CREME]]) { book(B, [x + w / 2, top, z], w, h, 0.27, col, band); x += w + 0.006; }
  B.group({ at: [x + 0.15, top + 0.002, z], rot: [0, 0, 17] }, () => book(B, [0, 0, 0], 0.1, 0.56, 0.26, CIEL, CREME));
  // un petit chat de faïence, assis de dos : il regarde les livres
  const c = { col: CREME, m: GLAZE }, X = 0.16; egg(B, [0.125, 0.155, 0.115], [X, top + 0.14, z], { ...c, seg: 14 }); egg(B, [0.095, 0.085, 0.085], [X - 0.02, top + 0.335, z + 0.01], { ...c, seg: 14 });
  for (const s of [-1, 1]) B.add(lathe([[0, 0], [0.034, 0], [0.018, 0.045], [0, 0.07]], 8), { at: [X - 0.02 + s * 0.052, top + 0.392, z], rot: [0, 0, -s * 14], ...c }); B.add(tube(curve([[X + 0.09, top + 0.05, z - 0.04], [X + 0.2, top + 0.03, z], [X + 0.21, top + 0.045, z + 0.09], [X + 0.13, top + 0.04, z + 0.12]]), 0.026, 7), { col: CREME, m: { gloss: 0.5, glow: FINE } }); egg(B, [0.05, 0.034, 0.018], [X + 0.03, top + 0.2, z + 0.105], { col: CIEL, m: { gloss: 0.5, glow: FINE }, seg: 8 });
  for (const s of [-1, 1]) B.add(tube([[X - 0.02 + s * 0.052, top + 0.342, z + 0.083], [X - 0.02 + s * 0.034, top + 0.334, z + 0.09], [X - 0.02 + s * 0.018, top + 0.342, z + 0.09]], 0.005, 4), { col: '#5A3A30', m: { glow: FINE } }); B.add(ball(0.009, 6), { at: [X - 0.02, top + 0.318, z + 0.096], col: TOMATE, m: { glow: FINE } });
  // une plante qui retombe du bord
  const P = [0.79, top, z]; B.group({ at: P }, () => { B.add(lathe([[0, 0], [0.115, 0], [0.135, 0.02], [0.165, 0.2], [0.17, 0.235], [0.15, 0.24], [0.14, 0.2], [0, 0.2]], 22), { col: BEURRE, m: GLAZE }); for (let i = 0; i < 7; i++) B.add(ball(0.026, 8), { at: [0.158 * sin(i * TAU / 7), 0.12, 0.158 * cos(i * TAU / 7)], scale: [1, 1, 0.4], rot: [0, (i * 360) / 7, 0], col: CREME, m: GLAZE }); });
  for (let i = 0; i < 9; i++) { const a = -1.5 + (i / 8) * 3, L = 0.22 + r() * 0.42, O = [P[0] + 0.12 * sin(a), top + 0.22, z + 0.12 * cos(a)], V = curve([O, [O[0] + 0.1 * sin(a), O[1] + 0.07, O[2] + 0.06 * cos(a)], [O[0] + 0.17 * sin(a), O[1] - L * 0.45, O[2] + 0.1 * cos(a)], [O[0] + 0.18 * sin(a) + 0.02, O[1] - L, O[2] + 0.1 * cos(a)]], 4); B.add(tube(V, 0.008, 4), { col: '#6E8F4C', m: { glow: FINE } }); for (let k = 2; k < V.length; k += 2) B.group({ at: V[k], rot: [48 + r() * 20, (a * 180) / Math.PI + (k % 4 ? 60 : -60), 0] }, () => leaf(B, 0.12, 0.095, { col: ['#5E8A48', '#79A256', '#93B463'][(i + k) % 3], m: { gloss: 0.2 } }, 0.3, 2)); }
}
// Un livre debout : son dos vers nous, deux filets. at : le milieu de son pied.
function book(B, [x, y, z], w, h, d, col, band) {
  const c = { col, m: { fuzz: 0.2, gloss: 0.12 } }; for (const s of [-1, 1]) B.add(rbox(0.014, h, d, 0.006, [1, 1, 1], 1), { at: [x + s * (w / 2 - 0.007), y + h / 2, z], ...c });
  B.add(rbox(w - 0.024, h - 0.03, d - 0.03, 0.004, [1, 1, 1], 1), { at: [x, y + h / 2, z - 0.012], col: '#EADBB8', pat: 'pages', uv: (p) => [p[1], p[0]] });
  B.add(grid(6, 1, (u, v) => { const b = (u - 0.5) * Math.PI; return [x + (w / 2) * sin(b), y + v * h, z + d / 2 - 0.012 + 0.028 * cos(b)]; }), c); for (const t of [0.16, 0.8]) B.add(grid(6, 1, (u, v) => { const b = (u - 0.5) * Math.PI; return [x + (w / 2 + 0.001) * sin(b), y + h * t + v * 0.03, z + d / 2 - 0.012 + 0.0305 * cos(b)]; }), { ...c, col: band });
}

// ---------- À poser ----------
function gres(B) {
  const P = [[0, 0], [0.13, 0], [0.155, 0.015], [0.23, 0.13], [0.262, 0.27], [0.24, 0.4], [0.15, 0.5], [0.092, 0.55], [0.085, 0.6], [0.115, 0.655], [0.1, 0.665], [0.07, 0.6], [0, 0.56]], r = rand(44);
  B.add(lathe(P, 34), { col: '#C9B08A', m: CLAY, paint: ([x, y, z]) => (y + 0.03 * sin(Math.atan2(x, z) * 3) > 0.33 ? 1.13 : 0.78) * (1 + 0.05 * sin(y * 90)) }); B.add(tube(circle(0.2475, 34, 0.352), 0.007, 5, true), { col: '#7E5A3C', m: CLAY });
  for (let i = 0; i < 40; i++) { const y = 0.08 + r() * 0.4, a = r() * TAU, q = y < 0.27 ? 0.19 + (y - 0.08) * 0.38 : 0.262 - (y - 0.27) * 0.42; B.add(ball(0.006, 4), { at: [q * sin(a), y, q * cos(a)], col: '#8A6A4C', m: { glow: FINE } }); }
  // les branches : des rameaux fins, leurs feuilles rondes d'eucalyptus
  for (const [a, t, L] of [[20, 14, 0.92], [150, 22, 0.8], [250, 26, 0.86], [320, 30, 0.7], [85, 34, 0.68]]) { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, V = curve([[0, 0.56, 0], [0.05 * sin(A), 0.66, 0.05 * cos(A)], [sin(A) * sin(T) * L * 0.6, 0.64 + cos(T) * L * 0.6, cos(A) * sin(T) * L * 0.6], [sin(A) * sin(T * 1.25) * L, 0.64 + cos(T * 1.25) * L, cos(A) * sin(T * 1.25) * L]], 5); B.add(tube(V, (q) => 0.012 - 0.007 * q, 5), { col: '#7A5B40', m: { glow: FINE } });
    for (let k = 4; k < V.length; k++) for (const s of [-1, 1]) B.group({ at: V[k], rot: [-26 + r() * 20, a + s * 78 + r() * 30, 0] }, () => leaf(B, 0.105 + 0.05 * r(), 0.115, { col: ['#7F9678', '#91A586', '#6D8569'][(k + (s > 0 ? 1 : 0)) % 3], m: { fuzz: 0.25 }, shade: 0.95 + r() * 0.15 }, 0.15, 2)); }
}
function papier(B) {
  const n = 13, y0 = 0.2, H = 0.72, R = 0.33, at = (v) => R * (0.34 + 0.66 * sin(Math.PI * (0.08 + 0.84 * v)) ** 0.75), prof = []; for (let i = 0; i <= n * 4; i++) { const v = i / (n * 4); prof.push([at(v) - 0.013 * Math.abs(cos(v * n * Math.PI)) ** 3, y0 + H * v]); }
  B.add(lathe(prof, 34), { col: '#F6EBD3', m: { fuzz: 0.3, glow: 0.78 } }); B.add(lathe(prof.map(([r, y]) => [r - 0.012, y]).reverse(), 26), { col: '#FBF3E0', m: { glow: 0.8 } });
  for (let i = 1; i < n; i++) B.add(tube(circle(at(i / n) - 0.01, 30, y0 + (H * i) / n), 0.0055, 4, true), { col: '#C9AE7E', m: { glow: 0.72 } }); // (ses cerces de bambou)
  for (const v of [0, 1]) B.add(tube(circle(at(v) - 0.008, 26, y0 + H * v), 0.013, 6, true), { col: '#4A342A', m: SATIN });
  // le trépied de bois sombre, qui la tient par le bas
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; B.add(tube([[0.25 * sin(a), 0, 0.25 * cos(a)], [0.2 * sin(a), 0.16, 0.2 * cos(a)], [0.18 * sin(a), 0.235, 0.18 * cos(a)]], 0.017, 7), { col: '#4A342A', m: SATIN }); B.add(tube([[0, 0.13, 0], [0.21 * sin(a), 0.13, 0.21 * cos(a)]], 0.012, 6), { col: '#4A342A', m: SATIN }); }
  B.add(ball(0.08, 12), { at: [0, 0.55, 0], col: '#FFF4DC', m: { glow: 1 } });
}
function fruits(B) {
  B.add(lathe([[0, 0], [0.15, 0], [0.165, 0.015], [0.12, 0.05], [0.1, 0.09], [0.2, 0.125], [0.33, 0.19], [0.405, 0.27], [0.415, 0.29], [0.4, 0.297], [0.32, 0.225], [0.19, 0.17], [0, 0.155]], 40), { col: TERRE, m: CLAY, paint: ([, y]) => 1 + 0.05 * sin(y * 70) }); B.add(tube(circle(0.408, 40, 0.288), 0.013, 6, true), { col: LIN, m: GLAZE });
  const peel = { m: { gloss: 0.2, fuzz: 0.15 } }, orange = (x, y, z, r = 0.115) => { B.add(ball(r, 16, 0.94), { at: [x, y, z], col: '#E08A2C', ...peel }); B.add(ball(0.013, 6), { at: [x + 0.01, y + r * 0.92, z + 0.02], col: '#6E7447' }); };
  const lemon = (x, y, z, ry, rz) => B.add(lathe([[0, -0.145], [0.022, -0.135], [0.034, -0.115], [0.078, -0.075], [0.097, 0], [0.078, 0.075], [0.03, 0.118], [0.018, 0.135], [0, 0.14]], 18), { at: [x, y, z], rot: [0, ry, rz], col: '#EFC63E', ...peel });
  orange(-0.17, 0.3, 0.06); orange(0.02, 0.29, 0.19, 0.11); orange(0.05, 0.3, -0.18, 0.12); lemon(0.21, 0.29, 0.03, 30, 80); lemon(-0.06, 0.44, 0.03, -40, 74);
  // une poire debout, sa queue ; quelques feuilles
  B.group({ at: [0.11, 0.34, -0.03], rot: [6, 0, -13] }, () => { B.add(lathe([[0, 0], [0.06, 0.005], [0.108, 0.05], [0.115, 0.1], [0.088, 0.17], [0.052, 0.23], [0.04, 0.275], [0, 0.295]], 20), { col: '#A9AE4C', ...peel, paint: ([x, y]) => 1 + 0.1 * sin(x * 14) - 0.1 * Math.max(0, 0.45 - y) }); B.add(tube([[0, 0.285, 0], [0.012, 0.34, 0.005], [0.04, 0.375, 0.01]], 0.009, 5), { col: '#5B3F2A' }); });
  for (const [x, y, z, a, t] of [[-0.2, 0.41, 0.07, 200, -10], [-0.13, 0.41, 0.12, 130, -4], [0.03, 0.395, 0.22, 60, 6]]) B.group({ at: [x, y, z], rot: [t, a, 0] }, () => leaf(B, 0.18, 0.085, { col: '#5F7A3F', m: { gloss: 0.25 } }, 0.25));
}
function equilibre(B) {
  const o = { col: '#BB8C46', m: METAL }, S = arc(0, 0, 0.36, 0, 180, 22);
  // une demi-lune de travertin, une boule d'opale posée dessus, un disque de laiton qui les tient en équilibre
  B.add(slab(S, 0.24, 0.02), { at: [0, 0, 0], col: TRAV, m: STONE, paint: strata(11) }); const r = rand(77); for (let i = 0; i < 34; i++) { const a = r() * Math.PI, q = Math.sqrt(r()) * 0.3, y = Math.round(q * sin(a) * 22) / 22; B.add(ball(0.004 + r() * 0.004, 6, 0.6), { at: [q * cos(a), 0.02 + y, 0.119], scale: [3 + 3 * r(), 1, 0.3], col: '#AE9874', m: { glow: FINE } }); }
  B.add(slab(arc(0, 0, 0.27, 0, 348, 29), 0.026, 0.01), { at: [0.17, 0.52, -0.045], rot: [0, -8, 0], ...o }); B.add(tube([[0.17, 0.29, -0.045], [0.17, 0.34, -0.045]], 0.02, 8), o);
  B.add(lathe([[0, 0], [0.062, 0], [0.07, 0.012], [0.062, 0.04], [0, 0.04]], 18), { at: [-0.1, 0.338, 0.02], rot: [0, 0, 14], ...o }); B.add(ball(0.18, 22), { at: [-0.13, 0.535, 0.03], col: '#FBF1DC', m: { glow: 0.8, gloss: 0.2 } });
}
function torsade(B) {
  const H = 0.72, R = (v) => 0.17 + 0.075 * sin(v * Math.PI * 0.92 + 0.15) - 0.03 * ss(0.62, 0.85, v) + 0.055 * ss(0.86, 1, v), wall = (k, flip) => grid(56, 20, (u, v) => { const a = u * TAU, q = R(v) * (1 + 0.1 * cos(a * 6 + v * 7)) - k; return [q * sin(a), 0.03 + H * v, q * cos(a)]; }, { closeU: true, flip });
  B.add(wall(0, false), { glass: true, col: '#7A2536', m: { fuzz: 0.6 } }); B.add(lathe([[0, 0], [0.16, 0], [0.185, 0.02], [0.175, 0.05], [0, 0.055]], 26), { col: '#7A2838', m: GLAZE });
  B.add(tube(Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * TAU, q = R(1) * (1 + 0.1 * cos(a * 6 + 7)); return [q * sin(a), 0.03 + H, q * cos(a)]; }), 0.012, 5, true), { col: '#8E3547', m: GLAZE });
  for (let i = 0; i < 6; i++) B.add(tube(Array.from({ length: 22 }, (_, j) => { const v = j / 21, a = (i * TAU - v * 7) / 6, q = R(v) * 1.1 - 0.012; return [q * sin(a), 0.03 + H * v, q * cos(a)]; }), (q) => 0.0085 - 0.002 * q, 5), { col: '#8E3547', m: { gloss: 0.5, glow: FINE } }); // (la torsade : ses arêtes)
  // trois plumes de pampa
  const r = rand(9); for (const [a, t, L] of [[-70, 13, 0.62], [40, 9, 0.78], [120, 17, 0.56]]) { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, D = [sin(A) * sin(T), cos(T), cos(A) * sin(T)], at = (q) => [D[0] * q * (1 + q * 0.3), 0.06 + D[1] * q, D[2] * q * (1 + q * 0.3)], N = 0.66 + 0.14; B.add(tube([at(0), at(N * 0.6), at(N)], 0.009, 5), { col: '#B79A6A' }); B.add(tube(Array.from({ length: 8 }, (_, i) => at(N - 0.06 + (L * i) / 7)), (q) => 0.012 + 0.052 * sin(Math.PI * Math.min(1, q * 0.94 + 0.08)) ** 0.8, 9), { col: '#DCC69E', m: { fuzz: 1, glow: FINE } });
    for (let i = 0; i < 64; i++) { const q = 0.04 + 0.86 * (i / 63), p = at(N - 0.06 + L * q), b = i * 2.4, w = 0.058 * sin(Math.PI * q) + 0.012; B.add(tube([p, [p[0] + sin(b) * w * 1.15, p[1] + 0.05, p[2] + cos(b) * w * 1.15], [p[0] + sin(b) * w * 1.75, p[1] + 0.045 + 0.03 * r(), p[2] + cos(b) * w * 1.75]], (k) => 0.021 * (1 - k * 0.85), 4), { col: '#EAD9B8', shade: 0.92 + r() * 0.14, m: { fuzz: 1, glow: FINE } }); } }
}
function plateau(B) {
  const w = 1.06, d = 0.66, P = rrect(w, d, 0.2), st = { col: TRAV, m: STONE };
  B.add(slab(P, 0.05, 0.016), { at: [0, 0.03, 0], rot: [-90, 0, 0], ...st, paint: ([x, , z]) => 1 + 0.06 * sin(z * 34 + x * 4 + sin(x * 5)) + 0.03 * sin(z * 80) });
  const Q = rrect(w - 0.05, d - 0.05, 0.178); B.add(tube(Q.map(([x, y]) => [x, 0.068, y]), 0.03, 8, true), { ...st, shade: 1.04 });
  // une carafe émaillée et deux petites tasses, un collier de perles de bois
  B.group({ at: [-0.26, 0.055, -0.07] }, () => { B.add(lathe([[0, 0.004], [0.1, 0.004], [0.115, 0.02], [0.118, 0.14], [0.085, 0.24], [0.045, 0.3], [0.042, 0.37], [0.06, 0.4]], 26), { col: '#6B4A33', m: { gloss: 0.62 } }); B.add(ball(0.045, 12), { at: [0, 0.43, 0], col: '#BB8C46', m: METAL }); });
  for (const [x, z, c] of [[0.02, -0.12, BORDEAUX], [0.21, -0.05, '#EADFCB']]) B.group({ at: [x, 0.055, z] }, () => { B.add(lathe([[0, 0], [0.055, 0], [0.07, 0.015], [0.086, 0.09], [0.088, 0.125], [0.078, 0.127], [0.072, 0.08], [0, 0.065]], 22), { col: c, m: GLAZE }); });
  for (let i = 0; i < 19; i++) { const a = (i / 19) * TAU, q = 0.115 + 0.02 * sin(a * 3 + 1); B.add(ball(0.0235, 8), { at: [0.27 + q * 1.35 * sin(a), 0.078, 0.14 + q * 0.8 * cos(a)], col: i % 6 ? '#B98A55' : BORDEAUX, m: SATIN }); }
  B.add(tube([[0.1, 0.075, 0.16], [0.05, 0.08, 0.2], [0.02, 0.075, 0.22]], (q) => 0.012 + 0.016 * q, 6), { col: BORDEAUX, m: WOOL });
}
// Un chat qui pousse les livres de tout son poids ; s : de quel côté il est (-1 : à gauche).
function pusher(B, s, x, c) {
  B.group({ at: [x, 0, 0], rot: [0, s > 0 ? 180 : 0, 0] }, () => {
    B.add(rbox(0.3, 0.05, 0.34, 0.016, [2, 1, 2], 2), { at: [-0.04, 0.025, 0], ...c });
    B.add(tube(curve([[-0.1, 0.13, 0], [-0.075, 0.24, 0], [-0.02, 0.36, 0], [0.02, 0.43, 0]], 4), (q) => 0.105 - 0.035 * q, 14), c); egg(B, [0.105, 0.1, 0.12], [-0.1, 0.145, 0], { ...c, seg: 14 });
    egg(B, [0.09, 0.08, 0.088], [0.045, 0.49, 0], { ...c, seg: 16 }); egg(B, [0.034, 0.028, 0.04], [0.118, 0.47, 0], { ...c, seg: 10 });
    for (const t of [-1, 1]) { B.add(lathe([[0, 0], [0.034, 0], [0.018, 0.045], [0, 0.072]], 8), { at: [0.03, 0.55, t * 0.05], rot: [t * 16, 0, 4], ...c }); B.add(tube([[-0.0, 0.38, t * 0.055], [0.06, 0.37, t * 0.075], [0.118, 0.335 + t * 0.03, t * 0.07]], (q) => 0.034 - 0.008 * q, 8), c); egg(B, [0.068, 0.036, 0.04], [-0.01, 0.075, t * 0.085], { ...c, seg: 10 }); egg(B, [0.075, 0.085, 0.045], [-0.085, 0.13, t * 0.085], { ...c, seg: 10 }); }
    B.add(tube(curve([[-0.18, 0.1, 0.02], [-0.24, 0.18, 0.05], [-0.22, 0.3, 0.05], [-0.27, 0.37, 0.03]], 4), (q) => 0.026 - 0.008 * q, 7), c);
  });
}
function serrelivres(B) {
  const c = { col: '#4A3A30', m: { gloss: 0.4 } }; let x = -0.29; for (const [w, h, col, band] of [[0.12, 0.6, '#7A3B26', '#C9A66B'], [0.09, 0.52, '#D9C9AE', '#7A3B26'], [0.14, 0.64, BORDEAUX, '#C9A66B'], [0.1, 0.55, '#C9A66B', NOIR], [0.12, 0.58, '#3C4A44', '#D9C9AE']]) { book(B, [x + w / 2, 0, 0], w, h, 0.34, col, band); x += w + 0.003; }
  pusher(B, -1, -0.42, c); pusher(B, 1, 0.42, c);
}
// Le chat qui réfléchit, en bronze, sur son rocher.
function penseur(B) {
  const c = { col: '#7D5029', m: { gloss: 0.62 } }, f = { ...c, m: { gloss: 0.62, glow: FINE } }, // f : devant le corps, sans trait
     rock = rand(6), bump = (p) => { const k = 1 + 0.07 * sin(p[0] * 21 + p[1] * 13) + 0.06 * sin(p[2] * 17 - p[1] * 19); p[0] *= k; p[2] *= k; };
  B.add(rbox(0.62, 0.1, 0.56, 0.018, [2, 1, 2], 2), { at: [0, 0.05, 0], col: '#3A3230', m: { gloss: 0.4 }, paint: ([x, y, z]) => 1 + 0.5 * Math.max(0, 1 - Math.abs(sin(x * 7 + z * 5 + y * 9)) * 9) }); rock();
  B.add(lathe([[0, 0], [0.235, 0], [0.245, 0.05], [0.215, 0.16], [0.185, 0.25], [0.12, 0.29], [0, 0.3]], 18), { at: [0, 0.1, -0.03], col: '#7A522E', m: { gloss: 0.5 }, def: [bump] });
  // le corps penché en avant ; la tête posée sur une patte, le coude sur le genou
  B.add(tube(curve([[0, 0.43, -0.09], [0, 0.56, -0.075], [0, 0.69, -0.01], [0, 0.78, 0.055]], 5), (q) => 0.15 - 0.055 * q + 0.012 * sin(q * 6), 16), c); egg(B, [0.165, 0.12, 0.145], [0, 0.44, -0.06], { ...c, seg: 16 });
  egg(B, [0.142, 0.122, 0.13], [0.012, 0.885, 0.085], { ...c, seg: 20, rot: [14, 0, -7] }); egg(B, [0.06, 0.046, 0.05], [0.014, 0.845, 0.195], { ...f, seg: 12 }); B.add(ball(0.014, 8), { at: [0.014, 0.872, 0.242], ...f, shade: 0.55 });
  for (const s of [-1, 1]) {
    B.group({ at: [0.012 + s * 0.082, 0.965, 0.07], rot: [4, s * 14, -s * 17] }, () => B.add(lathe([[0, -0.02], [0.05, -0.02], [0.036, 0.04], [0.016, 0.09], [0, 0.108]], 10), { ...c, scale: [1, 1, 0.62] }));
    B.add(tube([[0.012 + s * 0.082, 0.905, 0.19], [0.012 + s * 0.055, 0.895, 0.207], [0.012 + s * 0.03, 0.904, 0.211]], 0.008, 5), { ...f, shade: 0.3 }); // (les yeux fermés : il pense)
    // la cuisse, le genou, le pied
    B.add(tube(curve([[s * 0.09, 0.43, -0.02], [s * 0.125, 0.46, 0.1], [s * 0.115, 0.44, 0.19], [s * 0.11, 0.3, 0.2], [s * 0.11, 0.16, 0.19]], 4), (q) => 0.078 - 0.034 * q, 10), c); egg(B, [0.05, 0.036, 0.08], [s * 0.11, 0.135, 0.215], { ...c, seg: 10 });
  }
  B.add(tube(curve([[0.095, 0.71, 0.03], [0.15, 0.6, 0.1], [0.115, 0.505, 0.18]], 5), (q) => 0.05 - 0.008 * q, 9), f); B.add(tube(curve([[0.115, 0.5, 0.185], [0.075, 0.62, 0.225], [0.03, 0.765, 0.2]], 5), (q) => 0.043 - 0.006 * q, 9), f); egg(B, [0.046, 0.04, 0.045], [0.026, 0.785, 0.192], { ...f, seg: 10 });
  B.add(tube(curve([[-0.095, 0.71, 0.03], [-0.16, 0.6, 0.08], [-0.13, 0.515, 0.17], [-0.02, 0.51, 0.2]], 5), (q) => 0.048 - 0.012 * q, 9), f); egg(B, [0.05, 0.034, 0.04], [0.0, 0.512, 0.2], { ...f, seg: 10 });
  B.add(tube(curve([[-0.06, 0.4, -0.18], [-0.2, 0.33, -0.17], [-0.27, 0.22, -0.02], [-0.235, 0.135, 0.13], [-0.15, 0.125, 0.225]], 5), (q) => 0.034 - 0.012 * q, 8), c);
}
function champignon(B) {
  B.add(lathe([[0, 0], [0.19, 0], [0.2, 0.012], [0.19, 0.035], [0.12, 0.06], [0.085, 0.12], [0.075, 0.24], [0.085, 0.36], [0.11, 0.45]], 28), { col: '#FBF1DC', m: { glow: 0.5, gloss: 0.3 } });
  const cap = Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * (Math.PI / 2); return [0.38 * cos(a) ** 0.86, 0.42 + 0.33 * sin(a) ** 1.05]; });
  B.add(lathe([[0.3, 0.402], [0.35, 0.398], [0.375, 0.405], ...cap], 38), { col: TOMATE, m: { glow: 0.65, gloss: 0.4 } }); B.add(lathe([[0.36, 0.41], [0.3, 0.43], [0.18, 0.5], [0.05, 0.52]].map(([r, y]) => [r, y]), 30), { col: '#FBE9CF', m: { glow: 0.8 } });
  // ses pastilles, posées sur le bombé
  for (const [a, t, r] of [[18, 34, 0.062], [82, 48, 0.05], [140, 30, 0.056], [205, 44, 0.06], [262, 30, 0.05], [318, 52, 0.052], [50, 74, 0.05], [230, 78, 0.042]]) { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, q = 0.38 * cos(T) ** 0.86, y = 0.42 + 0.33 * sin(T) ** 1.05; B.group({ at: [q * sin(A), y, q * cos(A)], rot: [90 - t * 1.0, a, 0] }, () => B.add(ball(r, 14, 0.2), { col: CREME, m: { glow: 0.5, gloss: 0.3 } })); }
}
function bougies(B) {
  for (const [x, z, H, col, hold] of [[-0.21, 0.03, 0.56, CELERI, TOMATE], [0.03, -0.09, 0.72, CIEL, BEURRE], [0.22, 0.07, 0.44, '#F0B8A8', CIEL]]) {
    B.add(lathe([[0, 0], [0.1, 0], [0.112, 0.012], [0.105, 0.03], [0.055, 0.045], [0.045, 0.07], [0.062, 0.09], [0.06, 0.115], [0, 0.115]], 24), { at: [x, 0, z], col: hold, m: GLAZE });
    for (const s of [0, Math.PI]) B.add(tube(Array.from({ length: 46 }, (_, i) => { const v = i / 45, a = s + v * H * 26, q = 0.026 * (1 - ss(0.93, 1, v) * 0.75); return [x + q * sin(a), 0.1 + H * v, z + q * cos(a)]; }), (q) => 0.034 * (1 - 0.5 * ss(0.95, 1, q)), 8), { col, shade: s ? 1 : 0.9, m: { gloss: 0.3, fuzz: 0.1, glow: FINE } });
    flame(B, x, 0.105 + H, z, 1.05);
  }
}
function tulipes(B) {
  const o = { col: CREME, c2: CIEL, pat: 'rayures', m: GLAZE }, P = [[0, 0], [0.12, 0], [0.15, 0.02], [0.205, 0.13], [0.2, 0.26], [0.145, 0.37], [0.125, 0.43], [0.155, 0.5], [0.163, 0.515], [0.15, 0.52], [0.115, 0.45], [0, 0.42]], r = rand(15);
  B.add(turned(P, 36), { ...o, uv: (p, s) => [s[1] * 9, s[0]] }); B.add(tube(circle(0.158, 30, 0.514), 0.01, 5, true), { col: TOMATE, m: GLAZE });
  const tulip = (at, a, t, col) => B.group({ at, rot: [t, a, 0] }, () => { for (let i = 0; i < 6; i++) for (const flip of [false, true]) B.group({ rot: [0, i * 60 + (i % 2) * 8, 0] }, () => B.add(grid(4, 6, (u, v) => { const w = 0.115 * sin(Math.PI * Math.min(1, 0.16 + v * 0.8)) ** 0.8, x = (u - 0.5) * w, b = 0.058 * sin(Math.PI * Math.min(1, v * 0.72 + 0.1)) ** 0.7 + (i % 2 ? 0.006 : 0); return [x, 0.185 * v - 0.6 * x * x, b - x * x * 3.2 - (flip ? 0.003 : 0)]; }, { flip }), { col, shade: (i % 2 ? 1.06 : 0.9) * (flip ? 0.8 : 1), m: { gloss: 0.16, fuzz: 0.3, glow: FINE } })); B.add(ball(0.05, 10, 1.3), { at: [0, 0.065, 0], col, shade: 0.7 }); });
  [[10, 10, 0.62, TOMATE], [70, 22, 0.52, '#F0B8A8'], [130, 16, 0.6, BEURRE], [190, 25, 0.5, TOMATE], [250, 18, 0.62, '#F0B8A8'], [310, 26, 0.5, BEURRE], [340, 4, 0.72, '#E77A55']].forEach(([a, t, L, col]) => { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, e = [sin(A) * sin(T * 1.5) * L, 0.47 + cos(T) * L * 0.85, cos(A) * sin(T * 1.5) * L]; B.add(tube(curve([[0, 0.42, 0], [0.07 * sin(A), 0.56, 0.07 * cos(A)], [e[0] * 0.7, 0.45 + (e[1] - 0.45) * 0.66, e[2] * 0.7], e], 4), 0.012, 6), { col: '#7FA04E', m: { gloss: 0.3, glow: FINE } }); tulip(e, a, t * 1.3, col); });
  for (let i = 0; i < 7; i++) { const a = i * 51 + 25; B.group({ at: [0.09 * sin((a * Math.PI) / 180), 0.48, 0.09 * cos((a * Math.PI) / 180)], rot: [-58 + (i % 3) * 9, a, 0] }, () => leaf(B, 0.42 + r() * 0.1, 0.1, { col: i % 2 ? '#6F9348' : '#86A95A', m: { gloss: 0.18 } }, 0.42, 6)); }
}

// ---------- Au sol ----------
function olivier(B) {
  pot(B, 0.3, 0.43, 0.66); const r = rand(23), bark = { col: '#8C7760', m: { fuzz: 0.35 } };
  // le tronc : deux brins tordus ensemble, puis les branches
  for (const s of [0, Math.PI]) B.add(tube(Array.from({ length: 12 }, (_, i) => { const q = i / 11, a = q * 4.4 + s, k = 0.045 * (1 - q * 0.4); return [k * sin(a) + 0.05 * sin(q * 3), 0.58 + 1.22 * q, k * cos(a)]; }), (q) => 0.066 - 0.022 * q, 8), bark);
  const C = [0.02, 2.42, 0], tips = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, up = 0.15 + ((i * 5) % 9) / 9 * 0.95, q = 0.32 + 0.2 * r(), e = [C[0] + q * sin(a), 1.95 + up * 0.75, q * cos(a)]; B.add(tube(curve([[0.03, 1.72, 0], [C[0] + q * 0.35 * sin(a), 1.85 + up * 0.3, q * 0.35 * cos(a)], e], 4), (k) => 0.03 - 0.02 * k, 6), { ...bark, m: { fuzz: 0.35, glow: FINE } }); tips.push(e); }
  // le feuillage : des rameaux partout dans une boule un peu aplatie, chacun garni de petites feuilles gris-vert
  for (const [x, y, z, k] of [[0, 0, 0, 0.46], [-0.22, -0.1, 0.1, 0.32], [0.24, 0.08, 0.06, 0.32], [0.02, 0.24, -0.05, 0.3]]) B.add(ball(k, 12, 0.78), { at: [C[0] + x, C[1] + y, C[2] + z], col: '#4F5C3E', m: { fuzz: 1, glow: FINE }, def: [(p) => { const e = 1 + 0.12 * sin(p[0] * 19 + p[1] * 23) * sin(p[2] * 17); p[0] *= e; p[1] *= e; p[2] *= e; }] });
  for (let i = 0; i < 92; i++) { const y = 1 - ((i + 0.5) / 92) * 1.9, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), R = 0.68 + 0.12 * r(), O = [C[0] + R * q * sin(a) * 0.62, C[1] + y * R * 0.56, C[2] + R * q * cos(a) * 0.6], D = [q * sin(a), y * 0.75 + 0.2, q * cos(a)], P = [0, 1, 2].map((k) => O.map((v, j) => v + D[j] * k * 0.1)); B.add(tube(P, 0.007, 3), { col: '#7F7A58', m: { glow: FINE } });
    for (let k = 0; k < 5; k++) { const p = O.map((v, j) => v + D[j] * k * 0.05); B.group({ at: p, rot: [-10 + r() * 60, (a * 180) / Math.PI + (r() - 0.5) * 200, 0] }, () => leaf(B, 0.19 + r() * 0.06, 0.085, { col: ['#6F7F55', '#8A9870', '#5E6E48', '#9DA883'][(i + k) % 4], m: { fuzz: 0.2 }, shade: 0.88 + 0.16 * (y + 1) / 2 + r() * 0.12 }, 0.1, 2)); } }
  for (let i = 0; i < 12; i++) { const a = i * 2.1, q = 0.62; B.add(ball(0.03, 8, 1.35), { at: [C[0] + q * sin(a), 2.12 + ((i * 7) % 12) / 12 * 0.5, q * cos(a)], col: i % 3 ? '#4A4632' : '#7C8048', m: { gloss: 0.5, glow: FINE } }); }
}
function tresse(B) {
  const R = 0.72, H = 0.64, n = 7, o = { col: JUTE, m: { fuzz: 0.55 } };
  B.add(lathe([[0, 0.01], [R * 0.82, 0.01], [R * 0.95, 0.14], [R * 0.97, H * 0.55], [R * 0.9, H * 0.88], [R * 0.7, H * 0.94], [0, H * 0.945]], 34), { ...o, shade: 0.55, m: { fuzz: 0.55, soft: (p) => ss(0.4, 0.58, p[1]) } });
  // des tresses : deux brins qui se croisent, en couronnes, puis en spirale sur le dessus
  const plait = (q, y, m, k, col, soft = 0) => { for (const s of [0, Math.PI]) B.add(tube(Array.from({ length: m * 5 }, (_, i) => { const a = (i / (m * 5)) * TAU + Math.PI, t = a * m + s; return [(q + 0.016 * cos(t)) * sin(a), y + 0.024 * sin(t), (q + 0.016 * cos(t)) * cos(a)]; }), k, 5, true), { ...o, col, m: { fuzz: 0.55, soft, glow: FINE }, shade: s ? 1.02 : 0.86 }); };
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, q = R * (0.9 + 0.1 * sin(Math.PI * (0.12 + v * 0.8))); plait(q, 0.045 + v * (H - 0.09), 17, 0.034, i === 2 || i === 4 ? TERRE : JUTE, v > 0.8 ? 0.7 : 0); }
  for (let i = 0; i < 7; i++) { const q = R * (0.84 - i * 0.125); plait(q, H - 0.028 + 0.012 * (i > 0), Math.max(4, Math.round(17 * q / R)), 0.033, i === 2 ? TERRE : JUTE, 1); }
}
function plaids(B) {
  const o = { col: '#B98C52', pat: 'osier', m: { fuzz: 0.25 } }, r0 = 0.42, r1 = 0.53, H = 0.66, wall = (k, flip) => grid(44, 5, (u, v) => { const a = u * TAU, q = r0 + (r1 - r0) * sin(v * 1.57) - k; return [q * sin(a), 0.02 + H * v, q * cos(a)]; }, { seamU: true, flip }), uv = (p, s) => [s[0] * 3.3, p[1]];
  B.add(wall(0, false), { ...o, uv }); B.add(wall(0.045, true), { ...o, uv, shade: 0.7 }); B.add(disc(r0 - 0.02, 0.05, 0.02, 28), { col: '#8A6236' });
  for (const s of [0, Math.PI]) B.add(tube(Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * TAU, t = a * 17 + s; return [(r1 - 0.02 + 0.022 * cos(t)) * sin(a), H + 0.03 + 0.022 * sin(t), (r1 - 0.02 + 0.022 * cos(t)) * cos(a)]; }), 0.028, 5, true), { col: '#A67A42', m: { fuzz: 0.25 } });
  for (const s of [-1, 1]) B.add(tube(curve([[s * r1 * 0.96, H - 0.12, 0.15], [s * (r1 + 0.09), H - 0.02, 0.12], [s * (r1 + 0.12), H + 0.05, 0], [s * (r1 + 0.09), H - 0.02, -0.12], [s * r1 * 0.96, H - 0.12, -0.15]], 4), 0.026, 7), { col: '#8A5A36', m: SATIN });
  // les plaids roulés, debout : on voit l'enroulement
  const roll = (x, z, R, h, t, a, col, edge) => B.group({ at: [x, 0.12, z], rot: [t, a, 0] }, () => { B.add(lathe([[0, 0], [R, 0], [R * 1.02, h * 0.5], [R, h - 0.03], [R - 0.03, h], [0, h - 0.015]], 22), { col, m: WOOL }); B.add(tube(Array.from({ length: 40 }, (_, i) => { const q = i / 39, k = R * (0.94 - 0.82 * q), b = q * TAU * 2.6; return [k * sin(b), h + 0.004, k * cos(b)]; }), 0.021, 6), { col: edge, m: WOOL }); for (const y of [0.72, 0.8]) B.add(tube(circle(R * 1.015, 22, h * y), 0.012, 5, true), { col: edge, m: WOOL }); });
  roll(-0.17, -0.1, 0.19, 0.86, -5, 60, TERRE, LIN); roll(0.2, -0.12, 0.17, 0.98, -6, -50, OLIVE, LIN); roll(0.04, 0.2, 0.18, 0.74, 7, 8, LIN, TERRE);
  // un dernier, jeté sur le bord, avec ses franges
  const y1 = H + 0.075, S = (u, v) => { const a = -0.62 + u * 0.62, L = v * 0.62, up = L < 0.2, q = up ? r1 - 0.2 + L : r1 + 0.035 + 0.012 * sin(u * 9), y = up ? y1 + 0.02 * sin(u * 7) : y1 - (L - 0.2) - 0.0; return [q * sin(a), y - (up ? 0 : 0.0), q * cos(a)]; }; B.add(grid(12, 14, (u, v) => S(u, 1 - v)), { col: LIN, c2: TERRE, pat: 'vichy', uv: (p, s) => [s[0] * 0.6, s[1] * 0.65], m: WOOL });
  for (let i = 0; i < 12; i++) { const p = S((i + 0.5) / 12, 1); B.add(tube([p, [p[0] * 1.01, p[1] - 0.1, p[2] * 1.01]], 0.011, 4), { col: LIN, m: WOOL }); }
}
function arche(B) {
  const o = { col: '#B38742', m: METAL }, X = 1.12;
  B.add(rbox(0.66, 0.34, 0.5, 0.03, [3, 2, 2], 3), { at: [X, 0.17, 0], col: TRAV, m: STONE, paint: strata(8) }); B.add(lathe([[0, 0], [0.085, 0], [0.09, 0.02], [0.06, 0.05], [0, 0.05]], 18), { at: [X, 0.335, 0], ...o });
  // la grande courbe, d'un seul trait
  const C = Array.from({ length: 34 }, (_, i) => { const q = i / 33, a = q * Math.PI * 0.985; return [X * cos(a), 0.36 + (q < 0.5 ? 4.9 * sin(a) ** 0.72 : 4.02 + 0.88 * sin(a) ** 0.95), 0]; }); B.add(tube(C, 0.03, 9), o);
  const e = C.at(-1); B.add(tube([e, [e[0], e[1] - 0.06, 0]], 0.022, 8), o); B.add(ball(0.05, 12), { at: [e[0], e[1] - 0.05, 0], ...o });
  // la coupole : laiton dehors, clair dedans, l'ampoule au creux
  const dome = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * (Math.PI / 2); return [0.45 * cos(a), 0.4 * sin(a)]; }), y = e[1] - 0.47; B.add(lathe(dome, 34), { at: [e[0], y, 0], col: '#B98C46', m: METAL }); B.add(lathe(dome.map(([r, h]) => [Math.max(0, r - 0.016), h - 0.008]).reverse(), 30), { at: [e[0], y, 0], col: '#F9EFD8', m: { glow: 0.8 } });
  B.add(tube(circle(0.446, 34, 0).map(([a, , b]) => [e[0] + a, y, b]), 0.013, 6, true), o); B.add(ball(0.12, 14), { at: [e[0], y + 0.03, 0], col: '#FFF4DC', m: { glow: 1 } });
}
function vasenoir(B) {
  const o = { col: NOIR, m: { fuzz: 0.12, gloss: 0.14 } }, r = rand(61);
  B.add(lathe([[0, 0], [0.23, 0], [0.255, 0.02], [0.35, 0.28], [0.44, 0.62], [0.452, 0.82], [0.4, 1.06], [0.27, 1.24], [0.19, 1.33], [0.175, 1.44], [0.215, 1.56], [0.235, 1.585], [0.215, 1.595], [0.16, 1.5], [0.15, 1.36], [0, 1.3]], 40), { ...o, paint: ([, y]) => 1 + 0.12 * sin(y * 46) }); for (const y of [0.99, 1.035]) B.add(tube(circle(y < 1 ? 0.425 : 0.408, 40, y), 0.009, 5, true), { col: '#6B5A48', m: CLAY });
  for (const s of [-1, 1]) B.add(tube(curve([[s * 0.18, 1.47, 0], [s * 0.36, 1.47, 0], [s * 0.46, 1.32, 0], [s * 0.42, 1.12, 0], [s * 0.37, 1.07, 0]], 5), 0.034, 9), o);
  // trois branches de magnolia
  for (const [a, t, L, bend] of [[-65, 16, 1.2, 0.2], [30, 8, 1.42, -0.12], [115, 21, 1.05, 0.16]]) { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, at = (q) => [sin(A) * sin(T) * L * q + bend * sin(q * 3) * cos(A) * 0.5, 1.36 + cos(T) * L * q, cos(A) * sin(T) * L * q + bend * sin(q * 3) * 0.3], V = Array.from({ length: 9 }, (_, i) => at(i / 8)); B.add(tube(V, (q) => 0.02 - 0.012 * q, 6), { col: '#5B4436', m: { fuzz: 0.3, glow: FINE } });
    for (let k = 3; k <= 8; k++) { const p = V[k], b = r() * 360, open = k % 3 === 0; B.group({ at: p, rot: [k === 8 ? 0 : 42, b, 0] }, () => { if (open) for (let i = 0; i < 6; i++) for (const flip of [false, true]) B.group({ rot: [0, i * 60, 0] }, () => B.add(grid(3, 4, (u, v) => { const x = (u - 0.5) * 0.085 * sin(Math.PI * (0.14 + 0.8 * v)) ** 0.7; return [x * 1.25, 0.04 + 0.15 * v, 0.015 + 0.085 * sin(v * 2) - x * x * 4 - (flip ? 0.003 : 0)]; }, { flip }), { col: '#F3E4DA', shade: (0.94 + (i % 2) * 0.08) * (flip ? 0.86 : 1), m: { fuzz: 0.4, glow: FINE } })); B.add(ball(open ? 0.03 : 0.042, 10, 1.6), { at: [0, 0.055, 0], col: open ? '#C98D86' : '#EBD3C8', m: { fuzz: 0.4, glow: FINE } }); B.add(ball(0.022, 8), { at: [0, 0.012, 0], col: '#7A6248', m: { glow: FINE } }); }); } }
}
// Trois panneaux en accordéon, chacun son arche, sa hauteur et ses couleurs.
const PANELS = [[-0.93, 27, 1.88, CIEL, CREME], [0, -27, 2.12, BEURRE, TOMATE], [0.93, 27, 1.88, CELERI, CREME]];
function paravent(B) {
  for (const [x, a, h, col, c2] of PANELS) B.group({ at: [x, 0, 0], rot: [0, a, 0] }, () => {
    const w = 1.0, R = w / 2, out = [[-R, 0.1], [R, 0.1], ...arc(0, h - R, R, 0, 180, 18)], q = R - 0.075, inn = [[-q, 0.19], [q, 0.19], ...arc(0, h - R, q, 0, 180, 18)];
    B.add(slab(out, 0.07, 0.02), { col: '#C79A62', pat: 'bois', axis: 1, m: SATIN });
    for (const s of [-1, 1]) { B.add(slab(inn, 0.02, 0.006), { at: [0, 0, s * 0.038], col, m: { fuzz: 0.35 } }); B.group({ at: [0, h - R, s * 0.05], rot: [0, s < 0 ? 180 : 0, 0] }, () => { for (const [k, c] of [[0.32, c2], [0.21, col], [0.1, c2]]) B.add(slab([[-k, 0], [k, 0], ...arc(0, 0, k, 0, 180, 14).slice(1, -1)], 0.008, 0.002, 1), { at: [0, 0, 0.004 + (0.33 - k) * 0.03], col: c, m: { fuzz: 0.35 } }); });
      for (let i = 0; i < 3; i++) B.add(rbox(2 * q - 0.16, 0.035, 0.012, 0.004, [1, 1, 1], 1), { at: [0, h - R - 0.16 - i * 0.1, s * 0.05], col: c2, m: { fuzz: 0.35 } }); }
    for (const s of [-1, 1]) B.add(lathe([[0, 0], [0.04, 0], [0.046, 0.015], [0.04, 0.11], [0, 0.11]], 12), { at: [s * (R - 0.1), 0, 0], col: '#8A5A36', m: SATIN });
  });
}
function lanterne(B) {
  const w = 0.58, y0 = 0.09, h = 0.74, o = { col: TOMATE, m: GLAZE }, e = w / 2 - 0.03;
  B.add(rbox(w + 0.04, 0.06, w + 0.04, 0.018, [2, 1, 2], 2), { at: [0, y0 - 0.03, 0], ...o }); for (const s of [-1, 1]) for (const t of [-1, 1]) { B.add(ball(0.04, 10, 0.85), { at: [s * e, 0.034, t * e], ...o, shade: 0.8 }); B.add(rbox(0.042, h, 0.042, 0.012, [1, 2, 1], 2), { at: [s * e, y0 + h / 2, t * e], ...o }); }
  for (const s of [-1, 1]) { B.add(rbox(w, 0.04, 0.042, 0.012, [2, 1, 1], 2), { at: [0, y0 + h, s * e], ...o }); B.add(rbox(0.042, 0.04, w, 0.012, [1, 1, 2], 2), { at: [s * e, y0 + h, 0], ...o }); }
  // une arche de fil sur chaque vitre
  for (let i = 0; i < 4; i++) B.group({ rot: [0, i * 90, 0] }, () => B.add(tube([[-e + 0.03, y0 + 0.02, e], ...arc(0, y0 + h * 0.58, e - 0.03, 180, 0, 12, 0.24).map(([a, b]) => [a, b, e]), [e - 0.03, y0 + 0.02, e]], 0.009, 5), o));
  // le toit à quatre pans, sa cheminée, son anneau
  const T = y0 + h + 0.02; B.add(lathe([[0.43, 0], [0.445, 0.02], [0.43, 0.035], [0.25, 0.16], [0.15, 0.22], [0.1, 0.235], [0.1, 0.29], [0.125, 0.305], [0.1, 0.33], [0, 0.35]], 4), { at: [0, T, 0], rot: [0, 45, 0], ...o }); B.add(tube(circle(0.095, 18).map(([a, , b]) => [a, T + 0.43 + b, 0]), 0.014, 6, true), { col: '#8A5A36', m: SATIN });
  for (let i = 0; i < 4; i++) B.group({ rot: [0, i * 90, 0] }, () => B.add(sheet(2 * e - 0.03, h - 0.02), { at: [0, y0 + h / 2, e + 0.0195], glass: true, col: '#E8F0E6', m: { fuzz: 0.05 } }));
  B.add(lathe([[0, 0], [0.13, 0], [0.135, 0.02], [0.13, 0.28], [0.115, 0.3], [0.09, 0.29], [0, 0.285]], 24), { at: [0, y0, 0], col: '#F5E6C4', m: { fuzz: 0.2, glow: 0.4 } }); flame(B, 0, y0 + 0.29, 0, 1.5);
}

export const MUR = { tenture, assiettes, miroir, applique, affiche, etagere };
export const OBJETS = { gres, papier, fruits, equilibre, torsade, plateau, serrelivres, penseur, champignon, bougies, tulipes };
export const SOL = { olivier, tresse, plaids, arc: arche, vasenoir, paravent, lanterne };
// Ce qui éclaire (comme LIGHTS, things.js). flame : une bougie ; elle brille toujours, sans compter parmi les lampes.
export const LUEURS = {
  'obj:papier': { at: [0, 0.55, 0], range: 11, up: -0.2, down: -0.2, side: 0.55, c: '#FFC98A', k: 6.5, glowY: [0.56, 0.42] },
  'obj:equilibre': { at: [-0.13, 0.535, 0.03], range: 11, up: 0, down: 0.1, side: 0.5, c: '#FFD29A', k: 6, glowY: [0.535, 0.4] },
  'obj:champignon': { at: [0, 0.44, 0], range: 11, up: 1.5, down: 0.1, side: 0.16, c: '#FFBE7C', k: 7, glowY: [0.45, 0.3] },
  'sol:arc': { at: [-1.12, 3.98, 0], range: 13, up: 1.5, down: 0.3, side: 0.12, c: '#FFC07A', k: 16, glowY: [4.05, 0.4] },
  'mur:applique': { at: [0, 0.2, 0.32], range: 11, up: 0.35, down: 0.85, side: 0.3, c: '#FFC58A', k: 8, glowY: [0.12, 0.42] },
  'obj:bougies': { flame: true, c: '#FFB45E', glowY: [0.8, 0.5] },
  'sol:lanterne': { flame: true, c: '#FFB45E', glowY: [0.36, 0.2] },
};

// ---------- Ce qui se peint : [largeur, hauteur, dessin(g, w, h)] ----------
const blob = (g, x, y, rx, ry = rx, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
function tissage(g, w, h) { // des bandes, deux demi-lunes, des losanges ; puis les fils
  g.fillStyle = LIN; g.fillRect(0, 0, w, h); const Y = (v) => v * h, X = (v) => v * w;
  g.fillStyle = TERRE; g.beginPath(); g.arc(X(0.5), Y(0.42), w * 0.3, Math.PI, 0); g.fill(); g.fillStyle = '#D99A6C'; g.beginPath(); g.arc(X(0.5), Y(0.42), w * 0.2, Math.PI, 0); g.fill(); g.fillStyle = LIN; g.beginPath(); g.arc(X(0.5), Y(0.42), w * 0.1, Math.PI, 0); g.fill();
  g.fillStyle = OLIVE; g.fillRect(0, Y(0.42), w, Y(0.035)); g.fillRect(0, Y(0.035), w, Y(0.03)); g.fillStyle = JUTE; g.fillRect(0, Y(0.475), w, Y(0.02)); g.fillRect(0, Y(0.085), w, Y(0.014));
  g.fillStyle = TERRE; for (let i = 0; i < 7; i++) { const x = X((i + 0.5) / 7), y = Y(0.87), a = w * 0.05; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - a * 1.1); g.lineTo(x + a, y); g.lineTo(x, y + a * 1.1); g.fill(); } g.fillStyle = OLIVE; g.fillRect(0, Y(0.79), w, Y(0.014)); g.fillRect(0, Y(0.935), w, Y(0.014));
  const r = rand(5); for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(60,40,20,${0.05 + 0.08 * r()})`; g.fillRect(0, y, w, 1.6); } for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? 'rgba(255,246,226,.13)' : 'rgba(60,40,20,.09)'; g.fillRect(x, 0, 1.8, h); }
}
function faience(g, w, h) { // cinq assiettes, une par case
  const c = w / 5, at = (n, fn) => { g.save(); g.translate(c * (n + 0.5), h / 2); g.scale(c / 200, c / 200); g.fillStyle = CREME; g.fillRect(-100, -100, 200, 200); fn(); g.restore(); }, ring = (r, l, col) => { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  at(0, () => { // un rameau d'olivier
    ring(84, 5, OLIVE); g.strokeStyle = OLIVE; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-44, 44); g.quadraticCurveTo(2, 12, 44, -46); g.stroke(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const q = i / 5.5, x = -38 + q * 78, y = 40 - q * 78 - 8 * Math.sin(q * 3); g.fillStyle = i % 2 ? '#8A9870' : OLIVE; g.save(); g.translate(x, y); g.rotate(-0.8 + s * 0.95); blob(g, 15, 0, 15, 5.6); g.restore(); } g.fillStyle = TERRE; for (const [x, y] of [[-12, 34], [22, 14], [8, -28]]) blob(g, x, y, 6.5, 8); });
  at(1, () => { ring(80, 20, TERRE); ring(56, 5, TERRE); g.fillStyle = TERRE; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; blob(g, 40 * Math.sin(a), 40 * Math.cos(a), 5); } blob(g, 0, 0, 15); g.fillStyle = CREME; blob(g, 0, 0, 7); });
  at(2, () => { // un poisson, tranquille
    ring(84, 4, '#4B6C8C'); ring(76, 3, '#4B6C8C'); g.fillStyle = '#4B6C8C'; g.beginPath(); g.moveTo(-52, 0); g.quadraticCurveTo(-8, -38, 34, 0); g.quadraticCurveTo(-8, 38, -52, 0); g.fill(); g.beginPath(); g.moveTo(26, 0); g.lineTo(58, -22); g.quadraticCurveTo(48, 0, 58, 22); g.fill(); g.strokeStyle = CREME; g.lineWidth = 3; for (const x of [-18, -4, 10]) { g.beginPath(); g.arc(x - 12, 0, 18, -0.8, 0.8); g.stroke(); } g.fillStyle = CREME; blob(g, -36, -4, 4.5); g.fillStyle = '#1D2A38'; blob(g, -36, -4, 2); });
  at(3, () => { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.fillStyle = i % 2 ? JUTE : CREME; g.beginPath(); g.arc(0, 0, 98, a, a + TAU / 24); g.arc(0, 0, 70, a + TAU / 24, a, true); g.fill(); } ring(70, 3, JUTE); g.fillStyle = JUTE; for (let i = 0; i < 8; i++) { g.save(); g.rotate((i / 8) * TAU); blob(g, 0, -28, 7, 17); g.restore(); } g.fillStyle = TERRE; blob(g, 0, 0, 9); });
  at(4, () => { g.fillStyle = TERRE; blob(g, 0, 18, 34, 27); for (const [x, y, a] of [[-40, -14, -0.4], [-15, -38, -0.12], [15, -38, 0.12], [40, -14, 0.4]]) blob(g, x, y, 13, 17, a); }); // (la signature de l'artiste)
}
function reflet(g, w, h) { // une pièce claire, floue ; deux traits de lumière
  const s = g.createLinearGradient(0, 0, w * 0.35, h); s.addColorStop(0, '#DCE5E2'); s.addColorStop(0.5, '#B4C4C1'); s.addColorStop(0.74, '#A3AFA6'); s.addColorStop(0.76, '#A98F72'); s.addColorStop(1, '#8F775E'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.filter = 'blur(5px)'; g.fillStyle = 'rgba(255,250,235,.5)'; g.fillRect(w * 0.6, h * 0.28, w * 0.17, h * 0.26); g.fillStyle = 'rgba(92,120,108,.35)'; blob(g, w * 0.22, h * 0.68, w * 0.12, h * 0.11); g.filter = 'none';
  for (const [x, l, a] of [[0.1, 0.13, 0.42], [0.31, 0.045, 0.32], [0.78, 0.06, 0.2]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(w * x, h); g.lineTo(w * (x + l), h); g.lineTo(w * (x + l + 0.5), 0); g.lineTo(w * (x + 0.5), 0); g.fill(); }
}
function graphique(g, w, h) { // de grandes formes découpées ; un chat s'est glissé dedans
  g.fillStyle = CREME; g.fillRect(0, 0, w, h); const X = (v) => v * w, Y = (v) => v * h;
  g.fillStyle = CIEL; g.fillRect(X(0.09), Y(0.07), X(0.82), Y(0.52)); g.fillStyle = BEURRE; blob(g, X(0.66), Y(0.25), w * 0.17); g.fillStyle = CELERI; g.beginPath(); g.moveTo(X(0.09), Y(0.59)); g.lineTo(X(0.09), Y(0.45)); g.quadraticCurveTo(X(0.34), Y(0.31), X(0.6), Y(0.47)); g.quadraticCurveTo(X(0.78), Y(0.56), X(0.91), Y(0.5)); g.lineTo(X(0.91), Y(0.59)); g.fill();
  g.fillStyle = TOMATE; g.fillRect(X(0.09), Y(0.62), X(0.39), Y(0.31)); g.fillStyle = BEURRE; g.beginPath(); g.arc(X(0.285), Y(0.93), w * 0.195, Math.PI, 0); g.fill(); g.fillStyle = CREME; g.beginPath(); g.arc(X(0.285), Y(0.93), w * 0.1, Math.PI, 0); g.fill();
  g.fillStyle = '#2F4A63'; g.fillRect(X(0.52), Y(0.62), X(0.39), Y(0.31)); g.fillStyle = CREME; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(X(0.52 + i * 0.0975), Y(0.62 + j * 0.0775), X(0.0975), Y(0.0775));
  g.fillStyle = '#2A2320'; g.beginPath(); g.moveTo(X(0.27), Y(0.59)); g.quadraticCurveTo(X(0.23), Y(0.43), X(0.33), Y(0.365)); g.quadraticCurveTo(X(0.29), Y(0.31), X(0.305), Y(0.235)); g.lineTo(X(0.355), Y(0.265)); g.lineTo(X(0.43), Y(0.265)); g.lineTo(X(0.48), Y(0.235)); g.quadraticCurveTo(X(0.495), Y(0.31), X(0.455), Y(0.365)); g.quadraticCurveTo(X(0.565), Y(0.43), X(0.53), Y(0.59)); g.fill();
  g.strokeStyle = '#2A2320'; g.lineWidth = w * 0.032; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(0.51), Y(0.575)); g.quadraticCurveTo(X(0.68), Y(0.58), X(0.64), Y(0.48)); g.stroke(); g.fillStyle = CREME; for (const s of [-1, 1]) blob(g, X(0.392 + s * 0.042), Y(0.31), w * 0.013, w * 0.017);
}
export const PEINT = { 'mur:tenture': [320, 264, tissage], 'mur:assiettes': [1000, 200, faience], 'mur:miroir': [192, 336, reflet], 'mur:affiche': [400, 544, graphique] };
