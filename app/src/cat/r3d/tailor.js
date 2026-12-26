// L'outillage du tailleur, pour toutes les collections (bossWear.js, skaterWear.js) : un point du devant, un bouton, un nœud, un
// col, une jupe, un point du soulier. Module pur ; les morceaux de base (couper, un ruban, une feuille) : sew.js.
import { ball, lathe, rbox, ss, tube } from './geo.js';
import { builder, dark, light, plate, ribbon } from './sew.js';
import { cutSkirt, hangs, skirtShape } from './skirt.js';

const { cos, sin, sqrt, max, min, exp, asin, atan2, PI } = Math, RAD = 180 / PI;
export const unit = (a) => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// En volume, la lumière éclaircit les tissus sombres : on les fonce d'autant, pour garder un vrai bleu nuit, un vrai bordeaux.
const DEEP = ['topC', 'topC2', 'legsC', 'legsC2', 'feetC', 'feetC2', 'tie', 'cravat', 'cape', 'cape2', 'hatC', 'hatC2'];
export function deepen(o) { const r = { ...o }; for (const k of DEEP) if (o[k]) { const v = [1, 3, 5].map((i) => parseInt(o[k].slice(i, i + 2), 16)), l = (0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2]) / 255, t = 1 - 0.36 * ss(0.78, 0.14, l); r[k] = '#' + v.map((q) => Math.round(q * t).toString(16).padStart(2, '0')).join(''); } return r; }

// on : un point autour du buste (sew.js).
// Ce qui est posé sur un tissu bouge comme lui : les os d'un point, d'après ceux de la peau d'à côté (keep : laquelle compte ; soft : jusqu'où on regarde).
export function nearSkin(body, keep, soft = 12) {
  const { pos, skI, skW, bones } = body; let L = null, D = null;
  return ([x, y, z]) => {
    if (!L) { L = Array.from({ length: pos.length / 3 }, (_, i) => i).filter((i) => keep(pos[i * 3], pos[i * 3 + 1], i)); D = new Float64Array(L.length); }
    const sum = {}; let d0 = 1e9, t = 0; for (let m = 0; m < L.length; m++) { const i = L[m] * 3, d = (pos[i] - x) ** 2 + (pos[i + 1] - y) ** 2 + (pos[i + 2] - z) ** 2; D[m] = d; if (d < d0) d0 = d; }
    for (let m = 0; m < L.length; m++) if (D[m] <= d0 + 5 * soft) { const i = L[m] * 4, q = exp((d0 - D[m]) / soft); t += q; for (let j = i; j < i + 4; j++) if (skW[j]) { const n = bones[skI[j]][0]; sum[n] = (sum[n] || 0) + (q * skW[j]) / 255; } }
    for (const n in sum) sum[n] /= t; return sum;
  };
}
export const blend = (a, b, k) => { const sum = {}; for (const [S, q] of [[a, 1 - k], [b, k]]) for (const n in S) sum[n] = (sum[n] || 0) + S[n] * q; return sum; }; // (de l'un à l'autre)
export function tailor(on) {
  // un point du devant, à x du milieu, du côté s
  const at = (s, x, y, off) => { const r = on(0, y).r; return on(s * atan2(x, sqrt(max(1, r * r - x * x))), y, off); };
  // tout ce qui est ajouté dans fn se pose à plat sur ce point du corps
  const stuck = (B, q, fn) => B.group({ at: q.p, rot: [-asin(max(-1, min(1, q.n[1]))) * RAD, atan2(q.n[0], q.n[2]) * RAD, 0] }, fn);
  const flat = (p) => [atan2(p[0], p[2]) * 20, p[1]]; // les fils d'une pièce rapportée continuent ceux du vêtement
  const line = (B, pts, r, col) => B.add(tube(pts, r, 5), { col, m: { glow: 0.3 } });
  const COIN = lathe([[0, -0.2], [0.92, -0.2], [1, 0.08], [0.97, 0.34], [0.84, 0.44], [0.7, 0.34], [0, 0.34]], 14);
  // Un bouton de rayon r. or : gravé d'une patte ; sinon deux trous.
  const button = (B, q, r, col, gold = false) => stuck(B, q, () => {
    B.add(COIN, { rot: [90, 0, 0], scale: [r, r, r], col, m: gold ? { gloss: 0.75, glow: 0.3 } : { gloss: 0.35, glow: 0.3 } }); const ink = { col: gold ? '#7C5718' : dark(col, 0.65), m: { glow: 0.3 } };
    if (gold) { B.add(ball(0.34 * r, 8, 0.4), { at: [0, -0.24 * r, 0.4 * r], rot: [90, 0, 0], ...ink }); for (const x of [-0.42, 0, 0.42]) B.add(ball(0.15 * r, 6), { at: [x * r, (0.34 - 0.5 * x * x) * r, 0.36 * r], ...ink }); }
    else for (const x of [-0.26, 0.26]) B.add(ball(0.13 * r, 6), { at: [x * r, 0, 0.32 * r], ...ink });
  });
  // Un nœud à deux coques, posé à plat là où l'on est (tail : la longueur de ses pans).
  const knot = (B, k, st, tail = 0) => {
    for (const s of [-1, 1]) B.add(plate(10, 9, (u, v) => { const h = 3 + 6.4 * sin(1.95 * u ** 0.85), t = (v - 0.5) * 2; return { p: [s * (1 + 14 * u * (1 - 0.14 * t * t * u)), t * h * (1 - 0.1 * sin(PI * u)) - 0.6 * u * u, 3.2 * sin(PI * min(1, u * 0.86 + 0.1)) * (1 - t * t * 0.7) - 1.2 * u * u + 0.8 * cos(t * 6.4) * (1 - u) ** 1.5], n: [0, 0, 1] }; }, 1.4), { scale: [k, k, k], paint: (q) => 1, ...st });
    if (tail) for (const s of [-1, 1]) B.add(ribbon(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return { p: [s * (1.4 + 6.4 * t) * k, (-1.5 - tail * t) * k, (0.6 + 1.1 * sin(t * 5 + s) + 5.4 * t * t) * k], n: unit([0, 0.35, 1]) }; }), (t) => (5 + 3.4 * t) * k, 0.9 * k), st);
    B.add(rbox(4.6 * k, 6.4 * k, 4.4 * k, 1.8 * k), { at: [0, 0, 1.4 * k], ...st, col: light(st.col, 0.12) });
  };
  // Un col : une bande autour du cou, de l'angle a0 à la nuque, qui retombe de h ; tip : la longueur de ses pointes, devant.
  const collar = (B, T, st, { a0 = 0.5, h = 6.6, tip = 0, y = 90, th = 1 } = {}) => { for (const s of [-1, 1]) B.add(plate(26, 7, (u, v) => { const a = a0 + (PI - a0) * u, k = exp(-((u / 0.16) ** 2)); return on(s * a * (1 - (tip ? 0.1 * v * k : 0)), y - 1.6 * cos(a) - (h + tip * k) * v, T + 0.7 + 1.5 * sin(PI * min(1, v * 1.1))); }, th), st); };
  return { at, stuck, flat, line, button, knot, collar };
}

