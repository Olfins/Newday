// Les collections Boss, suite (bossWear.js) : les chapeaux et les lunettes, en volume. hats.js les appelle : tout se pose autour
// du crâne, les oreilles passent par le bord ou restent libres, et rien ne descend jamais devant ses yeux. Module pur.
import { deepen } from './bossBits.js';
import { ball, rbox, ss, tube } from './geo.js';
import { curve, dark, GOLD, light, plate, ribbon, ring, ringTube } from './sew.js';

const { abs, cos, sin, sqrt, max, min, exp, sign, PI } = Math, IVORY = '#F6F2E7', goldy = { col: GOLD, m: { gloss: 0.72, glow: 0.3 } };

// Où un chapeau se pose : le rayon et la hauteur de sa base sur le crâne (un œuf de 73 × 60), la largeur de sa calotte à hauteur d'oreilles, et sa plus petite taille.
const SEAT = { homburg: [31, 16.4, 34], fedora: [31, 16.4, 32], detective: [35.4, 9.6, 35], cloche: [35.4, 6.4, 34, 0.74], canotier: [27.6, 19.8, 30.4], capeline: [31.4, 16, 34.2, 0.68], capitaine: [32.6, 11.4, 35] }, dome = (R) => 30 * sqrt(max(0, 1 - (R / 36.5) ** 2));

