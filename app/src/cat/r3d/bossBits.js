// Les collections Boss, suite (bossWear.js) : ce qui va avec les vestes et les robes. Les pantalons et la jupe plissée, les
// souliers, les cravates et les colliers, les sacs ; et l'outillage du tailleur (un bouton, un nœud, un col). Module pur.
import { HAIR } from '../catalog.js';
import { BUCKLE, builder, curve, dark, GOLD, light, onSpine, plate, ribbon, ring, ringTube } from './sew.js';
import { ball, lathe, rbox, ss, tube } from './geo.js';
import { cutSkirt, hangs, skirtAt, skirtShape } from './skirt.js';

const { abs, cos, sin, sqrt, max, min, exp, asin, atan2, PI } = Math, RAD = 180 / PI, BUST = 2, ARM = 3, LEG = 4, OUT = -60;
// À quelle hauteur se ferme ce qui s'ouvre en V : une cravate passe dessous.
export const SHUT = { veste: 53, costume: 53, croisee: 61, gilet: 65, velours: 57, tweed: 66, blazer: 60, queue: 62, capitaine: 63, miniboss: 58 };
export const isCoat = (top) => !!SHUT[top] && top !== 'gilet';
const SHOES = new Set(['boucles', 'babies', 'escarpins', 'brogues', 'bottines', 'bicolores', 'mules']), BAGS = new Set(['mallette', 'minaudiere', 'docteur', 'panier']);
// Ce qui est posé sur un soulier plie comme la peau dessous : le cou-de-pied suit la jambe, la semelle suit le pied.
export const onFoot = (x, y) => { const k = ss(2.5, 12.5, y), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; };
const unit = (a) => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// En volume, la lumière éclaircit les tissus sombres : on les fonce d'autant, pour garder un vrai bleu nuit, un vrai bordeaux.
const DEEP = ['topC', 'topC2', 'legsC', 'legsC2', 'feetC', 'feetC2', 'tie', 'cravat', 'cape', 'cape2', 'hatC', 'hatC2'];
export function deepen(o) { const r = { ...o }; for (const k of DEEP) if (o[k]) { const v = [1, 3, 5].map((i) => parseInt(o[k].slice(i, i + 2), 16)), l = (0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2]) / 255, t = 1 - 0.36 * ss(0.78, 0.14, l); r[k] = '#' + v.map((q) => Math.round(q * t).toString(16).padStart(2, '0')).join(''); } return r; }

// ---------- L'outillage ----------
// on : un point autour du buste (sew.js).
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

