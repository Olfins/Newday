// Les lits en volume : le bois, le fer, les voilages, et surtout le linge (la couette retombe pour de vrai, elle s'enfonce
// sous le chat ; son tissu est celui que la personne a choisi). Repère de models.js : [u, v, t], la tête en u = 0.
import { ball, beam, BRASS, bundle, drape, grid, lathe, pillow, puff, rbox, rim, slab, ss, star, tube } from './geo.js';

const OAK = '#B9763A', IRON = '#30313A', CREAM = '#E8D3AC', SHEET = '#EBDABB', WHITE = '#DFCDBC', WALNUT = '#61402F', WINE = '#7E3340', PINK = '#C27F84', SAGE = '#8CA487', TERRA = '#C97C66';
const COTTON = { fuzz: 0.42 }, FE = { gloss: 0.42 };
// Une planche à dos rond, debout en travers du lit (dans le plan t, v), à la distance u ; y1 : la hauteur aux bords, rise : l'arc.
const board = (B, u, tm, L, y0, y1, rise, th, o) => { const P = [[-L / 2, y0], [L / 2, y0]]; for (let i = 0; i <= 12; i++) { const x = L / 2 - (L * i) / 12; P.push([x, y1 + rise * (1 - (2 * x / L) ** 2)]); } B.add(slab(P, th, 0.035), { at: [u, 0, tm], rot: [0, 90, 0], ...o }); };
// Un oreiller appuyé vers la tête : t en travers, lean : penché en arrière (90 : à plat), tw : un peu de travers.
function cushion(B, [w, h, d], [u, v, t], lean, tw, o) { B.group({ at: [u, v, t], rot: [-lean, 90, 0] }, () => { B.add(pillow(w, h, d, 9), { rot: [0, 0, tw], m: COTTON, ...o }); B.add(tube(rim(w, h), 0.012, 5, true), { rot: [0, 0, tw], col: o.edge || o.col, shade: 0.86, m: COTTON }); }); }
const GINGHAM = { col: '#F2E3BF', c2: '#D08A2C', pat: 'vichy', edge: '#C98A3A' };
// La couette et son revers clair. x0 : où commence le revers ; fold : sa longueur ; le reste : voir drape (geo.js).
function bedding(B, d, { x0, fold = 0.62, x1, z1, y, r, drop, foot = 0, thick = 0.34, puffy = 0.06, na = 24 }) {
  const top = (a, b) => puffy * (1 - (b / z1) ** 2) + 0.018 * Math.sin(a * 3.7 + 1.2 * Math.sin(b * 2.6)) * Math.cos(b * 3.1 + a) + 0.010 * Math.sin(b * 9 + a * 5), soft = (p) => ss(y - 0.22, y - 0.02, p[1]);
  B.add(drape({ x0: x0 + fold * 0.55, x1, z1, y, r, drop, foot, top, na, lip: foot ? null : [0, thick * 0.9] }), { at: [0, 0, d / 2], col: '#FFFFFF', pat: 'couette', m: { ...COTTON, soft } });
  B.add(drape({ x0, x1: x0 + fold, z1: z1 + 0.035, y: y + 0.035, r: r + 0.02, drop: drop * 0.97, top, na: 13, lip: [thick, 0.045], phase: 1.1 }), { at: [0, 0, d / 2], col: CREAM, m: { ...COTTON, soft } });
}
const mattress = (B, u0, u1, v0, v1, t0, t1, r = 0.15) => B.add(rbox(u1 - u0, v1 - v0, t1 - t0, r, [12, 2, 8], 4), { at: [(u0 + u1) / 2, (v0 + v1) / 2, (t0 + t1) / 2], col: SHEET, m: { ...COTTON, soft: (p) => 0.6 * ss(v1 - 0.12, v1, p[1]) }, def: [puff(1, 0.03, [u1 - u0, v1 - v0, t1 - t0], 1), puff(2, 0.03, [u1 - u0, v1 - v0, t1 - t0])] });