// ---------- Une jupe ----------
const puffed = ({ bulge = 0, fold }) => bulge + (fold ? max(0, ...Array.from({ length: 60 }, (_, i) => fold((i * PI) / 30, 0.6))) : 0); // (de combien elle dépasse de ses panneaux)
// Une jupe : sa coupe (cutSkirt), puis ses couches : [[sa forme (skirtShape), son tissu, celui de sa doublure], …]
export function sewSkirt(kit, cut, layers) {
  const { o, W, w, on } = kit, B = builder(), sk = cutSkirt(on, { W, pad: o.legs && o.legs !== 'jupe' ? 1.9 : 0, shoe: o.feet ? 2.1 : 0, puff: puffed(layers[0][0]), ...cut });
  for (const [shape, st, lining] of layers) { const s = shape.cut ? { ...sk, ...shape.cut } : sk; B.add(skirtShape(s, on, shape), st); if (lining) B.add(skirtShape(s, on, { ...shape, inside: true }), { ...lining, m: { fuzz: 0.4, ...lining.m, glow: 0.3 } }); }
  w.piece(B, hangs); return (kit.skirt = sk);
}

// ---------- Sur un soulier ----------
// Ce qui est posé sur un soulier plie comme la peau dessous : le cou-de-pied suit la jambe, la semelle suit le pied.
export const onFoot = (x, y) => { const k = ss(2.5, 12.5, y), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; };
// Un point du soulier s, à la profondeur z, à l'angle q du dessus (+ vers x), décollé de off.
export const foot = (s, z, q, off) => { const k = sqrt(max(0.02, 1 - ((z - 4.8) / 12.6) ** 2)), x = 9.2 * k * sin(q), y = 6.6 * k * cos(q), n = unit([x / 84.6, y / 43.6, (z - 4.8) / 158.8]); return { p: [s * 14.2 + x + n[0] * off, 5.6 + y + n[1] * off, z + n[2] * off], n }; };
export const across = (s, z, reach, off, n = 13) => Array.from({ length: n }, (_, i) => foot(s, z, (i / (n - 1) - 0.5) * 2 * reach, off));
