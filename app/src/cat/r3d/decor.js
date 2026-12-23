// Le décor fixe en volume : la fenêtre (cadre, croisillons, tablette), ses rideaux et leur tringle, les plinthes, la
// guirlande, le tapis. Module pur (des nombres). La fenêtre et ses rideaux se déplacent d'un bloc : (0, 0) est le bas
// du carreau, au milieu.
import { ball, builder, grid, lathe, rbox, sheet, ss, tube } from './geo.js';
import { WIN } from '../free.js';

const CREAM = '#F1E9DA', ROD = '#A97B4A';
// La fenêtre, au fond de l'épaisseur du mur : un chambranle fin contre le mur, l'embrasure (la couleur du mur, éclaircie : on voit
// qu'il tourne ; sans trait, elle n'a que quelques points de large à l'écran), le châssis et ses croisillons, la tablette, la tringle.
export function windowFrame() {
  const B = builder(), w = WIN.w, h = WIN.h, m = { gloss: 0.12 }, t = 0.13, bare = { glow: 0.3 }, D = WIN.deep, e = 2 * WIN.bar, z = 0.05 - D;
  for (const s of [-1, 1]) B.add(rbox(t, h + t, 0.24, 0.045, [1, 6, 1], 2), { at: [s * (w / 2 + t / 2 - 0.02), h / 2 + t / 2, 0.04], col: CREAM, m });
  B.add(rbox(w + 2 * t + 0.08, t + 0.03, 0.3, 0.045, [6, 1, 1], 2), { at: [0, h + t / 2, 0.06], col: CREAM, m });
  B.add(rbox(w + 0.62, 0.12, 0.42, 0.045, [6, 1, 2], 3), { at: [0, -0.06, 0.13], col: '#F3EADA', m }); B.add(rbox(w + 0.4, 0.17, 0.14, 0.04, [6, 1, 1], 2), { at: [0, -0.2, 0.05], col: '#E2D6BE', m }); // la tablette
  for (const s of [-1, 1]) B.add(rbox(0.06, h + 0.06, D, 0.01, [1, 6, 3], 1), { at: [s * (w / 2 + 0.03), h / 2, -D / 2], col: 'tint', m: bare });
  B.add(rbox(w, 0.06, D, 0.01, [6, 1, 3], 1), { at: [0, -0.03, -D / 2], col: '#F3EADA', m: bare }); B.add(rbox(w, 0.06, D, 0.01, [6, 1, 3], 1), { at: [0, h + 0.03, -D / 2], col: 'tint', shade: 0.72, m: bare });
  // les montants du châssis (la moitié est prise dans le mur), puis les croisillons
  for (const s of [-1, 1]) { B.add(rbox(e, h + e, 0.12, 0.03, [1, 8, 1], 2), { at: [(s * w) / 2, h / 2, z], col: CREAM, m }); B.add(rbox(w + e, e, 0.12, 0.03, [6, 1, 1], 2), { at: [0, h / 2 + (s * h) / 2, z], col: CREAM, m }); }
  B.add(rbox(0.12, h, 0.12, 0.03, [1, 8, 1], 2), { at: [0, h / 2, z + 0.01], col: CREAM, m }); B.add(rbox(w, 0.1, 0.1, 0.03, [6, 1, 1], 2), { at: [0, h * 0.62, z], col: CREAM, m });
  // la tringle
  const y = h + WIN.rod, x = w / 2 + WIN.out;
  B.add(tube([[-x, y, 0.5], [x, y, 0.5]], 0.05, 10), { col: ROD, m: { gloss: 0.35 } });
  for (const s of [-1, 1]) { B.add(ball(0.105, 14), { at: [s * (x + 0.05), y, 0.5], col: ROD, m: { gloss: 0.4 } }); B.add(tube([[s * (x - 0.3), y, 0.5], [s * (x - 0.3), y, 0.05], [s * (x - 0.3), y - 0.1, 0.0]], 0.032, 6), { col: ROD, m: { gloss: 0.35 } }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.add(tube(Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 2 * Math.PI; return [0, 0.085 * Math.cos(a), 0.085 * Math.sin(a)]; }), 0.013, 5, true), { at: [s * (w / 2 + 0.15 + i * 0.14), y - 0.03, 0.5], col: ROD, m: { gloss: 0.4 } });
  return B.out();
}
// Un rideau de chaque côté : des plis réguliers, un peu plus ouverts en bas.
export function curtains() {
  const B = builder(), w = WIN.w, h = WIN.h, y1 = h + WIN.rod - 0.07, y0 = -0.62, H = y1 - y0, cw = WIN.out - 0.14;
  for (const s of [-1, 1]) {
    const fold = (p) => {
      const u = p[0] / cw + 0.5, v = (p[1] + H / 2) / H, a = 0.075 + 0.045 * (1 - v) + 0.02 * Math.sin(u * 7 + v * 2);
      p[2] = a * Math.sin(u * Math.PI * 2 * 5.5 + 0.8 * Math.sin(v * 3 + u * 4) * (1 - v)) - 0.02; p[0] = (u - 0.5) * cw * (1 - 0.16 * ss(0, 0.5, v) * ss(1, 0.5, v) + 0.03 * (1 - v)); p[1] += 0.02 * Math.sin(u * 34) * (1 - v);
    };
    B.add(sheet(cw, H, 56, 22), { at: [s * (w / 2 + WIN.out / 2 + 0.03), (y0 + y1) / 2, 0.5], def: [fold], col: '#FFFFFF', paint: ([x, y, z]) => 0.86 + 0.14 * ss(0.3, 0.52, z), m: { soft: ([, y]) => ss(y1, y0, y) } });
  }
  return B.out();
}
export function skirting() {
  const B = builder(), m = { gloss: 0.1 };
  B.add(rbox(13.2, 0.44, 0.1, 0.035, [12, 1, 1], 2), { at: [0, 0.22, -7.95], col: 'tint', m }); B.add(rbox(13.2, 0.07, 0.15, 0.03, [12, 1, 1], 2), { at: [0, 0.46, -7.93], col: 'tint', shade: 1.05, m });
  for (const s of [-1, 1]) { B.add(rbox(0.1, 0.44, 14, 0.035, [1, 1, 12], 2), { at: [s * 6.55, 0.22, -1], col: 'tint', m }); B.add(rbox(0.15, 0.07, 14, 0.03, [1, 1, 12], 2), { at: [s * 6.53, 0.46, -1], col: 'tint', shade: 1.05, m }); }
  return B.out();
}
// La guirlande : le fil, et la place de chaque ampoule.
const wire = (x) => 9.35 - 0.55 * Math.abs(Math.sin((x + 6.6) * 0.72));
export const BULBS = Array.from({ length: 15 }, (_, i) => { const x = -6.5 + (i * 4 + 2) * (13 / 60); return [x, wire(x) - 0.1, -7.86]; });
export function garland() {
  const B = builder();
  B.add(tube(Array.from({ length: 121 }, (_, i) => { const x = -6.5 + i * (13 / 120); return [x, wire(x), -7.9]; }), 0.016, 5), { col: '#3C4A3C' });
  for (const [x, y, z] of BULBS) { B.add(lathe([[0, 0.05], [0.035, 0.05], [0.035, 0.1], [0, 0.1]], 8), { at: [x, y, z], col: '#4A3A2A' }); B.add(ball(0.07, 10, 1.2), { at: [x, y - 0.02, z], col: '#FFE9B0', m: { glow: 1 } }); }
  return B.out();
}
// Le tapis : bords ronds, une épaisseur ; celui de jute est ovale, le persan et le rayé ont des franges au bout.
const FRINGE = { persan: '#E3C893', raye: '#EADFC4' };
export function rugShape(kind = 'damier', w = 5.8, d = 3.85) {
  const B = builder(), h = 0.075;
  if (kind === 'jute') B.add(lathe([[0, 0], [0.985, 0], [0.996, h * 0.3], [0.996, h * 0.7], [0.985, h], [0.8, h], [0.5, h], [0, h]], 64), { scale: [w / 2, 1, d / 2], col: 'tint' });
  else B.add(rbox(w, h, d, 0.034, [18, 1, 12], 2), { at: [0, h / 2, 0], col: 'tint' });
  if (FRINGE[kind]) for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const z = -d / 2 + 0.06 + (i * (d - 0.12)) / 39, k = Math.sin(i * 2.7) * 0.03; B.add(tube([[s * (w / 2 - 0.02), h * 0.5, z], [s * (w / 2 + 0.07), h * 0.42, z + k * 0.5], [s * (w / 2 + 0.17), 0.016, z + k]], (q) => 0.022 - 0.007 * q, 5), { col: FRINGE[kind] }); }
  const g = B.out(), n = g.pos.length / 3, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = g.pos[i * 3] / w + 0.5; uv[i * 2 + 1] = 0.5 - g.pos[i * 3 + 2] / d; }
  return { ...g, uv };
}
// Un cadre accroché au mur : une moulure de bois, un passe-partout, la peinture (image). Le milieu du dos est en (0, 0, 0).
export function picFrame(w, h, wood = '#6E4630') {
  const B = builder(), m = { gloss: 0.34 }, e = 0.095, a = w * 0.78, b = h * 0.84;
  for (const [x, y, L, r] of [[0, h / 2 - e / 2, w, 0], [0, -h / 2 + e / 2, w, 0], [-w / 2 + e / 2, 0, h, 90], [w / 2 - e / 2, 0, h, 90]]) { B.add(rbox(L, e, 0.11, 0.03, [4, 1, 1], 3), { at: [x, y, 0.055], rot: [0, 0, r], col: wood, pat: 'bois', m }); B.add(rbox(L - 2 * e + 0.02, 0.022, 0.03, 0.01, [3, 1, 1], 1), { at: [x * (1 - (1.28 * e) / w) * (x ? 1 : 0), y * (1 - (1.28 * e) / h) * (y ? 1 : 0), 0.092], rot: [0, 0, r], col: '#B98F4A', m: { gloss: 0.7 } }); }
  B.add(sheet(w - e, h - e), { at: [0, 0, 0.032], col: '#EFE3CB' }); B.add(sheet(a, b), { at: [0, 0, 0.036], col: '#FFFFFF', pat: 'image', uv: ([x, y]) => [x / a + 0.5, y / b + 0.5] });
  return B.out();
}
// Une plante suspendue au plafond : un pot de grès dans ses cordelettes, des tiges qui retombent. (0, 0, 0) : le crochet.
export function hanging(seed = 11) {
  const B = builder(), y0 = -1.55; let s = seed * 7919; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  B.add(lathe([[0, y0 - 0.42], [0.17, y0 - 0.41], [0.31, y0 - 0.28], [0.38, y0 - 0.06], [0.385, y0 + 0.02], [0.35, y0 + 0.03], [0.33, y0 - 0.03], [0, y0 - 0.04]], 24), { col: '#C08A6C', m: { fuzz: 0.2 } }); B.add(ball(0.05, 10), { at: [0, -0.03, 0], col: '#8A6A45' });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * Math.PI + 0.4; B.add(tube([[0, -0.02, 0], [0.39 * Math.sin(a), y0 + 0.02, 0.39 * Math.cos(a)], [0.33 * Math.sin(a), y0 - 0.26, 0.33 * Math.cos(a)], [0, y0 - 0.45, 0]], 0.013, 5), { col: '#C9B48A', m: { fuzz: 0.5 } }); }
  const leaf = (w, L, f) => grid(2, 4, (u, v) => { const x = (u - 0.5) * w * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9) ** 0.62) ** 0.8; return [x, -L * v * v * 0.35 + Math.abs(u - 0.5) * 0.09 * w + (f ? -0.004 : 0.004), L * v]; }, { flip: !f });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * Math.PI + r() * 0.4, L = 0.55 + r() * 1.15, P = [], n = 9; for (let k = 0; k <= n; k++) { const q = k / n, o = 0.24 + 0.24 * Math.sin(Math.min(1, q * 2.2) * Math.PI / 2) + 0.05 * Math.sin(q * 6 + i); P.push([o * Math.sin(a + q * 0.3), y0 + 0.06 + 0.14 * Math.sin(Math.min(1, q * 3) * Math.PI) - L * Math.max(0, q - 0.14), o * Math.cos(a + q * 0.3)]); }
    B.add(tube(P, 0.012, 4), { col: '#6B8A4A' }); for (let k = 1; k <= n; k++) { const [x, y, z] = P[k], c = { col: ['#4C7650', '#5F8C5A', '#79A268'][(i + k) % 3], m: { gloss: 0.22 } }; B.group({ at: [x, y, z], rot: [30 + r() * 26, (a * 180) / Math.PI + (k % 2 ? 48 : -48) + r() * 20, 0] }, () => { B.add(leaf(0.24, 0.27, false), { ...c, shade: 0.9 + r() * 0.25 }); B.add(leaf(0.24, 0.27, true), { ...c, shade: 0.72 }); }); }
  }
  return B.out();
}