// Le lit en bois : quatre gros montants ronds, deux planches à dos rond.
function bois(B) {
  const w = 4.1, d = 2.2, o = { col: OAK, pat: 'bois', m: { gloss: 0.3 } };
  for (const [u, h] of [[0.17, 3], [w - 0.17, 1.72]]) for (const t of [0.17, d - 0.17]) B.add(rbox(0.33, h, 0.33, 0.1, [1, 5, 1], 4), { at: [u, h / 2, t], axis: 1, ...o });
  board(B, 0.17, d / 2, d - 0.5, 0.4, 2.5, 0.26, 0.17, { ...o, shade: 0.98 }); board(B, w - 0.17, d / 2, d - 0.5, 0.32, 1.34, 0.18, 0.17, { ...o, shade: 0.98 });
  for (const t of [0.13, d - 0.13]) B.add(rbox(w - 0.5, 0.36, 0.13, 0.04, [6, 1, 1], 2), { at: [w / 2, 0.62, t], ...o, shade: 0.94 });
  mattress(B, 0.32, w - 0.3, 0.7, 1.43, 0.12, d - 0.12);
  cushion(B, [0.94, 0.7, 0.32], [0.62, 1.8, 0.62], 24, 4, { col: CREAM }); cushion(B, [0.9, 0.68, 0.32], [0.62, 1.8, 1.55], 26, -5, GINGHAM); cushion(B, [0.62, 0.48, 0.26], [0.94, 1.68, 1.08], 38, 6, GINGHAM);
  bedding(B, d, { x0: 1.24, x1: w - 0.27, z1: d / 2 + 0.05, y: 1.75, r: 0.3, drop: 0.62 });
}
// Le futon : un tatami de paille bordé de vert, un matelas bas, un petit oreiller de sarrasin.
function futon(B) {
  const w = 3.9, d = 2.1, cloth = { col: '#4B5F48', m: { fuzz: 0.4 } };
  for (const s of [0, 1]) B.add(rbox(w / 2 - 0.03, 0.11, d - 0.22, 0.02, [4, 1, 4], 1), { at: [w * (0.25 + 0.5 * s), 0.055, d / 2], col: '#D8C68C', pat: 'paille', uv: (p) => [p[2], p[0]], m: { fuzz: 0.2 } });
  for (const t of [0.06, d - 0.06]) for (const s of [0, 1]) B.add(rbox(w / 2 - 0.012, 0.13, 0.13, 0.025, [4, 1, 1], 2), { at: [w * (0.25 + 0.5 * s), 0.065, t], ...cloth });
  B.add(rbox(0.05, 0.1, d - 0.2, 0.01, [1, 1, 3], 1), { at: [w / 2, 0.05, d / 2], ...cloth, shade: 0.8 });
  mattress(B, 0.24, w - 0.24, 0.1, 0.46, 0.27, d - 0.27, 0.16);
  cushion(B, [0.92, 0.6, 0.27], [0.74, 0.575, d / 2], 80, 2, { col: TERRA });
  bedding(B, d, { x0: 1.12, fold: 0.5, x1: w - 0.32, z1: d / 2 - 0.2, y: 0.73, r: 0.2, drop: 0.14, foot: 0.14, thick: 0.24 });
}
// Le lit à barreaux : du fer noir en arcs, des boules de laiton.
function barreaux(B) {
  const w = 4.1, d = 2.2, o = { col: IRON, m: FE }, L = d - 0.16, arcAt = (y, rise, x) => y + rise * (1 - (2 * x / L) ** 2);
  const end = (u, h, y1, rise, low) => {
    for (const t of [0.08, d - 0.08]) { B.add(lathe([[0, 0], [0.085, 0], [0.1, 0.03], [0.095, 0.08], [0.07, 0.12], [0.068, h - 0.1], [0.09, h - 0.08], [0.09, h - 0.03], [0.05, h], [0, h]], 14), { at: [u, 0, t], ...o }); B.add(ball(0.12, 16), { at: [u, h + 0.09, t], col: BRASS, m: { gloss: 0.75 } }); }
    for (const [y, r] of [[y1, 0.05], [y1 - 0.27, 0.042]]) B.add(tube(Array.from({ length: 15 }, (_, i) => { const x = -L / 2 + (L * i) / 14; return [u, arcAt(y, rise, x), d / 2 + x]; }), r, 8), o);
    B.add(tube([[u, low, 0.08], [u, low, d - 0.08]], 0.042, 8), o); for (let i = 1; i < 8; i++) { const x = -L / 2 + (L * i) / 8; B.add(tube([[u, low, d / 2 + x], [u, arcAt(y1 - 0.27, rise, x), d / 2 + x]], 0.027, 7), o); }
  };
  end(0.08, 2.78, 2.42, 0.3, 0.86); end(w - 0.08, 1.86, 1.5, 0.22, 0.5);
  for (const t of [0.09, d - 0.09]) B.add(rbox(w - 0.2, 0.17, 0.07, 0.02, [6, 1, 1], 2), { at: [w / 2, 0.84, t], ...o });
  B.add(rbox(w - 0.3, 0.08, d - 0.2, 0.02, [4, 1, 2], 1), { at: [w / 2, 0.88, d / 2], ...o, shade: 0.8 });
  mattress(B, 0.18, w - 0.18, 0.92, 1.45, 0.1, d - 0.1);
  cushion(B, [0.94, 0.7, 0.32], [0.5, 1.82, 0.62], 22, 4, { col: CREAM }); cushion(B, [0.9, 0.68, 0.32], [0.5, 1.82, 1.55], 24, -5, { col: PINK }); cushion(B, [0.62, 0.48, 0.26], [0.84, 1.7, 1.08], 38, 5, { col: PINK });
  bedding(B, d, { x0: 1.14, x1: w - 0.13, z1: d / 2 + 0.03, y: 1.79, r: 0.3, drop: 0.7 });
}
// Le lit cabane : une maison de poutres blanchies.
function cabane(B) {
  const w = 4.1, d = 2.3, E = 3.1, R = 3.96, k = 0.17, e = k / 2, o = { col: WHITE, pat: 'bois', m: { gloss: 0.14 } };
  const bar = (a, b, x = k, y = k, more) => B.add(beam(a, b, x, y, 0.03), { ...o, ...more });
  for (const u of [e, w - e]) { for (const t of [e, d - e]) bar([u, 0, t], [u, E, t]); bar([u, E - 0.05, e], [u, R, d / 2], k * 0.94, k, { shade: 1.02 }); bar([u, R, d / 2], [u, E - 0.05, d - e], k * 0.94, k, { shade: 1.02 }); bar([u, 0.62, e], [u, 0.62, d - e], 0.12, 0.2, { shade: 0.95 }); }
  bar([0, R - 0.02, d / 2], [w, R - 0.02, d / 2], k, k * 1.05); for (const t of [e, d - e]) { bar([0, E - 0.02, t], [w, E - 0.02, t]); bar([e, 0.62, t], [w - e, 0.62, t], 0.12, 0.2, { shade: 0.95 }); }
  B.add(rbox(w - 0.3, 0.1, d - 0.3, 0.02, [4, 1, 2], 1), { at: [w / 2, 0.7, d / 2], ...o, shade: 0.72 });
  mattress(B, 0.2, w - 0.2, 0.74, 1.34, 0.18, d - 0.18);
  cushion(B, [0.94, 0.7, 0.32], [0.54, 1.68, 0.68], 26, 4, { col: CREAM }); cushion(B, [0.9, 0.68, 0.32], [0.54, 1.68, 1.6], 28, -5, { col: SAGE }); cushion(B, [0.62, 0.48, 0.26], [0.9, 1.56, 1.14], 40, 5, { col: SAGE, shade: 1.08 });
  bedding(B, d, { x0: 1.2, x1: w - 0.16, z1: d / 2 - 0.09, y: 1.65, r: 0.28, drop: 0.56, foot: 0.56, na: 30 });
}
// Le lit à baldaquin : du noyer sombre, un ciel de lit, des voilages noués aux montants.
function baldaquin(B) {
  const w = 4.2, d = 2.4, H = 4.7, o = { col: WALNUT, pat: 'bois', m: { gloss: 0.34 } }, e = 0.11;
  for (const u of [e, w - e]) for (const t of [e, d - e]) { B.add(rbox(0.21, H, 0.21, 0.035, [1, 6, 1], 2), { at: [u, H / 2, t], axis: 1, ...o }); B.add(rbox(0.25, 0.1, 0.25, 0.03, [1, 1, 1], 2), { at: [u, H + 0.05, t], ...o, shade: 1.08 }); }
  B.add(rbox(w - 0.1, 0.09, d - 0.1, 0.025, [6, 1, 3], 2), { at: [w / 2, H - 0.06, d / 2], ...o, shade: 0.95 });
  for (const t of [e, d - e]) B.add(rbox(w - 0.3, 0.2, 0.09, 0.02, [6, 1, 1], 2), { at: [w / 2, H - 0.2, t], ...o }); for (const u of [e, w - e]) B.add(rbox(0.09, 0.2, d - 0.3, 0.02, [1, 1, 4], 2), { at: [u, H - 0.2, d / 2], axis: 2, ...o });
  // la cantonnière : un volant de velours, festonné
  const frill = (a, b, n, out) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.round(L / 0.42); B.add(grid(N * 8, 6, (s, v) => { const f = Math.abs(Math.sin(s * N * Math.PI)), y = H - 0.3 - (1 - v) * (0.3 + 0.10 * f), k = 0.035 * Math.sin(s * N * 2 * Math.PI) * (1 - v) + 0.03 * (1 - v); return [a[0] + (b[0] - a[0]) * s + n[0] * k * out, y, a[1] + (b[1] - a[1]) * s + n[1] * k * out]; }, { flip: out < 0 }), { col: WINE, m: { fuzz: 0.8 } }); };
  for (const s of [1, -1]) { frill([0.2, d - 0.05], [w - 0.2, d - 0.05], [0, 1], s); frill([w - 0.2, 0.05], [0.2, 0.05], [0, -1], s); frill([w - 0.05, d - 0.2], [w - 0.05, 0.2], [1, 0], s); frill([0.05, 0.2], [0.05, d - 0.2], [-1, 0], s); }
  // les voilages, noués à mi-hauteur
  for (const su of [0, 1]) for (const st of [0, 1]) {
    const U = su ? w - e : e, T = st ? d - e : e, du = su ? -1 : 1, dt = st ? 1 : -1, y1 = H - 0.34, y0 = 0.5, tie = 2.08;
    B.add(bundle((v) => { const y = y0 + (y1 - y0) * v, up = ss(tie, y1, y), k = Math.max(0, (y - tie) / (y1 - tie)), dn = ss(tie, y0, y); return { c: [U + du * (0.15 + 0.42 * k ** 1.5 + 0.05 * dn), y, T + dt * (0.055 - 0.05 * up)], rx: 0.085 + 0.42 * k ** 1.25 + 0.12 * dn, rz: 0.075 + 0.045 * up + 0.05 * dn, f: 0.09 + 0.07 * up + 0.07 * dn }; }, { folds: 8, nu: 48, nv: 20 }), { col: CREAM, m: { fuzz: 0.35 } });
    B.add(tube(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 2 * Math.PI; return [U + du * 0.1 + 0.2 * Math.sin(a), tie + 0.03 * Math.sin(a) * du, T + dt * 0.035 + 0.165 * Math.cos(a)]; }), 0.05, 8, true), { col: '#E3D2AE', m: { fuzz: 0.5 } });
  }
  board(B, e, d / 2, d - 0.3, 0.35, 2.46, 0.0, 0.11, { ...o, shade: 0.94 }); B.add(rbox(0.09, 0.14, d - 0.28, 0.03, [1, 1, 4], 2), { at: [e + 0.02, 2.5, d / 2], axis: 2, ...o, shade: 1.06 });
  B.add(rbox(0.1, 0.86, d - 0.3, 0.03, [1, 2, 4], 2), { at: [w - e, 0.72, d / 2], axis: 2, ...o }); B.add(rbox(0.05, 0.5, d - 0.72, 0.02, [1, 1, 4], 2), { at: [w - e + 0.05, 0.72, d / 2], axis: 2, ...o, shade: 0.86 }); B.add(rbox(0.15, 0.09, d - 0.26, 0.03, [1, 1, 4], 2), { at: [w - e, 1.17, d / 2], axis: 2, ...o, shade: 1.06 });
  for (const t of [e, d - e]) B.add(rbox(w - 0.3, 0.42, 0.1, 0.025, [6, 1, 1], 2), { at: [w / 2, 0.58, t], ...o, shade: 0.94 });
  mattress(B, 0.2, w - 0.2, 0.76, 1.68, 0.14, d - 0.14);
  cushion(B, [0.98, 0.72, 0.32], [0.48, 2.06, 0.66], 22, 4, { col: CREAM }); cushion(B, [0.94, 0.7, 0.32], [0.48, 2.06, 1.72], 24, -5, { col: SAGE }); cushion(B, [0.66, 0.5, 0.27], [0.82, 1.93, 1.2], 38, 5, { col: WINE, m: { fuzz: 0.9 } });
  bedding(B, d, { x0: 1.2, x1: w - 0.17, z1: d / 2 - 0.03, y: 2.03, r: 0.3, drop: 0.78 });
}
// Le lit nuage : des boules de ouate, plus hautes à la tête, et des étoiles dorées.
function nuage(B) {
  const w = 4.1, d = 2.3, cu = w / 2, ct = d / 2, o = { col: '#EFE2D2', m: { fuzz: 0.85, glow: 0.45 } }, puffs = [];
  const A = 1.6, C = 0.7, per = [[-A, C], [A, C], [A, -C], [-A, -C]]; let k = 0;
  // le tour, en bas puis au-dessus ; h : de combien il monte vers la tête
  for (const [row, step, y, r0, inset] of [[0, 0.5, 0.36, 0.42, 0], [1, 0.46, 0.74, 0.36, 0.04]]) for (let i = 0; i < 4; i++) { const [x0, z0] = per[i], [x1, z1] = per[(i + 1) % 4], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / step); for (let j = 0; j < n; j++) { const q = (j + (row ? 0.5 : 0)) / n, x = x0 + (x1 - x0) * q, z = z0 + (z1 - z0) * q, head = ss(-0.7, -1.5, x), r = r0 * (0.9 + 0.17 * Math.sin(++k * 2.4)) + 0.05 * head, c = 1 - 0.09 * ss(0.75, 1, Math.min(Math.abs(x) / A, Math.abs(z) / C)); puffs.push([x * c * (1 - inset / A), y + (row ? head * 0.42 : 0) + 0.05 * Math.sin(k * 1.7), z * c * (1 - inset / C), r]); } }
  // la tête : un arc de boules, la plus grosse au milieu
  for (const [z, y, r] of [[-0.8, 1.22, 0.36], [-0.68, 1.5, 0.3], [-0.36, 1.68, 0.36], [0.02, 1.76, 0.4], [0.4, 1.66, 0.36], [0.7, 1.48, 0.3], [0.8, 1.2, 0.36], [-0.3, 1.36, 0.4], [0.3, 1.36, 0.4]]) puffs.push([-A - 0.03, y, z, r]);
  for (const [x, y, z, r] of puffs) B.add(ball(r, 18, 0.96), { at: [cu + x, y, ct + z], rot: [(x * 90) % 180, (z * 200) % 180, 0], ...o });
  B.add(rbox(3.3, 0.96, 1.62, 0.3, [6, 2, 4], 4), { at: [cu, 0.58, ct], ...o, shade: 0.94 });
  mattress(B, 0.62, w - 0.5, 0.7, 1.16, 0.34, d - 0.34, 0.16);
  cushion(B, [1.0, 0.62, 0.3], [0.92, 1.42, ct], 48, 0, { col: CREAM });
  bedding(B, d, { x0: 1.34, fold: 0.54, x1: w - 0.44, z1: 0.88, y: 1.47, r: 0.26, drop: 0.16, foot: 0.2, thick: 0.3, na: 26 });
  for (const [z, x, y, r, a] of [[-0.62, 0.72, 1.62, 0.2, 14], [0.62, 0.72, 1.58, 0.22, -12], [-0.42, 0.56, 1.98, 0.13, -8], [0.5, 0.58, 1.96, 0.12, 16]]) B.group({ at: [x, y, ct + z], rot: [-18, 90, 0] }, () => B.add(slab(star(r, 0.52), 0.1, 0.042), { rot: [0, 0, a], col: '#E6B53F', m: { gloss: 0.45 } }));
}
export const BEDS = { bois, futon, barreaux, cabane, baldaquin, nuage };