// kit : { o (ce qu'il porte), B (ce qui tient à la tête), E (ce qui se balance), kx, kz (l'ovale de son crâne), on (un point de sa peau),
// cap (une pièce tournée), sway (ce qui se balance, d'où), room (la place entre ses oreilles) }. Vrai si ce chapeau est d'ici.
export function bossHats({ o: worn, B, E, kx, kz, on, cap, sway: swing, room }) {
  // chaque chapeau se taille entre ses oreilles : sur un petit, ou un chat très rond, il est plus petit et posé plus haut
  const [R0, y0, wide, least = 0.72] = SEAT[worn.hat] || [], size = wide ? max(least, min(1, room / (wide * kx))) : 1, up = wide ? y0 * (1 - size) + dome(R0 * size) - dome(R0) : 0;
  const hat = (rot, fn, to = B, side = 0) => to.group({ at: [0, 119.5, -1], rot }, () => to.group({ at: [side * size, up, 0], size }, fn)), // side : penché, il glisse du côté qui monte
     sway = (x, y, z, ...q) => swing(x * size, y * size + up, z * size, ...q);
  const o = deepen(worn), c = o.hatC, r = o.hatC2, felt = { fuzz: 0.8 }, satin = { fuzz: 0.2, gloss: 0.3 }, at = (a, R, y) => [R * kx * sin(a), y, R * kz * cos(a)];
  // un ruban autour de la calotte ; un nœud plat sur le côté (a : son angle)
  const band = (r0, y0, h, col, { k = 0, m = satin, ...st } = {}) => cap([[r0 - 0.5, y0], [r0 + 0.8, y0 + 0.4], [r0 + 0.6 - k, y0 + h - 0.4], [r0 - 0.8 - k, y0 + h]], { col, m, ...st }, B, 48);
  const bow = (a, R, y, h, col, m = satin, w = 6.6) => B.group({ at: at(a, R, y), rot: [0, (a * 180) / PI, 0] }, () => { for (const s of [-1, 1]) B.add(rbox(w, h, 1.7, 0.8), { at: [s * (w * 0.52), 0, 0], rot: [0, s * 9, s * 5], col, m }); B.add(rbox(3, h * 1.06, 2.5, 0.9), { at: [0, 0, 0.2], col: light(col, 0.1), m }); });
  // un bord : son contour (au rayon R, à la hauteur y) souligné d'un galon
  const edge = (R, y, t, col, m = { fuzz: 0.3, gloss: 0.12 }) => B.add(ringTube(ring(72, (a) => { const p = [R * sin(a), 0, R * cos(a)]; return [p[0] * kx, y(p), p[2] * kz]; }), t, 6), { col, m });
  // une fleur de tissu, ouverte vers nous
  const rose = (S, put, k, col, heart = dark(col, 0.35)) => S.group(put, () => { for (const [n, R, w, z, q] of [[7, 3.5, 2.7, 0, 0], [5, 2, 2.1, 1.1, 0.4], [3, 0.8, 1.4, 1.9, 0.9]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + q; S.add(ball(w * k, 10), { at: [R * k * cos(a), R * k * sin(a), z * k], rot: [0, 0, (a * 180) / PI], scale: [0.86, 1.08, 0.42], col: light(col, 0.09 * z), m: { fuzz: 0.7 } }); } S.add(ball(0.9 * k, 8), { at: [0, 0, 2.6 * k], col: heart, m: { fuzz: 0.5, glow: 0.3 } }); });
  // une plume : ses barbes, et sa tige
  const plume = (S, pts, n, w, col, tip = col) => { const L = curve(pts, 22), q = L.map((p) => ({ p, n })); S.add(ribbon(q, (t) => w * (0.16 + 0.84 * sin(PI * min(1, t * 0.8 + 0.12)) ** 0.7) * (1 - 0.9 * max(0, t - 0.86) / 0.14) * (0.94 + 0.06 * cos(t * 60)), 0.7), { col, c2: tip, m: { fuzz: 1 } }); S.add(tube(L.map((p) => [p[0] + n[0] * 0.7, p[1] + n[1] * 0.7, p[2] + n[2] * 0.7]), (t) => 0.5 * (1 - 0.7 * t), 5), { col: dark(col, 0.25), m: { glow: 0.3 } }); };

  const HATS = {
    // ---- Conseil d'administration ----
    homburg() { // un seul creux, de l'avant vers l'arrière ; le bord roulé, bordé du même ruban
      const up = (p) => (5.4 * ss(0.4, 1, abs(p[0]) / 45) - 0.6 * ss(0.6, 1, abs(p[2]) / 45)) * ss(30, 44, sqrt(p[0] ** 2 + p[2] ** 2)), st = { col: dark(c, 0.36), m: { fuzz: 0.6 } };
      hat([-6, 0, 0], () => {
        cap([[31, 16.4], [32.2, 19.4], [32.2, 27], [31, 34], [28, 40.4], [22.6, 45], [15, 47.4], [8, 48.2], [3, 48.3], [0, 48.3]], { ...st, def: [(p) => { p[1] -= 9.6 * exp(-((p[0] / 7.4) ** 2)) * ss(36, 47, p[1]); }] }, B, 56);
        cap([[28.6, 15.6], [33.4, 14.8], [39.6, 15], [43.6, 15.6], [45.6, 17.4], [46, 19], [44.8, 19.4], [42.8, 17.6], [38.8, 16.8], [33.4, 16.7], [28.6, 17.2]], { ...st, def: [(p) => { p[1] += up(p); }] }, B, 56);
        edge(45.5, (p) => 19.4 + up([p[0], 0, p[2]]), 0.9, r); band(32.9, 17, 11.6, r, { k: 0.3, m: { fuzz: 0.35, gloss: 0.12 } }); bow(1.42, 33.7, 23, 9.6, r, { fuzz: 0.35, gloss: 0.12 }, 6);
      });
    },
    // ---- Grand Soir ----
    fedora() { // la calotte pincée devant, le large bord baissé sur le front
      const st = { col: c, m: felt }, slope = (p) => { const R = sqrt(p[0] ** 2 + p[2] ** 2); return ss(31, 47, R) * (-6.4 * ss(4, 44, p[2]) + 8.6 * ss(-6, -44, p[2]) + 1.6 * (abs(p[0]) / 47) ** 2); };
      hat([-7, 0, -4], () => {
        cap([[31, 16.4], [32, 19.4], [31.9, 27], [30.6, 35], [27.4, 42], [21.4, 46.6], [13, 48.6], [6, 49], [0, 49]], { ...st, def: [(p) => { const h = ss(24, 46, p[1]), f = ss(2, 24, p[2]); p[1] += 1.8 * (p[2] / 30) * ss(34, 46, p[1]) - 9 * exp(-((p[0] / 8.4) ** 2)) * ss(38, 48, p[1]) * (0.7 + 0.3 * f); p[0] *= 1 - 0.3 * h * f; }] }, B, 56);
        cap([[28.6, 16], [31.4, 15.7], [39, 15.9], [46.6, 16.6], [47.6, 17.3], [46.6, 18], [39, 17.6], [31.4, 17.5], [28.6, 17.6]], { ...st, def: [(p) => { p[1] += slope(p); }] }, B, 64);
        band(32.7, 17.2, 9, r, { k: 0.2 }); bow(1.36, 33.4, 21.8, 8, r);
      });
    },
    bibi() { // un petit tambour de feutre posé de travers, sa voilette à pois au-dessus des yeux, une fleur et une plume
      const net = { col: dark(c, 0.1), m: { glow: 0.3 } }, top = (u) => 147.6 - 2.4 * u * u, low = (u) => 131.6 + 3.2 * u * u - 0.9 * abs(sin(u * PI * 5)), P = (u, v) => on(0.12 + u * (0.86 - 0.05 * v), low(u) + (top(u) - low(u)) * v, 2.1 + 1.2 * sin(PI * v)).p;
      hat([-13, 0, -13], () => {
        cap([[14.8, 24.4], [16.6, 25], [17.4, 27], [17.6, 32], [17, 36.4], [15.4, 38.4], [11, 39.2], [0, 39.4]], { col: c, m: { fuzz: 1 }, scale: [1, 1, 0.92] }, B, 36); cap([[17, 25.2], [18.1, 25.5], [18.2, 28.4], [17.2, 28.8]], { col: r, m: satin, scale: [1, 1, 0.92] }, B, 36);
        rose(B, { at: [9.6, 32.6, 14.2], rot: [-16, 33, 0] }, 1.32, r); for (const [a, y, z] of [[34, 28.4, 15], [150, 36.8, 13]]) B.add(ball(1, 8), { at: [9.6 + 7.4 * cos((a * PI) / 180), y, z], rot: [0, 30, a], scale: [4.2, 1.9, 0.7], col: '#3E5A45', m: { fuzz: 0.4 } });
      });
      for (const d of [-1, 1]) for (let i = -9; i <= 9; i++) { const L = []; for (let k = 0; k <= 8; k++) { const v = k / 8, u = i / 7 + d * v * 0.44; if (abs(u) <= 1.001) L.push(P(u, v)); } if (L.length > 2) B.add(tube(L, 0.27, 4), net); }
      for (const v of [0.02]) B.add(tube(Array.from({ length: 41 }, (_, i) => P(-1 + i / 20, v)), 0.42, 5), net); for (let i = -6; i <= 6; i++) for (const v of [0.16, 0.5]) { const u = (i + (v > 0.3 ? 0.5 : 0)) / 6.6; if (abs(u) < 0.98) B.add(ball(0.98, 8, 0.7), { at: P(u, v), col: dark(c, 0.1), m: { glow: 0.3 } }); }
      hat([-13, 0, -13], () => { plume(E, [[11, 33, 10], [17, 44, 7], [18, 56, 0], [11, 65, -7], [3, 67, -11]], [0.42, 0.2, 0.88], 7.4, r); }, E); sway(9, 36, 6, 90, 5, -0.8);
    },
    // ---- Week-end au manoir ----
    detective() { // pied-de-poule : une visière devant, une derrière, les rabats noués sur le dessus
      const prof = [[35.4, 9.6], [36.6, 13], [35.8, 20.6], [32.2, 29], [25.8, 36.4], [16, 41.6], [6, 43.8], [0, 44]], st = { col: c, c2: r, pat: 'poule2', m: { fuzz: 0.75 } }, R = (y) => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][1]) i++; const t = (y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t; };
      const hide = { col: r, m: { fuzz: 0.4, gloss: 0.12 } }, peak = (f, u, v) => { const a = (u - 0.5) * 2.1, L = (f > 0 ? 22 : 19) * sqrt(max(0, 1 - (a / 1.07) ** 2)); return [(35 * sin(a) + 4 * v * sin(a)) * kx, 10.8 - ((f > 0 ? 2 : 5) * v + (f > 0 ? 3.8 : 5.6) * v * v) * (L / 21) - 3 * (abs(u - 0.5) * 2) ** 2 * v * (L / 14), f * (35 * kz * cos(a) + L * v)]; };
      const flap = (s, u, v) => { const y = 11 + 31.6 * v ** 0.92, b = (u - 0.5) * 2 * (0.6 + 0.2 * v ** 3) * (1 - 0.72 * ss(0.62, 1, v)); return at(s * (PI / 2) + b, R(y) + 1.5 + 0.9 * sin(PI * v), y + 0.8 * v); };
      hat([-9, 0, 0], () => {
        cap(prof, { ...st }, B, 48); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + PI / 6; B.add(tube(prof.slice(0, 7).map(([q, y]) => at(a, q * 1.006, y)), 0.42, 5), { col: dark(r, 0.25), m: { glow: 0.3 } }); }
        for (const f of [1, -1]) B.add(plate(26, 7, (u, v) => { const q = peak(f, u, v); return { p: q, n: [0, 0.95, 0.3 * f] }; }, 2), { ...st, uv: (p) => [p[0], p[2]] }), B.add(tube(Array.from({ length: 31 }, (_, i) => peak(f, 0.01 + (0.98 * i) / 30, 1)), 1.15, 6), hide);
        for (const s of [-1, 1]) { B.add(plate(10, 12, (u, v) => { const q = flap(s, u, v), l = sqrt(q[0] ** 2 + (q[1] - 8) ** 2 + q[2] ** 2); return { p: q, n: [q[0] / l, (q[1] - 8) / l, q[2] / l] }; }, 1.7), { ...st, uv: (p) => [p[2], p[1]] }); for (const u of [0, 1]) B.add(tube(Array.from({ length: 15 }, (_, i) => flap(s, u, i / 14)), 0.75, 5), hide); }
        B.group({ at: [0, 46.2, 0], rot: [-62, 0, 0] }, () => { const st2 = { col: r, m: { fuzz: 0.4, gloss: 0.14 } }; for (const s of [-1, 1]) { B.add(tube(curve([[0, 0, 0], [s * 5, 4.6, 0.8], [s * 9.4, 2.6, 0.4], [s * 6.4, -1.4, 0.2], [0, 0, 0]], 18), 1.05, 6), st2); B.add(tube(curve([[0, 0, 0.4], [s * 3.4, -4.4, 0.6], [s * 5, -9, 0]], 8), 1, 6), st2); } B.add(ball(2, 10, 0.86), { at: [0, 0, 0.6], ...st2, col: light(r, 0.1) }); });
      });
    },
    cloche() { // une cloche profonde, son petit bord relevé devant, un ruban vieil or, une fleur de feutre et sa plume
      const st = { col: c, m: { fuzz: 0.95 } }, lift = (p) => { const R = sqrt(p[0] ** 2 + p[2] ** 2); p[1] += ss(33, 43, R) * (8.4 * ss(6, 34, p[2]) + 1.4 * ss(-10, -34, p[2])) + 3.4 * ss(12, 34, p[2]) * ss(14, 6, p[1]); };
      hat([-12, 0, 0], () => {
        cap([[35.4, 6.4], [36.8, 9], [37, 14], [35.8, 21], [32, 30], [25.6, 37.4], [16, 42.4], [7, 44.6], [0, 44.8]], { ...st, def: [lift] }, B, 48); cap([[34.6, 7.6], [36.6, 6.2], [40.4, 3.4], [43.4, 1.4], [44.4, 2], [43.6, 3.4], [40.4, 5.8], [37, 8.8], [34.8, 9.6]], { ...st, def: [lift] }, B, 60);
        const y = (a) => 11.6 + 4.8 * max(0, cos(a)) ** 1.4; B.add(ribbon(ring(60, (a) => ({ p: at(a, 37, y(a)), n: [sin(a), 0.08, cos(a)] })), 5.6, 1.5, true), { col: r, c2: light(r, 0.3), pat: 'satin2', m: { fuzz: 0.2 } });
        const F = at(0.86, 37.8, 18.4); plume(B, [[F[0] - 1, 18, F[2] - 2], [F[0] + 1, 28, F[2] - 7], [F[0] - 3, 38, F[2] - 13], [F[0] - 10, 45, F[2] - 18]], [0.84, 0.28, 0.46], 6.6, light(c, 0.3)); rose(B, { at: F, rot: [-8, 48, 0] }, 1.62, light(c, 0.26), r);
      });
    },
    // ---- Riviera ----
    canotier() { // tout est plat : le dessus, les côtés, le bord ; un ruban à trois bandes. Étroit, il tient entre ses oreilles même penché
      const st = { col: c, pat: 'paille', uv: (p, s) => [s[0] * 0.02, s[1] * 0.02], m: { fuzz: 0.3 } }; hat([-8, 0, -4], () => {
        cap([[27, 19.8], [27.5, 20.4], [27, 36.4], [26.3, 38], [24.6, 38.7], [17, 38.8], [8.5, 38.8], [0, 38.8]], st, B, 56); cap([[25, 19], [28.6, 18.6], [38, 18.4], [44.4, 18.2], [45.4, 19.1], [44.4, 20], [38, 20.2], [28.6, 20.4], [25, 20.6]], st, B, 64);
        for (const [y, col] of [[20.4, r], [23.6, IVORY], [26.8, r]]) band(27.9, y, 3.3, col, { m: { fuzz: 0.35, gloss: 0.1 } }); bow(1.3, 28.9, 25.4, 8.6, r, { fuzz: 0.35, gloss: 0.1 }, 6); B.group({ at: at(1.3, 30.1, 25.4), rot: [0, 74.5, 0] }, () => { for (const s of [-1, 1]) B.add(rbox(6, 2.5, 0.9, 0.35), { at: [s * 3.6, 0, 0], rot: [0, s * 9, s * 5], col: IVORY, m: { fuzz: 0.35, glow: 0.3 } }); });
      }, B, -2.1);
    },
    capeline() { // un très grand bord qui ondule, relevé devant ; ses rubans marine flottent derrière
      const st = { col: c, pat: 'paille', uv: (p, s) => [s[0] * 0.02, s[1] * 0.02], m: { fuzz: 0.3 } }, flow = (p) => { const R = sqrt(p[0] ** 2 + p[2] ** 2), a = Math.atan2(p[0], p[2]); return ss(32, 57, R) * (4.4 * ss(4, 50, p[2]) - 5.2 * ss(0.3, 1, abs(p[0]) / 57) + 2.3 * sin(a * 5 + 0.7) - 3 * ss(-20, -56, p[2])); };
      hat([-9, 0, -3], () => {
        cap([[31.4, 16], [32, 19], [31.4, 27], [28.4, 34.6], [22, 40.4], [13, 43], [5, 43.6], [0, 43.7]], st, B, 48); cap([[28, 15.8], [31.6, 15.4], [40, 15], [49, 14.2], [56, 13.2], [57.2, 13.9], [56, 14.9], [49, 16], [40, 16.8], [31.6, 17.2], [28, 17.4]], { ...st, def: [(p) => { p[1] += flow(p); }] }, B, 80);
        band(32.7, 17, 8, r, { k: 0.2 }); bow(2.5, 33.8, 21.4, 9, r, satin, 8);
        const S = (d, l) => { const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14, R = 34 + min(1, t * 1.55) * 25.4, a = 2.5 + d * (0.06 + 0.2 * t), p = [R * sin(a), 0, R * cos(a)], y = (t < 0.645 ? 17.6 + flow(p) - 1 * t : 17.2 + flow(p) - ((t - 0.645) / 0.355) ** 1.2 * l) + 0.6; return { p: [p[0] * kx, y, p[2] * kz], n: t < 0.6 ? [0, 1, 0] : [sin(a) * ss(0.55, 0.8, t), 1 - ss(0.55, 0.8, t) + 0.05, cos(a) * ss(0.55, 0.8, t)] }; }); return pts; }; hat([-9, 0, -3], () => { for (const [d, l] of [[-1, 17], [1, 13]]) E.add(ribbon(S(d, l), (t) => 5.2 + 1.8 * t, 0.9), { col: r, m: satin }); }, E);
      });
      sway(20, 18, -30, 120, 6, 0.5);
    },
    // ---- Les costumes entiers ----
    capitaine() { // le dessus blanc, plus large que la tête ; le bandeau marine, la visière noire, l'écusson à la patte
      const crown = (p) => { p[1] += 5.4 * ss(-26, 34, p[2]) * ss(19, 32, p[1]); p[0] *= 1 - 0.2 * ss(20, 31, p[1]); }; hat([-8, 0, 0], () => {
        cap([[33, 18], [34, 19.4], [36.4, 24], [39.6, 29], [40.4, 31.6], [38.6, 34.2], [30, 36.6], [15, 38], [0, 38.2]], { col: c, m: { fuzz: 0.4 }, def: [crown] }, B, 56); B.add(ringTube(ring(64, (a) => { const p = [40.2 * sin(a), 31.4, 40.2 * cos(a)]; crown(p); return [p[0] * kx, p[1], p[2] * kz]; }), 0.8, 6), { col: r, m: { fuzz: 0.4 } });
        cap([[32.6, 11.4], [34.8, 11.8], [35, 19.2], [33.4, 20.2]], { col: r, m: { fuzz: 0.5 } }, B, 48);
        B.add(plate(26, 7, (u, v) => { const a = (u - 0.5) * 2, L = 17 * sqrt(max(0, 1 - (a / 1.02) ** 2)); return { p: [(34 * sin(a) + 3 * v * sin(a)) * kx, 13.2 - (2.8 * v + 3.6 * v * v) * (L / 17) - 2.4 * (abs(u - 0.5) * 2) ** 2 * v * (L / 14), 34 * kz * cos(a) + L * v], n: [0, 0.95, 0.3] }; }, 1.9), { col: '#17161C', m: { fuzz: 0.1, gloss: 0.5 } });
        B.add(tube(curve(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.3; return at(a, 36, 14.6 - 0.6 * cos(a)); }), 40), (t) => 0.72 + 0.26 * abs(sin(t * 60)), 6), goldy); for (const s of [-1, 1]) B.add(ball(1.7, 10, 0.7), { at: at(s * 1.17, 36, 14.6), ...goldy });
        B.group({ at: [0, 28, 37.6 * kz], rot: [10, 0, 0] }, () => { B.add(ball(5.9, 24, 0.24), { rot: [90, 0, 0], col: r, m: { fuzz: 0.5 } }); B.add(ringTube(ring(28, (a) => [6 * sin(a), 6 * cos(a), 0.5]), 0.75, 6), goldy); B.add(ball(2.5, 12, 0.5), { at: [0, -1.5, 1.5], rot: [90, 0, 0], scale: [1.14, 1, 0.92], ...goldy }); for (const [x, y] of [[-2.9, 1.1], [-1.05, 2.7], [1.05, 2.7], [2.9, 1.1]]) B.add(ball(1, 8, 0.6), { at: [x, y, 1.4], rot: [90, 0, 0], ...goldy }); });
      });
    },
    aigrette() { // le bandeau des années folles : deux rangs de perles, un bijou, deux grandes plumes
      const y = (a) => 119.5 + 10.8 + 11.4 * max(0, cos(a)) ** 1.5 + 1.6 * max(0, -cos(a)); B.add(ribbon(ring(64, (a) => on(a, y(a), 0.5)), 6.6, 1.5, true), { col: c, m: { fuzz: 0.6 } });
      for (const d of [-2.7, 2.7]) for (let i = 0; i < 64; i++) { const a = (i / 64) * 2 * PI, q = on(a, y(a) + d, 1.7); B.add(ball(1.02, 8), { at: q.p, col: r, m: { gloss: 0.4, glow: 0.3 } }); }
      const a0 = 0.5, q = on(a0, y(a0), 2.4); B.group({ at: q.p, rot: [-Math.asin(q.n[1]) * 57.3, Math.atan2(q.n[0], q.n[2]) * 57.3, 0] }, () => { B.add(ball(3.5, 16, 0.5), { rot: [90, 0, 0], col: '#2F8A86', m: { gloss: 0.7 } }); for (let i = 0; i < 12; i++) { const e = (i / 12) * 2 * PI; B.add(ball(0.92, 7), { at: [4.3 * sin(e), 4.3 * cos(e), 0], ...goldy }); } });
      const p = q.p, up = [q.n[0] * 0.7, 0.1, q.n[2]]; plume(E, [p, [p[0] + 3, p[1] + 13, p[2] - 3], [p[0] + 9, p[1] + 26, p[2] - 9], [p[0] + 18, p[1] + 32, p[2] - 15], [p[0] + 26, p[1] + 28, p[2] - 19]], up, 9.4, IVORY); plume(E, [p, [p[0] - 1, p[1] + 13, p[2] - 4], [p[0] + 0, p[1] + 27, p[2] - 11], [p[0] + 6, p[1] + 38, p[2] - 18], [p[0] + 15, p[1] + 40, p[2] - 23]], up, 8.4, light(GOLD, 0.45)); sway(p[0], p[1] - 119.5, p[2] + 1, 70, 5, -1);
    },
  };
  if (!HATS[o.hat]) return false; HATS[o.hat](); return true;
}

