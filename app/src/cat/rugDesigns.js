// Le dessin de chaque nouveau tapis, une seule fois : la peinture en volume (r3d/rugPaint.js) et le dessin à plat (roomArt.js) le
// lisent tous les deux. Module pur, en unités de la pièce, dans le repère du tapis (rugForms.js : u à droite, t vers nous).
//
// { base (la couleur du fond), over: [ce qui est dessus], relief(u, t) (0 en creux, 1 en haut ; absent : à plat), ends (des franges
// à ses deux bouts : leur couleur) }. Une pièce de « over » : { p: contour, c, o } (une surface) ou { l: ligne, w, c, o, shut }
// (un trait) ; h : sa hauteur dans le relief ; flat : seulement sur le dessin à plat, qui n'a pas de relief.
// Un tapis à la couleur au choix (tints) est peint en blanc : la laine prend sa couleur ensuite.
import { smooth } from './rugForms.js';

const TAU = Math.PI * 2, ell = (x, y, a, b, r = 0, n = 26) => Array.from({ length: n }, (_, i) => { const q = (i / n) * TAU, c = Math.cos(q) * a, s = Math.sin(q) * b; return [x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]; });
const box = (w, d, e) => [[-w / 2 + e, -d / 2 + e], [w / 2 - e, -d / 2 + e], [w / 2 - e, d / 2 - e], [-w / 2 + e, d / 2 - e]];
const shade = '#5A4632';

