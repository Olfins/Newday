// La collection Skater, suite (skaterWear.js) : ce qui va avec les vêtements. La planche et la boîte de sardines, le casque audio,
// et le casque de skate, que hats.js appelle. L'outillage du tailleur : tailor.js. Module pur.
import { ball, drum, grid, lathe, rbox, slab, ss, tube } from './geo.js';
import { builder, curve, dark, light, onSpine, plate, ribbon, ring, ringTube, STEEL } from './sew.js';
import { blend, deepen, nearSkin, tailor, unit } from './tailor.js';

const { abs, asin, atan2, cos, floor, sin, hypot, round, sqrt, max, min, PI } = Math, RAD = 180 / PI;
const LIME = '#C6E24C', INK = '#201E24', steel = { col: STEEL, m: { gloss: 0.7, glow: 0.3 } }, web = { col: '#2B2A30', m: { fuzz: 0.3 } }, ink = { col: INK, m: { gloss: 0.15, glow: 0.3 } };
// Un dessin collé sur une surface : son contour, R(angle), autour de son centre. at(x, y, h) : le point de la surface, décollé de h.
const sticker = (at, R, h = 0.4, n = 30) => grid(n, 3, (u, v) => { const t = u * 2 * PI, k = [0, 0.7, 0.96, 1][round(v * 3)]; return at(R(t) * k * cos(t), R(t) * k * sin(t), v < 0.9 ? h : -0.2); }, { closeU: true, flip: true });
const oval = (a, b) => (t) => (a * b) / hypot(b * cos(t), a * sin(t)), shift = (at, x, y) => (p, q, h) => at(p + x, q + y, h);

