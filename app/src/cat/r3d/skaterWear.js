// La collection Skater, en volume (home.js, collections.js) : tout est ample, et l'ampleur vient de la coupe. Comme les autres
// vêtements (wear.js) : ce qui touche le corps est découpé dans sa peau, le reste est cousu sur ses os. Module pur.
import { ball, grid, rbox, slab, ss, tube } from './geo.js';
import { builder, curve, dark, light, onSpine, plate, ribbon, ring, ringTube, STEEL } from './sew.js';
import { skaterBits } from './skaterBits.js';
import { across, blend, deepen, nearSkin, tailor, unit } from './tailor.js';

const { abs, atan2, cos, sin, hypot, round, sign, max, min, PI } = Math, HEAD = 0, BUST = 2, ARM = 3, LEG = 4, OUT = -60;
// Leur épaisseur : ce qui se porte par-dessus (un sac, un collier) s'en écarte d'autant.
export const SKATER_THICK = { xxl: 2, mini: 1.4, bowling: 1.7, capuche: 2.5 };
// Les pantalons si larges qu'ils tombent sur la chaussure : ils se cousent avant elle (wear.js).
export const LOOSE = new Set(['baggy', 'travail', 'bermuda']);
// La tige d'une botte sous un pantalon large : on n'en voit que le pied, elle s'arrête avant les plis (elle les traverserait).
export const shaftOf = (cut, tall) => (LOOSE.has(cut) && cut !== 'bermuda' ? Math.min(tall, 16.5) : tall);
// Les hauts qui laissent voir la ceinture du bas : tout autour (2, un haut court), ou seulement devant (1, une chemise ouverte).
export const SHOWN = { mini: 2, bowling: 1 };

