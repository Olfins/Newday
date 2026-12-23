// Les petits meubles du sol et les objets, en volume. Chacun est posé en son milieu : x vers la droite, y vers le haut,
// z vers son avant ; ses mesures sont celles de sa forme de collision (shapes.js). Module pur, sauf ART : ce qui se peint
// (un portrait, un globe, un cadran) est dessiné au pinceau sur une toile, par le navigateur.
import { arc, ball, beam, BRASS, drum, grid, lathe, pillow, puff, rbox, slab, ss, tube, turned } from './geo.js';
import { rrect } from './tables.js';

const METAL = { gloss: 0.75 }, WAX = { gloss: 0.32 }, ENAMEL = { gloss: 0.55 }, FELT = { fuzz: 0.8 }, CLAY = { fuzz: 0.18 };
const SISAL = '#CDB183', SAGE = '#74836A', POT = '#B0603C', CREAM = '#E6D3AF', DARK = '#6A4431';
const ROPE = { col: SISAL, pat: 'corde', m: { fuzz: 0.4 } };
const circle = (r, n = 24, y = 0, rz = r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [r * Math.sin(a), y, rz * Math.cos(a)]; });
const face = (r, n = 24, z = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [-r * Math.sin(a), r * Math.cos(a), z]; });
// Un hasard toujours pareil : chaque objet a la même allure à chaque fois.
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const egg = (B, r, at, o) => B.add(ball(r[0], o.seg || 14), { at, ...o, scale: [1, r[1] / r[0], r[2] / r[0]] });
// Une plaque ronde ou ovale, à plat.
const disc = (r, h, e = 0.02, seg = 30) => lathe(drum(r, h, Math.min(e, h * 0.45)), seg);
// Un pot de terre cuite, sa collerette, sa terre.
export function pot(B, r0, r1, h) { B.add(lathe([[0, 0], [r0 * 0.94, 0], [r0, 0.02], [r1 * 0.93, h * 0.68], [r1, h * 0.7], [r1 * 1.02, h * 0.74], [r1 * 1.02, h * 0.96], [r1 * 0.97, h], [r1 * 0.88, h], [r1 * 0.86, h * 0.88]], 26), { col: POT, m: CLAY }); B.add(lathe([[0.001, h * 0.9], [r1 * 0.5, h * 0.9], [r1 * 0.87, h * 0.87]].reverse().map(([r, y]) => [r, y]).reverse(), 18), { col: '#4A3022', m: { fuzz: 0.6 }, scale: [1, 1, 1] }); B.add(lathe([[r1 * 0.88, h * 0.86], [r1 * 0.45, h * 0.915], [0, h * 0.92]], 18), { col: '#4A3022', m: { fuzz: 0.6 } }); }