// kit : ce que prépare clothes (wear.js). Chaque fonction rend vrai si elle a su coudre la pièce.
export function skaterBits(kit) {
  const { W, body, w, on, mount, thick, o } = kit, { stuck } = tailor(on);
  // Une sangle passe sous le bras. Dès qu'il s'arrondit, sa patte est posée contre son flanc, et l'entraîne quand elle bouge : la sangle descend juste
  // sous ce pli (sag), et suit la peau d'à côté (flank : sans le bras).
  const puffs = (y) => (o.top === 'capuche' ? 1.8 * ss(60, 50, y) * (1 - 0.25 * W) : 0); // (un molleton bouffe au-dessus de ses côtes ; sur un ventre rond, il est tendu)
  const sag = (y, a = 1.5) => y - 14 * (1 - Math.exp(-W / 1.4)) * ss(74, 54, y) * ss(2.9, 2.2, a); // (pas dans le dos : là, une bretelle remonte sous la planche)
  const flank = nearSkin(body, (x, y, i) => abs(x) > 10 && y > 34 && y < 72 && [0, 1, 2, 3].reduce((a, j) => a + (/^(arm|fore|hand)/.test(body.bones[body.skI[i * 4 + j]][0]) ? body.skW[i * 4 + j] : 0), 0) < 26);
  const onFlank = (x, y, z) => { const k = ss(0.3, 1, W) * ss(66, 56, y) * ss(12, 17, abs(x)), spine = onSpine(x, y); return k ? Object.entries(blend(Object.fromEntries(spine), flank([x, y, z]), k)) : spine; };

  // ---- La planche : en travers du dos, son dessin et ses roues vers nous ; deux bretelles, pour ne pas barrer le dessin d'un t-shirt ----
  function board() {
    const B = builder(), E = builder(), T = max(thick, o.legs ? 1.6 : 0) + 0.5, L = 32.6, H = 8.8, back = (y) => on(PI, y, 0).r, deck = o.bagC, c2 = o.bagC2;
    for (const s of [-1, 1]) {
      // de la planche à la planche : par-dessus l'épaule, puis sous le bras
      const L = curve([[PI - 0.06, 72], [PI - 0.45, 80.5], [PI - 0.95, 86.4], [1.5, 88.2], [0.96, 87.4], [0.68, 82], [0.65, 74], [0.78, 65], [1.06, 57.4], [1.5, 53.4], [2.1, 52.6], [2.7, 55], [PI - 0.08, 59]].map(([a, y]) => [s * a, sag(y, a), 0]), 44).map(([a, y]) => on(a, y, T + puffs(y))); B.add(ribbon(L, 4, 1.3), web);
      const a = L[23], b = L[25], q = { p: a.p.map((v, i) => v + a.n[i] * 1.3), n: a.n }; stuck(B, q, () => { const turn = atan2(b.p[0] - a.p[0], a.p[1] - b.p[1]) * RAD; B.add(rbox(5.4, 4.4, 1.5, 0.6), { rot: [0, 0, turn], col: LIME, m: { gloss: 0.3, glow: 0.3 } }); B.add(rbox(3.4, 1.4, 0.8, 0.3), { at: [0, 0, 0.7], rot: [0, 0, turn], ...ink }); });
    }
    w.piece(B, onFlank, 'bag');
    // son contour ; ses deux bouts se relèvent vers le dos, ses bords un peu aussi
    const half = (x) => H * sqrt(max(0, 1 - max(0, (abs(x) - 21.6) / (L - 21.6)) ** 2)), at = (x, y, h = 0) => { const e = max(0, abs(x) - 19), a = 0.1275 * sqrt(e) * (x < 0 ? -1 : 1), n = unit([a, (1.4 * y) / (H * H), 1]); return [x + n[0] * h, y + n[1] * h, -0.085 * e ** 1.5 - 0.7 * (y / H) ** 2 + n[2] * h]; };
    const sheet = (k, h, th) => plate(30, 6, (u, v) => { const x = L * k * sin(PI * (u - 0.5)), y = half(x / k) * k * (v * 2 - 1), p = at(x, y, h), q = at(x, y, h + 1); return { p, n: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }; }, th), P = (x, y, h) => { const p = at(x, y, h), q = at(x, y, h + 1); return { p, n: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }; };
    E.group({ at: [0, 65.3, -(max(back(52), back(60), back(68)) + T + 3 + (o.top === 'capuche' ? 2.6 : 0))], rot: [0, 180, -40] }, () => {
      E.add(sheet(1, -0.9, 0.7), { col: '#2A292E', m: { fuzz: 0.7 } }); E.add(sheet(1.004, 0, 1.5), { col: '#D9B27C', m: { fuzz: 0.2, gloss: 0.1 } }); E.add(sheet(0.985, 0.95, 0.6), { col: deck, m: { gloss: 0.34 } });
      // l'arête : elle sourit, tête en haut
      const bone = { col: c2, m: { gloss: 0.2, glow: 0.3 } }, h = 1.25, stick = (pts, wide) => E.add(ribbon(pts.map(([x, y]) => P(x, y, h)), wide, 0.5), bone);
      E.add(sticker(shift(at, -10.6, 0), (t) => oval(6.3, 5.9)(t) * (1 + 0.05 * cos(2 * t)), h + 0.5, 34), bone); stick([[-5, 0], [0, 0.35], [6, -0.2], [12.4, 0]], (t) => 2 - 0.5 * t);
      [[-1.9, 6.3], [2, 5.7], [5.9, 4.6], [9.6, 3.2]].forEach(([x, l]) => { for (const s of [-1, 1]) stick([[x, 0], [x + 0.35, s * l * 0.45], [x + 1.7, s * l]], (t) => 1.9 - 0.5 * t); }); for (const s of [-1, 1]) stick([[11.6, 0], [14, s * 2.2], [16.6, s * 5.4]], (t) => 1.6 + 2.2 * t);
      E.add(sticker(shift(at, -12, 1.9), oval(1.55, 1.75), h + 0.8, 18), ink); E.add(sticker(shift(at, -12.5, 2.6), oval(0.55, 0.55), h + 1, 10), bone);
      E.add(ribbon(curve([[-15.4, -0.6, 0], [-14.2, -2.5, 0], [-11.6, -3.1, 0], [-9, -2.2, 0], [-8.1, -0.6, 0]], 14).map(([x, y]) => P(x, y, h + 0.75)), 0.95, 0.35), ink);
      // deux essieux, quatre roues, deux sangles qui la tiennent
      for (const s of [-1, 1]) {
        const x = s * 21; E.add(rbox(7.6, 6.2, 1.3, 0.5), { at: at(x, 0, 1.6), ...steel }); E.add(rbox(4, 3.6, 3, 1.2), { at: [x - s * 0.4, 0, 3.1], col: '#2B2A30', m: { fuzz: 0.2, gloss: 0.2 } }); E.add(tube([[x, -7.6, 4.8], [x, -3.4, 4.7], [x, 0, 4.2], [x, 3.4, 4.7], [x, 7.6, 4.8]], (t) => 1.05 + 1.3 * (1 - abs(t - 0.5) * 2) ** 0.7, 9), steel);
        for (const e of [-1, 1]) { E.add(lathe(drum(3.4, 3.8, 1), 20), { at: [x, e > 0 ? 5.8 : -9.6, 4.8], col: LIME, m: { gloss: 0.32 } }); E.add(lathe(drum(1.5, 0.7, 0.3), 12), { at: [x, e > 0 ? 9.3 : -10, 4.8], ...steel }); }
        const y = half(s * 27.2) + 0.5; E.add(ribbon([[-y, -1.5], [-y - 0.1, 0], [-y + 0.8, 1.2], [-y * 0.5, 1.3], [0, 1.3], [y * 0.5, 1.3], [y - 0.8, 1.2], [y + 0.1, 0], [y, -1.5]].map(([q, k]) => { const c = P(s * 27.2, q, k), side = abs(q) > y - 0.3 ? 1 : 0; return { p: c.p, n: side ? [0, q > 0 ? 1 : -1, 0] : c.n }; }), 3.2, 0.8), web);
      }
    });
    w.piece(E, 'x1'); mount.x1 = { at: [0, 84, -10], to: 'chest', k: 70, c: 9, gain: 0.3, stow: 'back' }; return true;
  }
  // ---- La boîte de sardines, à la hanche : du métal, une étiquette rouge, le couvercle à moitié roulé sur sa clé ----
  function tin() {
    const B = builder(), E = builder(), T = max(thick, o.legs ? 2.2 : 0) + 0.5, sk = kit.skirt, metal = { col: o.bagC, m: { gloss: 0.72 } }, red = o.bagC2;
    // la sangle, sur une seule épaule : elle ne barre pas le dessin d'un t-shirt
    const L = curve([[2.31, 64], [2.46, 72], [2.5, 80], [2.1, 86.8], [1.5, 88.2], [1, 87], [0.74, 81], [0.66, 72], [0.62, 63], [0.76, 55.4], [1.1, 51.6], [1.5, 50.6], [1.86, 52.4], [2.12, 57], [2.31, 64]].map(([a, y]) => [a, sag(y), 0]), 56).slice(0, -1).map(([a, y]) => on(a, y, T + puffs(y) + (sk && y < 60 ? 1.4 : 0))); B.add(ribbon(L, 2.8, 1.1, true), web); w.piece(B, onFlank, 'bag');
    const an = 0.6, q = on(an, 51, T + 5 + (sk ? 2.2 + 8 * sin(sk.flare) : 0)).p, W = 12.6, H = 8.3, R = 5.6, n = 9, edge = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, a0]) => Array.from({ length: n }, (_, i) => { const a = (a0 + (90 * i) / (n - 1)) / RAD; return [sx * (W - R) + R * cos(a), sy * (H - R) + R * sin(a), cos(a), sin(a)]; }));
    const wall = (prof) => grid(edge.length, prof.length - 1, (u, v) => { const e = edge[round(u * edge.length) % edge.length], [d, z] = prof[round(v * (prof.length - 1))]; return [e[0] + e[2] * d, e[1] + e[3] * d, z]; }, { closeU: true }), flat = (d) => edge.map((e) => [e[0] + e[2] * d, e[1] + e[3] * d]);
    E.group({ at: q, rot: [sk ? -9 : 0, an * RAD * 0.9, 0] }, () => {
      E.add(wall([[0.1, -3.2], [0.35, -1.6], [0.35, 1.6], [0.1, 3.2]]), { col: red, m: { fuzz: 0.1, gloss: 0.3 } }); for (const z of [-1.9, 1.9]) E.add(ringTube(flat(0.42).map((p) => [p[0], p[1], z]), 0.3, 5), { col: '#F1E8D5', m: { glow: 0.3 } });
      E.add(wall([[-1.2, -4.3], [0.5, -4.4], [1.05, -3.8], [0.9, -3], [0, -2.7]]), metal); E.add(wall([[0, 2.7], [0.9, 3], [1.1, 3.7], [0.6, 4.3], [-0.3, 4.3], [-0.8, 3.8], [-0.9, 2.4], [-0.9, 1.8]]), metal);
      E.add(slab(flat(-0.8), 1, 0.3), { at: [0, 0, -3.8], ...metal }); E.add(slab(flat(-0.7), 0.6, 0.1), { at: [0, 0, 2], col: '#3B3F47', m: { gloss: 0.4 } }); // (son fond, assez haut : assis, tout rond, le bout de son soulier est juste derrière)
      // le couvercle : il se soulève vers le rouleau ; un filet en relief, un poisson
      const X = 0.4, high = (x) => { const e = W - 1.1, r = R - 1.1, k = max(0, r - (x + e)); return H - 1.1 - r + sqrt(max(0, r * r - k * k)); }, lid = (x, y, h = 0) => [x, y, 3.2 + 2.6 * max(0, (x + 2.4) / 2.8) ** 2 + h];
      E.add(plate(16, 6, (u, v) => { const x = -W + 1.12 + (X + W - 1.12) * u ** 1.4; return { p: lid(x, high(x) * (v * 2 - 1)), n: [0, 0, 1] }; }, 0.7), { ...metal, col: light(o.bagC, 0.12) });
      E.add(tube([...Array.from({ length: 21 }, (_, i) => { const a = PI / 2 + (PI * i) / 20, c = cos(a), s = sin(a); return lid(-W + R + 0.2 + min(0, (R - 2) * c), (H - R) * Math.sign(round(s * 1e3)) + (R - 2) * s, 0.45); })].reduce((L, p, i, A) => (i === 0 ? [lid(-2, p[1], 0.45), p] : i === A.length - 1 ? [...L, p, lid(-2, p[1], 0.45)] : [...L, p]), []), 0.3, 5), { ...metal, m: { gloss: 0.72, glow: 0.3 } });
      const fish = shift(lid, -6.3, 0), print = { col: red, m: { gloss: 0.3, glow: 0.3 } }; E.add(sticker(fish, (t) => oval(3.9, 2.8)(t) * (1 + 0.06 * cos(2 * t)), 0.75, 26), print); for (const s of [-1, 1]) E.add(sticker(shift(fish, 4.2, s * 1.3), (t) => oval(2, 1.1)(t - s * 0.62), 0.7, 14), print);
      E.add(sticker(shift(fish, -2.1, 0.6), oval(0.6, 0.6), 1, 10), { col: '#F1E8D5', m: { glow: 0.3 } }); E.add(tube(curve([[-0.5, 1.6], [0.1, 0], [-0.5, -1.6]].map(([x, y]) => fish(x, y, 0.85)), 8), 0.24, 5), { col: '#F1E8D5', m: { glow: 0.3 } });
      // le rouleau, sa spirale, la clé
      const x = 1.9, z = 5.6; E.add(lathe(drum(2.2, 14, 0.35), 22), { at: [x, -7, z], ...metal }); for (const s of [-1, 1]) E.add(tube(Array.from({ length: 26 }, (_, i) => { const a = i * 0.5, r = 1.95 - 0.055 * i; return [x + r * cos(a), s * 7.02, z + r * sin(a)]; }), 0.16, 4), { col: dark(o.bagC, 0.6), m: { glow: 0.3 } });
      E.add(tube([[x, -8.2, z], [x, 8.6, z]], 0.62, 8), steel); E.add(ringTube(ring(20, (a) => [x + 2.5 * sin(a), 10.3 + 1.9 * cos(a), z]), 0.62, 7), steel);
      for (const s of [-1, 1]) E.add(ringTube(ring(14, (a) => [s * 8.6 + 1.7 * sin(a), 9.4 + 1.7 * cos(a), -2.6]), 0.5, 6), steel);
    });
    w.piece(E, 'x1'); mount.x1 = { at: [q[0], 62, q[2] - 3], to: 'hips', k: 60, c: 6, gain: 0.7, stow: 'lie', desk: true, lap: kit.W < 2.5 }; return true; // (lap : assis, sa patte et son soulier entreraient dedans ; tout rond, son ventre l'en tient loin)
  }
  const bag = () => (o.bag === 'planche' ? board() : o.bag === 'sardines' ? tin() : false);

  // ---- Le casque audio, autour du cou : l'arceau derrière la nuque, une oreillette de chaque côté, posée sur la poitrine ----
  function neck() {
    if (!o.phones) return false;
    const B = builder(), hood = o.top === 'capuche', over = { capuche: 3.6, bowling: 1.6 }[o.top] || 0, T = thick + (o.top ? 0.5 : 0) + 0.2, C = { col: o.phones, m: { gloss: 0.42 } }, soft = { col: o.phones2, m: { fuzz: 0.35, gloss: 0.1 } }, A = 0.67, y0 = hood ? 74.6 : 76.8;
    for (const s of [-1, 1]) stuck(B, on(s * A, y0, T + over), () => B.group({ at: [0, 0, 0], rot: [hood ? 8 : 0, 0, s * -9] }, () => {
      B.add(ringTube(ring(26, (a) => [4.7 * sin(a), 4.7 * cos(a), 1.7]), 2.2, 9), soft); B.add(lathe([[0, 1.6], [6.1, 1.6], [6.9, 2.5], [7, 3.7], [6.3, 5], [4.8, 5.8], [4.3, 5.5], [0, 5.5]], 28), { rot: [90, 0, 0], ...C }); B.add(ringTube(ring(26, (a) => [4.55 * sin(a), 4.55 * cos(a), 5.75]), 0.42, 6), steel);
      const paw = { col: '#F1E8D5', m: { fuzz: 0.2, glow: 0.3 } }, face = (x, y, h) => [x, y, 5.5 + h]; B.add(sticker(shift(face, 0, -1), (t) => oval(1.75, 1.4)(t) * (1 + 0.08 * sin(t)), 0.35, 18), paw); for (const [x, y] of [[-2.1, 0.6], [-0.8, 1.95], [0.8, 1.95], [2.1, 0.6]]) B.add(sticker(shift(face, x, y), oval(0.68, 0.86), 0.35, 12), paw);
      B.add(tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.5; return [7.9 * sin(a), 7.9 * cos(a), 3.1]; }), 0.75, 7), steel); for (const e of [-1, 1]) B.add(ball(1.15, 8), { at: [e * 7.45, 2.5, 3.1], ...steel }); B.add(rbox(4.8, 5.2, 3.6, 1.2), { at: [0, 9.2, 3.1], ...soft });
    }));
    // l'arceau : rembourré, un fil de couleur au milieu
    const arc = Array.from({ length: 37 }, (_, i) => { const u = (i / 36) * 2 - 1, a = PI - u * (PI - A - 0.1), f = ss(1.25, 0.75, abs(a > PI ? a - 2 * PI : a)), b = ss(1.9, 2.6, abs(a > PI ? a - 2 * PI : a)); return on(a, 84.4 + 1.6 * b + (y0 + 9.2 - 84.4) * f, T + 1.4 + (over + 0.7) * f + (hood ? 3.4 * (1 - f) * (1 - b) + 0.6 * b : 0)); });
    B.add(ribbon(arc, 4.2, 1.9), soft); B.add(ribbon(arc.slice(1, -1).map((q) => ({ p: [0, 1, 2].map((k) => q.p[k] + q.n[k] * 1.9), n: q.n })), 1.3, 0.5), { ...C, m: { gloss: 0.3, glow: 0.3 } });
    w.piece(B, 'x0'); mount.x0 = { at: [0, 84, 2], to: 'chest', k: 150, c: 13, gain: 0.25, stow: 'lie' }; return true;
  }
  return { bag, neck };
}

