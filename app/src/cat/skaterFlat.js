// La collection Skater, à plat : ce que montre un appareil sans 3D. Les mêmes pièces qu'en volume (r3d/skaterWear.js), en quelques
// traits. draw.js prête ses outils et appelle chaque partie. Une coupe ample a son propre contour, posé sur le corps (topCut, armCut,
// legCut, stepCut, shoeCut, shoeStep) : c'est le vêtement qui est large, jamais le chat. Module pur.
import { taper } from '../bonsai/lofi.js';
import { skirtOf } from './bossFlat.js';

export const SKATER_LONG = { xxl: 1 }; // les manches longues
const { abs, sign } = Math, r1 = (n) => Math.round(n * 10) / 10, CREAM = '#EFE3C8', GUM = '#CFA165', TOMATO = '#E4472E';

export function skaterFlat({ LINE, SH, P, S, soft, sm, mir, mix, band, cuff, along }) {
  const dim = (c, k = 0.3) => mix(c, SH, k), lit = (c, k = 0.3) => mix(c, '#FFF1DC', k), dot = (x, y, r, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${c}"/>`;
  const stitch = (d, c, w = 0.9) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="1.9 1.3"/>`, line = (pts) => 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join(' L');

  // ---------- Notre chat ----------
  // Il tire la langue, un œil fermé : le même qu'en volume (r3d/fabrics.js), à la même taille, autour de (x, y). k : de trois quarts, il s'affine.
  // La langue sort de sous son sourire : lui, puis son nez, sont peints après elle.
  const TONGUE = 'M-2.26 4.6 L-2.3 8.05 A3.1 2.85 0 0 0 3.9 8.05 C3.7 6.6 3.1 5.8 2.87 4.6';
  const grin = (x, y, k, ink, c, red) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k} 1)">` + P('M-10.44 -0.93 L-8.9 -12.8 L-3.7 -8.14 A10.5 8.7 0 0 1 3.7 -8.14 L8.9 -12.8 L10.44 -0.93 A10.5 8.7 0 0 1 -10.44 -0.93Z', c) + dot(-4.4, -2.5, 1.95, ink) + dot(-3.7, -3.2, 0.65, c)
    + S('M6.2 -4.7 L2.9 -2.4 L6.2 -0.1', ink, 1.25) + S('M7.3 -0.15 L9.8 -0.65 M7.3 2.15 L9.4 2.45 M-7.3 -0.15 L-9.8 -0.65 M-7.3 2.15 L-9.4 2.45', ink, 0.6)
    + S(TONGUE, ink, 1.3) + P(TONGUE + ' L2.35 4.05 A2.35 2.35 0 0 1 0 1.7 A2.35 2.35 0 0 1 -2.35 4.05Z', red) + S('M0.1 3.2 Q0.3 5.6 0.8 7.65', dim(red, 0.45), 0.6) + S('M-0.95 8.3 L-0.3 9.35', lit(red, 0.35), 0.55)
    + S('M-4.98 1 L-4.7 1.7 A2.35 2.35 0 0 0 0 1.7 A2.35 2.35 0 0 0 4.7 1.7 L4.98 1', ink, 0.95) + P('M-1.35 -0.55 Q0 -0.9 1.35 -0.55 Q1.2 0.4 0 1.05 Q-1.2 0.4 -1.35 -0.55Z', ink) + S('M0 0.8 V1.7', ink, 0.8) + '</g>';

  // ---------- Le t-shirt XXL ----------
  // Sous lui, le buste a sa couleur ; lui, plus large et plus long, passe devant ; rentré dans une jupe.
  const top = (X, hem) => (X.wear.top === 'xxl' ? P(`M-70 -112 H70 V${hem} H-70Z`, X.tint(X.wear.topC)) : null);
  // sit : assis ; side : de trois quarts, il marche ; cx : le milieu du ventre ; chin : l'ombre du menton.
  function topCut(X, { sit = false, side = false, cx = 0, chin }) {
    const { wear: w, bw, W, tint } = X; if (w.top !== 'xxl') return null; const c = tint(w.topC), tuck = !!skirtOf(w), hem = tuck ? -45.5 : sit ? -26 : -31 + W * 0.5, wide = tuck ? 23.4 + bw : 27.8 + bw * 1.15;
    const pts = side ? [[2, -95.6], [13, -91.4], [19.8 + bw * 0.5, -79], [23.8 + bw * 0.95, -63], [25.8 + bw * 1.12, -51], [wide - 1.6, hem], [8, hem + 2], [-12 - bw * 0.4, hem + 1.6], [6.6 - wide + bw * 0.5, hem - 0.4], [-20 - bw * 0.6, -51], [-17 - bw * 0.4, -68], [-13.4, -82], [-6.6, -93]]
      : mir([[0, -94.6], [11, -92.4], [19.8 + bw * 0.42, -84.4], [24 + bw * 0.8, -70], [26.4 + bw * 1.05, -56], [wide, hem], [13, hem + 1.8], [0, hem + 1.2]]);
    const neck = `M${cx - 13.4} -95 Q${cx} -80.6 ${cx + 13.4} -95`, low = (y, d) => `M-70 ${r1(y - d)} Q${cx} ${r1(y + d * 0.6)} 70 ${r1(y - d)}`;
    return [{ d: sm(pts), c, inner: S(neck, dim(c, 0.6), 5) + S(neck, lit(c, 0.16), 3.4) + S(`M${cx - 21} -44 q5 -5 4 -13 M${cx + 21} -42 q-6 -5 -4 -14 M${cx - 9} ${r1(hem)} q2 -5 0 -9`, lit(c, 0.3), 1.1, 0.5) + grin(cx, -62.6, side ? 0.84 : 1, c, tint(w.topC2), tint(TOMATO)) + (tuck ? '' : S(low(hem - 1.6, 1.2), lit(c, 0.3), 0.8, 0.7)) + chin() }];
  }
  // La manche longue rayée, sur le bras ; et la manche courte, large, par-dessus (fade : là où son trait commence, comme celui du bras).
  function sleeve(X, sp, wide) {
    const w = X.wear; if (w.top !== 'xxl') return null; const c = X.tint(w.topC), c2 = X.tint(w.topC2), g = (a, b, col) => band(along(sp, a, b).d, col, wide), e = along(sp, 0, 0.83);
    return dot(sp[0][0], sp[0][1], 14, c) + g(0, 0.83, c) + [0.52, 0.61, 0.7].map((t) => g(t, t + 0.045, c2)).join('') + g(0.77, 0.83, c2) + cuff(e.end, e.dir, dim(c2, 0.45), 1);
  }
  function armCut(X, sp, fade, chin) {
    const w = X.wear; if (w.top !== 'xxl') return null; const c = X.tint(w.topC), e = along(sp, 0, 0.5), up = [0.7, 0.86, 0.94].map((k) => along(sp, 0, 0.5 * k).end), pts = [sp[0], ...[0.16, 0.34, 0.5].map((t) => along(sp, 0, t).end)], [a, b] = e.dir;
    return [{ d: sm(taper(pts, (t) => 13.4 + 5.4 * t)), c, fade, inner: S(`M${r1(e.end[0] - b * 14 - a * 1.8)} ${r1(e.end[1] + a * 14 - b * 1.8)} L${r1(e.end[0] + b * 14 - a * 1.8)} ${r1(e.end[1] - a * 14 - b * 1.8)}`, lit(c, 0.3), 0.8, 0.7) + S(line([up[0], up[2]]), lit(c, 0.3), 1, 0.35) + chin() }];
  }

  // ---------- Le jean baggy ----------
  const loose = (w) => !!w.legs && w.cut === 'baggy';
  // Assis, ses cuisses sont plus grosses d'autant.
  const knee = (w) => (loose(w) ? 1.16 : null);
  // Une jambe debout (x : le milieu de la patte) : large jusqu'au sol, elle s'ouvre devant sur la chaussure.
  function legCut(X, x) {
    const { wear: w, bw, W, tint } = X; if (!loose(w)) return null; const s = sign(x) || 1, m = abs(x), f = 1 + W * 0.09, c = tint(w.legsC), c2 = tint(w.legsC2), dk = dim(c, 0.45), at = (a, y) => `${r1(s * a)} ${r1(y)}`, out = (a) => m + a * f;
    const d = sm([[11, -47], [22.6 + bw * 1.1, -45], [out(12.4), -33], [out(13.4), -20], [out(14.8), -9], [out(13.6), -0.6], [m + 9.6, -1.6], [m + 7.6, -9], [m, -11.6], [m - 7.6, -9], [m - 9.4, -1.6], [2, -0.8], [0.8, -8], [1.5, -20], [1, -34], [2, -46]].map(([a, y]) => [s * a, y]));
    return [{ d, c, leg: true, inner: soft(s * (m + 1), -27, 9, 8, lit(c, 0.55), 0.55, 0.1) + stitch(`M${at(out(10.6), -44)} Q${at(out(11.4), -24)} ${at(out(11.8), -13)}`, c2, 0.8)
      + S(`M${at(out(14), -14.6)} Q${at(m + 4, -10.6)} ${at(m - 6, -15)} M${at(out(13), -20)} Q${at(m + 5, -16.6)} ${at(m - 3, -19.4)} M${at(1.6, -12)} Q${at(m - 8, -9.6)} ${at(m - 5, -13)}`, dk, 1.1, 0.55) + S(`M${at(out(13), -13)} Q${at(m + 5, -9.4)} ${at(m - 3, -13.2)}`, lit(c, 0.5), 0.9, 0.6)
      + S(`M${at(m + 9.6, -0.4)} Q${at(m + 8, -11.4)} ${at(m, -11.6)} Q${at(m - 8, -11.4)} ${at(m - 9.4, -0.4)}`, LINE, 1.3, 0.85) + S(`M${at(1, -33)} Q${at(1.6, -20)} ${at(0.8, -8)} L${at(2, 0)}`, LINE, 1.2, 0.8) }];
  }
  // La même, en marche : autour de la hanche, du genou et de la cheville (J : draw.js, walk) ; tone : la couleur de cette jambe, plus sombre au loin.
  function stepCut(X, { H, N, A, F, u1, m, u2 }, tone) {
    const w = X.wear; if (!loose(w)) return null; const c = tone(X.tint(w.legsC)), c2 = tone(X.tint(w.legsC2)), L = Math.hypot(A[0] - N[0], A[1] - N[1]) || 1, down = [(A[0] - N[0]) / L, (A[1] - N[1]) / L], go = (p, k) => [p[0] + down[0] * k, p[1] + down[1] * k];
    const hem = [go(F(A, u2, 11), 1.6), go(A, 1), go(F(A, u2, -6), 5), go(F(A, u2, -11.6), 5.4)], fold = (k, a, b) => line([go(F(A, u2, a), -k), go(A, 2.4 - k), go(F(A, u2, b), -k)]).replace(' L', ' Q').replace(' L', ' ');
    return [{ d: sm([F(H, u1, 11.6), F(N, m, 12.6), F(A, u2, 12.6), ...hem, F(A, u2, -13), F(N, m, -12), F(H, u1, -12)]), c, leg: true, fade: [H[0], -36, H[0], -20], inner: soft(r1(F(N, m, 4)[0]), r1(F(N, m, 4)[1]), 8, 7, lit(c, 0.55), 0.5, 0.1) + stitch(line([H, N, go(A, -4)]), c2, 0.8) + S(fold(4.4, 12, -8) + ' ' + fold(9, 11, -4), dim(c, 0.45), 1.1, 0.55) + S(line(hem), LINE, 1.3, 0.85) }];
  }

  // ---------- Les chaussures de skate ----------
  // Rembourrées : elles débordent de la patte. De face, puis en marche (rot : un point du pied, draw.js).
  function shoeCut(X, x) {
    const { wear: w, W, tint } = X; if (w.feet !== 'skate') return null; const f = 1 + W * 0.09, c = tint(w.feetC), green = tint(w.feetC2), dk = dim(c, 0.6), at = (a, y) => `${r1(x + a)} ${r1(y)}`, slab = (y, col) => P(`M${at(-30, y)} Q${at(0, y + 1.6)} ${at(30, y)} V12 H${r1(x - 30)}Z`, col);
    const bow = `M${at(0, -9.6)} C${at(-3, -15.6)} ${at(-9.4, -14.6)} ${at(-7.4, -10.6)} C${at(-6, -8.4)} ${at(-3, -8.8)} ${at(0, -9.6)} C${at(3, -15.6)} ${at(9.4, -14.6)} ${at(7.4, -10.6)} C${at(6, -8.4)} ${at(3, -8.8)} ${at(0, -9.6)}`;
    return [{ d: sm([[-7.4, -13], [-11, -8], [-12.4, -2.4], [-11.6, 2], [0, 3], [11.6, 2], [12.4, -2.4], [11, -8], [7.4, -13], [0, -14.6]].map(([a, y]) => [x + a * f, y])), c, leg: true, inner: S(`M${at(-12, -2.6)} Q${at(0, -9)} ${at(12, -2.6)}`, lit(c, 0.4), 0.8, 0.8) + slab(-1.9, tint(CREAM)) + slab(0.6, tint(GUM)) + S(`M${at(-30, -1.9)} Q${at(0, -0.3)} ${at(30, -1.9)}`, dk, 1, 0.9)
      + P(`M${at(-3.4, -14.8)} H${r1(x + 3.4)} L${at(3, -11.8)} H${r1(x - 3)}Z`, tint(TOMATO)) + S(`M${at(-5.4, -5.6)} Q${at(0, -3.8)} ${at(5.4, -5.6)}`, dk, 3) + S(`M${at(-5.4, -5.8)} Q${at(0, -4)} ${at(5.4, -5.8)}`, green, 1.8) + S(bow, dk, 2.8) + S(bow, green, 1.6) + dot(x, -9.6, 1.5, green) }];
  }
  function shoeStep(X, rot, tone) {
    const w = X.wear; if (w.feet !== 'skate') return null; const [c, green, cream, gum] = [w.feetC, w.feetC2, CREAM, GUM].map((k) => tone(X.tint(k))), dk = dim(c, 0.6), at = (...q) => line(q.map(rot));
    return [{ d: sm([[-9.6, 1], [-7.4, -5.4], [0, -7.6], [6, -3.6], [12.6, 1.2], [16, 6.2], [13.6, 10.8], [1, 11.4], [-9, 10.8], [-10.8, 6]].map(rot)), c, leg: true, inner: S(at([8, 0], [9.6, 4], [10, 8]), lit(c, 0.4), 0.8, 0.8) + band(at([-16, 10], [20, 10]), cream, 5) + band(at([-16, 11.6], [20, 11.6]), gum, 2.4) + S(at([-16, 7.5], [20, 7.5]), dk, 1, 0.9) + S(at([3.4, -5.4], [2, -1.4]) + ' ' + at([7.2, -3], [5.4, 1]) + ' ' + at([10.6, -0.4], [8.4, 3]), green, 1.9) }];
  }
  // Assis, la semelle vue de dessous : crème au bord, gomme au milieu, ses crans.
  function sole(X, x) {
    const { wear: w, tint } = X; if (w.feet !== 'skate') return null; const oval = (a, b, y0, y1) => sm([[x - a, -6], [x - b, y0 + 2], [x, y0], [x + b, y0 + 2], [x + a, -6], [x + b * 0.9, y1], [x - b * 0.9, y1]]);
    return P(`M${x - 20} -30 H${x + 20} V6 H${x - 20}Z`, tint(w.feetC)) + P(oval(8.4, 6.6, -17, 0.4), tint(CREAM)) + P(oval(6.6, 5, -15, -1), tint(GUM)) + S([-12.4, -9.8, -7.2, -4.6].map((y) => `M${r1(x - 4.6)} ${y} q${4.6} 1.4 9.2 0`).join(' '), dim(tint(GUM), 0.45), 1, 0.8);
  }
  return { top, topCut, sleeve, armCut, knee, legCut, stepCut, shoeCut, shoeStep, sole };
}