// ---------- Au sol ----------
function laine(B) {
  const R = 0.345, c = [0, 0.36, 0], o = { col: '#AE3B2C', m: { fuzz: 0.75 } }; B.add(ball(R - 0.03, 16), { at: c, ...o, shade: 0.6 });
  // des écheveaux croisés : chacun, quelques tours côte à côte
  [[0, 0, 12, 7], [70, 30, 0, 6], [35, -60, 20, 6], [-50, 80, 10, 5], [100, 60, -30, 4]].forEach(([rx, ry, rz, n], j) => B.group({ at: c, rot: [rx, ry, rz] }, () => { for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * 0.05, r = Math.sqrt(Math.max(0.01, (R - 0.026 + j * 0.0055) ** 2 - y * y)); B.add(tube(circle(r, 24, y), 0.0265, 5, true), { ...o, shade: 0.93 + ((i * 7 + j * 3) % 5) * 0.045 }); } }));
  const P = [[0.1, 0.04, 0.32], [0.26, 0.028, 0.4], [0.44, 0.026, 0.33], [0.53, 0.026, 0.2], [0.44, 0.026, 0.12], [0.36, 0.028, 0.22], [0.42, 0.045, 0.36], [0.56, 0.028, 0.43], [0.7, 0.026, 0.38], [0.8, 0.026, 0.44]], Q = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 4; k++) { const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], t = k / 4; Q.push(b.map((v, j) => 0.5 * (2 * v + (d[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * t * t + (3 * v - a[j] - 3 * d[j] + e[j]) * t ** 3))); } B.add(tube(Q, 0.024, 6), o);
}
function gamelle(B) {
  const o = { col: '#3E8586', m: ENAMEL }; B.add(lathe([[0, 0], [0.49, 0], [0.53, 0.015], [0.54, 0.05], [0.525, 0.1], [0.47, 0.26], [0.45, 0.37], [0.45, 0.4], [0.43, 0.425], [0.405, 0.425], [0.39, 0.4], [0.37, 0.33], [0.3, 0.27], [0, 0.26]], 40), o);
  B.add(tube(circle(0.538, 36, 0.055), 0.022, 6, true), { ...o, shade: 0.72 });
  const r = rand(5); for (let i = 0; i < 54; i++) { const q = Math.sqrt((i + 0.5) / 54) * 0.335, a = i * 2.39996; B.add(ball(0.05, 6, 0.72), { at: [q * Math.sin(a), 0.335 + 0.085 * (1 - (q / 0.34) ** 2) + r() * 0.018, q * Math.cos(a)], rot: [r() * 60, r() * 180, r() * 60], col: '#8C4C27', shade: 0.78 + r() * 0.5, m: { fuzz: 0.3 } }); }
  // une patte de chat, devant
  B.group({ at: [0, 0.2, 0.492], rot: [-19, 0, 0] }, () => { egg(B, [0.062, 0.05, 0.016], [0, -0.022, 0], { col: CREAM, m: ENAMEL, seg: 10 }); for (const [x, y] of [[-0.066, 0.022], [-0.024, 0.056], [0.024, 0.056], [0.066, 0.022]]) egg(B, [0.02, 0.026, 0.012], [x, y, -0.001], { col: CREAM, m: ENAMEL, seg: 8 }); });
}
function coussin(B) {
  const R = 0.84, n = 14, o = { col: '#B87B28', m: { fuzz: 0.85 } }, half = (up) => grid(84, 12, (u, v) => {
    const a = u * 2 * Math.PI, k = Math.abs(Math.sin((a * n) / 2)), s = up ? 1 - v : v, th = s * (Math.PI / 2), pet = 0.965 + 0.05 * k ** 0.7, r = R * Math.sin(th) ** 0.62 * (1 + (pet - 1) * ss(0.2, 0.8, s)), y = Math.cos(th) ** 0.6, crease = (1 - k ** 0.5) * ss(0.08, 0.4, s) * (1 - ss(0.86, 1, s));
    return [r * Math.sin(a), 0.3 + (up ? 1 : -1) * ((up ? 0.36 : 0.29) * y - 0.05 * crease) - (up ? 0.13 * Math.exp(-((r / 0.17) ** 2)) : 0), r * Math.cos(a)]; }, { closeU: true });
  B.add(half(true), { ...o, m: { fuzz: 0.85, soft: (p) => ss(0.4, 0.58, p[1]) } }); B.add(half(false), { ...o, shade: 0.92 });
  B.add(tube(Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * 2 * Math.PI, k = R * (0.968 + 0.05 * Math.abs(Math.sin((a * n) / 2)) ** 0.7); return [k * Math.sin(a), 0.3, k * Math.cos(a)]; }), 0.022, 6, true), { ...o, shade: 0.74 });
  B.add(ball(0.085, 14, 0.5), { at: [0, 0.57, 0], ...o, shade: 0.9, m: { fuzz: 0.85, soft: 1 } });
}
function griffoir(B) {
  B.add(slab(rrect(1.2, 0.84, 0.08), 0.13, 0.04), { at: [0, 0.065, 0], rot: [-90, 0, 0], col: SAGE, m: FELT }); B.add(slab(rrect(1.12, 0.76, 0.07), 0.03, 0.012), { at: [0, 0.135, 0], rot: [-90, 0, 0], col: SAGE, shade: 0.86, m: FELT });
  B.add(turned(drum(0.17, 1.24, 0.02, 3), 24), { at: [0, 0.13, 0], ...ROPE }); B.add(disc(0.195, 0.09, 0.035), { at: [0, 1.36, 0], col: SAGE, m: FELT }); B.add(disc(0.2, 0.05, 0.02), { at: [0, 0.13, 0], col: SAGE, shade: 0.8, m: FELT });
  B.add(tube([[0.04, 1.44, 0.04], [0.16, 1.5, 0.07], [0.27, 1.42, 0.1], [0.31, 1.25, 0.12], [0.31, 1.03, 0.12]], 0.009, 5), { col: '#7E6248' }); B.add(ball(0.105, 14), { at: [0.31, 0.95, 0.12], col: CREAM, m: { fuzz: 1 } });
}
// Une feuille de monstera : un cœur fendu, plié sur sa nervure, qui retombe du bout. L : sa longueur, W : sa demi-largeur.
function monstera(B, L, W, o) {
  const nv = 24, nu = 8, half = (v) => W * Math.sin(Math.PI * Math.min(1, 0.05 + v * 0.95) ** 0.6) ** 0.66 * (1 - 0.18 * v), cut = (v) => { const k = Math.abs(Math.sin(v * Math.PI * 5 + 0.35)); return v > 0.2 && v < 0.9 ? ss(0.5, 0.05, k) : 0; };
  const side = (dy, flip) => grid(nu, nv, (u, v) => { const s = u * 2 - 1, a = Math.abs(s), x = s * half(v) * (1 - 0.58 * cut(v) * ss(0.35, 1, a)), z = L * v - (v < 0.2 ? 0.2 * L * a * (1 - v / 0.2) : 0) + 0.12 * L * a * a * (1 - v); return [x, 0.2 * W * a * a + dy - 0.34 * L * v * v + 0.014 * Math.sin(v * 31) * a, z]; }, { flip });
  B.add(side(0.005, true), o); B.add(side(-0.005, false), { ...o, shade: (o.shade || 1) * 0.8 }); B.add(tube(Array.from({ length: 6 }, (_, i) => { const v = i / 5; return [0, 0.012 - 0.34 * L * v * v, L * v * 0.97]; }), (q) => 0.013 * (1 - q * 0.7), 5), { col: '#8FA860' });
}
function plante(B) {
  pot(B, 0.27, 0.385, 0.6); const r = rand(9), base = [0, 0.54, 0];
  // les tiges montent, puis chaque feuille s'ouvre vers le dehors : a : vers où, y : à quelle hauteur, q : à quelle distance
  [[0, 2.16, 0.04, 0.62, 22], [75, 2.02, 0.16, 0.64, -2], [140, 2.14, 0.08, 0.56, -14], [215, 1.94, 0.18, 0.6, -6], [285, 2.06, 0.16, 0.64, 0], [330, 1.66, 0.26, 0.66, 24], [32, 1.7, 0.26, 0.66, 22], [105, 1.54, 0.3, 0.62, 8], [170, 1.64, 0.24, 0.56, 8], [250, 1.54, 0.3, 0.64, 8], [305, 1.24, 0.3, 0.58, 24], [5, 1.24, 0.26, 0.56, 38], [62, 1.18, 0.3, 0.56, 24], [200, 1.18, 0.26, 0.5, 26], [135, 1.12, 0.26, 0.5, 26]].forEach(([a, y, q, L, tip], i) => {
    const R = (a * Math.PI) / 180, x = q * Math.sin(R), z = q * Math.cos(R); B.add(tube([[base[0] + x * 0.12, base[1], z * 0.12], [x * 0.3, base[1] + (y - base[1]) * 0.55, z * 0.3], [x, y, z]], 0.017, 6), { col: '#6B8A4A', m: { gloss: 0.15 } });
    B.group({ at: [x, y, z], rot: [tip, a, (r() - 0.5) * 24] }, () => monstera(B, L, L * 0.5, { col: ['#3E6E38', '#487A3C', '#356233'][i % 3], shade: 0.95 + r() * 0.18, m: { gloss: 0.26 } }));
  });
}
function panier(B) {
  const RX = 1.0, RZ = 0.76, h = (a) => 0.36 + 0.44 * ss(0.75, -0.35, Math.cos(a)), per = 5.6, o = { col: '#A9713A', pat: 'osier', m: { fuzz: 0.2 } };
  const wall = (out) => grid(72, 6, (u, v) => { const a = u * 2 * Math.PI, y = 0.03 + (h(a) - 0.03) * v, k = 0.83 + 0.17 * Math.sin(Math.min(1, y / 0.62) * Math.PI / 2) - (out ? 0 : 0.055); return [RX * k * Math.sin(a), y, RZ * k * Math.cos(a)]; }, { seamU: true, flip: !out });
  const uv = (p, s) => [s[0] * per, p[1]]; B.add(wall(true), { ...o, uv }); B.add(wall(false), { ...o, uv, shade: 0.82 });
  B.add(disc(1, 0.06, 0.02, 40), { scale: [RX * 0.84, 1, RZ * 0.84], ...o, pat: null, shade: 0.7 });
  // le bord : deux brins qui s'enroulent l'un autour de l'autre
  for (const s of [0, Math.PI]) B.add(tube(Array.from({ length: 108 }, (_, i) => { const a = (i / 108) * 2 * Math.PI, t = a * 22 + s, y = h(a), k = 0.83 + 0.17 * Math.sin(Math.min(1, y / 0.62) * Math.PI / 2) - 0.028 + 0.026 * Math.cos(t); return [RX * k * Math.sin(a), y + 0.02 + 0.026 * Math.sin(t), RZ * k * Math.cos(a)]; }), 0.034, 5, true), { col: '#BB8447', m: { fuzz: 0.2 } });
  // le coussin de laine
  B.add(grid(40, 9, (u, v) => { const a = u * 2 * Math.PI, s = 1 - v, r = s ** 0.8; return [0.86 * r * Math.sin(a), 0.1 + 0.25 * Math.cos(Math.min(1, s ** 2.6) * Math.PI / 2) + 0.026 * Math.sin(a * 5 + 1) * Math.sin(s * 3) * s + 0.022 * Math.sin(a * 3 + s * 6) * s, 0.63 * r * Math.cos(a)]; }, { closeU: true }), { col: CREAM, m: { fuzz: 1, soft: (p) => ss(0.12, 0.3, p[1]) } });
}
function arbre(B) {
  const felt = { col: SAGE, m: FELT }, plate = (x, y, z, w, d, th = 0.12) => { B.add(slab(rrect(w, d, 0.1), th, 0.045), { at: [x, y - th / 2, z], rot: [-90, 0, 0], ...felt }); }, post = (x, z, y0, y1, r = 0.115) => B.add(turned(drum(r, y1 - y0, 0.015, 2), 18), { at: [x, y0, z], ...ROPE });
  plate(0, 0.16, 0, 1.76, 1.12, 0.16);
  for (const [x, z, y] of [[-0.62, 0.3, 1.2], [-0.62, -0.32, 2.2], [0.62, 0.32, 1.2], [0.62, -0.34, 1.2]]) post(x, z, 0.16, y); plate(0, 1.32, 0, 1.62, 1.02, 0.13);
  // la petite marche, et la balle qui pend
  plate(0.46, 0.74, 0.52, 0.62, 0.5, 0.1); B.add(tube([[-0.2, 1.22, 0.4], [-0.2, 0.86, 0.4]], 0.008, 4), { col: '#7E6248' }); B.add(ball(0.09, 12), { at: [-0.2, 0.79, 0.4], col: CREAM, m: { fuzz: 1 } });
  // le perchoir de gauche
  B.add(disc(0.38, 0.12, 0.05, 28), { at: [-0.58, 2.2, -0.24], ...felt }); B.add(disc(0.33, 0.05, 0.02, 24), { at: [-0.58, 2.3, -0.24], ...felt, shade: 1.12, m: { fuzz: 1 } });
  // la cabane : une boîte percée d'une arche
  const W = 0.82, H = 0.84, D = 0.84, cx = 0.34, y0 = 1.33, cz = -0.04, arch = [[-0.23, -0.27], ...arc(0, 0.04, 0.23, 180, 0, 12), [0.23, -0.27]], T = (y) => y - H / 2;
  B.group({ at: [cx, y0 + H / 2, cz] }, () => {
    B.add(slab([[-W / 2, T(0)], [-0.23, T(0)], [-0.23, 0.04 - 0.0], ...arc(0, 0.04, 0.23, 180, 0, 12).slice(1, -1), [0.23, 0.04], [0.23, T(0)], [W / 2, T(0)], [W / 2, H / 2], [-W / 2, H / 2]], 0.09, 0.03), { at: [0, 0, D / 2 - 0.045], ...felt });
    for (const s of [-1, 1]) B.add(rbox(0.09, H, D - 0.05, 0.035, [1, 2, 2], 2), { at: [s * (W / 2 - 0.045), 0, -0.02], ...felt, shade: 0.96 }); B.add(rbox(W, H, 0.09, 0.035, [2, 2, 1], 2), { at: [0, 0, -D / 2 + 0.045], ...felt, shade: 0.9 }); B.add(rbox(W - 0.1, 0.04, D - 0.1, 0.015, [1, 1, 1], 1), { at: [0, -H / 2 + 0.03, 0], col: CREAM, m: { fuzz: 1 } });
    B.add(rbox(W + 0.06, 0.1, D + 0.06, 0.045, [3, 1, 3], 3), { at: [0, H / 2 + 0.02, 0], ...felt, shade: 1.05 }); B.add(tube(arch.map(([x, y]) => [x * 1.0, y, D / 2 + 0.004]), 0.024, 6), { col: SISAL, m: { fuzz: 0.4 } });
  });
  // tout en haut : le lit rond, à rebord (le même tout autour : le chat y est toujours tourné vers nous, l'arbre non)
  post(0.34, -0.04, 2.2, 3.06, 0.13); B.add(disc(0.62, 0.1, 0.045, 34), { at: [0.2, 3.04, 0], ...felt }); B.add(disc(0.52, 0.08, 0.03, 30), { at: [0.2, 3.11, 0], col: CREAM, m: { fuzz: 1, soft: 1 } });
  B.add(tube(Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * 2 * Math.PI; return [0.2 + 0.56 * Math.sin(a), 3.165, 0.56 * Math.cos(a)]; }), 0.082, 9, true), { ...felt, shade: 1.06 });
}
// Le lampadaire : un pied de laiton, un abat-jour de lin d'où sort la lumière.
function lampadaire(B) {
  B.add(lathe([[0, 0], [0.36, 0], [0.385, 0.02], [0.385, 0.05], [0.35, 0.085], [0.16, 0.11], [0.07, 0.15], [0.05, 0.22]], 28), { col: BRASS, m: METAL });
  B.add(lathe([[0.05, 0.2], [0.042, 0.24], [0.04, 1.5], [0.055, 1.52], [0.055, 1.58], [0.036, 1.6], [0.034, 2.98], [0, 3.0]], 12), { col: BRASS, m: METAL });
  // l'abat-jour : dehors le lin, dedans la doublure claire
  const h0 = 2.65, h1 = 3.5, r0 = 0.55, r1 = 0.49, n = 7, out = Array.from({ length: n + 1 }, (_, i) => [r0 + (r1 - r0) * (i / n), h0 + (h1 - h0) * (i / n)]);
  B.add(lathe(out, 32), { col: '#EFE0C2', m: { fuzz: 0.25, glow: 0.5 } });
  B.add(lathe(out.map(([r, y]) => [r - 0.018, y]).reverse(), 32), { col: '#F7ECD6', m: { glow: 0.8 } });
  for (const [y, r] of [[h0, r0], [h1, r1]]) B.add(tube(circle(r * 0.995, 32, y), 0.02, 6, true), { col: '#D8BE92', m: { glow: 0.3 } });
  for (let i = 0; i < 3; i++) { const a = ((i + 0.5) / 3) * 2 * Math.PI; B.add(tube([[0, 3.02, 0], [Math.sin(a) * 0.38, 3.02, Math.cos(a) * 0.38]], 0.012, 5), { col: BRASS, m: METAL }); }
  B.add(ball(0.13, 14, 1.15), { at: [0, 3.12, 0], col: '#FFF4DC', m: { glow: 1 } });
  B.add(tube([[0.17, 2.98, 0.08], [0.17, 2.36, 0.08]], 0.01, 5), { col: BRASS, m: METAL }); B.add(ball(0.035, 8, 1.3), { at: [0.17, 2.33, 0.08], col: BRASS, m: METAL }); // la chaînette
}

