// Les collections Boss, en volume (home.js ; boss.js) : les vestes, le gilet, les robes, et ce qui fait un costume entier.
// Comme les autres vêtements (wear.js) : ce qui touche le corps est découpé dans sa peau, le reste est cousu sur ses os. Les
// jupes tombent toutes seules (skirt.js). Pantalons, souliers, cravates, colliers et sacs : bossBits.js ; chapeaux et
// lunettes : bossHats.js. Module pur.
import { bossBits } from './bossBits.js';
import { ball, rbox, ss, tube } from './geo.js';
import { BUCKLE, builder, curve, dark, GOLD, light, onSpine, plate, ribbon, ring, ringTube } from './sew.js';
import { hangs, skirtAt } from './skirt.js';
import { deepen, sewSkirt, tailor } from './tailor.js';

const { abs, cos, sin, sqrt, max, min, exp, atan2, tanh, PI } = Math, HEAD = 0, BUST = 2, ARM = 3, LEG = 4, OUT = -60;

// Les hauts qui ont leur propre jupe.
export const GOWNS = new Set(['tailleur', 'bal', 'pois', 'folles', 'palace', 'minirobe']);
// Ceux dont l'ourlet est caché sous des pans.
export const TAILS = new Set(['queue']);
// Leur épaisseur : ce qui se porte par-dessus (un sac, un collier) s'en écarte d'autant.
export const BOSS_THICK = { croisee: 2.5, gilet: 2, tailleur: 1.7, velours: 2.7, bal: 1.6, tweed: 2.7, blazer: 2.4, pois: 1.5, queue: 2.4, capitaine: 2.5, palace: 2.7, folles: 1.6, miniboss: 2.6, minirobe: 1.8 };

// L'habit est court : sous lui, le pantalon monte plus haut que d'habitude (43), même sur un ventre rond.
export const BOSS_WAIST = { queue: 48.5 };