// kit : ce que prépare clothes (wear.js). Chaque fonction rend vrai si elle a su coudre la pièce.
export function skaterWear(kit) {
  const { W, G, w, on, hem, waist, wave, thick: T } = kit, o = deepen(kit.o), { topC: c, topC2: c2 } = o, cloth = (fn, T, s, more) => kit.cloth(fn, T, s, { neat: true, ...more }); // (neat : amples ou non, ses hauts et ses bas ne se percent pas)

  // ---------- Les hauts ----------
  // L'encolure d'un t-shirt, coupée en rond autour du cou : le dessus de l'épaule est presque plat, une coupe à hauteur fixe y hésiterait.
  // neckline : sa hauteur, tout autour ; low : de combien elle descend devant.
  const neckline = (a, low = 6.4) => 89 + 0.5 * W - (low + 0.5 * W) * max(0, cos(a)) ** 1.3, NECK = 13.9 + 0.75 * W;
  const neck = (x, y, z, low) => max(neckline(atan2(x, z), low) - y, (hypot(x, z) - NECK) * 0.8 - 4 * max(0, z / hypot(x, z)) ** 2);
  // Sur les côtés, sa joue touche l'épaule : là, le tissu s'amincit vers son bord (d) pour ne pas se froisser dans le pli.
  // Pareil sous la manche d'un chat rond, où le bras (arm : sa part) est posé contre le ventre ; et ses flancs remplissent déjà le vêtement (fill).
  const tuck = (x, y, d, arm = 0) => 1 - 0.9 * ss(76, 83, y) * ss(5, 0, d) - 0.85 * ss(18, 23, ((abs(x) - 20) * 22 + (83 - y) * 36) / 42) * ss(0.02, 0.16, arm);
  // Sous un col, le milieu de la nuque est à moitié tête : elle s'habille aussi. Les côtés, non : quand il tourne la tête, le tissu suivrait la joue.
  const nape = (x, y, z) => min(86.5 - y, -5 - z, 12.5 + 0.8 * W - abs(x));
  const fill = (x, y) => 1 - 0.2 * min(3, W) * ss(12, 24, abs(x)) * ss(76, 68, y) * ss(38, 46, y);
  const collar = (off, wide, st, low) => { const B = builder(); B.add(ribbon(ring(44, (a) => on(a, neckline(a, low) - 0.5, off)), wide, 1.1, true), st); w.piece(B, onSpine); };
  const TOPS = {
    xxl() { // il tombe droit, du ventre aux cuisses ; dessous, un t-shirt rayé à manches longues
      const tucked = kit.o.legs === 'jupe', low = tucked ? hem : 32 - W, room = (x, z) => max(0, 0.95 - hypot(x / (26 + W), z / (20 + W))); // (room : la place entre son ventre et le tissu)
      const seat = (x, y, z) => (z < 0 ? 1 - 0.6 * ss(16, 8, hypot(x, y - 42 - 2 * W)) : 1); // (autour de la queue, il s'amincit : le tissu tourne court, il se froisserait)
      const D = (g, x, y, z, a) => (g === ARM ? min(20.5 - a, 60) : g < BUST || g > LEG ? OUT : min(neck(x, y, z), y - low - (tucked ? 0 : 13 * room(x, z))));
      cloth(D, (x, y, z, d, arm) => tuck(x, y, d, arm) * (arm > 0.5 ? 1.7 + 3.1 * ss(18, 3, d) + 0.25 * sin(d * 1.1) * ss(12, 4, d) : max(((T + wave(x, y, z) + 1.3 * ss(82, 62, y) * min(1, abs(z) / 12)) * fill(x, y) + (tucked ? 0 : 19 * room(x, z) * ss(62, 42, y) + 0.7 * ss(46, 34, y) * sin(atan2(x, z) * 7 + 0.6))) * seat(x, y, z), BELOW[o.cut] && !tucked ? BELOW[o.cut](x, y, z) + 1.1 : 0)) + 0.35 * ss(3, 0, d), { col: c, c2, pat: 'grimace', m: { fuzz: 0.5 } });
      cloth((g, x, y, z, a) => (g === ARM ? min(32.4 - a, a - 12) : OUT), (x, y, z, d, arm) => (1.1 + (d < 2.6 ? 0.55 : 0) + 0.2 * sin(d * 1.3) * ss(14, 5, d)) * ss(0.74, 0.92, arm), { col: c2, c2: c, pat: 'bandes', m: { fuzz: 0.45 } }, { more: [2.6, 3] }); // (dans le pli du bras, elle rentre sous le t-shirt : on ne voit pas où elle s'arrête)
      collar(T - 0.5, 3.2, { col: dark(c, 0.16), m: { fuzz: 0.5 } }); return true;
    },
    mini() { // court et près du corps, des bords côtelés
      const low = 53.6 + 0.5 * W; cloth((g, x, y, z, a) => (g === ARM ? min(13.4 - a, 60) : g === HEAD ? min(nape(x, y, z), neck(x, y, z, 5)) : g < BUST || g > LEG ? OUT : min(neck(x, y, z, 5), y - low)), (x, y, z, d, arm) => tuck(x, y, d, arm) * (T + wave(x, y, z) * 0.5 + (arm > 0.5 ? 0.9 * ss(8, 1, d) : 0) - (d < 2.3 && y < 76 ? 0.3 : 0)), { col: c, c2, pat: 'etoile', m: { fuzz: 0.45 } }, { more: [2.2, 2.5] });
      collar(T - 0.3, 3.1, { col: c2, m: { fuzz: 0.5 } }, 5.6); return true;
    },
    bowling() { // une chemise à manches courtes, ouverte sur un débardeur ; son col se couche sur les épaules, un liseré suit chaque bord
      const gap = (y) => 4.4 + 3.4 * ss(62, 88, y) + 1.4 * ss(60, 40, y), B = builder(), { at, line, button } = tailor(on), st = { col: light(c, 0.05), m: { fuzz: 0.35 } }, low = o.legs === 'jupe' ? 45 : o.legs ? waist - 1 : hem + 1.4;
      const full = (y, k = 1) => (o.legs ? 0.9 * ss(52, 44, y) * k : 0); // (plus ample sur un bas)
      const shirt = (x, y, z) => min(neck(x, y, z, 3), y - hem, z > 0 ? (abs(x) - gap(y)) * 0.95 : 99);
      cloth((g, x, y, z, a) => (g === ARM ? min(19 - a, 60) : g === HEAD ? min(nape(x, y, z), shirt(x, y, z)) : g < BUST || g > LEG ? OUT : shirt(x, y, z)), (x, y, z, d, arm) => tuck(x, y, d, arm) * (T + wave(x, y, z) + full(y, 1 - arm) + 0.4 * ss(6, 0, d) + (arm > 0.5 ? 1.5 * ss(9, 1, d) : 0.7 * ss(50, 38, y))), { col: c, c2, pat: 'bowling', m: { fuzz: 0.35 }, shift: 2 * W }); // (sur un chat rond, sa queue commence plus haut : le dessin remonte)
      cloth((g, x, y, z) => (g !== BUST || z < 0 ? OUT : min(neck(x, y, z, 11), (gap(y) + 4 - abs(x)) * 0.95, y - low)), () => 0.95, { col: c2, c2: dark(c2, 0.3), pat: 'debardeur', m: { fuzz: 0.5 } }, { more: [1.9, 2.2] });
      for (const s of [-1, 1]) {
        const col = (u, v) => { const a = 0.52 + (PI - 0.52) * u, tip = Math.exp(-((u / 0.18) ** 2)); return on(s * (a + 0.2 * v * tip), 90 - 1.8 * cos(a) - (6.2 + 1.4 * tip) * v, T + 0.7 + 1.5 * sin(PI * min(1, v * 1.1))); };
        const flap = (u, v) => { const y0 = 83.6 - 1.4 * u, y = y0 + (66 - y0) * v; return at(s, gap(y) - 0.5 + 8.8 * u * max(0, 1 - v) ** 0.8 * (1 + 0.2 * sin(PI * v)), y, T + 0.5 + 1.3 * sin(PI * (0.1 + 0.82 * u)) * (1 - 0.7 * v)); };
        B.add(plate(7, 12, flap, 1), st); B.add(plate(24, 6, col, 1), st); const pipe = (n, fn) => line(B, Array.from({ length: n + 1 }, (_, i) => { const q = fn(i / n); return [0, 1, 2].map((k) => q.p[k] + q.n[k] * 0.35); }), 0.5, c2);
        pipe(14, (t) => (t < 0.3 ? flap(0.3 + 0.7 * (t / 0.3), 0) : flap(1, (t - 0.3) / 0.7))); pipe(24, (t) => col(0.05 + 0.95 * t, 1));
      }
      for (const y of [61, 53, 45]) if (y > hem + 2) button(B, at(-1, gap(y) + 2.6, y, T + 0.5 + full(y)), 1.25, c2); w.piece(B, onSpine); return true;
    },
    capuche() { // un gros molleton : il bouffe au-dessus de ses côtes ; deux poches, une fermeture à glissière
      const low = o.legs === 'jupe' ? hem : 36.5 - W, rib = 4.8, pocket = (x, y, z) => (z > 0 ? 0.6 * ss(16, 14.6, abs(x)) * ss(1.2, 2.6, abs(x)) * ss(59.4, 58, y + max(0, abs(x) - 8.5) * 1.25) * ss(low + 5.4, low + 6.6, y) : 0), under = o.legs === 'jupe' ? null : BELOW[o.cut];
      cloth((g, x, y, z, a) => (g === ARM ? min(32.8 - a, 60) : g < BUST || g > LEG ? OUT : min(neck(x, y, z, 5.6), y - low)), (x, y, z, d, arm) => max(tuck(x, y, d, arm) * (T + wave(x, y, z) * 1.3 + (d < rib ? -0.7 : 1.5 * ss(rib, rib + 2.6, d) * ss(17, 10, d) * fill(x, y)) + (arm < 0.5 ? pocket(x, y, z) : 0)), under && arm < 0.5 ? under(x, y, z) + 0.9 : 0), { col: c, c2, pat: 'molleton', m: { fuzz: 0.8 } }, { more: [rib - 0.3, rib + 0.3] });
      hood({ col: c, m: { fuzz: 0.8 } }, { col: dark(c2, 0.06), m: { fuzz: 0.7 } }); return true;
    },
  };
  // La capuche du sweat, baissée : un rouleau autour du cou, puis une poche molle dans le haut du dos, où l'on voit un peu dedans. Un sac dans le dos (up) la remonte.
  function hood(st, lining) {
    // sa coupe, du cou au dos : [hauteur, écart]. small : devant ; big : au milieu du dos ; RIM : où l'on passe de la doublure au dehors
    const up = o.bag === 'dos' || o.bag === 'planche', small = [[87, 0.7], [85.4, 1.1], [84.4, 1.7], [84.8, 2.5], [86, 3.1], [86.6, 3.9], [86, 4.8], [84, 5.1], [81.8, 4.7], [80, 3.3], [79.2, 1.4], [79.8, 0]];
    const big = up ? [[88.4, 0.7], [86.8, 1.4], [85.8, 2.6], [86.6, 4], [88.4, 4.8], [89.6, 6], [89.2, 7.4], [87.4, 8], [85.2, 7.2], [83.4, 5], [82.8, 2.2], [83.4, 0]] : [[88, 0.7], [82.6, 1.8], [79, 3.8], [80.4, 6], [84.6, 7.4], [86.4, 9], [84.8, 10.8], [79, 11.6], [71, 10.6], [64.6, 7], [61.8, 2], [62.6, 0]];
    const B = builder(), RIM = 5, N = small.length - 1, A = 0.17, cut = (a, t) => { const k = ss(1.3, 2.7, abs(a)), e = (0.55 + 0.45 * ss(0.1, 0.9, abs(a))) * Math.sqrt(ss(A - 0.01, A + 0.4, abs(a))), i = min(N - 1, Math.floor(t)), f = t - i, P = (j) => { const p = small[max(0, min(N, j))], q = big[max(0, min(N, j))]; return [0, 1].map((c) => p[c] + (q[c] - p[c]) * k); }, [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)], q = [0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f * f + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f ** 3)); const m = k + (1 - k) * e, y = 87 + (q[0] - 87) * m - 5.4 * max(0, cos(a)) ** 1.3 - 0.4 * W, r = on(a, y).r + max(0, q[1]) * m + T - 0.8; return { p: [r * sin(a), y, r * cos(a)] }; }; // (à plat autour du cou : elle reste sous ses joues)
    const round = (u) => { const a = A + (2 * PI - 2 * A) * u; return a > PI ? a - 2 * PI : a; }; // (tout autour, sauf devant)
    B.add(grid(48, 9, (u, v) => cut(round(u), RIM * v).p, { flip: true }), lining); B.add(grid(48, 14, (u, v) => cut(round(u), RIM + (N - RIM) * v).p, { flip: true }), st);
    if (!up) B.add(tube(Array.from({ length: 12 }, (_, i) => { const q = cut(PI, RIM + 0.6 + (N - RIM - 1.4) * (i / 11)); return [q.p[0], q.p[1], q.p[2] - 0.1]; }), 0.45, 6), { col: dark(c, 0.16), m: { fuzz: 0.6, glow: 0.3 } });
    const steel = { col: STEEL, m: { gloss: 0.7, glow: 0.3 } }, string = { col: c2, m: { fuzz: 0.5, glow: 0.3 } }, L = builder(), p = (s, a, y, off) => on(s * a, y, T + off).p; for (const s of [-1, 1]) {
      L.add(tube(curve([p(s, 0.3, 80.6, 1.2), p(s, 0.31, 79, 2.6), p(s, 0.27 + 0.02 * s, 73.4, 2.1), p(s, 0.3, 66.4 + 1.2 * s, 2.2)], 16), 0.72, 7), string); L.add(ball(1.25, 10), { at: p(s, 0.3, 67.4 + 1.2 * s, 2.2), ...string }); L.add(tube([p(s, 0.3, 67 + 1.2 * s, 2.2), p(s, 0.31, 64.2 + 1.2 * s, 2)], (t) => 0.72 + 0.5 * t, 7), string);
      B.group({ at: p(s, 0.3, 80.8, 1.35), rot: [-20, s * 17, 0] }, () => B.add(ringTube(ring(12, (t) => [1.15 * cos(t), 1.15 * sin(t), 0]), 0.42, 6), steel));
    }
    const q = on(0, 78.4, T + 0.9), bone = (P, r) => B.add(tube(P, r, 6), steel); tailor(on).stuck(B, q, () => { bone([[0, 0, 0.3], [0, -7, 0.3]], 0.42); for (const [y, l] of [[-1.9, 1.7], [-3.5, 1.45], [-5, 1.1]]) bone([[-l, y - 0.6, 0.3], [0, y, 0.3], [l, y - 0.6, 0.3]], 0.36); B.add(rbox(2.6, 2, 1.1, 0.5), { at: [0, 0.2, 0.2], ...steel }); bone([[-1.5, -8.6, 0.3], [0, -7, 0.3], [1.5, -8.6, 0.3]], 0.42); });
    w.piece(B, onSpine); if (kit.neck) { w.piece(L, onSpine); return; } // (sous une écharpe, ses cordons ne se balancent pas)
    w.piece(L, (x, y) => { const k = ss(80, 74, y); return [['x0', 0.15 + 0.85 * k], ['chest', 0.85 * (1 - k)]]; }); kit.mount.x0 = { at: [0, 80.6, on(0, 80.6).r + T], to: 'chest', k: 52, c: 5, gain: 0.8, stow: 'lie' };
  }
  const top = () => !!TOPS[o.top] && TOPS[o.top]();

  // ---------- Les bas larges ----------
  // Un tuyau par jambe, autour d'un axe (a : 0 devant, PI / 2 dehors). Jusqu'au tibia, il est découpé dans sa peau et s'en écarte jusqu'à girth ;
  // plus bas, il retombe en plis (stack) : par terre derrière ; devant, sur ce qu'il a au pied (REST : de combien l'ourlet y monte, entre
  // quels angles, en cosinus, et de combien le premier pli s'écarte de la chaussure). Ses pieds s'écartent un peu (stance) : debout, les deux jambes ne se touchent pas.
  // CUT, sa coupe : slim, de combien la jambe est plus étroite que celle du baggy ; toe, de combien elle s'avance devant (sur une grosse languette) ;
  // entre les deux pieds, inn, de combien elle est moins resserrée, et soon, de combien l'ourlet y remonte plus tôt (la chaussure reste dedans) ; fold, la force des
  // plis qui s'empilent en bas (0 : aucun, la jambe est d'une pièce jusqu'à son ourlet, ouverte) ; low, l'ourlet derrière ; raw : un short, coupé net.
  const PUFFY = new Set(['skate', 'plateforme']), fat = PUFFY.has(o.feet), boot = o.feet === 'bottes' || o.feet === 'bottines', CUT = ({ baggy: { pat: 'delave', slim: 0, toe: 0, soon: fat ? 0.4 : 0, fold: 2.1, low: 2.1 }, travail: { pat: 'travail', slim: fat ? 0.8 : boot ? max(0.8, 1.7 - 0.35 * W) : o.feet ? 1.8 : 2.2, toe: fat ? 2 : 0.4, ...(o.feet && { inn: 0.5, soon: 0.4 }), fold: 0, low: 3.3 }, bermuda: { pat: 'noirci', slim: 0.5, toe: 0, fold: 0, low: fat ? 17.6 : 14.2, raw: true } })[o.cut] || { slim: 0, toe: 0 }, { inn = 0, soon = 0 } = CUT;
  const AXIS = 13.7, ZERO = 0.3, round2 = (x, z) => atan2(abs(x) - AXIS, z - ZERO), girth = (a) => 13.3 - CUT.slim + CUT.toe * max(0, cos(a)) ** 2 + 1.5 * max(0, sin(a)) ** 1.5 + 0.9 * max(0, -cos(a)) - (0.8 - inn) * max(0, -sin(a)) ** 2;
  const ripple = (a, y, s) => 0.4 * sin(y * 0.95 + a * 1.5 + s) * ss(30, 20, y);
  // l'épaisseur du haut des jambes, des hanches (ajustées) aux genoux (au large)
  const wide = (x, y, z) => { const a = round2(x, z), k = ss(39, 27, y), full = max(1.6, girth(a) - hypot(abs(x) - AXIS, z - ZERO) + ripple(a, y, sign(x))); return 1.5 + 1.1 * ss(41, 34, y) * (1 - k) + (full - 1.5) * k; };
  // Aux hanches, il s'écarte de la peau tout droit ; plus bas, autour de la jambe : l'entrejambe reste fermé.
  const around = (x, y, z, n) => { const k = ss(39, 32, y) * ss(1, 4, abs(x)), dx = x - sign(x) * AXIS, dz = z - ZERO, r = hypot(dx, dz) || 1; return unit([n[0] + (dx / r - n[0]) * k, n[1] * (1 - k), n[2] + (dz / r - n[2]) * k]); };
  const REST = { skate: [o.cut === 'travail' ? 16.6 : 14, 0, 0.88, 1.8] }, [rise, side, flat, lift] = o.feet ? REST[o.feet] || [11.4, 0.1, 0.8, 0.8] : [9.3, 0.45, 0.95, 0], low = (a) => (CUT.raw ? CUT.low : CUT.low + (rise + 2.1 - CUT.low) * ss(side - soon * max(0, -sin(a)), flat, cos(a))); // (low : la hauteur de l'ourlet)
  // Ce qui prolonge la toile (les plis, la doublure, les fils) plie comme elle : l'attache de sa peau, à cette hauteur (chains, catBody.js).
  const onLeg = (x, y) => { const n = x < 0 ? 'L' : 'R', k = ss(25.5, 14.5, y), f = ss(13, 2, y); return [['thigh' + n, 1 - k], ['shin' + n, k - f], ['foot' + n, f]]; };
  function loose() {
    const st = { col: o.legsC, c2: o.legsC2, pat: CUT.pat, m: { fuzz: 0.4 }, shift: CUT.raw ? waist - 40 : 0 }, lip = (x, z) => { const a = round2(x, z); if (!CUT.fold) return low(a); return 16.6 + 1.9 * cos(a) + lift * max(0, cos(a)) ** 1.5 + 0.5 * sin(3 * a + (x < 0 ? 0 : 2)); };
    cloth((g, x, y, z) => (g === BUST || g === LEG ? min(waist - y, g === LEG || y < 34 ? y - lip(x, z) : 99) : OUT), (x, y, z) => wide(x, y, z) + (waist - y < 3.8 ? 0.4 : 0) + wave(x, y, z) * 0.5, st, CUT.fold ? { hem: false, way: around } : { way: around, open: 30 });
    const B = builder(); if (CUT.fold) { for (const s of [-1, 1]) { B.add(stack(s, lip), { ...st, uv: (p, q) => q }); B.add(stack(s, lip, true), { ...st, col: dark(o.legsC, 0.4), uv: (p, q) => q, m: { ...st.m, glow: 0.3 } }); } w.piece(B, onLeg, null, true); }
    else { // (l'intérieur de la jambe)
      for (const s of [-1, 1]) B.add(grid(40, 4, (u, v) => { const a = u * 2 * PI, h = low(a), r = girth(a) + ripple(a, h, s) - 0.35 - 0.55 * min(1, v * 3); return [s * (AXIS + r * sin(a)), h + 0.2 + 7.8 * v, ZERO + r * cos(a)]; }, { closeU: true, flip: s > 0 }), { col: dark(o.legsC, 0.4), m: { ...st.m, glow: 0.3 } }); w.piece(B, onLeg);
    }
    if (CUT.raw) { // les fils de l'ourlet
      const F = builder(); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = (i + 0.7 * sin(i * 7.3 + s)) * 0.2417, l = 0.9 + 1.5 * abs(sin(i * 3.7 + s)), r = girth(a) + 0.3, d = 0.5 * sin(i * 2.9); F.add(tube([[0, 0.5, 0], [d * 0.4, -l * 0.5, 0.15], [d, -l, 0]], (t) => 0.2 - 0.1 * t, 4), { at: [s * (AXIS + r * sin(a)), CUT.low, ZERO + r * cos(a)], rot: [0, (s * a * 180) / PI, 0], col: o.legsC2, m: { fuzz: 0.4, glow: 0.3 } }); } w.piece(F, onLeg);
    }
    if (o.cut === 'travail') { // la boucle du marteau, sur le côté
      const L = builder(), at = (a, y, off) => { const r = girth(a) + off; return { p: [AXIS + r * sin(a), y, ZERO + r * cos(a)], n: [sin(a), 0, cos(a)] }; };
      L.add(ribbon([[1.62, 31.6, 0.3], [1.66, 29.4, 0.9], [1.8, 26.6, 1.9], [2.05, 25.4, 2.2], [2.3, 26.6, 1.9], [2.44, 29.4, 0.9], [2.48, 31.6, 0.3]].map((q) => at(...q)), 2.7, 0.9), { col: o.legsC, m: st.m }); for (const a of [1.62, 2.48]) L.add(ribbon([at(a - 0.05, 31, 1), at(a + 0.05, 31, 1)], 0.9, 0.5), { col: '#E4472F', m: { fuzz: 0.3, glow: 0.3 } }); w.piece(L, onLeg);
    }
    if (kit.bare) (o.cut === 'bermuda' ? studs : belt)(st, 2.2); kit.stance = (13.3 - CUT.slim * 0.6) * G.leg[1] + 0.5; return true;
  }
  // Le pantalon parachute : la taille haute, si on la voit (sauf sur un chat rond : sa patte est posée là, sa ceinture passe dessous), une jambe en ballon, froncée sur un élastique. À la cheville, la toile retombe un peu sur le bord de la chaussure.
  const HIGH = kit.bare > 1 ? max(waist, min(50 - W, 52.5 - 4.6 * W)) : waist, ANKLE = { skate: 14.4, plateforme: 14.6, baskets: 9.8, bottes: 23.2, bottines: 20.2 }[o.feet] || (o.feet ? 11 : 8.6), ankle = (z) => ANKLE + (o.feet ? 0 : 3.6 * ss(1, 9, z)); // (pieds nus, l'ourlet remonte devant, sur le cou-de-pied)
  const puff = (x, y, z) => { const a = round2(x, z), h = ankle(z), k = ss(40, 26, y) * ss(h + 0.6, h + 5.4, y), R = 12.9 + (1.1 - 2 * ss(25, 17, y)) * max(0, sin(a)) ** 1.5 + 0.7 * max(0, -cos(a)) - 0.9 * max(0, -sin(a)) ** 2; return 1.4 + max(0, R - 1.4 - hypot(abs(x) - AXIS, z - ZERO)) * k; };
  const BELOW = { baggy: wide, travail: wide, bermuda: wide, parachute: puff }; // (ce qu'un haut large doit recouvrir)
  function parachute() {
    const st = { col: o.legsC, c2: o.legsC2, pat: 'parachute', m: { fuzz: 0.15, gloss: 0.22 } }, crumple = (x, y, z) => { const a = round2(x, z), h = ankle(z); return (0.5 * sin(y * 0.62 + 2 * a + 1.3 * sign(x)) + 0.32 * sin(y * 1.15 - 3 * a + x * 0.4)) * ss(38, 30, y) * ss(h + 1, h + 5, y); };
    const up = (y, z) => y - ankle(z);
    const down = (x, y, z, n) => { const [a, b, c] = around(x, y, z, n), h = ankle(z), k = 0.55 * ss(h + 9, h + 3, y) * ss(h + 0.6, h + 2.4, y); return unit([a, b - k, c]); }; // (juste au-dessus de l'élastique, elle retombe)
    cloth((g, x, y, z) => (g === BUST || g === LEG ? min(HIGH - y, g === LEG || y < 34 ? up(y, z) : 99) : OUT), (x, y, z) => (up(y, z) < 2.2 ? 1.1 : puff(x, y, z) + crumple(x, y, z)) + (HIGH - y < 3.4 ? 0.5 : 0) + wave(x, y, z) * 0.5, st, { way: down, more: [2.2, 2.7] });
    const lime = { col: o.legsC2, m: { fuzz: 0.4, glow: 0.3 } }, black = { col: '#26242A', m: { fuzz: 0.1, gloss: 0.3 } }, B = builder();
    // aux chevilles, la boucle d'un cordon posée sur la toile, et son bloqueur (rentrés dans une botte ; sur le côté : devant, ils plongeraient dans la chaussure quand il marche) ; à la taille, si on la voit, un cordon plus long
    const away = 78, dz = ZERO + 10.2 * cos((away * PI) / 180);
    for (const s of boot ? [] : [-1, 1]) B.group({ at: [s * (AXIS + 10.2 * sin((away * PI) / 180)), ankle(dz) + 1.4, dz], rot: [0, s * away, 0] }, () => {
      B.add(rbox(2.6, 3, 2.2, 0.9), { at: [0, 0, 1], ...black }); B.add(tube(curve([[-0.5, 1, 1], [-2.4, 3.2, 3.3], [0, 4.6, 4.3], [2.4, 3.2, 3.3], [0.5, 1, 1]], 16), 0.5, 6), lime);
    });
    if (!boot) w.piece(B, (x) => [[x < 0 ? 'shinL' : 'shinR', 1]]);
    if (kit.bare) { const C = builder(), y = HIGH - 2, l = min(1, max(0.5, (y - 33.5) / 13)), near = min(1, 21 / on(0, y).r); for (const s of [-1, 1]) { const p = (a, h, off) => on(s * a * near, h, off).p; C.add(ringTube(ring(12, (t) => { const q = on((s * 0.16 + 0.045 * cos(t)) * near, y + 0.95 * sin(t), 2.1); return q.p; }), 0.35, 5), { col: STEEL, m: { gloss: 0.7, glow: 0.3 } }); C.add(tube(curve([p(0.16, y, 1.9), p(0.17, y - 1.4, 3), p(0.13 + 0.05 * s, y - 6 * l, 3.3), p(0.2, y - (11 - s) * l, 3.2)], 16), 0.62, 7), lime); C.add(tube([p(0.2, y - (10.4 - s) * l, 3.2), p(0.205, y - (13 - s) * l, 3.1)], 0.8, 7), black); } w.piece(C, onSpine); }
    kit.stance = 12.9 * G.leg[1] + 0.5; return true;
  }
  // La ceinture d'un pantalon porté sans haut : ses passants, et un bouton de cuivre à la patte.
  function belt(st, off) {
    const { button } = tailor(on), B = builder(); if (kit.bare > 1) for (const a of [-2.7, -1.75, -0.8, 0.8, 1.75, 2.7]) B.add(ribbon([waist + 0.4, waist - 1.2, waist - 2.8, waist - 4.4].map((y) => on(a, y, off + (y > waist || y < waist - 4 ? 0 : 0.5))), 1.7, 0.7), { ...st, uv: ([x, y]) => [x, y] , pat: null, m: { ...st.m, glow: 0.3 } });
    button(B, on(0, waist - 2, off + 0.2), 1.6, '#B98A48', true); w.piece(B, onSpine);
  }
  // La ceinture cloutée du short long. Elle passe par-dessus le tissu tout autour (R : sa peau, à cette hauteur, ventre et cuisses ; les hanches
  // d'un chat mince débordent), et bouge comme lui (S : ses os), un peu moins près de la queue.
  function studs(st, off) {
    const { pos, reg, zone } = kit.body.cut || kit.body, y = waist - 1.9, N = 56, turn = (a) => (a / (2 * PI) + 2) * N, R = Array(N).fill(0), near = nearSkin(kit.body.cut || kit.body, (_, h) => abs(h - y) < 8, 3);
    for (let i = 0; i < pos.length / 3; i++) if (reg[i * 4 + 2] + zone[i * 3 + 1] > 140 && pos[i * 3 + 1] > y - 2.6 && pos[i * 3 + 1] < y + 0.8) for (const d of [-1, 0, 1]) { const j = (round(turn(atan2(pos[i * 3], pos[i * 3 + 2]))) + d) % N; R[j] = max(R[j], hypot(pos[i * 3], pos[i * 3 + 2])); }
    const S = R.map((_, i) => { const { tail0 = 0, tail1 = 0, hips = 0, ...rest } = near(on((i / N) * 2 * PI, y, 1).p); return { ...rest, tail0: tail0 / 2, tail1: tail1 / 2, hips: hips + (tail0 + tail1) / 2 }; });
    const past = R.map((r, i) => { const { p } = on((i / N) * 2 * PI, y, off - 0.4); return max(0, r + 1.2 - hypot(p[0], p[2])); });
    const over = (a, h = y, more = 0) => { const j = round(turn(a)), l = (past[(j - 1) % N] + past[j % N] + past[(j + 1) % N]) / 3, { p, n } = on(a, h, off - 0.4 + more); return { p: [p[0] + l * sin(a), p[1], p[2] + l * cos(a)], n: unit([n[0] + (l / 3) * sin(a), n[1], n[2] + (l / 3) * cos(a)]) }; };
    const { at, stuck } = tailor(on), all = kit.bare > 1, B = builder(), n = 34, steel = { col: STEEL, m: { gloss: 0.7, glow: 0.3 } }; B.add(all ? ribbon(ring(56, (a) => over(a)), 4.2, 1.1, true) : ribbon(Array.from({ length: 9 }, (_, i) => at(sign(i - 4), abs(i - 4) * 1.9, y, off - 0.4)), 4.2, 1.1), { col: '#26242A', m: { fuzz: 0.2, gloss: 0.25 } }); // (sous une chemise ouverte, on n'en voit que le devant)
    for (let i = 1; i < n; i++) { const a = (i / n) * 2 * PI; if (all || abs(sin(a)) * on(0, y).r < 6 && cos(a) > 0) for (const e of [-1, 1]) stuck(B, over(a, y + e * 1.05, 1.15), () => B.add(ball(0.72, 6, 0.8), steel)); }
    stuck(B, on(0, y, off + 0.9), () => { B.add(ringTube([[-3, -2.2, 0], [3, -2.2, 0], [3, 2.2, 0], [-3, 2.2, 0]].flatMap((p, i, L) => [p, [0, 1, 2].map((e) => (p[e] + L[(i + 1) % 4][e]) / 2)]), 0.6, 6), steel); B.add(tube([[-0.6, 0, 0.3], [2.8, 0, 0.4]], 0.4, 5), steel); }); w.piece(B, (x, _, z) => { const t = turn(atan2(x, z)), i = Math.floor(t); return Object.entries(blend(S[i % N], S[(i + 1) % N], t - i)); });
  }
  // Le bas d'une jambe large : elle s'empile en plis (un devant, trois ou quatre derrière), puis l'ourlet ; inside : sa doublure. lip : où s'arrête
  // le haut. uv : [où l'on est autour, la distance à l'ourlet].
  function stack(s, lip, inside = false) {
    const n = 40, out = inside ? 0 : 20, inn = inside ? 6 : 2, top = (a) => lip(s * (AXIS + 6 * sin(a)), ZERO + 6 * cos(a)) + 2.4;
    const g = grid(n, out + inn, (u, v) => {
      const a = u * 2 * PI, i = round(v * (out + inn)), t = inside ? 1 : min(1, i / out), up = max(0, i - out) / inn, h = low(a), y = top(a) + (h - top(a)) * t;
      const fold = abs(sin(PI * ((top(a) - y) / 4.7 + 0.16 * sin(2 * a + s)))) ** 0.8, r = max(girth(a) - 1.4 + CUT.fold * fold * ss(0, 0.14, t) * ss(0.4, 5, y - h), boot ? 10.8 + 0.68 * W : 0) - (inside ? 0.7 + 0.4 * up : 0.7 * up), hem = inside ? (top(a) + 1 - h) * up : -0.3 * sin(PI * up); // (près de l'ourlet, il tombe droit)
      return [s * (AXIS + r * sin(a)), y + hem + 0.5 * sin(3 * a + s) * ss(0.2, 0.6, t) * (1 - ss(0.8, 1, t)), ZERO + r * cos(a)];
    }, { closeU: true, flip: inside ? s < 0 : s > 0 });
    for (let j = 0; j <= out + inn; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; g.UV[(j * n + i) * 2 + 1] = inside ? 4 : max(1, min(12, (top(a) - low(a)) * (1 - j / out))); }
    return g;
  }
  const legs = () => (LOOSE.has(o.cut) ? loose() : o.cut === 'parachute' ? parachute() : false);

  // ---------- Les chaussures ----------
  // Une grosse chaussure est d'une pièce : elle suit le pied ; seul son col, derrière, suit un peu la jambe.
  const onShoe = (x, y, z) => { const k = 0.8 * ss(6, 17, y) * ss(9, -2, z), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; };
  const onTongue = (x, y) => { const k = (o.feet === 'skate' ? 0.8 : 0.77 - 0.04 * W) * ss(13, 18, y), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; }; // (en bas, sa languette tient au pied ; en haut, elle se penche avec le tibia : trop peu, il l'avale quand il marche ; trop, ses oreilles sortent par le bout. Pas avec la cuisse : assis, elle s'étirerait jusqu'à la patte avant)
  const wideLeg = LOOSE.has(o.cut) || o.cut === 'parachute', shaft = (top) => { if (!wideLeg) kit.inside((y) => 1.45 + 6 * ss(top, top + 5.5, y)); }; // (un pantalon y entre ; un bas large tombe dessus)
  function feet() {
    if (o.feet === 'plateforme') return platform(); if (o.feet !== 'skate') return false; const F = o.feetC, gum = '#B78650', sole = 4.3, tall = 13.4, lace = { col: o.feetC2, m: { fuzz: 0.4, glow: 0.3 } }, B = builder(), M = builder(), under = o.cut === 'parachute', fwd = under ? 2.2 : wideLeg ? 0 : 0.55 * W, tie = under ? 13.9 : 12.8, near = under ? fwd : 3.4; // (fwd : sa jambe avance avec son poids, la languette et les barres des lacets aussi ; tie, near : le nœud, posé sur la chaussure, devant la languette et sous son étiquette ; ses boucles restent à plat : petit, à sa table, le bout de son pied passe tout juste dessous ; under : la toile du parachute couvre la languette)
    cloth((g, x, y) => (g === LEG ? tall - y : OUT), (x, y, z) => (y < sole ? 3.3 : 2.5 + 0.7 * ss(4.6, 8, y) * ss(16, 11, y) + 0.5 * ss(9, 14, z)), { col: F, c2: gum, pat: 'skate', m: { fuzz: 0.55 }, at: onShoe }, { more: [tall - sole - 0.35, tall - sole + 0.35], floor: 0.02 }); shaft(14); kit.toe = 4.5;
    for (const s of [-1, 1]) {
      const at = [s * 14.2, 0, 0];
      B.add(ringTube(ring(28, (a) => [9.3 * sin(a), 12.7 + 0.8 * cos(a) - 1.4 * max(0, cos(a)) ** 6, -0.2 + 9.2 * cos(a)]), 2.3, 9), { at, col: dark(F, 0.1), m: { fuzz: 0.6 } }); // le col, rembourré
      if (!under && o.cut !== 'baggy') M.group({ at: [s * 14.2, wideLeg ? 15.6 : 16, 10.4 + fwd], rot: [-9, 0, 0] }, () => { M.add(rbox(11, 13, 5, 2.3, [3, 3, 1], 4), { col: light(F, 0.22), m: { fuzz: 0.6 } }); if (!wideLeg) M.add(rbox(5.8, 3.2, 0.9, 0.4), { at: [0, 3.2, 2.5], col: '#E4472F', m: { fuzz: 0.3, glow: 0.3 } }); }); // la languette, et son étiquette (un bas large n'en laisserait voir que des bouts ; les plis du baggy, eux, couvrent toute la languette)
      for (const z of [9.6, 11.9, 14]) B.add(ribbon(across(s, z + fwd, 0.62, 3.5, 9), 1.75, 1.2), lace);
      for (const q of [-1, 1]) { B.add(tube(curve([[0, 0, 0], [q * 2.3, 1.7, 0.3], [q * 4.8, 1.9, 0.4], [q * 5.9, 0.1, 0.7], [q * 4.4, -1.5, 1.5], [q * 2.1, -0.9, 1.3], [0, 0, 0.6]], 18), 0.85, 7), { at: [s * 14.2, tie, 12.5 + near], ...lace }); B.add(tube(curve([[0, 0, 0], [q * 1.4, -1.2, 1.5], [q * 2.5, -2.5, 2.3], [q * 3.8, -3.4, 2.5]], 8), 0.75, 6), { at: [s * 14.2, tie - 0.3, 13 + near], ...lace }); }
      B.add(ball(1.5, 10), { at: [s * 14.2, tie, 13.2 + near], ...lace }); B.add(rbox(4.2, 5.2, 1.6, 0.7), { at: [s * 14.2, 9.4, -10.9], rot: [-8, 0, 0], col: '#E4472F', m: { fuzz: 0.3, glow: 0.3 } });
    }
    w.piece(B, onShoe); w.piece(M, onTongue); return true;
  }
  // Les montantes à plateforme : une semelle épaisse aux bords droits, une tige haute ; la languette a deux oreilles de chat.
  function platform() {
    const F = o.feetC, lace = { col: o.feetC2, m: { fuzz: 0.4, glow: 0.3 } }, steel = { col: STEEL, m: { gloss: 0.7, glow: 0.3 } }, sole = 6.3, covered = LOOSE.has(o.cut) && !CUT.raw, tall = covered ? 13.4 : 15.6, // (covered : la jambe tombe dessus, on ne voit pas la tige)
       B = builder(), M = builder(), round = (x, y, z) => { const dx = x - sign(x) * 14.2, dz = z - 4.8, k = max(0.35, Math.sqrt(max(0, 1 - ((5.6 - y) / 6.6) ** 2))); return [dx, dz, hypot(dx, dz), k]; };
    cloth((g, x, y) => (g === LEG ? tall - y : OUT), (x, y, z) => { if (y >= sole) return 2.4 + 0.4 * ss(9, 14, z) + (covered ? 0.5 - 0.4 * W : 0.5) * ss(9, 13, y); const [dx, , r, k] = round(x, y, z), out = max(0, (dx * sign(x)) / (r || 1)); return 2.9 - 0.8 * out + min(4.4 - 2.6 * out, r * (1 / k - 1)); }, { col: F, c2: o.feetC2, pat: 'plateforme', m: { fuzz: 0.4 }, at: onShoe }, { more: [tall - sole - 0.35, tall - sole + 0.35], floor: 0.02, way: (x, y, z, n) => { const [dx, dz, r] = round(x, y, z), k = ss(sole + 0.4, sole - 0.4, y); return r < 0.5 ? n : unit([n[0] + (dx / r - n[0]) * k, n[1] * (1 - k), n[2] + (dz / r - n[2]) * k]); } });
    shaft(16); kit.toe = 4.5;
    for (const s of [-1, 1]) {
      const at = [s * 14.2, 0, 0], shin = (a, y, off) => { const r = 7.5 + 0.55 * W + off; return { p: [s * 13.8 + r * sin(a), y, 0.3 + r * cos(a)], n: [sin(a), 0, cos(a)] }; };
      if (!covered) B.add(ringTube(ring(28, (a) => shin(a, 14.9 - 1.6 * max(0, cos(a)) ** 4 + 0.7 * max(0, -cos(a)), 2.1 - (wideLeg ? 0.5 * W * max(0, -sin(a)) : 0)).p), 1.35, 8), { col: dark(F, 0.1), m: { fuzz: 0.5 } }); // le bord de la tige
      if (!wideLeg) M.group({ at: [s * 14, 17.2, 11.4 + 0.9 * W], rot: [2, 0, 0] }, () => { M.add(slab([[-4.4, -7], [4.4, -7], [4.9, 0], [5, 5.6], [4.2, 9.2], [1.9, 6.6], [-1.9, 6.6], [-4.2, 9.2], [-5, 5.6], [-4.9, 0]], 2.6, 0.9), { col: light(F, 0.1), m: { fuzz: 0.5 } }); const ink = { col: '#2B1418', m: { glow: 0.3 } }; for (const e of [-1, 1]) { M.add(ball(0.62, 8), { at: [e * 1.9, 4.2, 1.35], scale: [1, 1.15, 0.5], ...ink }); for (const y of [2.6, 1.6]) M.add(tube([[e * 2.4, y, 1.35], [e * 4.3, y + (y - 2.1) * 0.7, 1.25]], 0.2, 4), ink); } M.add(ball(0.5, 7), { at: [0, 2.7, 1.45], scale: [1.2, 0.8, 0.5], ...ink }); });
      for (const [z, r] of [[13, 0.5], [15.3, 0.56], [16.8, 0.6]].slice(...(wideLeg ? [o.cut === 'travail' ? 2 : 1] : [0, 2]))) { const L = across(s, z, r, 2.7, 9); B.add(ribbon(L, 1.3, 1), lace); for (const q of [L[0], L[8]]) B.add(ball(0.75, 8), { at: q.p, ...steel }); }
      // le nœud, posé sur la chaussure, juste sous le museau de la languette ; sous un bas large, plus bas : l'ourlet le recouvrirait
      const tie = wideLeg ? across(s, o.cut === 'travail' ? 15.2 : 13.4, 0, 3.2, 3)[1].p : [s * 14, 13.7, 14.7 + 0.45 * W]; for (const q of [-1, 1]) { B.add(tube(curve([[0, 0, 0], [q * 2.6, 1.9, 0.4], [q * 5, 1.6, 0.7], [q * 5.6, -0.4, 1], [q * 3.6, -1.6, 1], [q * 1.5, -0.8, 0.7], [0, 0, 0.3]], 18), 0.68, 6), { at: tie, ...lace }); B.add(tube(curve([[0, 0, 0.3], [q * 1.3, -1.6, 1.2], [q * 2.4, -3, 2.4]], 6), 0.55, 6), { at: tie, ...lace }); } B.add(ball(1.25, 9), { at: [tie[0], tie[1], tie[2] + 0.4], ...lace });
      if (!wideLeg) B.add(ribbon([[14.6, 0.6], [17.6, 1.4], [18.6, 2.4], [17.4, 3.2], [13.6, 3]].map(([y, d]) => ({ p: [s * 13.8, y, 0.3 - (7.5 + 0.55 * W + d)], n: [0, y > 18 ? 1 : 0, -1] })), 3, 0.8), { col: '#C6E24C', m: { fuzz: 0.35, glow: 0.3 } }); // la tirette
    }
    w.piece(B, onShoe); w.piece(M, onTongue); return true;
  }
  // Dedans, de hautes chaussettes rayées (cousues après le bas, qui les cache s'il est long ; pas sous le parachute : assis, un bout en ressortirait).
  const socks = () => { if (o.feet !== 'plateforme' || o.cut === 'parachute') return false; cloth((g, x, y) => (g === LEG ? min(25.4 - y, y - 11.4) : OUT), (x, y, z, d) => 1 + (d < 2.5 && y > 18 ? 0.55 : 0), { col: '#F1E8D5', c2: '#2D2C31', pat: 'bandes', m: { fuzz: 0.7 } }, { more: [2.5, 2.9] }); return true; };
  return { top, legs, feet, socks, ...skaterBits(kit) };
}