// ---------- Les objets ----------
function souris(B) {
  const o = { col: '#76836F', m: { fuzz: 1 } }, pale = { col: '#B9B79C', m: { fuzz: 1 } };
  egg(B, [0.155, 0.165, 0.14], [0, 0.165, 0], o); egg(B, [0.105, 0.12, 0.06], [0, 0.155, 0.095], pale);
  egg(B, [0.13, 0.118, 0.125], [0, 0.385, 0.01], { ...o, seg: 16 }); egg(B, [0.062, 0.052, 0.08], [0, 0.358, 0.115], { ...pale, seg: 12 }); B.add(ball(0.022, 8), { at: [0, 0.372, 0.193], col: '#B3565A', m: { gloss: 0.3 } });
  for (const s of [-1, 1]) {
    B.group({ at: [s * 0.115, 0.485, -0.01], rot: [-6, s * 14, s * -20] }, () => { egg(B, [0.088, 0.088, 0.028], [0, 0, 0], { ...o, seg: 16 }); egg(B, [0.06, 0.06, 0.018], [0, -0.006, 0.018], { col: '#C39A92', m: { fuzz: 1 }, seg: 12 }); });
    B.add(ball(0.017, 8), { at: [s * 0.052, 0.402, 0.12], col: '#1D1614', m: { gloss: 0.55 } });
    egg(B, [0.058, 0.05, 0.1], [s * 0.095, 0.05, 0.11], { ...o, seg: 12 }); egg(B, [0.04, 0.042, 0.018], [s * 0.1, 0.055, 0.205], { ...pale, seg: 10 }); B.group({ at: [s * 0.125, 0.225, 0.06], rot: [40, 0, s * -28] }, () => egg(B, [0.034, 0.085, 0.034], [0, -0.03, 0], { ...o, seg: 10 }));
  }
  // l'écharpe à rayures
  const sc = { col: '#B4452F', c2: '#E2CDA0', pat: 'rayures', m: { fuzz: 0.8 } }; B.add(grid(26, 8, (u, v) => { const a = u * 2 * Math.PI, b = v * 2 * Math.PI; return [(0.108 + 0.034 * Math.cos(b)) * Math.sin(a), 0.292 + 0.032 * Math.sin(b), (0.1 + 0.034 * Math.cos(b)) * Math.cos(a) + 0.008]; }, { seamU: true }), { ...sc, uv: (p, s) => [s[0] * 9, s[1]] });
  B.add(slab(rrect(0.06, 0.15, 0.012), 0.02, 0.008), { at: [-0.075, 0.215, 0.13], rot: [-8, -14, -10], ...sc, uv: (p) => [p[1] * 16, p[0]] });
  B.add(tube([[0.04, 0.05, -0.13], [0.14, 0.03, -0.2], [0.25, 0.03, -0.14], [0.27, 0.035, -0.02], [0.21, 0.03, 0.05]], (q) => 0.016 - 0.007 * q, 6), { col: '#B08A80', m: { fuzz: 0.6 } });
}
function cactus(B) {
  pot(B, 0.19, 0.275, 0.36); const o = { col: '#4A7350', m: { fuzz: 0.3 } }, r = rand(3);
  const lobe = (at, R, H, n, rot = [0, 0, 0]) => B.group({ at, rot }, () => { B.add(grid(n * 6, 10, (u, v) => { const a = u * 2 * Math.PI, t = (v - 0.5) * Math.PI, k = R * Math.max(0, Math.cos(t)) ** 0.75 * (0.93 + 0.09 * Math.abs(Math.cos((a * n) / 2))); return [k * Math.sin(a), (H / 2) * Math.sin(t), k * Math.cos(a)]; }, { closeU: true }), o); for (let i = 0; i < n; i++) for (const v of [0.25, 0.42, 0.6, 0.78]) { const a = (i / n) * 2 * Math.PI, t = (v - 0.5) * Math.PI, k = R * Math.cos(t) ** 0.75 * 1.03; B.add(ball(0.0095, 4), { at: [k * Math.sin(a), (H / 2) * Math.sin(t), k * Math.cos(a)], col: '#EFE6C8', m: { glow: 0.3 } }); } });
  lobe([0, 0.56, 0], 0.165, 0.5, 9); lobe([-0.17, 0.48, 0.03], 0.085, 0.24, 7, [0, 0, 24]); lobe([0.165, 0.52, 0.05], 0.092, 0.28, 7, [8, 0, -20]); lobe([0.04, 0.42, 0.16], 0.07, 0.17, 7, [28, 0, 0]);
  for (let i = 0; i < 9; i++) B.group({ at: [0, 0.8, 0], rot: [0, i * 40, 0] }, () => B.group({ at: [0, 0, 0], rot: [i % 2 ? 58 : 34, 0, 0] }, () => egg(B, [0.022, 0.05, 0.012], [0, 0.052, 0], { col: i % 2 ? '#D9738F' : '#E995A6', m: { fuzz: 0.4 }, seg: 8 }))); B.add(ball(0.02, 8), { at: [0, 0.825, 0], col: '#E9C257' }); r();
}
function livres(B) {
  const book = (w, h, d, y, a, col, x = 0) => B.group({ at: [x, y, 0], rot: [0, a, 0] }, () => {
    const c = { col, m: { fuzz: 0.2, gloss: 0.12 } }, t = 0.02; for (const s of [0, 1]) B.add(rbox(w, t, d, 0.009, [2, 1, 1], 2), { at: [0, s ? h - t / 2 : t / 2, 0], ...c });
    B.add(rbox(w - 0.035, h - 2 * t + 0.006, d - 0.055, 0.006, [1, 1, 1], 1), { at: [0, h / 2, -0.016], col: '#E3D2AC', pat: 'pages', uv: (p) => [p[0] + p[2], p[1]] });
    B.add(grid(1, 8, (u, v) => { const b = (v - 0.5) * Math.PI; return [(u - 0.5) * w, h / 2 + (h / 2) * Math.sin(b), d / 2 - 0.012 + 0.036 * Math.cos(b)]; }), { ...c, shade: 0.95 }); for (const s of [-1, 1]) B.add(grid(1, 1, (u, v) => [s * w * 0.5, 0, 0]), c); // le dos, bombé
    for (const x2 of [-0.4, -0.31, 0.31, 0.4]) B.add(tube(Array.from({ length: 7 }, (_, i) => { const b = (i / 6 - 0.5) * 2.7; return [x2 * w, h / 2 + (h / 2 + 0.001) * Math.sin(b), d / 2 - 0.012 + 0.0375 * Math.cos(b)]; }), 0.0055, 5), { col: '#D6AE55', m: { glow: 0.3, gloss: 0.5 } });
    B.add(slab(rrect(w * 0.42, h * 0.42, 0.012), 0.012, 0.004, 1), { at: [0, h / 2, d / 2 + 0.024], col: '#D6AE55', m: { gloss: 0.5, glow: 0.3 } });
  });
  book(0.8, 0.18, 0.54, 0, 7, '#9A6B22'); book(0.68, 0.16, 0.48, 0.18, -9, '#5C7758', 0.01); book(0.56, 0.14, 0.42, 0.34, 5, '#A04433', -0.02);
  B.add(slab([[-0.022, -0.12], [0, -0.09], [0.022, -0.12], [0.022, 0], [-0.022, 0]], 0.006, 0.002, 1), { at: [0.13, 0.4, 0.245], rot: [-4, 5, 4], col: CREAM });
}
function cadre(B) {
  const w = 0.6, h = 0.76, o = { col: '#99702F', m: METAL };
  B.group({ at: [0, 0.015, 0.05], rot: [-9, 0, 0] }, () => {
    B.add(rbox(w - 0.03, h - 0.03, 0.04, 0.012, [1, 1, 1], 1), { at: [0, h / 2, -0.02], col: '#5A3B28' });
    B.add(grid(1, 1, (u, v) => [(u - 0.5) * (w - 0.13), h / 2 + (v - 0.5) * (h - 0.13), 0.006]), { col: '#F0E4C8', pat: 'image', uv: (p, s) => s });
    for (const [x, y, L, r] of [[0, 0.045, w, 0], [0, h - 0.045, w, 0], [-w / 2 + 0.045, h / 2, h, 90], [w / 2 - 0.045, h / 2, h, 90]]) { B.add(rbox(L, 0.088, 0.06, 0.028, [4, 1, 1], 3), { at: [x, y, 0.01], rot: [0, 0, r], ...o }); B.add(rbox(L - 0.1, 0.022, 0.03, 0.01, [3, 1, 1], 2), { at: [x * 0.86, h / 2 + (y - h / 2) * 0.885, 0.034], rot: [0, 0, r], ...o, shade: 1.15 }); }
    for (const sx of [-1, 1]) for (const sy of [0, 1]) { B.add(ball(0.052, 12, 1), { at: [sx * (w / 2 - 0.03), sy ? h - 0.03 : 0.03, 0.026], ...o, shade: 1.08 }); B.add(tube(Array.from({ length: 12 }, (_, i) => { const a = i * 0.62, r = 0.05 - i * 0.003; return [sx * (w / 2 - 0.075 - r * Math.cos(a) * 0.9), (sy ? h - 0.028 : 0.028) + (sy ? 1 : -1) * r * 0.55 * Math.sin(a), 0.045]; }), 0.011, 5), o); }
    B.add(ball(0.045, 10, 0.8), { at: [0, h - 0.012, 0.03], ...o, shade: 1.1 });
  });
  B.add(beam([0, 0.5, -0.04], [0, 0.01, -0.2], 0.12, 0.018, 0.006), { col: '#5A3B28' });
}
function lampe(B) {
  const o = { col: BRASS, m: METAL };
  B.add(lathe([[0, 0], [0.19, 0], [0.205, 0.012], [0.205, 0.03], [0.17, 0.05], [0.09, 0.066], [0.05, 0.1], [0.04, 0.13], [0.062, 0.155], [0.066, 0.18], [0.045, 0.21], [0.03, 0.25], [0.028, 0.32], [0.04, 0.335], [0.04, 0.355], [0.02, 0.37], [0, 0.37]], 28), o);
  B.add(tube([[0, 0.35, 0], [0.005, 0.44, -0.03], [0, 0.55, -0.095], [0, 0.66, -0.1], [0, 0.72, -0.04]], 0.017, 8), o);
  // l'abat-jour : un demi-cylindre de verre vert, blanc dedans, arrondi aux deux bouts
  const L = 0.66, y0 = 0.62, R = 0.155, shade = (k, flip) => grid(26, 14, (u, v) => { const x = (u - 0.5) * 2, e = Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(x) - 0.74) / 0.26) ** 2)), a = -0.42 + v * (Math.PI + 0.84), q = 0.14 + 0.86 * e; return [x * (L / 2 - k), y0 + 0.02 + (R * 1.18 - k) * Math.sin(a) * (0.35 + 0.65 * q) - 0.0, (R * 1.08 - k) * Math.cos(a) * q + 0.02]; }, { flip });
  B.add(shade(0, false), { col: '#2C7A45', m: { gloss: 0.55, glow: 0.65 } }); B.add(shade(0.012, true), { col: '#F3F0DC', m: { glow: 0.8 } });
  B.add(tube([[-0.13, 0.7, 0.02], [0.13, 0.7, 0.02]], 0.022, 8), { col: '#FFF4DC', m: { glow: 1 } }); B.add(ball(0.028, 10, 0.8), { at: [0, 0.825, 0.02], ...o });
  B.add(tube([[0.2, 0.62, 0.1], [0.2, 0.41, 0.1]], 0.006, 4), o); B.add(ball(0.02, 8, 1.4), { at: [0.2, 0.395, 0.1], ...o });
}
function bocal(B) {
  const R = 0.245, r = rand(21), red = { col: '#A83B31', m: ENAMEL };
  B.add(lathe([[0, 0.01], [R - 0.05, 0.01], [R - 0.012, 0.03], [R, 0.07], [R, 0.42], [R - 0.012, 0.49], [R - 0.05, 0.545], [R - 0.055, 0.6]], 30), { glass: true, col: '#CFE2DC', m: { fuzz: 0.12 } }); B.add(lathe([[0, 0], [R - 0.06, 0], [R - 0.04, 0.012], [R - 0.06, 0.03], [0, 0.03]], 24), { glass: true, col: '#CFE2DC', m: { fuzz: 0.3 } });
  B.add(lathe([[0, 0.6], [0.205, 0.6], [0.215, 0.61], [0.215, 0.7], [0.2, 0.725], [0.12, 0.735], [0, 0.735]], 36), { ...red, def: [(p) => { const a = Math.atan2(p[0], p[2]), q = Math.hypot(p[0], p[2]); if (q > 0.21) { const k = 1 + 0.014 * Math.cos(a * 36); p[0] *= k; p[2] *= k; } }] }); B.add(tube(circle(0.217, 30, 0.612), 0.011, 5, true), { ...red, shade: 0.8 });
  for (let i = 0; i < 26; i++) { const q = Math.sqrt(r()) * 0.155, a = i * 2.4, y = 0.07 + Math.floor(i / 5) * 0.062 + r() * 0.02; B.group({ at: [q * Math.sin(a), y, q * Math.cos(a)], rot: [r() * 70 - 35, r() * 360, r() * 60 - 30] }, () => { const c = { col: '#B9712F', shade: 0.85 + r() * 0.4, m: { fuzz: 0.4 } }; B.add(tube([[-0.045, 0, 0], [0.045, 0, 0]], 0.018, 6), c); for (const s of [-1, 1]) for (const t of [-1, 1]) B.add(ball(0.025, 6, 0.85), { at: [s * 0.052, 0, t * 0.019], ...c }); }); }
}
function radio(B) {
  const red = { col: '#A6302B', m: ENAMEL }, gold = { col: '#C2A46C', m: { gloss: 0.5 } }, z = 0.205;
  B.add(rbox(0.82, 0.46, 0.4, 0.085, [5, 3, 3], 4), { at: [0, 0.265, 0], ...red, def: [puff(2, 0.012, [0.82, 0.46, 0.4])] }); for (const x of [-0.3, 0.3]) for (const t of [-0.12, 0.12]) B.add(disc(0.035, 0.05, 0.01, 12), { at: [x, 0, t], col: '#3A2A26' });
  // le haut-parleur : un anneau, ses lames
  B.group({ at: [-0.18, 0.265, z] }, () => { B.add(disc(0.165, 0.014, 0.004, 28), { rot: [90, 0, 0], col: '#4B2B22' }); B.add(tube(face(0.163, 30, 0.012), 0.013, 6, true), gold); for (let i = -3; i <= 3; i++) { const y = i * 0.041, L = Math.sqrt(0.155 ** 2 - y * y); B.add(rbox(2 * L, 0.024, 0.022, 0.009, [2, 1, 1], 2), { at: [0, y, 0.016], ...gold }); } });
  // le cadran et son aiguille, deux boutons
  B.group({ at: [0.21, 0.31, z] }, () => { B.add(disc(0.125, 0.02, 0.006, 28), { rot: [90, 0, 0], col: '#EAD9B2' }); B.add(tube(face(0.125, 28, 0.016), 0.012, 6, true), gold); for (let i = 0; i < 9; i++) { const a = (-120 + i * 30) * Math.PI / 180; B.add(tube([[0.085 * Math.sin(a), 0.085 * Math.cos(a), 0.022], [0.107 * Math.sin(a), 0.107 * Math.cos(a), 0.022]], 0.004, 4), { col: '#5A3B28' }); } B.add(tube([[0, 0, 0.026], [0.055, 0.08, 0.026]], 0.005, 4), { col: '#B23A2C' }); B.add(lathe([[0, 0], [0.05, 0], [0.05, 0.03], [0.04, 0.042], [0, 0.045]], 20), { at: [0, 0, 0.018], rot: [90, 0, 0], ...gold }); });
  for (const x of [0.13, 0.29]) B.add(lathe([[0, 0], [0.03, 0], [0.032, 0.02], [0.024, 0.034], [0, 0.036]], 14), { at: [x, 0.115, z - 0.005], rot: [90, 0, 0], ...gold });
  B.add(tube([[0.3, 0.48, -0.1], [-0.02, 0.68, -0.12], [-0.27, 0.835, -0.14]], 0.009, 6), { col: '#B9B4A8', m: METAL }); B.add(ball(0.018, 8), { at: [-0.28, 0.842, -0.14], col: '#B9B4A8', m: METAL }); B.add(ball(0.026, 10), { at: [0.3, 0.485, -0.1], ...gold });
}
function globe(B) {
  const o = { col: DARK, m: WAX }, R = 0.245, cy = 0.525, T = 22;
  B.add(lathe([[0, 0], [0.18, 0], [0.195, 0.015], [0.19, 0.04], [0.12, 0.06], [0.05, 0.08], [0.032, 0.11], [0.045, 0.14], [0.03, 0.17], [0.022, 0.21], [0, 0.22]], 26), o);
  B.group({ at: [0, cy, 0], rot: [0, 0, -T] }, () => {
    B.add(grid(40, 20, (u, v) => { const a = u * 2 * Math.PI + 2.9, t = (v - 0.5) * Math.PI; return [R * Math.cos(t) * Math.sin(a), R * Math.sin(t), R * Math.cos(t) * Math.cos(a)]; }, { seamU: true }), { col: '#3B6E9C', pat: 'image', uv: (p, s) => s, m: { gloss: 0.34 } });
    B.add(tube(Array.from({ length: 23 }, (_, i) => { const a = (-90 + (i / 22) * 180) * Math.PI / 180; return [(R + 0.032) * Math.cos(a), (R + 0.032) * Math.sin(a), 0]; }), 0.013, 6), { col: BRASS, m: METAL }); for (const s of [-1, 1]) B.add(ball(0.024, 10), { at: [0, s * (R + 0.03), 0], col: BRASS, m: METAL });
  });
  B.add(tube([[0, 0.2, 0], [0.03, 0.225, 0], [0.1, 0.262, 0]], 0.018, 7), { col: BRASS, m: METAL });
}
function pendule(B) {
  const o = { col: '#8F4F22', pat: 'bois', m: { gloss: 0.36 } }, P = [[-0.385, 0], [0.385, 0], [0.385, 0.05], [0.33, 0.12], [0.29, 0.26], ...arc(0, 0.33, 0.29, 6, 174, 16, 0.31), [-0.29, 0.26], [-0.33, 0.12], [-0.385, 0.05]];
  B.add(slab(P, 0.3, 0.035), { at: [0, 0.075, 0], ...o }); B.add(rbox(0.8, 0.05, 0.36, 0.02, [3, 1, 1], 2), { at: [0, 0.075, 0], ...o, shade: 0.82 });
  B.group({ at: [0, 0.41, 0.15] }, () => { B.add(grid(28, 3, (u, v) => { const a = u * 2 * Math.PI, r = 0.215 * v; return [-r * Math.sin(a), r * Math.cos(a), 0.012]; }, { closeU: true, flip: true }), { col: '#EFE0BC', pat: 'image', uv: (p) => [0.5 + p[0] / 0.43, 0.5 + p[1] / 0.43], m: { gloss: 0.2 } }); B.add(tube(face(0.222, 34, 0.012), 0.022, 7, true), { col: BRASS, m: METAL }); });
  for (const s of [-1, 1]) for (const t of [0.13, -0.13]) { B.add(ball(0.036, 10, 0.9), { at: [s * 0.35, 0.032, t], col: BRASS, m: METAL }); if (t > 0) B.add(tube([[s * 0.4, 0.09, t + 0.045], [s * 0.36, 0.05, t + 0.06], [s * 0.31, 0.075, t + 0.055], [s * 0.27, 0.05, t + 0.05]], 0.013, 5), { col: BRASS, m: METAL }); }
}
function boule(B) {
  const wood = { col: '#5E3A28', m: WAX }, R = 0.285, cy = 0.53, r = rand(8);
  B.add(lathe([[0, 0], [0.3, 0], [0.315, 0.02], [0.31, 0.05], [0.285, 0.075], [0.275, 0.13], [0.285, 0.18], [0.3, 0.2], [0.295, 0.225], [0.26, 0.25], [0.2, 0.26], [0, 0.26]], 32), wood); B.add(tube(circle(0.293, 34, 0.205), 0.012, 5, true), { col: BRASS, m: METAL }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; B.add(ball(0.021, 8, 1.3), { at: [0.281 * Math.sin(a), 0.125, 0.281 * Math.cos(a)], col: '#8A5A36', m: WAX }); }
  // la neige, et le petit chat blanc qui dort dessus
  const snow = { col: '#CFCAC8', m: { fuzz: 0.6, glow: 0.3 } }; B.add(lathe([[0.215, 0.285], [0.2, 0.33], [0.13, 0.365], [0, 0.38]], 22), snow); const c = { col: '#E2D3C0', m: { fuzz: 1 } };
  egg(B, [0.14, 0.075, 0.105], [0.01, 0.415, 0], { ...c, seg: 16 }); egg(B, [0.07, 0.058, 0.062], [-0.09, 0.425, 0.05], { ...c, seg: 14 }); for (const [x, z] of [[-0.128, 0.03], [-0.07, 0.02]]) B.add(lathe([[0, 0], [0.024, 0], [0.012, 0.026], [0, 0.042]], 8), { at: [x, 0.466, z + 0.01], ...c }); B.add(tube(Array.from({ length: 9 }, (_, i) => { const a = 0.5 + i * 0.33; return [0.02 + 0.135 * Math.cos(a), 0.4, 0.11 * Math.sin(a)]; }), 0.027, 7), { ...c, shade: 0.97 });
  for (const x of [-0.114, -0.077]) B.add(tube([[x - 0.012, 0.428, 0.108], [x, 0.422, 0.112], [x + 0.012, 0.428, 0.108]], 0.004, 4), { col: '#6B5148' }); B.add(ball(0.007, 6), { at: [-0.096, 0.415, 0.113], col: '#C98585' });
  for (let i = 0; i < 34; i++) { const q = Math.cbrt(r()) * 0.24, a = r() * 6.283, b = Math.acos(2 * r() - 1), y = q * Math.cos(b); if (y < -0.08) continue; B.add(ball(0.0085, 4), { at: [q * Math.sin(b) * Math.sin(a), cy + y, q * Math.sin(b) * Math.cos(a)], col: '#FFFFFF', m: { glow: 0.35 } }); }
  B.add(lathe(Array.from({ length: 13 }, (_, i) => { const a = -1.15 + (i / 12) * (1.15 + Math.PI / 2); return [R * Math.cos(a), cy + R * Math.sin(a)]; }), 32), { glass: true, col: '#D9E4F2', m: { fuzz: 0.1 } });
}
function maneki(B) {
  const o = { col: '#EDE3D3', m: { gloss: 0.34, fuzz: 0.1 } }, red = { col: '#B0352B', m: { gloss: 0.4 } }, ink = { col: '#2A1E1C', m: { gloss: 0.3 } }, spot = { col: '#C98A42', m: { gloss: 0.34 } };
  B.add(lathe([[0, 0], [0.2, 0], [0.235, 0.03], [0.25, 0.1], [0.24, 0.2], [0.205, 0.32], [0.17, 0.42], [0.13, 0.48], [0, 0.5]], 26), { ...o, scale: [1, 1, 0.86] });
  egg(B, [0.215, 0.18, 0.185], [0, 0.61, 0.015], { ...o, seg: 20 });
  for (const s of [-1, 1]) {
    egg(B, [0.105, 0.115, 0.13], [s * 0.15, 0.12, 0.09], { ...o, seg: 14 }); egg(B, [0.065, 0.045, 0.085], [s * 0.105, 0.045, 0.2], { ...o, seg: 12 }); for (const k of [-1, 0, 1]) B.add(tube([[s * 0.105 + k * 0.026, 0.055, 0.272], [s * 0.105 + k * 0.024, 0.03, 0.283]], 0.0045, 4), { col: '#8E4B3C' });
    B.group({ at: [s * 0.128, 0.75, -0.005], rot: [0, 0, s * -17] }, () => { B.add(lathe([[0, -0.03], [0.074, -0.03], [0.058, 0.05], [0.03, 0.11], [0.008, 0.14], [0, 0.142]], 12), { ...(s < 0 ? o : spot), scale: [1, 1, 0.66] }); B.add(lathe([[0, -0.01], [0.044, -0.01], [0.03, 0.05], [0.006, 0.1], [0, 0.101]], 10), { at: [0, 0, 0.022], scale: [1, 1, 0.66], ...red }); });
    egg(B, [0.03, 0.036, 0.014], [s * 0.082, 0.635, 0.181], { ...ink, seg: 12 }); B.add(ball(0.009, 6), { at: [s * 0.082 + 0.01, 0.65, 0.194], col: '#FFFFFF', m: { glow: 0.3 } }); for (const k of [-1, 0, 1]) B.add(tube([[s * 0.1, 0.578 + k * 0.018, 0.187], [s * 0.19, 0.58 + k * 0.034, 0.14]], 0.0038, 4), { ...ink, m: { glow: 0.3 } });
    B.add(tube([[0, 0.565, 0.206], [s * 0.022, 0.55, 0.204], [s * 0.045, 0.557, 0.198]], 0.005, 5), { col: '#8E4B3C' });
  }
  egg(B, [0.016, 0.011, 0.01], [0, 0.583, 0.205], { col: '#C46A62', seg: 8 });
  egg(B, [0.085, 0.05, 0.05], [0.075, 0.745, 0.08], { ...spot, seg: 12 }); egg(B, [0.055, 0.07, 0.03], [-0.16, 0.25, 0.135], { ...spot, seg: 10 }); egg(B, [0.07, 0.09, 0.03], [0.05, 0.27, -0.175], { ...spot, seg: 10 });
  // le collier, le grelot, la patte levée
  B.add(tube(circle(0.152, 28, 0.455, 0.14), 0.024, 7, true), red); egg(B, [0.1, 0.075, 0.03], [0, 0.4, 0.145], { ...red, seg: 14 }); B.add(ball(0.04, 14), { at: [0, 0.415, 0.19], col: BRASS, m: METAL }); B.add(tube(circle(0.0405, 14, 0), 0.005, 4, true), { at: [0, 0.415, 0.19], col: '#7A5A22' });
  B.add(tube([[0.17, 0.33, 0.06], [0.26, 0.44, 0.09], [0.285, 0.58, 0.1], [0.268, 0.7, 0.11]], (q) => 0.062 - 0.012 * Math.sin(q * 3), 10), o); egg(B, [0.072, 0.075, 0.06], [0.262, 0.745, 0.115], { ...o, seg: 14 }); egg(B, [0.03, 0.026, 0.012], [0.262, 0.735, 0.172], { col: '#D99A8C', seg: 8 }); for (const k of [-1, 0, 1]) egg(B, [0.013, 0.014, 0.008], [0.262 + k * 0.03, 0.776 - Math.abs(k) * 0.008, 0.168], { col: '#D99A8C', seg: 6 });
  B.add(tube([[-0.165, 0.33, 0.06], [-0.19, 0.24, 0.15], [-0.13, 0.17, 0.215]], 0.048, 9), o); egg(B, [0.058, 0.05, 0.055], [-0.125, 0.165, 0.225], { ...o, seg: 12 });
}
function aquarium(B) {
  const w = 0.98, h = 0.7, d = 0.56, k = { col: '#2A2E36', m: { gloss: 0.4 } }, r = rand(17);
  for (const y of [0.03, h - 0.025]) { for (const s of [-1, 1]) { B.add(rbox(w + 0.03, y < 0.1 ? 0.06 : 0.05, 0.035, 0.012, [2, 1, 1], 2), { at: [0, y, s * (d / 2)], ...k }); B.add(rbox(0.035, y < 0.1 ? 0.06 : 0.05, d, 0.012, [1, 1, 1], 2), { at: [s * (w / 2), y, 0], ...k }); } } B.add(rbox(w, 0.03, d, 0.01, [1, 1, 1], 1), { at: [0, 0.018, 0], ...k });
  // le gravier : une nappe bosselée, et des cailloux
  B.add(grid(22, 12, (u, v) => { const x = (u - 0.5) * (w - 0.05), z = (0.5 - v) * (d - 0.05); return [x, 0.085 + 0.03 * Math.sin(x * 5 + 1) * Math.cos(z * 7) + 0.03 * (v - 0.3) + 0.012 * Math.sin(x * 41) * Math.sin(z * 47), z]; }), { col: '#B59668', m: { fuzz: 0.2 } }); for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * (w - 0.12), z = (r() - 0.35) * (d - 0.2); B.add(ball(0.016 + r() * 0.016, 6, 0.7), { at: [x, 0.105 + 0.03 * Math.sin(x * 5 + 1) * Math.cos(z * 7) + 0.02, z], col: ['#C9AE82', '#8E775A', '#D8C6A2', '#7B6A55'][i % 4] }); }
  // la racine, les plantes
  B.add(tube([[-0.24, 0.12, 0.02], [-0.06, 0.2, -0.03], [0.12, 0.24, 0], [0.27, 0.33, -0.05]], (q) => 0.042 - 0.024 * q, 8), { col: '#5B3F2A', m: { fuzz: 0.2 } }); B.add(tube([[0.05, 0.22, -0.01], [0.13, 0.17, 0.08], [0.24, 0.13, 0.12]], (q) => 0.028 - 0.014 * q, 7), { col: '#5B3F2A', m: { fuzz: 0.2 } });
  // (chaque feuille se penche autant que la vitre lui laisse de place)
  const weed = (x, z, H, n, col, W) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + x * 9, len = H * (0.75 + 0.35 * r()), room = Math.min((w / 2 - 0.035 - x * Math.sign(Math.sin(a))) / Math.abs(Math.sin(a) || 1e-6), (d / 2 - 0.035 - z * Math.sign(Math.cos(a))) / Math.abs(Math.cos(a) || 1e-6)), t = Math.min(14 + 26 * r(), (Math.asin(Math.max(-1, Math.min(1, room / len - 0.12))) * 180) / Math.PI); B.group({ at: [x, 0.1, z], rot: [t, (a * 180) / Math.PI, 0] }, () => { const leaf = (f) => grid(2, 7, (u, v) => [(u - 0.5) * W * Math.sin(Math.min(1, v * 0.96 + 0.04) * Math.PI) ** 0.7, len * v, 0.10 * len * v * v + 0.02 * Math.sin(v * 7) + (f ? -0.003 : 0.003) + (u - 0.5) ** 2 * 0.02], { flip: f }); B.add(leaf(false), { col, m: { gloss: 0.2 }, shade: 0.9 + r() * 0.3 }); B.add(leaf(true), { col, shade: 0.8 }); }); } };
  weed(-0.33, -0.03, 0.42, 9, '#3F7A3A', 0.085); weed(0.36, -0.08, 0.36, 9, '#4F8C3C', 0.06); weed(0.3, 0.1, 0.17, 9, '#2F6B35', 0.04); weed(-0.12, -0.16, 0.34, 6, '#5C9444', 0.05);
  // le poisson rouge
  B.group({ at: [0.07, 0.42, 0.07], rot: [0, -14, 6] }, () => { const g = { col: '#D9661E', m: { gloss: 0.3, glow: 0.3 } }; egg(B, [0.092, 0.056, 0.04], [0, 0, 0], { ...g, seg: 14 }); egg(B, [0.05, 0.03, 0.03], [0.02, -0.028, 0], { col: '#EFA75C', m: { glow: 0.3 }, seg: 10 }); const fin = (P, at, rot) => B.add(slab(P, 0.01, 0.004, 1), { at, rot, ...g, shade: 1.12 }); fin([[0, -0.012], [0.02, -0.02], [0.09, -0.066], [0.075, 0], [0.09, 0.066], [0.02, 0.02], [0, 0.012]].map(([x, y]) => [-x, y]).reverse(), [-0.082, 0, 0], [0, 10, 0]); fin([[-0.05, 0], [0.04, 0], [0, 0.045], [-0.05, 0.05]], [0, 0.045, 0], [0, 0, 0]); fin([[-0.02, 0], [0.02, 0], [-0.012, -0.04], [-0.034, -0.036]].reverse(), [0, -0.045, 0], [0, 0, 0]); for (const s of [-1, 1]) B.add(ball(0.011, 7), { at: [0.062, 0.012, s * 0.029], col: '#1D1614', m: { gloss: 0.5 } }); });
  B.add(rbox(w - 0.02, h - 0.02, d - 0.02, 0.012, [1, 1, 1], 1), { at: [0, h / 2, 0], glass: true, col: '#DCEFEF', m: { fuzz: 0.03 } }); B.add(rbox(w - 0.05, h - 0.16, d - 0.05, 0.01, [1, 1, 1], 1), { at: [0, (h - 0.16) / 2 + 0.05, 0], glass: true, col: '#6FC0D2', m: { fuzz: 0.17 } });
}