const puffed = ({ bulge = 0, fold }) => bulge + (fold ? max(0, ...Array.from({ length: 60 }, (_, i) => fold((i * PI) / 30, 0.6))) : 0); // (de combien elle dépasse de ses panneaux)
// Une jupe : sa coupe (cutSkirt), puis ses couches : [[sa forme (skirtShape), son tissu, celui de sa doublure], …]
export function sewSkirt(kit, cut, layers) {
  const { look, o, W, w, on } = kit, B = builder(), sk = cutSkirt(on, { W, fur: HAIR[look.hair].fur, pad: o.legs && o.legs !== 'jupe' ? 1.9 : 0, shoe: o.feet ? 2.1 : 0, puff: puffed(layers[0][0]), ...cut });
  for (const [shape, st, lining] of layers) { const s = shape.cut ? { ...sk, ...shape.cut } : sk; B.add(skirtShape(s, on, shape), st); if (lining) B.add(skirtShape(s, on, { ...shape, inside: true }), { ...lining, m: { fuzz: 0.4, ...lining.m, glow: 0.3 } }); }
  w.piece(B, hangs); return (kit.skirt = sk);
}
// kit : ce que prépare clothes (wear.js).
export function bossBits(kit) {
  const { W, w, on, mount, cloth, waist, wave, thick } = kit, o = deepen(kit.o), { at, stuck, flat, line, button, knot } = tailor(on), brass = { col: BUCKLE, m: { gloss: 0.72, glow: 0.3 } }, gold = { col: GOLD, m: { gloss: 0.75 } };

  // ---- Le bas ----
  function legs() {
    const c = o.legsC, c2 = o.legsC2;
    if (o.legs === 'knickers') { // bouffants, serrés sous le genou ; dessous, des chaussettes à losanges
      cloth((g, x, y) => (g === BUST || g === LEG ? min(waist - y, g === LEG || y < 34 ? y - 16.4 : 99) : OUT), (x, y, z) => 1.4 + (y < 19.6 ? 0.5 : 4.4 * ss(19.4, 22.4, y) * ss(40, 27, y) * (1 + 0.10 * sin(x * 1.1 + z * 0.9))) + wave(x, y, z) * 0.7 + (waist - y < 3.8 ? 0.4 : 0), { col: c, c2: light(c, 0.34), pat: 'chevrons', m: { fuzz: 0.7 } }, { more: [2.9, 3.4] });
      cloth((g, x, y) => (g === LEG ? min(17.5 - y, y - 6) : OUT), () => 1.15, { col: c2, c2: '#E9DFC6', pat: 'losanges', m: { fuzz: 0.8 } });
      const B = builder(); for (const s of [-1, 1]) B.group({ at: [s * (13.8 + 7.4 + W * 0.5 + 2), 17.9, 1.5], rot: [0, s * 78, 0] }, () => { B.add(rbox(3.4, 2.8, 0.9, 0.4), brass); B.add(rbox(1.7, 1.2, 1.2, 0.3), { col: dark(c, 0.4), m: { glow: 0.3 } }); });
      w.piece(B, (x) => [[x < 0 ? 'shinL' : 'shinR', 1]]); return true;
    }
    if (o.legs === 'jupe') { // vingt-quatre plis couchés, tenus par deux pattes de cuir
      const T = max(thick, 1.2), coat = isCoat(o.top), n = 24, plis = (a, v) => { const t = (((a * n) / (2 * PI)) % 1 + 1) % 1; return (0.35 + 1.15 * v) * (t < 0.82 ? t / 0.82 : (1 - t) / 0.18); }, st = { col: c, c2, pat: 'tartan2', m: { fuzz: 0.6 } };
      sewSkirt(kit, coat ? { y: 46.5, off: T - 1.5, len: 23.5, flare: 20, deep: 1.6 } : { y: 51.5, off: T + 0.7, len: 28, flare: 19, deep: 1.6 }, [[{ cols: 192, rows: 6, fold: plis }, st, { col: dark(c, 0.3) }]]);
      if (coat) return true;
      const B = builder(), hide = { col: '#5A3526', m: { fuzz: 0.2, gloss: 0.2 } }; B.add(ribbon(ring(56, (a) => on(a, 51.8, T + 1)), 4.4, 1.2, true), { ...st, uv: (p, s) => s }); w.piece(B, onSpine);
      const S = builder(), sk = kit.skirt; for (const v of [0.16, 0.44]) { S.add(ribbon(Array.from({ length: 6 }, (_, i) => skirtAt(sk, on, 0.5 + i * 0.06, v, 1.9)), 3, 0.8), hide); stuck(S, skirtAt(sk, on, 0.55, v, 2.5), () => { S.add(rbox(3.2, 4, 0.9, 0.4), brass); S.add(rbox(1.6, 2.2, 1.2, 0.3), { col: '#3A2118', m: { glow: 0.3 } }); }); } w.piece(S, hangs);
      return true;
    }
    if (!o.cut) return false;
    // un pantalon de ville : le pli marqué ; rayé et blanc, un revers en bas
    const cuff = o.cut === 'craie' || o.cut === 'pli', velvet = o.cut === 'pattes', low = (y, z) => y - 9.4 - (o.feet ? 3.4 * ss(3, 10, z) : 0); // il casse sur le soulier, sans le cacher
    cloth((g, x, y, z) => (g === BUST || g === LEG ? min(waist - y, g === LEG || y < 34 ? low(y, z) : 99) : g === ARM ? -2 : OUT), (x, y, z) => 1.5 + 0.8 * ss(20, 10, y) + 0.22 * sin(y * 1.25) * ss(24, 15, y) * ss(11, 15, y) + (cuff && low(y, z) < 4.4 ? 1 : 0) + wave(x, y, z) * 0.6 + (waist - y < 3.8 ? 0.4 : 0), { col: c, c2, pat: o.cut, m: { fuzz: velvet ? 1 : 0.4 } }, { more: cuff ? [4.4, 4.8] : [] });
    if (!o.top) { const B = builder(); button(B, on(0, waist - 2, 1.6), 1.3, dark(c, 0.35)); w.piece(B, onSpine); }
    return true;
  }

  // ---- Les souliers ----
  // Un point du soulier s, à la profondeur z, à l'angle q du dessus (+ vers x), décollé de off.
  const foot = (s, z, q, off) => { const k = sqrt(max(0.02, 1 - ((z - 4.8) / 12.6) ** 2)), x = 9.2 * k * sin(q), y = 6.6 * k * cos(q), n = unit([x / 84.6, y / 43.6, (z - 4.8) / 158.8]); return { p: [s * 14.2 + x + n[0] * off, 5.6 + y + n[1] * off, z + n[2] * off], n }; };
  const across = (s, z, reach, off, n = 13) => Array.from({ length: n }, (_, i) => foot(s, z, (i / (n - 1) - 0.5) * 2 * reach, off));
  function feet() {
    const f = o.feet, F = o.feetC, F2 = o.feetC2; if (!SHOES.has(f)) return false;
    const open = f === 'babies' || f === 'escarpins', tall = f === 'bottines' ? 21.5 : 12.6, two = f === 'bicolores', sole = 3.2, B = builder(), night = { col: '#1B191F', m: { gloss: 0.35 } }, wax = { boucles: 0.42, babies: 0.56, escarpins: 0.58, brogues: 0.36, bicolores: 0.34, bottines: 0.36, mules: 0 }[f];
    // ouvert sur le dessus : le bout, les côtés bas, le talon
    const toe = f === 'babies' ? 11 : 8.6, mid = (toe - 3.4) / 2, D = open ? (x, y, z) => min((sqrt(((z - mid) / (toe - mid)) ** 2 + (min(0, y - 12.5) / 6.6) ** 2) - 1) * 5.5, (z > mid ? 15 : 11.6) - y) : f === 'mules' ? (x, y, z) => max(min(z - 5, 15 - y), 4.6 - y) : (x, y) => tall - y;
    if (f === 'bottines') cloth((g, x, y, z) => (g === LEG ? min(tall - y, y - 10.6 + 0.34 * z) : OUT), (x, y) => 2.1 + 0.6 * ss(3, 0, tall - y), { col: F2, c2: dark(F2, 0.2), pat: 'lin', m: { fuzz: 0.4 } }); // la tige, en toile
    cloth((g, x, y, z) => (g === LEG ? D(x, y, z) : OUT), (x, y, z) => (y < sole ? 2.5 : f === 'mules' ? 2.2 : 1.9), { col: two ? F2 : F, c2: two ? F : dark(F, 0.6), pat: two ? 'bicolore' : f === 'brogues' ? 'brogue' : f === 'mules' ? 'chausson' : 'botte', m: { fuzz: f === 'mules' ? 1 : 0.1, gloss: wax } }, { more: open || f === 'mules' ? [] : [tall - sole - 0.35, tall - sole + 0.35], floor: 0.02 });
    for (const s of [-1, 1]) {
      if (f === 'boucles') { line(B, across(s, 15, 1.5, 2.05).map((q) => q.p), 0.32, dark(F, 0.55)); for (const z of [8.8, 12.2]) { B.add(ribbon(across(s, z, 1.66, 2.3), 2.6, 1), { col: light(F, 0.05), m: { fuzz: 0.1, gloss: 0.42 } }); const q = foot(s, z, s * 0.78, 3.4); stuck(B, q, () => { B.add(ringTube([[-1.9, -1.6, 0], [1.9, -1.6, 0], [1.9, 1.6, 0], [-1.9, 1.6, 0]].flatMap((p, i, L) => [p, [0, 1, 2].map((e) => (p[e] + L[(i + 1) % 4][e]) / 2)]), 0.5, 6), brass); B.add(tube([[-0.2, 0, 0.2], [2, 0, 0.3]], 0.34, 5), brass); }); } }
      if (f === 'babies') { B.add(ribbon(across(s, 8.3, 1.72, 2.2), 2.5, 1), { col: F, m: { fuzz: 0.1, gloss: 0.5 } }); button(B, foot(s, 8.3, s * 1.0, 3.2), 1.6, '#E9E4DA'); }
      if (f === 'escarpins') { const q = foot(s, 10.8, 0, 2.5); stuck(B, q, () => { for (const e of [-1, 1]) B.add(rbox(4.9, 3.5, 1.2, 0.5), { at: [e * 2.7, 0, 0.1], rot: [0, e * 10, e * 4], ...night }); B.add(rbox(1.9, 4, 1.7, 0.6), { at: [0, 0, 0.4], ...night }); }); }
      if (f === 'brogues' || two) { const lace = { col: two ? '#4A2C1A' : '#3A2116', m: { fuzz: 0.4, glow: 0.3 } }; for (const z of [8, 9.7, 11.3]) B.add(tube(across(s, z, 0.4, 2.2, 5).map((q) => q.p), 0.46, 5), lace); for (const e of [-1, 1]) B.add(tube([[0, 0, 0], [e * 2.4, 1.3, 0.3], [e * 4, -0.2, 0.6], [e * 2.2, -0.9, 0.9], [0, -0.1, 0.4]].map((p) => { const q = foot(s, 7.6, 0, 2.6).p; return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; }), 0.42, 5), lace); }
      if (f === 'bottines') for (let i = 0; i < 5; i++) { const y = 19.6 - i * 2.35, a = s * (0.86 - i * 0.03), R = 7.35 + W * 0.5 + 2.2 + 0.4 * ss(18, 21, y) + max(0, 12.6 - y) * 0.3; button(B, { p: [s * 13.8 + R * sin(a), y, 0.4 + R * cos(a)], n: unit([sin(a), 0.1, cos(a)]) }, 1.05, '#2B1A14'); }
      if (f === 'mules') { stuck(B, foot(s, 15.6, 0, 2.4), () => { const g = { col: GOLD, m: { fuzz: 0.2, gloss: 0.3, glow: 0.3 } }; B.add(ball(1.5, 10, 0.4), { at: [0, -0.8, 0], rot: [90, 0, 0], scale: [1.1, 0.95, 1], ...g }); for (const [x, y] of [[-1.7, 0.9], [-0.6, 1.8], [0.6, 1.8], [1.7, 0.9]]) B.add(ball(0.58, 8, 0.5), { at: [x, y, 0], rot: [90, 0, 0], ...g }); }); B.add(ribbon(across(s, 8.2, 1.5, 2.3), 1.5, 0.8), { col: GOLD, m: { fuzz: 0.4, gloss: 0.2 } }); }
    }
    w.piece(B, onFoot); return true;
  }
  // Sous des escarpins, une chaussette de soie noire (cousue après le pantalon, qui la cache presque toute).
  const socks = () => { if (o.feet === 'escarpins') cloth((g, x, y) => (g === LEG ? min(14.6 - y, y - 4) : OUT), () => 0.75, { col: '#1D1B22', pat: 'satin', m: { fuzz: 0.25 } }); };

  // ---- Le cou ----
  const shut = SHUT[o.top], T0 = shut ? 1.75 : thick + 0.5; // dans l'ouverture d'une veste, ou par-dessus le reste
  // La cravate et la lavallière servent aussi aux vestes et aux costumes (bossWear.js).
  function tie(B, st, pin = true) {
    const y1 = shut ? shut - 2.4 : 53; if (!shut) B.add(ribbon(ring(40, (a) => on(a, 86.8 - 2.6 * cos(a), T0 - 0.2)), 3.4, 1, true), st);
    B.add(ribbon(Array.from({ length: 13 }, (_, i) => on(0, 83.6 + (y1 - 83.6) * (i / 12), (shut ? T0 + (0.75 - T0) * ss(0.4, 0.95, i / 12) : T0) + 0.35 + 0.5 * sin((PI * i) / 12))), (t) => (!shut && t > 0.86 ? 9.4 * (1 - (t - 0.86) / 0.145) : 4.6 + (shut ? 4 : 5) * t ** 0.8), shut ? 0.9 : 1.3), { ...st, uv: (p) => [p[0], p[1]] });
    B.add(rbox(8.2, 6.6, 4.4, 1.9, [3, 3, 1]), { at: on(0, 85.4, T0 + 0.6).p, def: [(p) => { p[0] *= 1 + 0.055 * p[1]; }], ...st, uv: (p) => [p[0] * 0.8 + 3, p[1] - 1.4] });
    if (pin) { stuck(B, on(0, 73, T0 + 1.9), () => { B.add(rbox(8.4, 0.9, 0.8, 0.35), { ...gold, m: { gloss: 0.75, glow: 0.3 } }); B.add(ball(0.95, 10), { at: [4.2, 0, 0.2], ...gold }); }); }
  }
  function cravat(B, st, pin = 'perle') { // des plis de soie qui bouffent dans le col
    B.add(ribbon(ring(40, (a) => on(a, 87.2 - 2.4 * cos(a), T0 - 0.1)), 6, 1.5, true), { ...st, uv: (p, s) => [s[0], s[1]] });
    const y1 = shut ? max(shut + 3, 63) : 62, ink = dark(st.col, 0.42);
    const leaf = (x0, x1, y2, w1, up) => { const f = (k, v, off) => { const wide = 3.6 + (w1 - 3.6) * sin((PI / 2) * min(1, v * 1.5)) ** 0.9, y = 84.6 - (84.6 - y2) * v + (v > 0.7 ? 2.2 * ((v - 0.7) / 0.3) ** 2 * k * k : 0); return on((x0 + (x1 - x0) * v + k * wide) / max(12, on(0, y).r), y, T0 + 0.4 + up + 2.1 * sin(PI * min(1, v * 0.86 + 0.1)) * (1 - 0.7 * k * k) + 0.55 * cos(k * 8.4) * min(1, v * 3) + off); };
      B.add(plate(16, 14, (u, v) => f((u - 0.5) * 2, v, 0), 1), { ...st, uv: (p) => [p[0] * 1.05 + x1 * 3, p[1]] }); for (const [k, e] of [[-0.38, 0.8], [0.06, 0.92], [0.4, 0.72]]) line(B, Array.from({ length: 9 }, (_, i) => f(k, 0.04 + (e - 0.04) * (i / 8), 0.5).p), (t) => 0.26 * (1 - t) + 0.05, ink); };
    const k0 = shut ? 0.8 : 1; leaf(1.2, shut ? 2 : 4, y1 - 0.6, 5.6 * k0, 0); leaf(-1, -1.6 * k0, y1 + 1.6, 6.8 * k0, 1.3);
    B.add(rbox(9, 5.2, 5.4, 2.2, [3, 2, 1]), { at: on(0, 84.8, T0 + 1.2).p, rot: [0, 0, -6], ...st, uv: (p) => [p[0], p[1]] });
    if (pin) stuck(B, on(-0.06, 77, T0 + 4.4), () => { if (pin === 'perle') { B.add(ball(1.5, 12), { at: [0, 0, 0.3], col: '#F4EEE2', m: { gloss: 0.5 } }); B.add(ringTube(ring(12, (a) => [1.7 * sin(a), 1.7 * cos(a), 0]), 0.36, 5), { ...gold, m: { gloss: 0.75, glow: 0.3 } }); } else button(B, { p: [0, 0, 0], n: [0, 0, 1] }, 2.1, GOLD, true); });
  }
  const STRAND = (B, rows, r, st, last = 1.35) => rows.forEach(([y, dip, off], j) => { const len = 2 * PI * 15, n = Math.round(len / (r * 1.86)); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, k = max(0, cos(a)), big = r * (1 + (last - 1) * k ** 6 * (j === rows.length - 1 ? 1 : 0.35)); B.add(ball(big, 10), { at: on(a, y - dip * k ** 1.3 + 2.4 * max(0, -cos(a)), off).p, ...st }); } });
  function neck() {
    const B = builder(), T = thick + (o.top ? 0.5 : 0);
    if (o.tie) tie(B, { col: o.tie, c2: o.tie2, pat: 'club2', m: { fuzz: 0.25, gloss: 0.24 } });
    else if (o.cravat) cravat(B, { col: o.cravat, c2: o.cravat2, pat: 'cachemire2', m: { fuzz: 0.25, gloss: 0.2 } });
    else if (o.silk) { // autour du cou, puis deux longs pans tout droits, avec leurs franges (plus courts sur un gros ventre, qui les pousserait dans ses souliers)
      const st = { col: o.silk, c2: dark(o.silk, 0.14), pat: 'satin2', m: { fuzz: 0.3 } }, E = builder();
      for (const s of [-1, 1]) {
        B.add(ribbon(Array.from({ length: 20 }, (_, i) => { const a = PI - (PI - 0.56) * (i / 19); return on(s * a, 87.4 - 2.2 * cos(a) - 2.4 * ss(0.8, 0.5, a), T + 1.1); }), (t) => 7.6 + 0.8 * sin(t * 9), 1.9), { ...st, uv: (p, q) => [q[1] * 3, q[0]] });
        const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return on(s * (0.58 - 0.06 * t), 83.6 - (37 - 4 * W) * t, T + 1.5 + 0.9 * sin(t * 7 + s) * t + 1.6 * t); }), z = pts[14].p;
        E.add(ribbon(pts, (t) => 8.2 + 1.2 * t, 1.5), { ...st, uv: (p, q) => [q[1] * 3, q[0]] }); for (const y of [0.86, 0.92]) E.add(ribbon([-1, -0.5, 0, 0.5, 1].map((k) => { const q = pts[Math.round(y * 14)]; return { p: [q.p[0] + k * 4.5, q.p[1], q.p[2] + 0.9], n: q.n }; }), 0.7, 0.7), { col: dark(o.silk, 0.2), m: { glow: 0.3 } });
        for (let i = -3; i <= 3; i++) E.add(tube([[0, 0.4, 0], [i * 0.1, -2.2, 0.25], [i * 0.22, -4.8, 0]], 0.55, 5), { at: [z[0] + i * 1.35, z[1], z[2] + 0.6], col: o.silk, m: { fuzz: 0.7, glow: 0.3 } });
      }
      w.piece(E, (x, y) => { const q = ss(80, 62, y); return [['x0', 0.12 + 0.88 * q], ['chest', 0.88 * (1 - q)]]; }); mount.x0 = { at: [0, 82, 11], to: 'chest', k: 60, c: 6, gain: 0.8, stow: 'lie' };
    } else if (o.pearls) { const st = { col: o.pearls, m: { gloss: 0.42, glow: 0.3 } }; STRAND(B, o.long ? [[85.6, 5.4, T + 1.2]] : [[86.4, 3.6, T + 1.1], [84.6, 7.4, T + 1.3], [82.8, 11.6, T + 1.5]], 1.42, st); if (o.long) for (const [X, low, n] of [[9.4, 61, 25], [10.8, 51, 33]]) for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, y = 84 - (84 - low) * (1 - abs(t) ** 2.4), x = X * Math.sign(t) * abs(t) ** 0.72; B.add(ball(1.3, 10), { at: at(1, x, y, T + 1.5).p, ...st }); } stuck(B, on(PI, 86.6, T + 1.6), () => B.add(rbox(4.4, 6.4, 1.8, 0.8), gold)); }
    else if (o.gems) { // une rivière de pierres claires, plus grosses vers le milieu, une goutte au centre
      const ice = { col: o.gems, m: { gloss: 0.9 } }, set2 = { col: '#C9CED8', m: { gloss: 0.8, glow: 0.3 } }, n = 27; for (let i = 0; i < n; i++) { const a = ((i / n) * 2 - 1 + 1 / n) * PI, k = max(0, cos(a)), r = 1.15 + 1.25 * k ** 3, q = on(a, 86 - 7 * k ** 1.2 + 2.2 * max(0, -cos(a)), T + 1.1); stuck(B, q, () => { B.add(lathe([[0, -0.5], [1, -0.4], [1.06, 0], [0.62, 0.62], [0, 0.66]], 6), { rot: [90, 0, 0], scale: [r, r, r], ...ice }); B.add(ringTube(ring(10, (e) => [1.06 * r * sin(e), 1.06 * r * cos(e), -0.1]), 0.26, 5), set2); }); }
      for (const [a, y, r] of [[0, 72, 2.9], [0.3, 75, 1.9], [-0.3, 75, 1.9]]) stuck(B, on(a, y, T + 1.3), () => { B.add(lathe([[0, -1.25], [0.62, -0.8], [0.98, 0], [0.7, 0.7], [0.12, 1.35], [0, 1.4]], 6), { scale: [r, r, r * 0.62], ...ice }); B.add(ball(0.5, 7), { at: [0, r * 1.5, 0.1], ...set2 }); });
    } else return false;
    w.piece(B, onSpine); return true;
  }

  // ---- Les sacs : une fine bandoulière, de l'épaule gauche à la hanche droite ----
  function bag() {
    const k = o.bag, C = o.bagC; if (!BAGS.has(k)) return false;
    const B = builder(), E = builder(), T = max(thick, o.legs ? 2.2 : 0) + 0.5, sk = kit.skirt, chain = k === 'minaudiere', dk = dark(C, 0.3), hide = { col: C, m: { fuzz: 0.12, gloss: 0.34 } }, strap = ring(chain ? 84 : 52, (a) => on(a, 68.5 - 18.5 * sin(a), T + (sk && sin(a) > 0.6 ? 1.4 : 0)));
    if (chain) B.add(ringTube(strap.map((q) => q.p), (t) => 0.55 + 0.42 * abs(sin(t * 84 * PI * 0.5)), 6), { ...gold, m: { gloss: 0.75, glow: 0.3 } }); else B.add(ribbon(strap, 2.2, 1, true), { col: k === 'panier' ? '#8A5A33' : dk, m: { fuzz: 0.2, gloss: 0.2 } }); w.piece(B, onSpine, 'bag');
    const an = 0.6, q = on(an, 51, T + 4.6 + (sk ? 2.2 + 8 * sin(sk.flare) : 0)).p, corner = (x, y, z, r) => E.add(rbox(4.2, 4.2, r, 1), { at: [x, y, z], ...brass });
    E.group({ at: q, rot: [sk ? -9 : 0, an * RAD * 0.9, 0] }, () => {
      if (k === 'mallette') { // rigide : deux coques, des coins et deux serrures de laiton
        E.add(rbox(29, 20, 7.4, 1.8, [3, 3, 1], 3), { at: [0, -3, 0], ...hide }); line(E, [[-14.6, -3, 0], [-14.6, 6.9, 0], [14.6, 6.9, 0], [14.6, -13, 0], [-14.6, -13, 0], [-14.6, -3, 0]], 0.42, dark(C, 0.6)); for (const x of [-1, 1]) for (const y of [-1, 1]) corner(x * 12.9, -3 + y * 8.4, 0, 8.1);
        E.add(tube(curve([[-5, 6.6, 0], [-4.8, 10.4, 0], [4.8, 10.4, 0], [5, 6.6, 0]], 12), 1.25, 8), { col: dark(C, 0.15), m: { gloss: 0.3 } }); for (const x of [-8.4, 8.4]) { E.add(rbox(4.6, 3, 1.4, 0.5), { at: [x, 4.4, 3.9], ...brass }); E.add(ball(0.6, 6), { at: [x, 4, 4.7], col: '#5C421C', m: { glow: 0.3 } }); } E.add(rbox(6.4, 2, 0.6, 0.25), { at: [0, -1, 3.9], ...gold, m: { gloss: 0.7, glow: 0.3 } });
      } else if (chain) { // une petite boîte d'or, rayée comme un coquillage
        E.add(rbox(17, 11, 6, 2.7, [4, 3, 1], 3), { at: [0, -2, 0], ...gold }); for (let i = -3; i <= 3; i++) E.add(tube([[i * 0.7, 2.4, 3.2], [i * 1.6, -1.5, 3.35], [i * 2.3, -6.4, 2.6]], 0.34, 5), { col: '#B88A34', m: { gloss: 0.7, glow: 0.3 } }); E.add(rbox(17.6, 1, 6.6, 0.4), { at: [0, 2.8, 0], col: '#B88A34', m: { gloss: 0.72, glow: 0.3 } }); for (const x of [-1.1, 1.1]) E.add(ball(1.35, 10), { at: [x, 4.4, 0], col: x > 0 ? '#8A1233' : '#F4EEE2', m: { gloss: 0.6 } });
      } else if (k === 'docteur') { // large en bas, pincé sous son fermoir
        const fat = (p) => { const t = ss(8, -10, p[1]); p[2] *= 0.42 + 0.72 * t; p[0] *= 0.94 + 0.08 * t; }; E.add(rbox(28, 19, 13, 3.6, [4, 6, 3], 3), { at: [0, -4, 0], ...hide, def: [fat] }); E.add(rbox(28.6, 2, 6, 0.9), { at: [0, 6, 0], ...brass }); E.add(rbox(5, 3.6, 2.4, 0.9), { at: [0, 4.6, 3.2], ...gold }); line(E, [[-14, -10, 2], [-13.2, -12, 6], [13.2, -12, 6], [14, -10, 2]], 0.4, dark(C, 0.5)); for (const s of [-1, 1]) E.add(rbox(3.2, 13, 1, 0.45), { at: [s * 8.6, -2.6, 5.4], rot: [-14, 0, 0], col: dark(C, 0.2), m: { fuzz: 0.12, gloss: 0.3 } });
        E.add(tube(curve([[-6.4, 6.6, 0], [-5.6, 12, 0], [0, 13.6, 0], [5.6, 12, 0], [6.4, 6.6, 0]], 14), 1.15, 8), { col: dark(C, 0.22), m: { gloss: 0.3 } });
      } else { // le panier : de l'osier, un torchon à carreaux, un citron, du pain
        const wick = { col: C, pat: 'osier', m: { fuzz: 0.4 } }, prof = [[0, -13], [9, -13], [10.4, -11.4], [12.4, -3], [13.4, 3.4]]; E.add(lathe(prof, 26), { scale: [1, 1, 0.66], ...wick, uv: (p) => [atan2(p[0], p[2]) * 12, p[1]] }); E.add(ringTube(ring(26, (a) => [13.4 * sin(a), 3.4, 8.8 * cos(a)]), 1.3, 7), { col: dark(C, 0.12), m: { fuzz: 0.4 } }); E.add(tube(curve([[-13, 3, 0], [-9.4, 13, 0], [0, 16.6, 0], [9.4, 13, 0], [13, 3, 0]], 16), 1.1, 7), { col: dark(C, 0.12), m: { fuzz: 0.4 } });
        E.add(plate(18, 8, (u, v) => { const a = (u - 0.5) * 2.7, x = 13.6 * sin(a), z = 9.2 * cos(a); return { p: [x * (1 + 0.05 * v), 5 - 7.6 * v * (0.62 + 0.38 * cos(a * 5)) + 1.2 * (1 - v), z + 1 + 0.6 * sin(v * 3 + a * 6)], n: unit([sin(a), 0.2, cos(a)]) }; }, 0.8), { col: '#FBF6EA', c2: o.bagC2, pat: 'vichy', uv: (p) => [p[0] + 50, p[1] * 1.1 + 50], m: { fuzz: 0.5 } });
        E.add(ball(4, 14, 0.86), { at: [5, 6, 2.4], rot: [0, 0, 60], col: '#EFC93C', m: { fuzz: 0.2, gloss: 0.14 } }); E.add(ball(1, 8), { at: [8.4, 7.6, 2.4], col: '#D9AE2A', m: { glow: 0.3 } }); E.add(tube([[-9.4, 2, -1], [-4.4, 9.4, 0], [1.4, 17.4, 1]], (t) => 3 * sqrt(max(0.02, 1 - (2 * t - 1) ** 4)), 10), { col: '#D29A52', m: { fuzz: 0.4 } }); for (let i = 0; i < 3; i++) E.add(tube([[-2.4 + i * 2.2, 9 + i * 3, 2.8], [-0.6 + i * 2.2, 10.6 + i * 3, 3.2]], 0.5, 5), { col: '#F1D7A0', m: { glow: 0.3 } });
      }
    });
    w.piece(E, 'x1'); mount.x1 = { at: [q[0], 62, q[2] - 3], to: 'hips', k: 60, c: 6, gain: 0.7, stow: 'lie', desk: true }; // (desk : il le pose pour travailler à sa table)
    return true;
  }
  return { legs, feet, socks, neck, bag, tie, cravat };
}