// Les lunettes. L, R : le centre de chaque verre ; r : leur rayon (toujours plus grand que l'œil) ; cx : leur écart ; dy : de
// combien ses yeux sont montés ou descendus à cet âge. Vrai si cette monture est d'ici.
export function bossGlasses(B, frame, { col, L, R, r, cx, dy, on, chain }) {
  const oval = (fn, n = 40) => ring(n, (a) => [...fn(cos(a), sin(a), a), 0]), pane = (pts, tint, fuzz) => ({ P: [0, 0, 0, ...pts.flatMap((p) => [p[0], p[1], 0])], I: pts.flatMap((_, i) => [0, i + 1, ((i + 1) % pts.length) + 1]), tint, fuzz });
  const lens = (pts, tint = '#EAF2F4', fuzz = 0.03) => { const g = pane(pts); B.add({ P: g.P, I: g.I }, { col: tint, m: { fuzz, gloss: 0.8 }, glass: true }); }, side = (s, fn) => B.group({ at: s < 0 ? L : R, rot: [-5, s * 15, 0] }, fn);
  const z = max(L[2], R[2]), arms = (t, st, y = 116.4, out = r) => { for (const s of [-1, 1]) B.add(tube([[s * (cx + out - 0.9), y + dy, z - 3.4], ...[0.98, 1.16, 1.36, 1.58, 1.8].map((a) => on(s * a, y + 0.2 + dy + 1.4 * a, 1.1).p)], t, 6), st); };
  const ink = deepen({ hatC: col }).hatC, F = {
    ecaille() { // épaisses, presque carrées, brunes et miel
      const st = { col: ink, c2: '#B06C28', pat: 'ecaille2', m: { fuzz: 0.1, gloss: 0.42 } }, box = (c, s) => [r * 1.05 * sign(c) * abs(c) ** 0.62, r * 0.98 * sign(s) * abs(s) ** 0.62];
      for (const s of [-1, 1]) side(s, () => { B.add(ringTube(oval(box, 44), 2.05, 9), st); lens(oval(box, 28).map((p) => [p[0] * 0.95, p[1] * 0.95])); for (const y of [0.52, 0.34]) B.add(ball(0.62, 7), { at: [s * r * 1.04, r * y, 1.9], ...goldy }); });
      B.add(tube([[-5, 117.4 + dy, z + 1.4], [-2.4, 119 + dy, z + 2.7], [2.4, 119 + dy, z + 2.7], [5, 117.4 + dy, z + 1.4]], 1.9, 8), st); arms(1.6, st, 118.4, r * 1.04);
    },
    aviateur() { // deux gouttes d'or, une double barre, des verres à peine fumés
      const st = { col: dark(col, 0.16), m: { gloss: 0.74, glow: 0.3 } }; for (const s of [-1, 1]) { const drop = (c, q) => [r * 1.1 * sign(c) * abs(c) ** 0.8 * (1 - 0.26 * ss(0.3, -1, q)) + s * 0.17 * r * ss(0.5, -1, q), r * (q > 0 ? 0.86 * q ** 0.8 : 1.2 * q)]; side(s, () => { B.add(ringTube(oval(drop, 44), 1.1, 7), st); lens(oval(drop, 28).map((p) => [p[0] * 0.97, p[1] * 0.97]), '#8A6F4E', 0.13); }); }
      B.add(tube(curve([[-(cx - r * 0.5), 114.4 + dy + r * 0.84, z + 0.6], [-3, 114.8 + dy + r * 0.86, z + 2.6], [3, 114.8 + dy + r * 0.86, z + 2.6], [cx - r * 0.5, 114.4 + dy + r * 0.84, z + 0.6]], 12), 1, 7), st); B.add(tube([[-4.2, 117 + dy, z + 1.8], [-2, 118.6 + dy, z + 2.8], [2, 118.6 + dy, z + 2.8], [4.2, 117 + dy, z + 1.8]], 1, 7), st); arms(0.9, st, 119, r * 1.08);
    },
    papillon() { // les coins remontent comme deux ailes
      const st = { col: ink, m: { fuzz: 0.1, gloss: 0.42 } }; for (const s of [-1, 1]) { const wing = (c, q) => { const u = s * c, up = ss(0.15, 1, u) * ss(-0.5, 0.75, q); return [r * (1.02 * c + s * 0.24 * up), r * (0.95 * q + 0.42 * up)]; }; side(s, () => { B.add(ringTube(oval(wing, 48), 1.62, 9), st); lens(oval(wing, 30).map((p) => [p[0] * 0.96, p[1] * 0.96]), '#F0DAD6', 0.05); const e = wing(cos(s > 0 ? 0.62 : PI - 0.62), sin(0.62)); for (const [x, y, k] of [[0, 0, 1], [-2.6, 1.2, 0.76], [-0.6, -2.7, 0.76]]) B.add(ball(0.98 * k, 8), { at: [e[0] + s * x, e[1] + y, 1.6], ...goldy }); }); }
      B.add(tube([[-4.6, 117 + dy, z + 1.4], [-2.2, 118.6 + dy, z + 2.6], [2.2, 118.6 + dy, z + 2.6], [4.6, 117 + dy, z + 1.4]], 1.4, 8), st); arms(1.2, st, 120.4, r * 1.14);
    },
    monocle() { // un seul verre, et sa chaînette jusqu'au col
      const st = { col: dark(col, 0.1), m: { gloss: 0.74, glow: 0.3 } }, c0 = (c, s) => [r * c, r * s]; side(1, () => { B.add(ringTube(oval(c0, 40), 1.35, 8), st); B.add(ringTube(oval((c, s) => [(r + 0.5) * c, (r + 0.5) * s], 40).map((p) => [p[0], p[1], -1]), 0.9, 6), { ...st, col: dark(col, 0.18) }); lens(oval(c0, 28)); B.add(ringTube(ring(12, (a) => [r * 0.62 + 1.5 * cos(a), -r * 0.95 + 1.5 * sin(a), 0.4]), 0.5, 5), st); }); chain([R[0] + r * 0.62, R[1] - r * 1.04, R[2] - 1.6]);
    },
  };
  if (!F[frame]) return false; F[frame](); return true;
}