export const FLOOR = { laine, gamelle, coussin, griffoir, plante, panier, lampadaire, arbre };
export const OBJ = { souris, cactus, livres, cadre, lampe, bocal, radio, globe, pendule, boule, maneki, aquarium };
// Ce qui éclaire : la place de l'ampoule, les ouvertures de l'abat-jour (en haut, en bas), la lueur du tissu (glowY : la
// hauteur de l'ampoule, et jusqu'où elle éclaire l'abat-jour).
export const LIGHTS = {
  'floor:lampadaire': { at: [0, 3.1, 0], range: 13, up: 0.68, down: 0.62, side: 0.34, c: '#FFBC74', k: 17, glowY: [3.12, 0.34] },
  'obj:lampe': { at: [0, 0.66, 0.02], range: 11, up: 1.5, down: 0.12, side: 0.10, c: '#FFC98A', k: 7.5, glowY: [0.68, 0.12] },
};

// ---------- Ce qui se peint : [largeur, hauteur, dessin(g, w, h, date)] ----------
const blob = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
function portrait(g, w, h) { // le portrait d'un chat roux, à l'huile
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#EFE3C6'); bg.addColorStop(1, '#D9C49A'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.5); g.scale(w / 100, w / 100);
  g.fillStyle = '#C9772C'; blob(g, 0, 62, 34, 42); g.fillStyle = '#EFD3A4'; blob(g, 0, 58, 15, 26); g.fillStyle = '#C9772C'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, -14); g.lineTo(s * 31, -50); g.quadraticCurveTo(s * 18, -40, s * 8, -30); g.fill(); } g.fillStyle = '#E8A98C'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 29, -20); g.lineTo(s * 28, -41); g.lineTo(s * 15, -29); g.fill(); }
  g.fillStyle = '#D8842F'; blob(g, 0, -4, 36, 31); g.fillStyle = '#F2DDB4'; blob(g, -9, 11, 13, 10); blob(g, 9, 11, 13, 10); g.strokeStyle = '#9C5218'; g.lineCap = 'round'; g.lineWidth = 3.4; for (const [a, b, c, d] of [[0, -33, 0, -20], [-9, -31, -7, -20], [9, -31, 7, -20], [-35, -4, -25, -2], [-34, 5, -25, 5], [35, -4, 25, -2], [34, 5, 25, 5], [-26, 50, -14, 54], [26, 50, 14, 54], [-28, 64, -15, 67], [28, 64, 15, 67]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  for (const s of [-1, 1]) { g.fillStyle = '#2C1B12'; blob(g, s * 15, -4, 8.4, 9); g.fillStyle = '#7F9A3C'; blob(g, s * 15, -4, 7, 7.8); g.fillStyle = '#17110D'; blob(g, s * 15, -4, 3.2, 6.6); g.fillStyle = '#FFF'; blob(g, s * 15 + 2, -7, 1.8, 2); } g.fillStyle = '#C66B5C'; blob(g, 0, 5, 3.6, 2.6); g.strokeStyle = '#6B3A22'; g.lineWidth = 1.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 7); g.quadraticCurveTo(s * 1, 13, s * 8, 11); g.stroke(); for (const k of [0, 5]) { g.beginPath(); g.moveTo(s * 18, 10 + k); g.lineTo(s * 38, 7 + k * 1.6); g.stroke(); } } g.restore();
}
function mappemonde(g, w, h) { // les continents, à grands coups de pinceau
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8FB9C9'); s.addColorStop(0.3, '#2F6D9A'); s.addColorStop(0.7, '#2B6492'); s.addColorStop(1, '#9DBCC4'); g.fillStyle = s; g.fillRect(0, 0, w, h); const X = (lon) => ((lon + 180) / 360) * w, Y = (lat) => ((90 - lat) / 180) * h;
  const land = { '#C58A3E': [[-168, 66, -140, 70, -95, 72, -62, 60, -55, 50, -70, 43, -81, 27, -97, 26, -105, 20, -88, 15, -80, 8, -92, 17, -112, 27, -124, 40, -130, 55, -160, 57]], '#7FA04A': [[-80, 9, -60, 9, -50, 0, -35, -7, -40, -22, -55, -34, -66, -45, -70, -54, -75, -45, -71, -20, -81, -5]], '#D0A04E': [[-17, 15, -8, 34, 10, 37, 32, 31, 43, 12, 51, 11, 40, -5, 40, -17, 30, -32, 19, -35, 12, -18, 9, 4, -8, 5]], '#B5654A': [[-9, 38, -9, 44, 0, 49, 8, 54, 12, 66, 28, 71, 42, 66, 40, 47, 27, 40, 22, 37, 14, 42, 3, 42]], '#A9A34C': [[42, 66, 70, 73, 105, 77, 140, 72, 178, 66, 160, 60, 142, 54, 135, 44, 122, 38, 121, 30, 108, 20, 103, 9, 98, 16, 88, 22, 80, 9, 73, 18, 66, 25, 52, 26, 57, 13, 44, 13, 35, 30, 28, 40, 45, 47]], '#C9803F': [[114, -22, 130, -12, 142, -11, 150, -24, 149, -37, 138, -35, 116, -34]], '#E9E4D4': [[-55, 60, -22, 70, -30, 83, -60, 82, -68, 77], [-180, -72, -90, -75, 0, -70, 90, -67, 180, -72, 180, -90, -180, -90]], '#B07B45': [[95, 5, 106, -6, 116, -8, 119, 4, 108, 2], [131, -1, 150, -7, 147, -10, 138, -8], [44, -13, 50, -15, 47, -25, 43, -22], [130, 32, 141, 36, 145, 44, 140, 40]] };
  g.lineJoin = 'round'; for (const [c, L] of Object.entries(land)) for (const p of L) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); g.closePath(); g.fillStyle = c; g.strokeStyle = 'rgba(70,45,25,.65)'; g.lineWidth = w / 220; g.fill(); g.stroke(); } g.strokeStyle = 'rgba(240,230,200,.28)'; g.lineWidth = w / 420; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo((i * w) / 12, 0); g.lineTo((i * w) / 12, h); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (i * h) / 6); g.lineTo(w, (i * h) / 6); g.stroke(); }
}
function cadran(g, w, h, now = new Date()) { // le cadran, à la vraie heure
  const c = w / 2; g.fillStyle = '#EFE0BC'; g.fillRect(0, 0, w, h); g.fillStyle = '#A8672F'; blob(g, c, c, w * 0.2, w * 0.2); g.strokeStyle = '#C9A25A'; g.lineWidth = w * 0.022; g.beginPath(); g.arc(c, c, w * 0.21, 0, 7); g.stroke(); g.fillStyle = '#4A2E1E'; g.strokeStyle = '#4A2E1E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${w * 0.115}px Georgia, serif`;
  for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; g.fillText(String(i), c + w * 0.345 * Math.sin(a), c - w * 0.345 * Math.cos(a) + w * 0.008); } for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, l = i % 5 ? 0.45 : 0.435; g.lineWidth = i % 5 ? w * 0.004 : w * 0.01; g.beginPath(); g.moveTo(c + w * l * Math.sin(a), c - w * l * Math.cos(a)); g.lineTo(c + w * 0.465 * Math.sin(a), c - w * 0.465 * Math.cos(a)); g.stroke(); }
  const m = now.getMinutes(), H = (now.getHours() % 12) + m / 60; g.lineCap = 'round'; for (const [a, l, t] of [[(H * Math.PI) / 6, 0.215, 0.036], [(m * Math.PI) / 30, 0.33, 0.024]]) { g.lineWidth = w * t; g.beginPath(); g.moveTo(c - w * 0.05 * Math.sin(a), c + w * 0.05 * Math.cos(a)); g.lineTo(c + w * l * Math.sin(a), c - w * l * Math.cos(a)); g.stroke(); } blob(g, c, c, w * 0.03, w * 0.03);
}
export const ART = { 'obj:cadre': [192, 256, portrait], 'obj:globe': [512, 256, mappemonde], 'obj:pendule': [256, 256, cadran] };
