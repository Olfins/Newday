// La collection Skater, en volume (home.js, collections.js) : tout est ample, et l'ampleur vient de la coupe. Comme les autres
// vêtements (wear.js) : ce qui touche le corps est découpé dans sa peau, le reste est cousu sur ses os. Module pur.
import { ball, grid, rbox, ss, tube } from './geo.js';
import { builder, curve, dark, light, onSpine, ribbon, ring, ringTube } from './sew.js';
import { across, deepen, tailor, unit } from './tailor.js';

const { abs, atan2, cos, sin, hypot, round, sign, max, min, PI } = Math, BUST = 2, ARM = 3, LEG = 4, OUT = -60;
// Leur épaisseur : ce qui se porte par-dessus (un sac, un collier) s'en écarte d'autant.
export const SKATER_THICK = { xxl: 2 };
// Les pantalons si larges qu'ils tombent sur la chaussure : ils se cousent avant elle (wear.js).
export const LOOSE = new Set(['baggy']);

// kit : ce que prépare clothes (wear.js). Chaque fonction rend vrai si elle a su coudre la pièce.
export function skaterWear(kit) {
  const { W, G, w, on, cloth, hem, waist, wave, thick: T } = kit, o = deepen(kit.o), { topC: c, topC2: c2 } = o;

  // ---------- Les hauts ----------
  // L'encolure d'un t-shirt, coupée en rond autour du cou : le dessus de l'épaule est presque plat, une coupe à hauteur fixe y hésiterait.
  // neckline : sa hauteur, tout autour ; low : de combien elle descend devant.
  const neckline = (a, low = 6.4) => 89 + 0.5 * W - (low + 0.5 * W) * max(0, cos(a)) ** 1.3, NECK = 13.9 + 0.75 * W;
  const neck = (x, y, z, low) => max(neckline(atan2(x, z), low) - y, (hypot(x, z) - NECK) * 0.8 - 4 * max(0, z / hypot(x, z)) ** 2);
  // Sur les côtés, sa joue touche l'épaule : là, le tissu s'amincit vers son bord (d) pour ne pas se froisser dans le pli.
  // Pareil sous la manche d'un chat rond, où le bras (arm : sa part) est posé contre le ventre ; et ses flancs remplissent déjà le vêtement (fill).
  const tuck = (x, y, d, arm = 0) => 1 - 0.9 * ss(76, 83, y) * ss(5, 0, d) - 0.85 * ss(18, 23, ((abs(x) - 20) * 22 + (83 - y) * 36) / 42) * ss(0.02, 0.16, arm);
  const fill = (x, y) => 1 - 0.2 * min(3, W) * ss(12, 24, abs(x)) * ss(76, 68, y) * ss(38, 46, y);
  const collar = (off, wide, st, low) => { const B = builder(); B.add(ribbon(ring(44, (a) => on(a, neckline(a, low) - 0.5, off)), wide, 1.1, true), st); w.piece(B, onSpine); };
  const TOPS = {
    xxl() { // il tombe droit, du ventre aux cuisses ; dessous, un t-shirt rayé à manches longues
      const tucked = kit.o.legs === 'jupe', low = tucked ? hem : 32 - W, room = (x, z) => max(0, 0.95 - hypot(x / (26 + W), z / (20 + W))); // (room : la place entre son ventre et le tissu)
      const D = (g, x, y, z, a) => (g === ARM ? min(20.5 - a, 60) : g < BUST || g > LEG ? OUT : min(neck(x, y, z), y - low - (tucked ? 0 : 13 * room(x, z))));
      cloth(D, (x, y, z, d, arm) => tuck(x, y, d, arm) * (arm > 0.5 ? 1.7 + 3.1 * ss(18, 3, d) + 0.25 * sin(d * 1.1) * ss(12, 4, d) : max((T + wave(x, y, z) + 1.3 * ss(82, 62, y) * min(1, abs(z) / 12)) * fill(x, y) + (tucked ? 0 : 19 * room(x, z) * ss(62, 42, y) + 0.7 * ss(46, 34, y) * sin(atan2(x, z) * 7 + 0.6)), LOOSE.has(o.cut) && !tucked ? wide(x, y, z) + 1.1 : 0)) + 0.35 * ss(3, 0, d), { col: c, c2, pat: 'grimace', m: { fuzz: 0.5 } }, { web: 5 });
      cloth((g, x, y, z, a) => (g === ARM ? min(32.4 - a, a - 12) : OUT), (x, y, z, d) => 1.1 + (d < 2.6 ? 0.55 : 0) + 0.2 * sin(d * 1.3) * ss(14, 5, d), { col: c2, c2: c, pat: 'bandes', m: { fuzz: 0.45 } }, { more: [2.6, 3] });
      collar(T - 0.5, 3.2, { col: dark(c, 0.16), m: { fuzz: 0.5 } }); return true;
    },
  };
  const top = () => !!TOPS[o.top] && TOPS[o.top]();

  // ---------- Les bas larges ----------
  // Un tuyau par jambe, autour d'un axe (a : 0 devant, PI / 2 dehors). Jusqu'au tibia, il est découpé dans sa peau et s'en écarte jusqu'à girth ;
  // plus bas, il retombe en plis (stack) : par terre derrière ; devant, sur ce qu'il a au pied (REST : de combien l'ourlet y monte, entre
  // quels angles, en cosinus, et de combien le premier pli s'écarte de la chaussure). Ses pieds s'écartent un peu (stance) : les deux jambes ne se touchent jamais.
  const AXIS = 13.7, ZERO = 0.3, round2 = (x, z) => atan2(abs(x) - AXIS, z - ZERO), girth = (a) => 13.3 + 1.5 * max(0, sin(a)) ** 1.5 + 0.9 * max(0, -cos(a)) - 0.8 * max(0, -sin(a)) ** 2;
  // l'épaisseur du haut des jambes, des hanches (ajustées) aux genoux (au large)
  const wide = (x, y, z) => { const a = round2(x, z), k = ss(39, 27, y), full = max(1.6, girth(a) - hypot(abs(x) - AXIS, z - ZERO) + 0.4 * sin(y * 0.95 + a * 1.5 + sign(x)) * ss(30, 20, y)); return 1.5 + 1.1 * ss(41, 34, y) * (1 - k) + (full - 1.5) * k; };
  // Aux hanches, il s'écarte de la peau tout droit ; plus bas, autour de la jambe : l'entrejambe reste fermé.
  const around = (x, y, z, n) => { const k = ss(39, 32, y) * ss(1, 4, abs(x)), dx = x - sign(x) * AXIS, dz = z - ZERO, r = hypot(dx, dz) || 1; return unit([n[0] + (dx / r - n[0]) * k, n[1] * (1 - k), n[2] + (dz / r - n[2]) * k]); };
  const REST = { skate: [14, 0, 0.88, 1.8] }, [rise, side, flat, lift] = o.feet ? REST[o.feet] || [11.4, 0.1, 0.8, 0.8] : [9.3, 0.45, 0.95, 0], low = (c) => 2.1 + rise * ss(side, flat, c); // (low : la hauteur de l'ourlet)
  // Les plis : en haut ils suivent le tibia, l'ourlet repose sur le pied.
  const onHem = (lip) => (x, y, z) => { const h = low(cos(round2(x, z))), k = ss(0, 0.9, (y - h) / (lip(x, z) - h)), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; };
  function baggy() {
    const st = { col: o.legsC, c2: o.legsC2, pat: 'delave', m: { fuzz: 0.4 } }, lip = (x, z) => { const a = round2(x, z); return 16.6 + 1.9 * cos(a) + lift * max(0, cos(a)) ** 1.5 + 0.5 * sin(3 * a + (x < 0 ? 0 : 2)); };
    cloth((g, x, y, z) => (g === BUST || g === LEG ? min(waist - y, g === LEG || y < 34 ? y - lip(x, z) : 99) : OUT), (x, y, z) => wide(x, y, z) + (waist - y < 3.8 ? 0.4 : 0) + wave(x, y, z) * 0.5, st, { hem: false, way: around });
    const B = builder(); for (const s of [-1, 1]) { B.add(stack(s, lip), { ...st, uv: (p, q) => q }); B.add(stack(s, lip, true), { ...st, col: dark(o.legsC, 0.4), uv: (p, q) => q, m: { ...st.m, glow: 0.3 } }); } w.piece(B, onHem(lip), null, true);
    if (!o.top) belt(st, 2.2); kit.stance = 13.3 * G.leg[1] + 0.5; return true;
  }
  // La ceinture d'un pantalon porté sans haut : ses passants, et un bouton de cuivre à la patte.
  function belt(st, off) {
    const { button } = tailor(on), B = builder(); for (const a of [-2.7, -1.75, -0.8, 0.8, 1.75, 2.7]) B.add(ribbon([waist + 0.4, waist - 1.2, waist - 2.8, waist - 4.4].map((y) => on(a, y, off + (y > waist || y < waist - 4 ? 0 : 0.5))), 1.7, 0.7), { ...st, uv: ([x, y]) => [x, y] , pat: null, m: { ...st.m, glow: 0.3 } });
    button(B, on(0, waist - 2, off + 0.2), 1.6, '#B98A48', true); w.piece(B, onSpine);
  }
  // Le bas d'une jambe large : elle s'empile en plis (un devant, trois ou quatre derrière), puis l'ourlet ; inside : sa doublure. lip : où s'arrête
  // le haut. uv : [où l'on est autour, la distance à l'ourlet].
  function stack(s, lip, inside = false) {
    const n = 40, out = inside ? 0 : 20, inn = inside ? 6 : 2, top = (a) => lip(s * (AXIS + 6 * sin(a)), ZERO + 6 * cos(a)) + 2.4;
    const g = grid(n, out + inn, (u, v) => {
      const a = u * 2 * PI, i = round(v * (out + inn)), t = inside ? 1 : min(1, i / out), up = max(0, i - out) / inn, h = low(cos(a)), y = top(a) + (h - top(a)) * t;
      const fold = abs(sin(PI * ((top(a) - y) / 4.7 + 0.16 * sin(2 * a + s)))) ** 0.8, r = girth(a) - 1.4 + 2.1 * fold * ss(0, 0.14, t) * ss(0.4, 5, y - h) - (inside ? 0.7 + 0.4 * up : 0.7 * up), hem = inside ? (top(a) + 1 - h) * up : -0.3 * sin(PI * up); // (près de l'ourlet, il tombe droit)
      return [s * (AXIS + r * sin(a)), y + hem + 0.5 * sin(3 * a + s) * ss(0.2, 0.6, t) * (1 - ss(0.8, 1, t)), ZERO + r * cos(a)];
    }, { closeU: true, flip: inside ? s < 0 : s > 0 });
    for (let j = 0; j <= out + inn; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; g.UV[(j * n + i) * 2 + 1] = inside ? 4 : max(1, min(12, (top(a) - low(cos(a))) * (1 - j / out))); }
    return g;
  }
  const legs = () => (o.cut === 'baggy' ? baggy() : false);

  // ---------- Les chaussures ----------
  // Une grosse chaussure est d'une pièce : elle suit le pied ; seul son col, derrière, suit un peu la jambe.
  const onShoe = (x, y, z) => { const k = 0.8 * ss(6, 17, y) * ss(9, -2, z), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; };
  const onTongue = (x, y) => { const k = 0.6 * ss(11, 20, y), n = x < 0 ? 'L' : 'R'; return [['shin' + n, k], ['foot' + n, 1 - k]]; }; // (sa languette, elle, monte contre la jambe)
  function feet() {
    if (o.feet !== 'skate') return false; const F = o.feetC, gum = '#B78650', sole = 4.3, tall = 13.4, lace = { col: o.feetC2, m: { fuzz: 0.4, glow: 0.3 } }, B = builder(), M = builder();
    cloth((g, x, y) => (g === LEG ? tall - y : OUT), (x, y, z) => (y < sole ? 3.3 : 2.5 + 0.7 * ss(4.6, 8, y) * ss(16, 11, y) + 0.5 * ss(9, 14, z)), { col: F, c2: gum, pat: 'skate', m: { fuzz: 0.55 }, at: onShoe }, { more: [tall - sole - 0.35, tall - sole + 0.35], floor: 0.02 });
    for (const s of [-1, 1]) {
      const at = [s * 14.2, 0, 0];
      B.add(ringTube(ring(28, (a) => [9.3 * sin(a), 12.7 + 0.8 * cos(a) - 1.4 * max(0, cos(a)) ** 6, -0.2 + 9.2 * cos(a)]), 2.3, 9), { at, col: dark(F, 0.1), m: { fuzz: 0.6 } }); // le col, rembourré
      M.group({ at: [s * 14.2, 15.6, 10.4], rot: [-9, 0, 0] }, () => { M.add(rbox(11, 13, 5, 2.3, [3, 3, 1], 4), { col: light(F, 0.22), m: { fuzz: 0.6 } }); M.add(rbox(5.8, 3.2, 0.9, 0.4), { at: [0, 3.2, 2.5], col: '#E4472F', m: { fuzz: 0.3, glow: 0.3 } }); }); // la languette
      for (const z of [9.6, 11.9, 14]) B.add(ribbon(across(s, z, 0.62, 3.5, 9), 1.75, 1.2), lace);
      for (const q of [-1, 1]) { B.add(tube(curve([[0, 0, 0], [q * 2.4, 1.7, 0.3], [q * 5.2, 1.9, 1], [q * 6.6, 0.1, 1.7], [q * 4.8, -1.5, 1.9], [q * 2.2, -0.9, 1.3], [0, 0, 0.6]], 18), 0.85, 7), { at: [s * 14.2, 14.7, 12.5], ...lace }); B.add(tube(curve([[0, 0, 0], [q * 1.4, -1.2, 1.6], [q * 2.5, -3, 2.7], [q * 4, -4.2, 3]], 8), 0.75, 6), { at: [s * 14.2, 14.4, 13], ...lace }); }
      B.add(ball(1.5, 10), { at: [s * 14.2, 14.7, 13.2], ...lace }); B.add(rbox(4.2, 5.2, 1.6, 0.7), { at: [s * 14.2, 9.4, -10.9], rot: [-8, 0, 0], col: '#E4472F', m: { fuzz: 0.3, glow: 0.3 } });
    }
    w.piece(B, onShoe); w.piece(M, onTongue); return true;
  }
  return { top, legs, feet };
}