// kit : ce que prépare clothes (wear.js) : { body, look, o (ce qu'il porte), W (son poids), G (ses proportions), w (weave), on (un point du buste), mount, cloth
// (couper un tissu), hem, waist, thick, wave (le tissu ondule) }. Chaque fonction rend vrai si elle a su coudre la pièce.
export function bossWear(kit) {
  const { W, G, w, on, mount, hem, wave } = kit, o = deepen(kit.o), { topC: c, topC2: c2 } = o, { at, stuck, flat, line, button, knot, collar } = tailor(on), bits = bossBits(kit), T = kit.thick;
  // Couper un tissu : le bas du cou, à moitié tête, s'habille comme le buste, jusque sous le col ; sinon la nuque reste nue.
  const cloth = (fn, ...r) => kit.cloth((g, x, y, z, a) => (g === HEAD && x * x + z * z < (20 + 2.4 * W) ** 2 ? min(85.2 - y, fn(BUST, x, y, z, a)) : fn(g, x, y, z, a)), ...r);
  const IVORY = '#F6F2E7', brass = { col: BUCKLE, m: { gloss: 0.72, glow: 0.3 } }, goldy = { col: GOLD, m: { gloss: 0.72, glow: 0.3 } }, skirt = (cut, layers) => sewSkirt(kit, cut, layers), lift = (k) => (x, y, z) => k + wave(x, y, z);
  // une ceinture, à cette hauteur
  const belt = (B, y, h, off, st, th = 1.4) => B.add(ribbon(ring(56, (a) => on(a, y, off)), h, th, true), st);

  // ---------- Le tailleur ----------
  // Une veste. yv : où elle se ferme ; wide : son ouverture en haut ; shirt : ce qu'on voit dessous (null : rien).
  function jacket({ yv, low = hem, wide = 8.6, sleeve = 32, flare = 0.6, shirt = { col: IVORY, pat: 'coton' }, ...st }) {
    const vee = (y) => (wide * max(0, y - yv)) / (88 - yv);
    cloth((g, x, y, z, a) => (g === ARM ? max(min(sleeve - a, 60), -2) : g < BUST || g > LEG ? OUT : min(88 - y, y - low, z > 0 && y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), (x, y, z, d, arm) => T + wave(x, y, z) + 0.5 * ss(8, 0, d) + (arm < 0.5 ? flare * ss(48, 39, y) : 0), { col: c, c2, m: { fuzz: 0.5 }, ...st });
    if (shirt) cloth((g, x, y, z) => (g !== BUST || z < 2 ? OUT : min(vee(y) + 3.4 - abs(x), y - yv + 5, 88 - y)), () => 1.05, { m: { fuzz: 0.3 }, ...shirt });
    return vee;
  }
  // Ses revers en pointe : du cou à la fermeture ; peak : de combien la pointe remonte.
  const lapels = (B, { vee, yv, wide = 7.6, peak = 3.2, y1 = 80, belly = 0.18 }, st) => { for (const s of [-1, 1]) B.add(plate(8, 16, (u, v) => { const top = y1 - 2.6 * sin(PI * min(1, u * 1.3)) + peak * u * u, y = top + (yv - 0.4 - top) * v, k = wide * (1 + belly * sin(PI * v)) * max(0, 1 - v ** 2.3) ** 0.8; return at(s, max(0.1, vee(y) - 0.7 + u * k), y, T + 0.5 + 1.2 * sin(PI * (0.12 + 0.8 * u)) * (1 - 0.7 * v)); }, 1), st); };
  // Un col châle : de la nuque à la fermeture, d'un seul tenant.
  const shawl = (B, { vee, yv, wide = 7.4, y = 89.6 }, st, off = T) => { for (const s of [-1, 1]) B.add(plate(8, 34, (u, v) => {
    const k = min(1, v / 0.4), q = max(0, (v - 0.4) / 0.6), a1 = 0.58, y0 = v < 0.4 ? y - 1.6 * cos(PI - (PI - a1) * k) : y - 1.6 * cos(a1) - (y - 1.6 * cos(a1) - yv) * q, r = on(0, y0).r, x = max(0.1, vee(y0) - 0.6), a = v < 0.4 ? PI - (PI - a1) * k : a1 + (atan2(x, sqrt(max(1, r * r - x * x))) - a1) * ss(0, 0.2, q), ph = 1.3 * ss(0.22, 0.62, v), wd = wide * (0.8 + 0.3 * sin(PI * q)) * max(0.02, 1 - q ** 3.2) ** 0.7;
    return on(s * (a + (u * wd * sin(ph)) / r), y0 - u * wd * cos(ph), off + 0.6 + 1.4 * sin(PI * min(1, u * 0.86 + 0.1)) * (1 - 0.5 * q)); }, 1.1), st); };
  // Deux rangées de boutons ; rows : [[hauteur, écart], …] ; et le bord du pan qui passe par-dessus l'autre.
  const doubled = (B, yv, rows, r, col, gold) => { for (const [y, x] of rows) if (y > hem + 2.4) for (const s of [-1, 1]) button(B, at(s, x, y, T + 0.45), r, col, gold); const x1 = rows[0][1] + 3.4; line(B, curve([[0.4, yv + 0.4], [x1 * 0.62, yv - 2.4], [x1, yv - 7], [x1, (yv + hem) / 2 - 2], [x1 - 0.4, hem + 1.2]].map(([x, y]) => at(1, x, y, T + 0.4).p), 22), 0.34, dark(c, 0.55)); };
  const shirt = (B, st = { col: IVORY }, tip = 7) => collar(B, 0.9, { m: { fuzz: 0.3 }, ...st }, { a0: 0.13, h: 5.6, tip, y: 89.6, th: 0.9 }), pocket = (B, x, y, st) => stuck(B, at(-1, x, y, T + 0.3), () => { for (const [dx, r, h] of [[-1.8, 14, 4], [0.4, -2, 4.8], [2.2, -16, 3.8]]) B.add(rbox(2.7, h, 0.9, 0.4), { at: [dx, h / 2 - 0.4, 0], rot: [0, 0, r], ...st }); B.add(rbox(7.8, 1.5, 1.1, 0.4), { at: [0, 0, 0.2], rot: [0, 0, 6], col: dark(c, 0.16), m: { fuzz: 0.4 } }); });
  const flaps = (B, y, x, st) => { for (const s of [-1, 1]) B.add(plate(8, 4, (u, v) => { const q = at(s, x + (u - 0.5) * 9.4, y + (u - 0.5) * 0.8 - 3.4 * v, T + 0.8 + 0.5 * sin(PI * v)); return q; }, 0.9), st); };
  const mine = !(o.tie || o.cravat), black = (B, k = 0.62) => kit.bowTie(B, '#201E25', k, 84.6, 1.6), tie = (B, col, col2) => { if (mine) bits.tie(B, { col, c2: col2, pat: 'club2', m: { fuzz: 0.25, gloss: 0.22 } }, false); };
  // Un anneau autour de l'avant-bras (galons, manchettes) : t, de l'épaule (0) au bout de la manche (0,86)
  const cuffs = (rows, r, tr, st) => { for (const s of [-1, 1]) { const R = builder(); for (const t of rows) { const p = [s * (14.5 + 24 * t), 79 - 26.6 * t, 2.1 * t]; R.add(ringTube(ring(22, (q) => [p[0] + s * 0.741 * r * cos(q), p[1] + 0.667 * r * cos(q), p[2] + r * sin(q)]), tr, 6), st); } w.piece(R, s < 0 ? 'foreL' : 'foreR'); } };

  // ---------- Ce qui se jette sur les épaules ----------
  // Une cape, ou un manteau : deux pans derrière les bras, du cou aux mollets, fendus en bas pour laisser passer la queue. Il
  // l'ôte pour s'asseoir (stow). out, inside : le tissu et la doublure ; low : jusqu'où elle descend ; wide : sa largeur en bas.
  // Elle a la taille de ses épaules : un chaton a le bassin plus rond, elle s'écarte d'autant.
  // Sa queue sort par la fente, puis passe sur un pan, qui rentre là vers ses jambes. Courte (short), elle s'arrête à la taille, au-dessus de tout ça.
  function mantle({ out, inside, low = 12, wide = 37, fold = 1.7, short = low > 40 }) {
    const own = Math.cbrt(G.chest[0] * G.chest[1] * G.chest[2]), round = (y) => { const k = max(1, onSpine(0, y).reduce((n, [b, m]) => n + m * G[b][2], 0) / own); return on(PI, y).r * k + T * (k - 1); };
    const E = builder(), back = [88, 82, 74, 62, 50, 38, 24, low].map((y) => round(max(y, 42))), Y = (v) => 88.5 - (88.5 - low) * v, deep = (y) => { const L = [88, 82, 74, 62, 50, 38, 24, low]; let i = 0; while (i < 6 && y < L[i + 1]) i++; const t = max(0, min(1, (L[i] - y) / (L[i] - L[i + 1]))); return back[i] + (back[i + 1] - back[i]) * t; };
    const sheet = (s, off) => (u, v) => { const y = Y(v), gap = short ? 0.2 : 12 * ss(55, 32, y), X = 12 + 12.5 * ss(0, 0.17, v) + W * 1.6 * ss(0, 0.3, v) + (wide - 24.5) * ss(0.12, 1, v) ** 0.8, x = gap + (X - gap) * u, zc = deep(y) + 3.2 + (short ? 7 * ss(80, low, y) : 9 * ss(50, low, y)), ze = 1.5 + 9.6 * ss(0.04, 0.26, v) + 4.5 * ss(0.3, 1, v) , z = -(zc - (zc - ze) * u ** 2.1) + (11 + 1.8 * W) * ss(42, 33, y) * (1 - u ** 1.8) + fold * ss(0.12, 0.9, v) * cos(u * PI * 5 + 0.4) * sin(PI * min(1, u * 1.05)) ** 0.5; const n = [0.55 * u ** 1.5 * s, 0.12, -1], l = sqrt(n[0] ** 2 + n[1] ** 2 + 1); return { p: [s * x + (n[0] / l) * off, y - 1.4 * u * u * ss(0.2, 0, v) + (n[1] / l) * off, z + (n[2] / l) * off], n: n.map((q) => q / l) }; };
    for (const s of [-1, 1]) { E.add(plate(18, 22, sheet(s, 0.55), 1.1), { ...out, uv: (p) => [p[0] + s * 3, p[1]] }); E.add(plate(18, 22, sheet(s, -0.7), 0.9), { ...inside, m: { fuzz: 0.3, ...inside.m, glow: 0.3 }, uv: (p) => [p[0], p[1]] }); }
    const braid = (tall, st) => { const k = 1 - tall / (88.5 - low); for (const s of [-1, 1]) E.add(plate(22, 3, (u, v) => sheet(s, 1.25)(0.01 + 0.97 * u, k + (0.985 - k) * v), 0.7), st); }; // un galon, le long de l'ourlet
    return { E, braid, edge: (s, v, off = 0.6) => sheet(s, off)(0.985, v), done: () => { w.piece(E, 'x1'); mount.x1 = { at: [0, 86, -8], to: 'chest', k: 74, c: 9, gain: 0.32, stow: 'sit', fall: true }; } };
  }

  // ---------- Les hauts ----------
  const TOPS = {
    // ---- Conseil d'administration ----
    croisee() { // de larges revers en pointe, deux rangées de trois boutons
      const yv = 61, vee = jacket({ yv, pat: 'craie' }), B = builder(), st = { col: c, c2, pat: 'craie2', uv: flat, m: { fuzz: 0.45 } }; shirt(B); tie(B, '#6A1B29', '#D9B05A');
      collar(B, T, st, { a0: 0.55 }); lapels(B, { vee, yv, wide: 7.9, peak: 3.8 }, { ...st, uv: (p) => [atan2(p[0], p[2]) * 20 + p[1] * 0.32 * (p[0] < 0 ? 1 : -1), p[1]] });
      doubled(B, yv, [[58.6, 8.2], [51, 6.9], [43.4, 6.9]], 2, '#15131C'); pocket(B, 11.2, 68.6, { col: IVORY, m: { fuzz: 0.3 } }); flaps(B, 47.6, 16.5, st); w.piece(B, onSpine); return true;
    },
    gilet() { // croisé, sur une chemise aux manches retroussées ; la montre au bout de sa chaîne
      const tuck = hem - 38 + W, yv = 65, vee = (y) => (8.4 * max(0, y - yv)) / (88 - yv);
      cloth((g, x, y, z) => (g !== BUST ? OUT : min(86 - y, y - tuck - (z > 0 ? 40.6 - W + 0.42 * abs(abs(x) - 6.6) : 43.4 - W), z > 0 && y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), lift(T), { col: c, c2, pat: 'perdrix', m: { fuzz: 0.5 } });
      cloth((g, x, y, z, a) => (g === ARM ? 20.4 - a : g < BUST || g > LEG ? OUT : min(88 - y, y - 41.6 + W - tuck)), (x, y, z, d, arm) => 1.25 - 0.45 * ss(47, 44, y + W) + wave(x, y, z) * ss(43, 48, y + W) + (arm > 0.5 ? (d < 4.6 ? 1.3 : 0.5 * ss(12, 6, d)) : 0), { col: IVORY, pat: 'coton', m: { fuzz: 0.35 } }, { more: [4.6, 5] });
      const B = builder(); shirt(B); tie(B, '#6A1B29', '#D9B05A'); lapels(B, { vee, yv, wide: 5.6, peak: 0.6, y1: 81, belly: 0.1 }, { col: light(c, 0.1), m: { fuzz: 0.4 } });
      for (const [y, x] of [[61.4, 6], [54.6, 5.2], [47.8, 5.2]]) for (const s of [-1, 1]) button(B, at(s, x, y, T + 0.4), 1.55, '#201C22'); line(B, [[0.4, yv + 0.2], [4.6, yv - 3], [8.2, yv - 6], [8.2, 50], [7.6, 43.6 - W]].map(([x, y]) => at(1, x, y, T + 0.35).p), 0.32, dark(c, 0.5));
      const chain = (x0, x1, y0, y1, sag) => B.add(ringOpen(Array.from({ length: 25 }, (_, i) => { const t = i / 24; return at(1, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * sin(PI * t), T + 1.3).p; })), goldy); chain(5.2, 15.6, 54.6, 53.4, 4.4); chain(-5.2, 5.2, 54.6, 54.6, 3.2); stuck(B, at(1, 16.4, 53.6, T + 0.6), () => B.add(rbox(7, 1.4, 1, 0.4), { col: dark(c, 0.25), m: { fuzz: 0.4 } })); stuck(B, at(-1, 5.2, 50.6, T + 1.4), () => { B.add(ball(1.35, 12, 0.5), { rot: [90, 0, 0], ...goldy }); });
      w.piece(B, onSpine); return true;
    },
    tailleur() { // la robe-tailleur : col et poignets ivoire, ceinture à boucle, jupe à plis creux
      const yv = 70, vee = (y) => (7 * max(0, y - yv)) / (88 - yv), ivory = { col: c2, m: { fuzz: 0.35 } }, st = { col: c, c2: light(c, 0.3), pat: 'perdrix', m: { fuzz: 0.45 } }, B = builder();
      cloth((g, x, y, z, a) => (g === ARM ? min(a - 26.4, 33 - a) : OUT), (x, y, z, d) => T + 0.9 + 0.3 * ss(3, 0, d), ivory);
      cloth((g, x, y, z, a) => (g === ARM ? 32 - a : g !== BUST ? OUT : min(88 - y, y - 45, z > 0 && y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), lift(T), st);
      collar(B, T, ivory, { a0: 0.36, h: 8.2, tip: 7, y: 90 }); for (const [y, x] of [[67, 5.4], [59.4, 4.9]]) for (const s of [-1, 1]) button(B, at(s, x, y, T + 0.5), 1.75, BUCKLE, true); line(B, [[0.4, yv + 0.4], [4.6, yv - 1.8], [8, yv - 4.4], [7.8, 54]].map(([x, y]) => at(1, x, y, T + 0.35).p), 0.32, dark(c, 0.5));
      belt(B, 51.4, 4.8, T + 1.2, { col: dark(c, 0.42), m: { fuzz: 0.15, gloss: 0.34 } }); buckle(B, on(0, 51.4, T + 2.6), 8.4, 7.2); w.piece(B, onSpine);
      const box = (a, v) => 1.7 * v ** 0.7 * (0.5 + 0.5 * tanh(3.2 * cos(a * 10))); skirt({ y: 51, off: T + 0.5, len: 31, flare: 16, deep: 1.5 }, [[{ cols: 160, bulge: 1.2, fold: box }, { ...st, pat: 'perdrix2' }, { col: dark(c, 0.3) }]]); return true;
    },
    // ---- Grand Soir ----
    velours() { // le col châle en satin, deux brandebourgs
      const yv = 57, vee = jacket({ yv, wide: 9, pat: 'velours', m: { fuzz: 1 } }), B = builder(), satin = { col: c2, pat: 'satin2', m: { fuzz: 0.2 }, uv: flat }; shirt(B); if (mine) black(B); shawl(B, { vee, yv, wide: 8.4 }, satin);
      const cord = { col: light(c2, 0.05), m: { fuzz: 0.3, gloss: 0.34 } }; for (const y of [53, 45]) { for (const s of [-1, 1]) { B.add(tube(curve([[0.6, 0], [4, 0.2], [7.4, 0.3], [10.4, 2], [11.4, 0], [10.4, -2], [7.4, -0.3]].map(([x, d]) => at(s, x, y + d, T + 0.9).p), 26), 0.72, 6), cord); B.add(tube(curve([[7.4, 0.2], [8, 2.6], [6.4, 3], [6.6, 0.4], [6.4, -2.8], [8, -2.4], [7.4, -0.2]].map(([x, d]) => at(s, x, y + d, T + 0.9).p), 20), 0.6, 6), cord); } B.add(ball(1.7, 12, 0.8), { at: at(1, 0, y, T + 1.8).p, ...cord }); }
      cuffs([0.8], 9.7, 1.5, { col: c2, m: { fuzz: 0.2, gloss: 0.4 } }); pocket(B, 13.4, 66, { col: IVORY, m: { fuzz: 0.3, gloss: 0.2 } }); w.piece(B, onSpine); return true;
    },
    bal() { // le bustier de velours, les longs gants, la grande jupe de satin et son nœud
      const satin = { col: c2, c2: light(c2, 0.2), pat: 'satin2', m: { fuzz: 0.15 } }, silk = { col: '#F3ECDD', m: { fuzz: 0.25, gloss: 0.26 } }, B = builder();
      cloth((g, x, y, z, a) => (g === ARM ? a - 14.6 : OUT), (x, y, z, d) => 1.3 + 0.35 * sin(d * 1.6) * ss(7, 2, d), { ...silk, pat: 'satin' });
      const heart = (x, z) => (z > 0 ? 72.6 + 4.4 * exp(-(((abs(x) - 7.4) / 5.6) ** 2)) - 2.4 * exp(-((x / 2.6) ** 2)) : 69) - 1.4 * ss(6, -4, z); cloth((g, x, y, z) => (g === BUST ? min(y - 46, heart(x, z) - y) : OUT), lift(T + 0.3), { col: c, pat: 'velours', m: { fuzz: 1 } });
      belt(B, 51.8, 8.2, T + 0.9, { ...silk, pat: 'satin2', c2: '#FFFFFF' }, 1.6); w.piece(B, onSpine);
      skirt({ y: 51, off: T + 0.4, len: 47, flare: 27, deep: 3.4 }, [[{ cols: 128, rows: 12, bulge: 5.4, fold: (a, v) => 3.6 * v ** 0.9 * (abs(cos(a * 5.5 + 0.3 * sin(a * 3))) ** 0.8 - 0.6) }, satin, { col: dark(c2, 0.25) }]]);
      const N = builder(), q = on(-0.86, 52.2, T + 2.6); stuck(N, q, () => knot(N, 1.12, { ...silk, m: { fuzz: 0.25, gloss: 0.26 } }, 0)); w.piece(N, onSpine); const S = builder(); for (const d of [-0.1, 0.12]) S.add(ribbon(Array.from({ length: 9 }, (_, i) => skirtAt(kit.skirt, on, -0.86 + d * (0.4 + i / 8), 0.02 + (d > 0 ? 0.062 : 0.052) * i, 6.4 + 0.5 * sin(i * 1.3))), (t) => 5.6 + 3.2 * t, 1), silk); w.piece(S, hangs); return true;
    },
    // ---- Week-end au manoir ----
    tweed() { // ceinturée, des plis plats, de grandes poches, des coudières
      const yv = 66, hide = { col: c2, m: { fuzz: 0.2, gloss: 0.16 } }, st = { col: c, c2: light(c, 0.26), pat: 'chevrons2', uv: flat, m: { fuzz: 0.7 } };
      cloth((g, x, y, z, a) => (g === ARM && z < 1.5 ? 5 - sqrt(((a - 17.4) * 0.8) ** 2 + ((abs(x) - 14.5) * 0.7438 + (y - 79) * 0.6684) ** 2) : OUT), lift(T + 0.7), { ...hide, pat: 'tissu' });
      const vee = jacket({ yv, wide: 7.6, c2: light(c, 0.26), pat: 'chevrons', m: { fuzz: 0.75 }, shirt: { col: '#F1E6CE', pat: 'coton' } }), B = builder(); shirt(B, { col: '#F1E6CE' }); tie(B, '#8E5A2C', '#D9B05A'); collar(B, T, st, { a0: 0.55 }); lapels(B, { vee, yv, wide: 6.6, peak: 0.8, y1: 81 }, st);
      for (const s of [-1, 1]) B.add(ribbon(Array.from({ length: 14 }, (_, i) => at(s, 11.4 - 1.2 * sin((PI * i) / 13), 82 - (82 - hem - 1) * (i / 13), T + 0.4)), 3.2, 0.8), st);
      if (hem < 42) for (const s of [-1, 1]) { B.add(plate(9, 7, (u, v) => { const q = at(s, 17 + (u - 0.5) * 11, 48.4 - 8.2 * v - 0.6 * sin(PI * u), T + 1.3 + 0.7 * sin(PI * u) * sin(PI * v)); return q; }, 1), st); B.add(plate(9, 3, (u, v) => at(s, 17 + (u - 0.5) * 11.8, 48.8 - (2.6 + 1.4 * (1 - abs(u - 0.5) * 2)) * v, T + 2.2 + 0.4 * v), 0.8), { ...st, col: light(c, 0.07) }); button(B, at(s, 17, 45.6, T + 3.1), 1.15, c2); }
      belt(B, 51.6, 4.6, T + 1, st, 1.3); buckle(B, on(0, 51.6, T + 2.2), 7, 6.2, hide); for (const y of [62.6, 57.4, hem < 42 ? 45 : 0]) if (y) button(B, on(0, y, T + 0.5), 1.5, c2); w.piece(B, onSpine); return true;
    },
    // ---- Riviera ----
    blazer() { // croisé, en lin ; des boutons dorés gravés d'une patte
      const yv = 60, vee = jacket({ yv, wide: 9, c2: light(c, 0.5), pat: 'lin', shirt: { col: '#CFE0EC', pat: 'coton' } }), B = builder(), st = { col: light(c, 0.2), pat: 'lin2', uv: flat, m: { fuzz: 0.45 } }; shirt(B, { col: '#D8E6F0' }, 6);
      collar(B, T, st, { a0: 0.55 }); lapels(B, { vee, yv, wide: 7.6, peak: 3.4 }, st); doubled(B, yv, [[57.4, 7.8], [50, 6.7], [42.6, 6.7]], 2.1, GOLD, true); pocket(B, 11.2, 68.4, { col: c2, m: { fuzz: 0.3, gloss: 0.12 } }); flaps(B, 47, 16.5, st); w.piece(B, onSpine); return true;
    },
    pois() { // dos nu, nouée derrière le cou, une ceinture blanche, un jupon qui dépasse
      const dots = { col: c, c2, pat: 'pois2', m: { fuzz: 0.35 } };
      cloth((g, x, y, z) => (g !== BUST ? OUT : min(y - 46, (z > 0 ? 83.5 - 0.09 * x * x : 66) - y)), (x, y, z) => T + 0.5 * wave(x, y, z), { ...dots, pat: 'pois1' });
      const B = builder(), white = { col: c2, m: { fuzz: 0.3, gloss: 0.12 } };
      for (const s of [-1, 1]) B.add(ribbon(Array.from({ length: 13 }, (_, i) => on(s * (0.28 + (PI - 0.3) * (i / 12)), 81.5 + 5.5 * sin((PI / 2) * min(1, i / 7)), T)), (t) => 6.4 - 2.6 * t, 1.1), dots);
      belt(B, 51.4, 5, T + 1.2, white); B.add(rbox(7.4, 6.6, 1.8, 1.1), { at: on(0, 51.4, T + 2.4).p, col: c2, m: { fuzz: 0.2, gloss: 0.2 } }); B.add(rbox(4, 3.2, 2.2, 0.7), { at: on(0, 51.4, T + 2.4).p, col: c, m: { fuzz: 0.2 } }); w.piece(B, onSpine);
      const soft = (n, k) => (a, v) => k * v ** 1.3 * sin(a * n);
      skirt({ y: 51, off: T + 0.6, len: 32, flare: 24, deep: 2.4 }, [[{ bulge: 2.6, fold: soft(14, 1.5), uv: 'cone' }, dots], [{ cut: { off: T - 1, len: 33.8 }, bulge: 2.4, cols: 112, rows: 4, fold: (a, v) => 1.5 * v ** 1.3 * sin(a * 14) + 0.55 * v ** 3 * sin(a * 28) }, { col: '#FBF8F0', m: { fuzz: 0.6, glow: 0.3 } }, { col: '#F1ECDF' }]]);
      return true;
    },
    // ---- Les costumes entiers ----
    queue() { // l'habit : ouvert sur un gilet blanc, court devant, deux pans derrière
      const cut = (y) => 6.4 + 0.26 * max(0, 84 - y), satin = { col: light(c, 0.05), pat: 'satin2', uv: flat, m: { fuzz: 0.2 } }, marcella = { col: c2, c2: '#D9D3C4', pat: 'perdrix', m: { fuzz: 0.4 } }, yv = 62, vee = (y) => (8.4 * max(0, y - yv)) / (88 - yv);
      cloth((g, x, y, z, a) => (g === ARM ? max(32 - a, -2) : g < BUST || g > LEG ? OUT : min(88 - y, y - (z > 0 ? 49.6 - 0.22 * abs(x) : 45), z > 0 ? (abs(x) - cut(y)) * 0.95 : 99)), lift(T), { col: c, pat: 'tissu', m: { fuzz: 0.5 } });
      cloth((g, x, y, z) => (g !== BUST && g !== LEG ? OUT : min(86 - y, z + 2, y - (40.4 - W + 0.5 * min(4, abs(abs(x) - 5))), y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), (x, y) => 1.6 + ss(50, 45, y + W), marcella); cloth((g, x, y, z) => (g !== BUST || z < 2 ? OUT : min(vee(y) + 3.4 - abs(x), y - yv + 5, 88 - y)), () => 1, { col: '#FBF9F2', pat: 'coton', m: { fuzz: 0.25 } });
      const B = builder(); shirt(B, { col: '#FBF9F2' }, 4); kit.bowTie(B, '#FBF9F2', 0.7, 83, 2.2); for (const s of [-1, 1]) B.add(plate(8, 18, (u, v) => { const top = 81 - 2.4 * sin(PI * min(1, u * 1.3)) + 3.4 * u * u, y = top + (52 - top) * v; return at(s, cut(y) - 0.5 + u * 6.6 * max(0, 1 - v ** 2.4) ** 0.8, y, T + 0.5 + 1.1 * sin(PI * (0.12 + 0.8 * u))); }, 1), satin); collar(B, T, satin, { a0: 0.55 });
      for (const y of [59, 54.4, 49.8]) button(B, on(0, y, 1.9), 1.2, '#F4EEE2'); for (const y of [56.6, 51.6]) for (const s of [-1, 1]) button(B, at(s, cut(y) + 3, y, T + 0.4), 1.4, dark(c, 0.2)); w.piece(B, onSpine);
      const tail = (from, to) => ({ from, to, cols: 22, rows: 8, uv: 'ring', hem: (a) => 0.16 * (1 - sin(PI * min(1, max(0, (a - from) / (to - from))))) ** 2 }); skirt({ y: 50, off: T - 0.2, len: 37, flare: 9, deep: 1.2 }, [[tail(PI - 1.12, PI - 0.05), { col: c, m: { fuzz: 0.5 } }, { col: '#3A3740' }], [tail(PI + 0.05, PI + 1.12), { col: c, m: { fuzz: 0.5 } }, { col: '#3A3740' }]]);
      return true;
    },
    capitaine() { // croisée, marine ; des galons d'or aux poignets, des épaulettes
      const yv = 63, vee = jacket({ yv, pat: 'tissu', wide: 8 }), B = builder(), st = { col: light(c, 0.06), m: { fuzz: 0.45 } }; shirt(B, { col: '#FBF9F2' }); bits.tie(B, { col: '#17161C', m: { fuzz: 0.3, gloss: 0.12 } }, false); collar(B, T, st, { a0: 0.55 }); lapels(B, { vee, yv, wide: 7.4, peak: 3.2 }, st);
      doubled(B, yv, [[60, 8], [51.8, 6.8], [43.6, 6.8]], 2.2, GOLD, true); stuck(B, at(-1, 11.2, 68.4, T + 0.6), () => { for (const [x, y, col] of [[-3, 0, '#8A1233'], [0, 0, '#F4F1EA'], [3, 0, '#1E4F7C']]) B.add(rbox(2.8, 2, 0.9, 0.3), { at: [x, y, 0], col, m: { fuzz: 0.4, glow: 0.3 } }); }); w.piece(B, onSpine); cuffs([0.66, 0.74, 0.82], 9.4, 0.8, { col: GOLD, m: { fuzz: 0.3, gloss: 0.62, glow: 0.3 } });
      for (const s of [-1, 1]) { const E = builder(); E.group({ at: [s * 17.6, 86.6, 0], rot: [0, 0, s * -30] }, () => { E.add(rbox(11.6, 1.8, 7.4, 0.8, [3, 1, 2]), { col: c, m: { fuzz: 0.4 } }); for (const z of [-3.1, 3.1]) E.add(rbox(11.8, 1, 0.9, 0.4), { at: [0, 0.8, z], ...goldy }); E.add(rbox(1.2, 1.2, 6.4, 0.4), { at: [s * 4.8, 0.9, 0], ...goldy }); E.add(rbox(1.2, 1.2, 6.4, 0.4), { at: [s * 2.4, 0.9, 0], ...goldy }); }); w.piece(E, s < 0 ? 'armL' : 'armR'); } return true;
    },
    palace() { // la robe de chambre : satin matelassé, grand col châle, une cordelière à glands
      const yv = 58, vee = (y) => (8.6 * max(0, y - yv)) / (88 - yv), quilt = { col: c, c2, pat: 'matelasse', m: { fuzz: 0.25 } }, soft = { col: '#E9DBBB', pat: 'satin2', uv: flat, m: { fuzz: 0.35 } }, B = builder();
      cloth((g, x, y, z, a) => (g === ARM ? min(a - 24.6, 33.4 - a) : OUT), (x, y, z, d) => T + 1.1 + 0.3 * ss(3, 0, d), { col: '#E9DBBB', pat: 'satin', m: { fuzz: 0.35 } });
      cloth((g, x, y, z, a) => (g === ARM ? 32 - a : g !== BUST ? OUT : min(88 - y, y - 45, z > 0 && y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), lift(T), quilt); shawl(B, { vee, yv, wide: 9.4 }, soft);
      const cord = { col: c2, m: { fuzz: 0.5, gloss: 0.2 } }; for (const d of [-1, 1]) B.add(ringTube(ring(72, (a) => on(a, 51.6 + d * 0.95 * sin(a * 24), T + 1.6 + 0.8 * cos(a * 24)).p), 0.95, 6), cord); stuck(B, on(0.16, 51.4, T + 2.8), () => { for (const s of [-1, 1]) B.add(tube(curve([[0, 0, 0.4], [s * 3.6, 2.6, 1], [s * 6.6, 0.4, 1], [s * 3.4, -1.4, 1], [0, 0, 0.8]], 16), 0.95, 6), cord); B.add(ball(1.9, 10), { at: [0, 0, 1.4], ...cord }); }); w.piece(B, onSpine);
      skirt({ y: 51, off: T + 0.2, len: 41, flare: 10, deep: 1 }, [[{ cols: 72, rows: 12, bulge: 1.2, fold: (a, v) => 1.1 * v * sin(a * 7), uv: 'ring' }, { ...quilt, pat: 'matelasse2' }, { col: '#D9C79E' }]]);
      const S = builder(), sk = kit.skirt; S.add(ribbon(Array.from({ length: 13 }, (_, i) => skirtAt(sk, on, 0.3 + 0.1 * sin((i / 12) * 2), 0.02 + 0.95 * (i / 12), 2.2 + 0.9 * sin(PI * (i / 12)))), 4.4, 0.9), { ...soft, uv: (p, s) => s }); for (const [d, l] of [[0.06, 0.4], [0.24, 0.5]]) { S.add(tube(Array.from({ length: 8 }, (_, i) => skirtAt(sk, on, 0.16 + d * (i / 7), l * (i / 7), 3.2 + 0.6 * sin(i)).p), 0.8, 6), cord); const e = skirtAt(sk, on, 0.16 + d, l + 0.02, 3.4); stuck(S, e, () => { S.add(ball(1.7, 10), cord); S.add(tube([[0, -0.6, 0], [0, -3.4, 0.2], [0, -7.6, 0.2]], (t) => 1.6 + 1.2 * t, 10), { col: light(c2, 0.12), m: { fuzz: 0.8 } }); }); }
      for (const s of [-1, 1]) S.add(plate(8, 7, (u, v) => skirtAt(sk, on, s * 1.12 + (u - 0.5) * 0.44, 0.14 + 0.26 * v, 2.4 + 0.5 * sin(PI * u)), 1), { ...quilt, pat: 'matelasse2', uv: flat }), S.add(ribbon(Array.from({ length: 7 }, (_, i) => skirtAt(sk, on, s * 1.12 + (i / 6 - 0.5) * 0.46, 0.14, 3)), 3.2, 1), { ...soft, uv: (p, q) => q }); w.piece(S, hangs); return true;
    },
    folles() { // brodée de perles, la taille basse, trois étages de franges
      const beads = { col: c, c2, pat: 'perles', m: { fuzz: 0.15 } }, B = builder(); cloth((g, x, y, z) => (g !== BUST ? OUT : min(y - 42, (z > 0 ? 71 + 1.05 * abs(x) : 74 + 0.5 * abs(x)) - y, 87.6 - y)), lift(T), beads);
      for (const s of [-1, 1]) B.add(ribbon(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = s * (0.86 + 1.5 * t); return on(a, 80.4 + 6.4 * sin(PI * t) ** 0.8, T + 0.1); }), 3.2, 1), { ...beads, pat: 'perles2' }); belt(B, 46.4, 4.4, T + 0.8, { col: c2, m: { fuzz: 0.1, gloss: 0.62 } }, 1.2); stuck(B, on(0.7, 46.4, T + 2), () => { B.add(ball(2.9, 14, 0.5), { rot: [90, 0, 0], col: '#F4EEE2', m: { gloss: 0.6 } }); for (let i = 0; i < 9; i++) { const e = (i / 9) * 2 * PI; B.add(ball(0.75, 7), { at: [3.6 * sin(e), 3.6 * cos(e), 0], ...goldy }); } }); w.piece(B, onSpine);
      const strands = (a, v) => 0.75 * abs(sin(a * 44)) + 0.9 * v * sin(a * 9 + v * 4), tier = (len, off, col) => [{ cut: { len, off }, cols: 264, rows: 3, th: 0.9, fold: strands, hem: (a) => 0.05 + 0.05 * sin(a * 88) }, { col, c2: dark(col, 0.2), pat: 'satin2', m: { fuzz: 0.3, glow: len > 20 ? 0 : 0.3 } }];
      skirt({ y: 45, off: T + 1.6, len: 24, flare: 9, deep: 1 }, [tier(9.5, T + 1.7, light(c, 0.18)), tier(17, T + 0.8, light(c, 0.08)), [...tier(24, T - 0.1, c), { col: dark(c, 0.3) }]]); return true;
    },
    miniboss() { // le trois-pièces en velours de nuit, semé de petites pattes d'or ; le manteau sur les épaules
      const yv = 58, vee = jacket({ yv, wide: 9.4, pat: 'pattes', m: { fuzz: 1 } }), B = builder(), sat = { col: dark(c, 0.35), pat: 'satin2', uv: flat, m: { fuzz: 0.2 } }; shirt(B, { col: '#FBF7EC' }); bits.cravat(B, { col: '#F7F0DF', c2: '#E4D3A6', pat: 'satin2', m: { fuzz: 0.25 } }, 'patte'); shawl(B, { vee, yv, wide: 8 }, sat); piping(B, vee, yv, 8);
      button(B, on(0, 53.6, T + 0.7), 2.2, GOLD, true); button(B, on(0, 45.6, T + 0.7), 2.2, GOLD, true); pocket(B, 11.6, 67.2, { col: '#F7F0DF', m: { fuzz: 0.3, gloss: 0.2 } }); w.piece(B, onSpine); cuffs([0.82], 9.5, 0.75, goldy); chief(); return true;
    },
    minirobe() { // la même étoffe, en robe
      const yv = 68, vee = (y) => (8 * max(0, y - yv)) / (88 - yv), st = { col: c, c2, pat: 'pattes', m: { fuzz: 1 } }, B = builder(), sat = { col: dark(c, 0.35), pat: 'satin2', uv: flat, m: { fuzz: 0.2 } };
      cloth((g, x, y, z, a) => (g === ARM ? 32 - a : g !== BUST ? OUT : min(88 - y, y - 45, z > 0 && y > yv ? (abs(x) - vee(y)) * 0.97 : 99)), lift(T), st); cloth((g, x, y, z) => (g !== BUST || z < 2 ? OUT : min(vee(y) + 3.4 - abs(x), y - yv + 5, 88 - y)), () => 1, { col: '#FBF7EC', pat: 'coton', m: { fuzz: 0.3 } });
      bits.cravat(B, { col: '#F7F0DF', c2: '#E4D3A6', pat: 'satin2', m: { fuzz: 0.25 } }, 'patte'); shawl(B, { vee, yv, wide: 6.6 }, sat); piping(B, vee, yv, 6.6); for (const y of [64.4, 58.4]) button(B, on(0, y, T + 0.6), 1.9, GOLD, true); belt(B, 51.4, 4.4, T + 1.1, { col: GOLD, pat: 'satin2', c2: '#F4DE9E', m: { fuzz: 0.2 } }); buckle(B, on(0, 51.4, T + 2.4), 7.6, 6.8); w.piece(B, onSpine); cuffs([0.82], 9.2, 0.75, goldy);
      const fold = (a, v) => 2 * v ** 1.2 * sin(a * 12); skirt({ y: 51, off: T + 0.5, len: 36, flare: 23, deep: 2.4 }, [[{ cols: 120, bulge: 3, fold, uv: 'cone' }, { ...st, pat: 'pattes2' }, { col: '#B98E42' }], [{ v0: 0.915, cut: { off: T + 0.95 }, cols: 120, rows: 2, bulge: 3, fold }, { col: GOLD, pat: 'satin2', c2: '#F4DE9E', m: { fuzz: 0.2 } }]]); chief({ wide: 36, low: 45 }); return true;
    },
  };
  // Une chaîne : un tube fait de petits maillons.
  function ringOpen(pts, r = 0.62) { return tube(curve(pts, pts.length * 3), (t) => r * (0.62 + 0.46 * abs(sin(t * pts.length * PI * 0.9))), 6); }
  function buckle(B, q, x, y, hide) { stuck(B, q, () => { B.add(rbox(x, y, 1.6, 0.8), hide ? { ...hide, col: dark(hide.col, 0.12) } : brass); B.add(rbox(x * 0.56, y * 0.5, 2, 0.5), { col: dark(hide ? hide.col : c, 0.5), m: { glow: 0.3 } }); B.add(rbox(x * 0.5, 0.9, 2.5, 0.35), { at: [x * 0.12, 0, 0], ...brass }); }); }
  // Un filet d'or au bord d'un col châle.
  function piping(B, vee, yv, wide) { for (const s of [-1, 1]) B.add(tube(curve([0.02, 0.16, 0.34, 0.52, 0.7, 0.86, 0.98].map((q) => { const y = 84 - (84 - yv) * q; return at(s, vee(y) - 0.6 + wide * (0.8 + 0.3 * sin(PI * q)) * max(0.02, 1 - q ** 3.2) ** 0.7, y - 1, T + 1.3).p; }), 26), 0.5, 5), goldy); }
  // Le manteau du chef : du velours, une doublure vieil or, un grand col de laine crème, une chaîne et son grelot.
  function chief(cut) {
    const M = mantle({ out: { col: '#171A2E', c2: GOLD, pat: 'velours2', m: { fuzz: 1 } }, inside: { col: '#B08A3E', pat: 'satin2', c2: '#E2C67E' }, wide: 38, low: 11, fold: 1.5, ...cut }), { E } = M, wool = { col: '#F3E8D2', m: { fuzz: 1 } };
    for (const s of [-1, 1]) { E.add(tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = PI + 0.05 - (PI - 0.93) * t; return on(s * a, 88.4 - 1.4 * cos(a) - 4.4 * ss(0.5, 0, t) - 6.4 * ss(0.55, 1, t), T + 3.4 + 0.5 * sin(t * 13)).p; }), (t) => 5.2 * sqrt(max(0.05, 1 - max(0, (t - 0.8) / 0.2) ** 2)) + 0.4 * sin(t * 31 + s), 12), wool); E.add(tube(Array.from({ length: 12 }, (_, i) => M.edge(s, 0.09 + 0.9 * (i / 11), 0.2).p), 0.7, 6), goldy); }
    M.braid(4.4, { col: GOLD, pat: 'satin2', c2: '#F4DE9E', m: { fuzz: 0.2 } }); M.done(); const X = builder(), a = at(-1, 14.4, 79, T + 5).p, b = at(1, 14.4, 79, T + 5).p, mid = on(0, 65.4, T + 3.4).p; X.add(ringOpen(Array.from({ length: 21 }, (_, i) => { const t = i / 20, k = 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t, a[1] - (a[1] - mid[1]) * k, a[2] + (mid[2] - a[2]) * k ** 0.6]; }), 0.8), goldy);
    X.add(ball(3.1, 14), { at: [mid[0], mid[1] - 3.4, mid[2] + 0.8], col: GOLD, m: { gloss: 0.75 } }); X.add(ringTube(ring(16, (q) => [mid[0] + 3.15 * sin(q), mid[1] - 3.6, mid[2] + 0.8 + 3.15 * cos(q)]), 0.36, 5), { col: '#B98A38', m: { gloss: 0.7, glow: 0.3 } }); X.add(rbox(0.8, 2.2, 1.4, 0.35), { at: [mid[0], mid[1] - 5.2, mid[2] + 3.1], col: '#2B1C18', m: { glow: 0.3 } });
    w.piece(X, 'x0'); mount.x0 = { at: [0, 80, 12], to: 'chest', k: 90, c: 5, gain: 0.7, stow: 'lie', tip: [mid[1] - 6.5 - 80, mid[2] + 0.8 - 12] }; // (tip : le bas du grelot, depuis son attache ; à sa table, il s'y pose)
  }
  // La cape de l'opéra : noire, doublée de rubis, un col droit, une agrafe d'or.
  function cape() {
    const M = mantle({ out: { col: o.cape, pat: 'velours2', m: { fuzz: 0.9 } }, inside: { col: o.cape2, c2: light(o.cape2, 0.2), pat: 'satin2' }, wide: 40, low: 11, fold: 2.1 }), { E } = M, L = { col: o.cape2, pat: 'satin2', c2: light(o.cape2, 0.2), m: { fuzz: 0.2, glow: 0.3 } };
    for (const s of [-1, 1]) { const up = (off) => (u, v) => { const a = PI - (PI - 0.92) * u, q = on(s * a, 88 - 1.5 * cos(a), T + 1.6), h = (10.4 - 2.2 * u ** 3) * v; return { p: [q.p[0] * (1 + 0.16 * v) + q.n[0] * off, q.p[1] - 5.8 + h, q.p[2] * (1 + 0.16 * v) + q.n[2] * off], n: [q.n[0], 0, q.n[2]] }; }; E.add(plate(20, 5, up(0.5), 1), { col: o.cape, m: { fuzz: 0.9 } }); E.add(plate(20, 5, up(-0.5), 0.8), L); }
    M.done(); const X = builder(), p = [-1, 1].map((s) => at(s, 12.4, 83.6, T + 2.4).p); X.add(ringOpen(Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = 4 * t * (1 - t); return [p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] - 5.4 * k, p[0][2] + (on(0, 78, T + 3.4).p[2] - p[0][2]) * k ** 0.6]; }), 0.7), goldy); for (const q of p) X.add(ball(2.1, 12, 0.7), { at: q, col: GOLD, m: { gloss: 0.75 } }); w.piece(X, () => [['chest', 1]]);
  }
  return { top: () => { if (!TOPS[o.top]) return false; TOPS[o.top](); if (o.glove) cloth((g, x, y, z, a) => (g === ARM ? a - 27 : OUT), () => 1.25, { col: o.glove, m: { fuzz: 0.35 } }); if (o.cape) cape(); return true; }, legs: bits.legs, feet: bits.feet, socks: bits.socks, neck: bits.neck, bag: bits.bag };
}