// ---- Dunes : de longues crêtes, douces d'un côté, plus raides de l'autre ----
const crest = (u, t) => t * 1.5 + 0.62 * Math.sin(u * 0.72 + 0.5) + 0.2 * Math.sin(u * 1.65 - t * 0.7 + 1);
const dune = (u, t) => { const q = crest(u, t), x = q - Math.floor(q); return x < 0.74 ? 0.5 - 0.5 * Math.cos((x / 0.74) * Math.PI) : 0.5 + 0.5 * Math.cos(((x - 0.74) / 0.26) * Math.PI); };
function dunes(w, d) {
  const over = [];
  for (let k = -6; k <= 6; k++) { const L = []; for (let i = 0; i <= 44; i++) { const u = (i / 44 - 0.5) * w; let t = (k - 0.62 * Math.sin(u * 0.72 + 0.5)) / 1.5; for (let n = 0; n < 4; n++) t = (k - 0.62 * Math.sin(u * 0.72 + 0.5) - 0.2 * Math.sin(u * 1.65 - t * 0.7 + 1)) / 1.5; if (Math.abs(t) < d / 2 + 0.2) L.push([u, t]); } if (L.length > 3) over.push({ l: L, w: 0.1, c: shade, o: 0.22, flat: true }); }
  return { base: '#FFFFFF', over, relief: dune };
}
// ---- Halo : deux éventails d'arcs qui se répondent ----
const HA = 1.08, PITCH = 0.4;
const arcs = (R) => (u, t) => { const c = [R * Math.cos(HA), R * Math.sin(HA)], r = Math.min(Math.hypot(u - c[0], t - c[1]), Math.hypot(u + c[0], t + c[1])), x = Math.abs((((r / PITCH) % 1) + 1) % 1 - 0.5) * PITCH; return Math.min(1, Math.max(0, (x - 0.02) / 0.05)); };
function halo(w) {
  const R = w / 2, over = [];
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const r = (k + 0.5) * PITCH, cx = s * R * Math.cos(HA), cy = s * R * Math.sin(HA); if (r > R) break; const L = []; for (let i = 0; i <= 40; i++) { const a = HA + (s > 0 ? Math.PI : 0) + (i / 40 - 0.5) * Math.PI * 1.1, p = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; if (Math.hypot(...p) < R - 0.03) L.push(p); } if (L.length > 2) over.push({ l: L, w: 0.07, c: shade, o: 0.42, flat: true }); }
  return { base: '#FFFFFF', over, relief: arcs(R) };
}
// ---- Petit jardin : cinq fleurs du dimanche, tête-bêche, entre deux galons ----
function jardin(w, d) {
  const T = '#B9603F', O = '#6E7447', Y = '#D29A45', B = '#56748A', over = [];
  for (const s of [-1, 1]) {
    over.push({ l: [[-w / 2, s * (d / 2 - 0.07)], [w / 2, s * (d / 2 - 0.07)]], w: 0.09, c: O }, { l: [[-w / 2, s * (d / 2 - 0.3)], [w / 2, s * (d / 2 - 0.3)]], w: 0.03, c: O });
    for (let i = 0; i < 28; i++) { const u = -w / 2 + 0.1 + (i + 0.5) * ((w - 0.2) / 28), y = s * (d / 2 - 0.15); over.push({ p: [[u - 0.085, y], [u + 0.085, y], [u, y - s * 0.115]], c: i % 2 ? T : Y }); }
  }
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 1.08, s = i % 2 ? -1 : 1, P = (x, y) => [u + x, s * y], c = [T, B, Y, B, T][i], c2 = [Y, T, T, Y, Y][i], put = (pts, k, o) => over.push({ p: pts.map(([x, y]) => P(x, y)), c: k, o });
    over.push({ l: [P(0, 0.42), P(0, -0.1)], w: 0.045, c: O });
    for (const m of [-1, 1]) { put(ell(m * 0.17, 0.24, 0.17, 0.062, m * -0.6), O); put(ell(m * 0.13, 0.05, 0.12, 0.045, m * -0.6), O); }
    if (i % 2) { put([[-0.2, -0.36], [-0.09, -0.24], [0, -0.42], [0.09, -0.24], [0.2, -0.36], [0.17, -0.1], [0.08, -0.02], [-0.08, -0.02], [-0.17, -0.1]], c); put(ell(0, -0.14, 0.05, 0.06), c2); } else { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; put(ell(Math.cos(a) * 0.13, -0.22 + Math.sin(a) * 0.13, 0.1, 0.062, a, 16), c); } put(ell(0, -0.22, 0.075, 0.075), c2); }
    if (i < 4) { const x = u + 0.54; for (const y of [-0.2, 0.2]) over.push({ p: ell(x, y, 0.045, 0.045, 0, 10), c: T }); over.push({ p: [[x - 0.09, 0], [x, 0.075], [x + 0.09, 0], [x, -0.075]], c: O }); }
  }
  return { base: '#EFE5D0', over, ends: '#E6D9BE' };
}
// ---- Vague : cinq grandes bandes qui ondulent ----
function vague(w, d) {
  const C = ['#F3E8D2', '#8FB8D8', '#F2D479', '#F3E8D2', '#D9452F', '#8FB8D8'], at = [-1.5, -0.82, -0.2, 0.42, 1.24], over = [];
  const edge = (k) => (u) => at[k] * (d / 4.3) + (0.2 + 0.03 * k) * Math.sin(u * 1.55 + k * 0.85 + 0.4) + 0.05 * Math.sin(u * 3.1 + k);
  at.forEach((_, k) => { const f = edge(k), P = Array.from({ length: 49 }, (__, i) => { const u = (i / 48 - 0.5) * (w + 0.2); return [u, f(u)]; }); over.push({ p: [...P, [w, d], [-w, d]], c: C[k + 1] }); });
  return { base: C[0], over };
}
// ---- Soleil : ses rayons, l'un dans l'autre, et son disque ----
function soleil(w) {
  const R = w / 2, over = [], at = (r, a) => [R * r * Math.cos(a), R * r * Math.sin(a)];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, h = TAU / 36; over.push({ p: [at(0.6, a - h), at(0.9, a), at(0.6, a + h)], c: i % 2 ? '#F2C95F' : '#F6ECD6' }); }
  over.push({ p: ell(0, 0, R * 0.62, R * 0.62, 0, 60), c: '#F2C95F' }, { p: ell(0, 0, R * 0.5, R * 0.5, 0, 60), c: '#E9A23F' }, { p: ell(0, 0, R * 0.44, R * 0.44, 0, 60), c: '#F2C95F' });
  return { base: '#DB5C38', over };
}
// ---- Demi-lune : des arcs qui partent de son bord droit ----
function lune(w, d) {
  const over = [['#E4D6BE', 0.86], ['#8A4730', 0.66], ['#E4D6BE', 0.42], ['#C39A55', 0.34]].map(([c, k]) => ({ p: ell(0, -d / 2, (w / 2) * k, d * k, 0, 60), c }));
  return { base: '#5A1F26', over };
}
// ---- Grand dormeur : son dos rayé, sa tête sous sa queue ----
function dormeur() {
  const F = '#E0975C', S = '#B9683A', C = '#F4E6CC', K = '#4A2E22', over = [];
  over.push({ p: smooth([[-0.5, 0.1], [0.2, -0.35], [0.95, -0.1], [1.0, 0.5], [0.3, 0.9], [-0.4, 0.8]], 6), c: '#EFC391' });
  for (const [a, k] of [[-2.35, 1], [-1.95, 1.1], [-1.55, 1.15], [-1.15, 1.1], [-0.75, 1], [-0.35, 0.9]]) { const c = Math.cos(a), s = Math.sin(a), q = [0.1 + 1.72 * c, 1.5 * s], r = [0.1 + (1.72 - 0.62 * k) * c, (1.5 - 0.62 * k) * s], nx = -s * 0.1, ny = c * 0.1; over.push({ p: [[q[0] - nx * 1.5, q[1] - ny * 1.5], [q[0] + nx * 1.5, q[1] + ny * 1.5], r], c: S }); }
  // la queue, ramenée devant lui
  const tail = [[1.52, 0.2], [1.3, 0.74], [0.86, 1.08], [0.36, 1.2], [-0.04, 1.14]]; over.push({ l: tail, w: 0.5, c: S }, { l: tail, w: 0.4, c: F }, { l: tail.slice(3), w: 0.4, c: C }, { l: [[1.12, 0.72], [1.3, 0.92]], w: 0.12, c: S }, { l: [[0.66, 0.96], [0.76, 1.24]], w: 0.12, c: S });
  over.push({ p: ell(-0.86, 0.44, 0.92, 0.86), c: '#A85A32' }, { p: ell(-0.92, 0.44, 0.86, 0.8), c: F });
  over.push({ p: [[-1.8, -0.36], [-1.44, -0.22], [-1.66, 0.06]], c: '#E9A48F' }, { p: [[-1.64, 1.32], [-1.34, 1.12], [-1.62, 0.92]], c: '#E9A48F' });
  for (const y of [0.18, 0.44, 0.7]) over.push({ l: [[-1.66, 0.44 + (y - 0.44) * 1.15], [-1.36, y]], w: 0.1, c: S });
  over.push({ p: ell(-0.4, 0.44, 0.33, 0.42), c: C }, { p: ell(-0.3, 0.44, 0.1, 0.13), c: '#C9695A' });
  for (const s of [-1, 1]) over.push({ l: smooth([[-1.02, 0.44 + s * 0.6], [-0.86, 0.44 + s * 0.53], [-0.8, 0.44 + s * 0.4], [-0.86, 0.44 + s * 0.27], [-1.02, 0.44 + s * 0.2]], 5).slice(0, 21), w: 0.11, c: K });
  return { base: F, over };
}
function patte() {
  const c = '#DF7F6C', toe = [[-0.76, -0.16, 0.15, 0.2, -0.35], [-0.34, -0.62, 0.15, 0.22, -0.1], [0.34, -0.62, 0.15, 0.22, 0.1], [0.76, -0.16, 0.15, 0.2, 0.35]];
  return { base: '#F5E9D3', over: [{ p: smooth([[0, 0.02], [0.27, 0.16], [0.46, 0.44], [0.36, 0.68], [0.12, 0.62], [-0.12, 0.62], [-0.36, 0.68], [-0.46, 0.44], [-0.27, 0.16]], 6), c }, ...toe.map(([x, y, a, b, r]) => ({ p: ell(x, y, a, b, r), c }))] };
}
const DESIGNS = {
  dunes, halo, jardin, vague, soleil, lune, dormeur, patte,
  galet: () => ({ base: '#FFFFFF', over: [] }),
  natte: (w, d) => ({ base: '#CBA974', over: [{ l: box(w, d, 0.17), w: 0.34, c: '#B25E40', shut: true }, { l: box(w, d, 0.42), w: 0.05, c: '#EADCBD', shut: true }] }),
  cadre: (w, d) => ({ base: '#7A3B26', over: [{ p: box(w, d, 0.6), c: '#E6DAC4' }, { l: box(w, d, 0.6), w: 0.03, c: '#5A2A1B', shut: true, h: 0 }, { l: box(w, d, 0.82), w: 0.05, c: '#C09A5C', shut: true }, { l: box(w, d, 0.2), w: 0.04, c: '#96543A', shut: true }] }),
  galerie: (w, d) => ({ base: '#CDB992', over: [{ l: box(w, d, 0.085), w: 0.17, c: '#2B2725', shut: true }, { l: box(w, d, 0.25), w: 0.04, c: '#B98F4A', shut: true }] }),
};
export const hasDesign = (kind) => Object.hasOwn(DESIGNS, kind);
export const designOf = (kind, w, d) => DESIGNS[kind](w, d);