// ---- Le casque de skate : une coque ronde qui couvre la nuque, ses trous d'aération, ses autocollants ; un joint autour de chaque oreille ----
// kx, kz : l'ovale de son crâne ; on : un point de sa peau ; dom : la partie du corps de chaque point (1 : une oreille) ; G : ses proportions.
export function skaterHats(kit) {
  const { o: worn, B, kx, kz, on, body, dom, G } = kit;
  if (worn.hat !== 'casque') return; const s = (G.ear[0] + G.ear[1]) / 2 / G.head[0], tight = ss(1, 0.69, s); // (tight : un chaton a de petites oreilles, sa coque est plus fine)
  const o = deepen(worn), c = o.hatC, lime = o.hatC2, R0 = 39.4 - 1.3 * tight, A = R0 * kx, D = R0 * kz, H = 38 - 6 * tight, y0 = 6 - tight, TILT = -9, S = 38, slim = (c) => 1 - 0.24 * kit.W * (0.6 + tight) * c * (1 - c); // (slim : sur un chat tout rond, surtout un chaton, elle se resserre à la hauteur des oreilles)
  const rim = (a) => 9 - 7.4 * ss(0.5, 1.5, a) - 5.6 * ss(1.5, 2.7, a), hat = (fn) => B.group({ at: [0, 119.5, -1], rot: [TILT, 0, 0] }, fn);
  // vers la nuque, les joues d'un chat rond ou le petit crâne bas d'un chaton passeraient au travers : à chaque angle, elle s'en écarte juste assez (room), de moins en moins en montant
  const ca = cos(TILT / RAD), sa = -sin(TILT / RAD), fall = (a, y) => ss(22, 4, y - rim(abs(a))), need = Array.from({ length: 17 }, (_, i) => { const a = (i * PI) / 16; return max(0, ...[1.5, 4, 7, 10].map((e) => { const y = rim(a) + e, c = sqrt(1 - max(0, (y - y0) / H) ** 2), r = c * slim(c), x = A * r * sin(a), z = D * r * cos(a); return (1.2 - on.gap(x, 119.5 + y * ca + z * sa, z * ca - y * sa - 1)) / fall(a, y); })); });
  const room = (a) => { const t = (abs(a) / PI) * 16, i = min(15, floor(t)), at = (j) => (need[abs(j - 1)] + 2 * need[j] + need[j > 15 ? 15 : j + 1]) / 4; return at(i) + (at(i + 1) - at(i)) * (t - i); };
  const ease = ([x, y, z], k = 1) => { const a = atan2(x / A, z / D), n = unit([x / A / A, 0, z / D / D]), d = k * room(a) * fall(a, y); return [x + n[0] * d, y, z + n[2] * d]; };
  // la coque, vue de son centre : un point de la surface dans la direction n, décollé de h
  const shell = (n, h = 0) => { const k = hypot(...n) || 1, [x, y, z] = n.map((v) => v / k), m = unit([x / A, y / H, z / D]), t = slim(hypot(x, z)), p = ease([A * x * t, y0 + H * y, D * z * t]); return p.map((v, i) => v + m[i] * h); };
  const side = (a, t) => { const lo = rim(abs(a)) + 2, flat = max(0, y0 - lo), p0 = lo > y0 ? asin((lo - y0) / H) : 0, d = t * (flat + (PI / 2 - p0) * H); if (d < flat) return ease([A * sin(a), lo + d, D * cos(a)]); const p = p0 + (d - flat) / H, c = max(0, cos(p)), r = c * slim(c); return ease([A * r * sin(a), y0 + H * sin(p), D * r * cos(a)]); };
  const low = (a, d, y) => { const [x, , z] = side(a, 0), k = 1 + d / 38; return [x * k, rim(abs(a)) + y, z * k]; }, spin = (u) => { const a = u * 2 * PI; return a > PI ? a - 2 * PI : a; };
  // un repère posé sur la coque, à l'angle a et à la hauteur up : x à droite, y vers le haut
  const spot = (a, up, turn = 0) => { const n = [cos(up) * sin(a), sin(up), cos(up) * cos(a)], e = [cos(a), 0, -sin(a)], f = [-sin(up) * sin(a), cos(up), -sin(up) * cos(a)], ct = cos(turn), st = sin(turn); return (x, y, h) => { const p = (x * ct - y * st) / S, q = (x * st + y * ct) / S; return shell([0, 1, 2].map((k) => n[k] + e[k] * p + f[k] * q), h); }; };
  hat(() => {
    const mat = { col: c, m: { fuzz: 0.12, gloss: 0.2 } }, N = 56; B.add(grid(N, 3, (u, v) => { const a = spin(u), [d, y] = [[-2.4, 1.6], [-1.8, 0.2], [-0.5, 0], [0, 2]][round(v * 3)]; return low(a, d, y); }, { closeU: true }), mat); B.add(grid(N, 16, (u, v) => side(spin(u), v), { closeU: true }), mat);
    B.add(ringTube(ring(N, (u) => low(spin(u / (2 * PI)), 0.1, 1.5)), 0.95, 7), { col: lime, m: { fuzz: 0.2, glow: 0.3 } }); B.add(ringTube(ring(N, (u) => low(spin(u / (2 * PI)), -3.6, 1.2)), 1.9, 8), { col: '#2C2B31', m: { fuzz: 0.7 } }); // (son joint, sa mousse)
    // les trous d'aération : trois devant, trois derrière, quatre sur le dessus
    for (const [a, up, w, h] of [[0, 0.5, 4.4, 2.6], [-0.56, 0.46, 3.7, 2.4], [0.56, 0.46, 3.7, 2.4], [PI, 0.42, 4.4, 2.6], [PI - 0.6, 0.4, 3.7, 2.4], [PI + 0.6, 0.4, 3.7, 2.4], [-0.36, 0.98, 2.1, 4.6], [0.36, 0.98, 2.1, 4.6], [PI - 0.36, 0.98, 2.1, 4.6], [PI + 0.36, 0.98, 2.1, 4.6]]) {
      const at = spot(a, up); B.add(sticker(at, oval(w, h), 0.1, 26), { col: '#0C0B0E', m: { fuzz: 0.1, glow: 0.3 } }); B.add(ringTube(ring(26, (t) => { const r = oval(w + 0.35, h + 0.35)(t); return at(r * cos(t), r * sin(t), 0.15); }), 0.6, 6), { ...mat, col: light(c, 0.05) });
    }
    // trois autocollants : une patte, un poisson, une étoile
    const put = (at, R, col, h = 0.35, n = 30) => B.add(sticker(at, R, h, n), { col, m: { gloss: 0.3, glow: 0.3 } }), paw = spot(-0.84, 0.21, 0.2), fish = spot(0.84, 0.2, -0.2), five = spot(PI + 0.95, 0.16, 0.2);
    put(shift(paw, 0, -1.3), (t) => oval(3.1, 2.5)(t) * (1 + 0.1 * sin(t)), lime); for (const [x, y, r] of [[-3.7, 1.2, 1.15], [-1.4, 3.3, 1.3], [1.4, 3.3, 1.3], [3.7, 1.2, 1.15]]) put(shift(paw, x, y), oval(r, r * 1.25), lime, 0.35, 16);
    put(shift(fish, -1, 0), oval(4.6, 2.9), '#E4472F'); for (const s of [-1, 1]) put(shift(fish, 4.4, s * 1.4), (t) => oval(2.5, 1.25)(t - s * 0.62), '#E4472F', 0.3, 16); put(shift(fish, -3.2, 0.7), oval(0.75, 0.75), '#F1E8D5', 0.6, 12);
    put(five, (t) => { const k = ((((t - PI / 2) / (2 * PI)) * 5) % 1 + 1) % 1, a = abs(k - 0.5) * 2; return 4.9 * (0.5 + 0.5 * a ** 1.5); }, '#F1E8D5', 0.35, 60);
  });
  // un joint de mousse autour de chaque oreille, là où elle traverse la coque
  const id = body.bones.findIndex((b) => b[0] === 'earR'), J = body.bones[id][2], Q = [];
  for (let i = 0; i < dom.length; i++) {
    if (dom[i] !== 1 || body.pos[i * 3] < 0) continue; let k = 0; for (let j = 0; j < 4; j++) if (body.skI[i * 4 + j] === id) k += body.skW[i * 4 + j] / 255;
    const [x, y, z] = [0, 1, 2].map((e) => { const v = body.pos[i * 3 + e]; return v + (J[e] + (v - J[e]) * s - v) * k - [0, 119.5, -1][e]; }), q = ease([x, y * ca - z * sa, y * sa + z * ca], -1), v = (q[1] - y0) / H, t = slim(sqrt(max(0.05, 1 - max(0, v) ** 2))), n = [q[0] / A / t, v, q[2] / D / t]; if (abs(hypot(...n) - 1) * S < 1.4) Q.push(unit(n));
  }
  if (Q.length < 8) return; const m = unit([0, 1, 2].map((k) => Q.reduce((t, q) => t + q[k], 0))), a = atan2(m[0], m[2]), up = asin(m[1]), e = [cos(a), 0, -sin(a)], f = [-sin(up) * sin(a), cos(up), -sin(up) * cos(a)], U = Q.map((q) => S * (q[0] * e[0] + q[2] * e[2])), V = Q.map((q) => S * (q[0] * f[0] + q[1] * f[1] + q[2] * f[2]));
  const [u0, u1, v0, v1] = [min(...U), max(...U), min(...V), max(...V)], at = spot(a, up); hat(() => { for (const k of [-1, 1]) B.add(ringTube(ring(34, (t) => { const p = at((u0 + u1) / 2 + ((u1 - u0) / 2 + 0.9) * cos(t), (v0 + v1) / 2 + ((v1 - v0) / 2 + 0.9) * sin(t), 0); return [p[0] * k, p[1], p[2]]; }), 0.85, 8), { col: lime, m: { fuzz: 0.35 } }); });
  strap();

  // la jugulaire : devant et derrière l'oreille, puis sous le menton
  function strap() {
    const L = { col: '#2B2A30', m: { fuzz: 0.35, glow: 0.3 } }, p = (s, a, y, h = 0.7) => on(s * a, y, h); for (const s of [-1, 1]) {
      const Y = 103; for (const [a, y] of [[1.16, 127], [2.0, 121]]) B.add(ribbon(Array.from({ length: 10 }, (_, i) => { const t = i / 9; return p(s, a + (1.5 - a) * t ** 0.9, y + (Y - y) * t); }), 2.3, 0.9), L);
      B.add(ribbon([[1.5, 103.5], [1.5, 100], [1.47, 96], [1.4, 92.4], [1.26, 89.2], [1.05, 87]].map(([a, y]) => p(s, a, y)), 2.5, 0.9), L); const q = p(s, 1.5, 102.6, 1.1); B.group({ at: q.p, rot: [-asin(max(-1, min(1, q.n[1]))) * RAD, atan2(q.n[0], q.n[2]) * RAD, 0] }, () => B.add(rbox(4.6, 4.2, 1.5, 0.6), { col: lime, m: { gloss: 0.3, glow: 0.3 } }));
    }
  }
}
