// La collection Skater, à plat : ce que montre un appareil sans 3D. Les mêmes pièces qu'en volume (r3d/skaterWear.js), en quelques
// traits. draw.js prête ses outils et appelle chaque partie. Une coupe ample a son propre contour, posé sur le corps (topCut, armCut,
// legCut, stepCut, shoeCut, shoeStep) : c'est le vêtement qui est large, jamais le chat. Module pur.
import { taper } from '../bonsai/lofi.js';
import { skirtOf } from './bossFlat.js';

export const SKATER_LONG = { xxl: 1, capuche: 1 }; // les manches longues
const { abs, sign, max, min, cos, sin, PI } = Math, r1 = (n) => Math.round(n * 10) / 10, CREAM = '#EFE3C8', GUM = '#CFA165', TOMATO = '#E4472E', LIME = '#C6E24C', STEEL = '#C9CED3', SOCK = '#2C2B33', INK = '#232229', WHITE = '#F6F0E2';

export function skaterFlat({ LINE, SH, P, S, soft, sm, mir, mix, body, band, cuff, along }) {
  const dim = (c, k = 0.3) => mix(c, SH, k), lit = (c, k = 0.3) => mix(c, '#FFF1DC', k), dot = (x, y, r, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${c}"/>`;
  const stitch = (d, c, w = 0.9) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="1.9 1.3"/>`, line = (pts) => 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join(' L');
  const both = (fn) => [-1, 1].map(fn).join(''), slab = (y0, y1, c) => P(`M-70 ${r1(y0)} H70 V${r1(y1)} H-70Z`, c), lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ink = (d, c, w) => S(d, LINE, w + 1.8) + S(d, c, w); // (ink : un trait de couleur, cerné)
  const paw = (x, y, k, c) => P(`M${r1(x - 1.5 * k)} ${r1(y + 0.9 * k)} a${1.5 * k} ${1.2 * k} 0 1 0 ${3 * k} 0 a${1.5 * k} ${1.2 * k} 0 1 0 ${-3 * k} 0Z`, c) + [[-1.7, -0.9], [0, -1.7], [1.7, -0.9]].map(([a, b]) => dot(x + a * k, y + b * k, r1(0.62 * k), c)).join('');

  // ---------- Notre chat ----------
  // Il tire la langue, un œil fermé : le même qu'en volume (r3d/fabrics.js), à la même taille, autour de (x, y). k : de trois quarts, il s'affine.
  // La langue sort de sous son sourire : lui, puis son nez, sont peints après elle.
  const TONGUE = 'M-2.26 4.6 L-2.3 8.05 A3.1 2.85 0 0 0 3.9 8.05 C3.7 6.6 3.1 5.8 2.87 4.6';
  const grin = (x, y, k, ink, c, red) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k} 1)">` + P('M-10.44 -0.93 L-8.9 -12.8 L-3.7 -8.14 A10.5 8.7 0 0 1 3.7 -8.14 L8.9 -12.8 L10.44 -0.93 A10.5 8.7 0 0 1 -10.44 -0.93Z', c) + dot(-4.4, -2.5, 1.95, ink) + dot(-3.7, -3.2, 0.65, c)
    + S('M6.2 -4.7 L2.9 -2.4 L6.2 -0.1', ink, 1.25) + S('M7.3 -0.15 L9.8 -0.65 M7.3 2.15 L9.4 2.45 M-7.3 -0.15 L-9.8 -0.65 M-7.3 2.15 L-9.4 2.45', ink, 0.6)
    + S(TONGUE, ink, 1.3) + P(TONGUE + ' L2.35 4.05 A2.35 2.35 0 0 1 0 1.7 A2.35 2.35 0 0 1 -2.35 4.05Z', red) + S('M0.1 3.2 Q0.3 5.6 0.8 7.65', dim(red, 0.45), 0.6) + S('M-0.95 8.3 L-0.3 9.35', lit(red, 0.35), 0.55)
    + S('M-4.98 1 L-4.7 1.7 A2.35 2.35 0 0 0 0 1.7 A2.35 2.35 0 0 0 4.7 1.7 L4.98 1', ink, 0.95) + P('M-1.35 -0.55 Q0 -0.9 1.35 -0.55 Q1.2 0.4 0 1.05 Q-1.2 0.4 -1.35 -0.55Z', ink) + S('M0 0.8 V1.7', ink, 0.8) + '</g>';

  // L'étoile du mini t-shirt : des moustaches, et l'air content.
  const star = (x, y, k, c, ink) => { const d = Array.from({ length: 10 }, (_, i) => { const a = (i * PI) / 5 - PI / 2, r = i % 2 ? 5.7 : 10.2; return `${i ? 'L' : 'M'}${r1(cos(a) * r)} ${r1(sin(a) * r)}`; }).join(' ') + 'Z'; return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k} 1)">` + S(d, c, 2.6) + P(d, c) + dot(-2.8, -0.9, 1.15, ink) + dot(2.8, -0.9, 1.15, ink) + P('M-1 0.7 H1 L0 1.8Z', ink) + S('M-2.1 2.3 Q-1.2 3.7 0 2.4 Q1.2 3.7 2.1 2.3', ink, 0.75) + S('M-7 0.2 L-12.6 -1.2 M-6.8 2 L-12.4 2.8 M7 0.2 L12.6 -1.2 M6.8 2 L12.4 2.8', ink, 0.7) + '</g>'; };

  // ---------- Les hauts ----------
  // Ce qui se peint sur le buste, sous eux : la couleur du t-shirt XXL ou du sweat ; le débardeur côtelé de la chemise ; rien sous le mini t-shirt.
  function top(X, hem, cx = 0) {
    const w = X.wear; if (w.top === 'mini') return ''; if (w.top === 'xxl' || w.top === 'capuche') return P(`M-70 -112 H70 V${hem} H-70Z`, X.tint(w.topC)); if (w.top !== 'bowling') return null;
    const c = lit(X.tint(w.topC2), 0.3), dk = dim(c, 0.3); let ribs = ''; for (let i = -6; i <= 6; i++) ribs += `M${cx + i * 2.3} -92 V${hem} `; return P(`M-70 -112 H${cx - 9.6} Q${cx} -44 ${cx + 9.6} -112 H70 V${hem} H-70Z`, c) + S(ribs, dk, 0.7, 0.55) + S(`M${cx - 9.6} -112 Q${cx} -44 ${cx + 9.6} -112`, dk, 1.4, 0.8) + S(`M-70 ${hem} H70`, dk, 2, 0.7);
  }
  const outer = (w) => (w.top === 'bowling' || w.top === 'capuche' ? true : null); // par-dessus une jupe
  // Leur coupe, plus ample que le buste. sit : assis ; side : de trois quarts, il marche ; cx : le milieu du ventre ; chin : l'ombre du menton.
  const topCut = (X, o) => ({ xxl: huge, bowling, mini, capuche: sweat }[X.wear.top] || (() => null))(X, { sit: false, side: false, cx: 0, ...o });
  // La chemise de bowling : deux pans ouverts, un grand col, un passepoil crème, une poche à patte de chat.
  function bowling(X, { sit, side, cx, chin }) {
    const { wear: w, bw, W, tint } = X, c = tint(w.topC), c2 = tint(w.topC2), dk = dim(c, 0.45), hem = sit ? (skirtOf(w) ? -36 : -27) : -33 + W * 0.5, wide = 26.6 + bw * 1.13, g = 6.4 + bw * 0.36;
    const pane = (s) => (!side ? [[s * 5, -96], [s * 13, -92], [s * (20.4 + bw * 0.42), -84], [s * (24 + bw * 0.8), -70], [s * (26 + bw * 1.05), -56], [s * wide, hem - 1], [s * (wide - 1.6), hem + 1], [s * (g + 9), hem + 1.8], [s * (g + 0.6), hem + 1.4], [s * g, hem - 1], [s * (g - 0.4), -56], [s * (g + 0.4), -76]]
      : s < 0 ? [[1, -95.6], [cx - g, -84], [cx - g + 0.6, -58], [cx - g, hem], [cx - g - 1, hem + 2], [-10 - bw * 0.4, hem + 2], [6.4 - wide + bw * 0.5, hem + 0.6], [5.8 - wide + bw * 0.5, hem - 1.4], [-20 - bw * 0.6, -51], [-17 - bw * 0.4, -68], [-13.4, -82], [-6.6, -93]]
        : [[12, -93], [cx + g, -82], [cx + g - 0.4, -58], [cx + g + 0.4, hem], [cx + g + 1.4, hem + 1.6], [wide - 2, hem + 0.6], [wide - 1.2, hem - 1.4], [25.8 + bw * 1.12, -51], [23.8 + bw * 0.95, -63], [19.8 + bw * 0.5, -79]]);
    const x = (s) => cx + s * g, trim = (s) => { const d = `M-70 ${r1(hem + 0.3)} H70 M${r1(x(s) + s * 0.4)} -90 L${r1(x(s))} -56 V${r1(hem + 1)}`; return S(d, dk, 3.4) + S(d, c2, 2); }, px = x(1) + 4.6, k = side ? 0.8 : 1;
    const collar = (s) => `M${r1(cx + s * 3)} -98 L${r1(cx + s * (side ? 15 : 20.6))} -89 L${r1(cx + s * (side ? 13.6 : 17.8))} -76.6 L${r1(x(s) + s * 0.4)} -66 L${r1(cx + s * 4.6)} -82Z`;
    return [...[-1, 1].map((s) => ({ d: sm(pane(s)), c, inner: soft(cx + s * 17, -62, 7, 15, lit(c, 0.4), 0.35, 0.1) + S(`M${r1(cx + s * 21)} -46 q${s * -4} -5 ${s * -3} -13`, dk, 1.1, 0.5) + trim(s)
      + (s < 0 ? [-60, -50.6, -41.2].map((y) => dot(x(-1) - 3.2, y, 1.25, c2)).join('') : P(`M${r1(px)} -64.6 h${9 * k} v7.6 l${-4.5 * k} 2.8 l${-4.5 * k} -2.8Z`, lit(c, 0.1)) + S(`M${r1(px)} -64.6 v7.6 l${4.5 * k} 2.8 l${4.5 * k} -2.8 v-7.6`, dk, 0.9, 0.8) + S(`M${r1(px - 0.4)} -64.6 h${9.8 * k}`, c2, 1.5) + paw(px + 4.5 * k, -59.6, 0.95, c2)) + chin() })),
    ...[-1, 1].map((s) => ({ d: collar(s), c: lit(c, 0.12), inner: S(collar(s), dk, 4) + S(collar(s), c2, 2.4) + chin() }))];
  }
  // Le mini t-shirt : il s'arrête au-dessus de la taille, ses bords-côtes sont rouges.
  function mini(X, { side, cx, chin }) {
    const { wear: w, bw, tint } = X, c = tint(w.topC), c2 = tint(w.topC2), dk = dim(c, 0.35), neck = `M${cx - 14} -96 Q${cx} -66 ${cx + 14} -96`, low = (y) => `M-70 ${r1(y - 3)} Q${cx} ${r1(y + 3)} 70 ${r1(y - 3)}`;
    const pts = side ? [[2, -95.6], [12.6, -91], [18.8 + bw * 0.5, -78.6], [21.2 + bw * 0.95, -64], [22 + bw * 1.04, -55.4], [21 + bw * 1.02, -53], [10, -51.4], [-6, -51.6], [-17.2 - bw * 0.56, -53], [-17.8 - bw * 0.56, -55.4], [-16.4 - bw * 0.45, -64], [-13.6, -80], [-6.6, -92.6]]
      : mir([[0, -94.6], [11, -92.2], [18.9 + bw * 0.42, -83], [21.2 + bw * 0.77, -70], [22 + bw * 0.96, -60], [22.9 + bw * 1.02, -55], [22 + bw * 1.02, -52.8], [11, -51.4], [0, -51]]);
    return [{ d: sm(pts), c, inner: S(neck, dim(c2, 0.4), 5.2) + S(neck, c2, 3.6) + S(`M${cx - 17} -56 q3 -5 2 -11 M${cx + 17} -56 q-3 -5 -2 -11`, dk, 1, 0.45) + S(low(-53), dim(c2, 0.4), 4.8) + S(low(-52.6), c2, 3.4) + star(cx, -67.4, side ? 0.84 : 1, c2, tint(INK)) + chin() }];
  }
  // Le sweat : une fermeture éclair, une poche kangourou, des côtes en bas. Sa capuche se pose après (hood).
  function sweat(X, { sit, side, cx, chin }) {
    const { wear: w, bw, W, tint } = X, c = tint(w.topC), dk = dim(c, 0.42), hem = sit ? (skirtOf(w) ? -36 : -27.4) : -33.6 + W * 0.5, wide = 27.6 + bw * 1.14, k = side ? 0.8 : 1;
    const pts = side ? [[2, -95.6], [13, -91.4], [20.4 + bw * 0.5, -79], [24.4 + bw * 0.95, -63], [26.2 + bw * 1.12, -50], [25.4 + bw * 1.1, hem - 4.4], [23.4 + bw * 1.06, hem], [8, hem + 1.4], [-12 - bw * 0.4, hem + 1.2], [-17 - bw * 0.6, hem], [-19.4 - bw * 0.62, hem - 4.4], [-20.2 - bw * 0.62, -51], [-17.4 - bw * 0.4, -68], [-13.8, -82], [-6.6, -93]]
      : mir([[0, -94.6], [11, -92.4], [20.4 + bw * 0.42, -84.4], [24.8 + bw * 0.8, -70], [27.2 + bw * 1.05, -56], [wide, -46], [wide - 0.8, hem - 5], [wide - 3, hem], [13, hem + 1.4], [0, hem + 1]]);
    let ribs = ''; for (let i = -16; i <= 16; i++) ribs += `M${r1(cx + i * 2.7)} ${r1(hem - 3.6)} v7 `; const zip = `M${cx} -92 V${r1(hem + 2)}`, pouch = (s) => `M${r1(cx + s * 2.4)} -57 H${r1(cx + s * 10 * k)} L${r1(cx + s * 17.4 * k)} -47 V${r1(hem - 5)} H${r1(cx + s * 2.4)}`;
    return [{ d: sm(pts), c, inner: soft(cx - 9, -70, 9, 14, lit(c, 0.45), 0.4, 0.1) + S(`M${cx - 20 * k} -60 q4 5 3 12 M${cx + 20 * k} -60 q-4 5 -3 12`, dk, 1.1, 0.45) + slab(hem - 4.4, hem + 4, dim(c, 0.1)) + S(ribs, dk, 0.9, 0.6) + S(`M-70 ${r1(hem - 4.4)} H70`, dk, 1.1, 0.8) + both((s) => S(pouch(s), dk, 1.2, 0.85) + stitch(`M${r1(cx + s * 11.4 * k)} -54.6 L${r1(cx + s * 16 * k)} -48.4`, lit(c, 0.5), 0.8))
      + S(zip, dk, 3.8) + S(zip, tint(STEEL), 2) + stitch(zip, dim(tint(STEEL), 0.5), 1.8) + chin() }];
  }
  // La capuche baissée : elle entoure son cou, ses deux cordons pendent. (draw.js la pose avant ce qu'il porte au cou.)
  function hood(X, cx = 0) {
    const { wear: w, W, tint } = X; if (w.top !== 'capuche') return null; const c = tint(w.topC), dk = dim(c, 0.42), e = W * 1.9, cord = tint(w.topC2);
    return body([-1, 1].map((s) => ({ d: sm([[0.4, -74.6], [6, -76.6], [14, -76], [22 + e, -79.6], [28 + e, -87], [27.4 + e, -95], [20, -100], [8, -98], [1, -88]].map(([a, y]) => [cx + s * a, y])), c, inner: soft(cx + s * (18 + e * 0.6), -86, 10, 6, lit(c, 0.5), 0.5, 0.1) + S(`M${cx + s * 1.4} -80 Q${cx + s * 13} -81.4 ${r1(cx + s * (24.6 + e))} -91`, dk, 1.2, 0.7) + S(`M${cx + s * 6} -78.6 Q${cx + s * 15} -78.6 ${r1(cx + s * (22 + e))} -83`, dk, 0.9, 0.4) })))
      + both((s) => { const d = `M${cx + s * 5.4} -78.4 q${s * 1.8} 6 ${s * 0.6} 12.4`; return dot(cx + s * 5.4, -78.6, 1.7, dk) + S(d, dim(cord, 0.55), 3) + S(d, cord, 1.7) + S(`M${r1(cx + s * 6)} -65.6 v2`, dim(tint(STEEL), 0.5), 2.6); });
  }
  // Le t-shirt XXL, plus large et plus long que lui ; rentré dans une jupe.
  function huge(X, { sit, side, cx, chin }) {
    const { wear: w, bw, W, tint } = X, c = tint(w.topC), tuck = !!skirtOf(w), hem = tuck ? -45.5 : sit ? -26 : -31 + W * 0.5, wide = tuck ? 23.4 + bw : 27.8 + bw * 1.15;
    const pts = side ? [[2, -95.6], [13, -91.4], [19.8 + bw * 0.5, -79], [23.8 + bw * 0.95, -63], [25.8 + bw * 1.12, -51], [wide - 1.6, hem], [8, hem + 2], [-12 - bw * 0.4, hem + 1.6], [6.6 - wide + bw * 0.5, hem - 0.4], [-20 - bw * 0.6, -51], [-17 - bw * 0.4, -68], [-13.4, -82], [-6.6, -93]]
      : mir([[0, -94.6], [11, -92.4], [19.8 + bw * 0.42, -84.4], [24 + bw * 0.8, -70], [26.4 + bw * 1.05, -56], [wide, hem], [13, hem + 1.8], [0, hem + 1.2]]);
    const neck = `M${cx - 13.4} -95 Q${cx} -80.6 ${cx + 13.4} -95`, low = (y, d) => `M-70 ${r1(y - d)} Q${cx} ${r1(y + d * 0.6)} 70 ${r1(y - d)}`;
    return [{ d: sm(pts), c, inner: S(neck, dim(c, 0.6), 5) + S(neck, lit(c, 0.16), 3.4) + S(`M${cx - 21} -44 q5 -5 4 -13 M${cx + 21} -42 q-6 -5 -4 -14 M${cx - 9} ${r1(hem)} q2 -5 0 -9`, lit(c, 0.3), 1.1, 0.5) + grin(cx, -62.6, side ? 0.84 : 1, c, tint(w.topC2), tint(TOMATO)) + (tuck ? '' : S(low(hem - 1.6, 1.2), lit(c, 0.3), 0.8, 0.7)) + chin() }];
  }
  // Les manches, sur le bras : longue et rayée sous le t-shirt XXL, courte pour la chemise et le mini t-shirt, jusqu'aux côtes du poignet pour le sweat.
  // Puis celle qui a sa propre ampleur, par-dessus (armCut ; fade : là où son trait commence, comme celui du bras).
  function sleeve(X, sp, wide) {
    const w = X.wear; if (!['xxl', 'bowling', 'mini', 'capuche'].includes(w.top)) return null; const c = X.tint(w.topC), c2 = X.tint(w.topC2), g = (a, b, col) => band(along(sp, a, b).d, col, wide), at = (t, col, n) => { const q = along(sp, 0, t); return cuff(q.end, q.dir, col, n); }, e = along(sp, 0, 0.83);
    if (w.top === 'bowling') return dot(sp[0][0], sp[0][1], 14, c) + g(0, 0.44, c); const h = 0.37 + X.W * 0.035; if (w.top === 'mini') return dot(sp[0][0], sp[0][1], 14, c) + g(0, h, c) + at(h, dim(c2, 0.4), 4.6) + at(h, c2, 3.2); // (rond, son bras s'écarte : elle descend d'autant)
    if (w.top === 'capuche') return dot(sp[0][0], sp[0][1], 14, c) + g(0, 0.74, c) + g(0.72, 0.87, dim(c, 0.1)) + [0.75, 0.78, 0.81, 0.84].map((t) => at(t, dim(c, 0.35), 0.8)).join('') + at(0.87, dim(c, 0.5), 1.4);
    return dot(sp[0][0], sp[0][1], 14, c) + g(0, 0.83, c) + [0.52, 0.61, 0.7].map((t) => g(t, t + 0.045, c2)).join('') + g(0.77, 0.83, c2) + cuff(e.end, e.dir, dim(c2, 0.45), 1);
  }
  function armCut(X, sp, fade, chin) {
    const w = X.wear, c = X.tint(w.topC || SOCK), cutAt = (t, col, n) => { const { end: [x, y], dir: [a, b] } = along(sp, 0, t); return S(`M${r1(x - b * 14 - a * 0.9)} ${r1(y + a * 14 - b * 0.9)} L${r1(x + b * 14 - a * 0.9)} ${r1(y - a * 14 - b * 0.9)}`, col, n); };
    if (w.top === 'bowling') return [{ d: sm(taper([sp[0], ...[0.14, 0.3, 0.45].map((t) => along(sp, 0, t).end)], (t) => 13.2 + 5 * t)), c, fade, inner: cutAt(0.44, dim(c, 0.45), 4.4) + cutAt(0.44, X.tint(w.topC2), 2.6) + chin() }];
    if (w.top === 'capuche') return [{ d: sm(taper([sp[0], ...[0.14, 0.3, 0.46, 0.62, 0.74].map((t) => along(sp, 0, t).end)], (t) => 13.6 + 4.4 * sin(PI * min(1, t * 1.06)) + 1.2 * t)), c, fade, inner: [0.36, 0.56, 0.7].map((t, i) => cutAt(t, dim(c, 0.4), i === 2 ? 1.4 : 0.9)).join('') + chin() }];
    if (w.top !== 'xxl') return null; const e = along(sp, 0, 0.5), up = [0.7, 0.86, 0.94].map((k) => along(sp, 0, 0.5 * k).end), pts = [sp[0], ...[0.16, 0.34, 0.5].map((t) => along(sp, 0, t).end)], [a, b] = e.dir;
    return [{ d: sm(taper(pts, (t) => 13.4 + 5.4 * t)), c, fade, inner: S(`M${r1(e.end[0] - b * 14 - a * 1.8)} ${r1(e.end[1] + a * 14 - b * 1.8)} L${r1(e.end[0] + b * 14 - a * 1.8)} ${r1(e.end[1] - a * 14 - b * 1.8)}`, lit(c, 0.3), 0.8, 0.7) + S(line([up[0], up[2]]), lit(c, 0.3), 1, 0.35) + chin() }];
  }

  // ---------- Les bas : baggy, pantalon de travail, parachute, short long ----------
  const WIDE = { baggy: 1.16, travail: 1.06, parachute: 1.16, bermuda: 1.12 }, cutOf = (w) => (w.legs && WIDE[w.cut] ? w.cut : null), loose = (w) => cutOf(w) === 'baggy';
  // Assis, ses cuisses sont plus grosses d'autant.
  const knee = (w) => WIDE[cutOf(w)] || null;
  // La cheville du parachute : ses fronces se posent sur la chaussure.
  const ankleOf = (w) => ({ plateforme: -12.6, skate: -11.6 }[w.feet] || (w.feet ? -9.4 : -5.4));
  // La taille, sur le buste : une ceinture cousue et son bouton ; haute et froncée, avec ses cordons ; cloutée.
  function waist(X, y, cx = 0) {
    const w = X.wear, k = cutOf(w); if (!k || k === 'baggy') return null; const c = X.tint(w.legsC), c2 = X.tint(w.legsC2), dk = dim(c, 0.45), up = k === 'parachute' ? 8 : 0, base = P(`M-70 ${r1(y - up)} H70 V20 H-70Z`, c) + S(`M-70 ${r1(y - up)} H70`, LINE, 1.6, 0.85), steel = X.tint(STEEL);
    if (k === 'travail') return base + S(`M-70 ${r1(y + 5)} H70`, dk, 1, 0.9) + stitch(`M-70 ${r1(y + 3.9)} H70`, c2, 0.7) + S(`M${cx} ${r1(y + 5)} V${r1(y + 16)}`, dk, 1, 0.6) + dot(cx, y + 2.6, 1.8, dim(X.tint('#C07A45'), 0.3)) + dot(cx - 0.3, y + 2.3, 1.2, X.tint('#C07A45'));
    if (k === 'bermuda') { let studs = ''; for (let i = -8; i <= 8; i++) if (abs(i) > 1) studs += dot(cx + i * 3.6, y + 3.1, 0.95, steel); return base + slab(y + 0.6, y + 5.8, X.tint(INK)) + studs + `<rect x="${cx - 3.6}" y="${r1(y)}" width="7.2" height="6.4" rx="1.4" fill="none" stroke="${dim(steel, 0.6)}" stroke-width="2.4"/><rect x="${cx - 3.6}" y="${r1(y)}" width="7.2" height="6.4" rx="1.4" fill="none" stroke="${steel}" stroke-width="1.4"/>` + S(`M${cx} ${r1(y + 3.2)} h3.4`, steel, 1); }
    let pleats = ''; for (let i = -15; i <= 15; i++) pleats += `M${r1(cx + i * 2.6)} ${r1(y - up + 0.8)} v3.8 `; const t = y - up + 2.6; return base + S(pleats, dk, 0.9, 0.65) + S(`M-70 ${r1(y - up + 5)} H70`, dk, 1.1, 0.8) + S(`M${cx - 16} ${r1(t + 5)} q-2 6 -5 9 M${cx + 16} ${r1(t + 5)} q2 6 5 9`, dk, 1, 0.45)
      + both((s) => { const d = `M${cx + s * 3.2} ${r1(t)} q${s < 0 ? -2.4 : 0.6} 5 ${s < 0 ? 0.4 : 0.8} ${s < 0 ? 12 : 9.6}`; return dot(cx + s * 3.2, t, 1.6, steel) + S(d, dim(c2, 0.6), 2.9) + S(d, c2, 1.7) + dot(cx + s * 3.2 + (s < 0 ? 0.4 : 0.8), t + (s < 0 ? 13 : 10.6), 1.5, X.tint(INK)); });
  }
  // Sur la patte, sous un short long : les fils de son ourlet brut.
  const leg = (X, x) => { if (cutOf(X.wear) !== 'bermuda') return null; const c = lit(X.tint(X.wear.legsC), 0.6); let d = ''; for (let i = -9; i <= 9; i++) d += `M${r1(x + i * 1.5)} -15 l${i % 2 ? 0.5 : -0.4} ${r1(4.6 + ((i * 7 + 70) % 5) * 0.5)} `; return S(d, c, 0.75, 0.9); };
  // Une jambe debout (x : le milieu de la patte). Le baggy : large jusqu'au sol, il s'ouvre devant sur la chaussure.
  function legCut(X, x) {
    const { wear: w, bw, W, tint } = X; if (!cutOf(w)) return null; const s = sign(x) || 1, m = abs(x), f = 1 + W * 0.09, c = tint(w.legsC), c2 = tint(w.legsC2), dk = dim(c, 0.45), at = (a, y) => `${r1(s * a)} ${r1(y)}`, out = (a) => m + a * f, shape = (pts) => sm(pts.map(([a, y]) => [s * a, y])), seam = S(`M${at(1.2, -33)} Q${at(1.8, -22)} ${at(1.6, -13)}`, LINE, 1.2, 0.7);
    if (w.cut === 'travail') { // les genoux doublés, cousus deux fois, un rivet à chaque coin
      const patch = (k) => `M${at(m - 7.6 + k, -33.6 + k)} Q${at(m, -35 + k)} ${at(out(9) - k, -33.6 + k)} L${at(out(9.2) - k, -12.6 - k)} Q${at(m, -10.4 - k)} ${at(m - 8 + k, -12.6 - k)}Z`, copper = tint('#C07A45');
      return [{ d: shape([[11, -47], [22.4 + bw * 1.1, -45], [out(11.6), -33], [out(11.4), -20], [out(12), -8], [out(11.6), -1], [m + 8, -1.8], [m + 6, -7.8], [m, -9.4], [m - 6, -7.8], [m - 8, -1.8], [2.4, -1], [1.8, -9], [1.6, -21], [1, -34], [2, -46]]), c, leg: true, inner: P(patch(0), lit(c, 0.2)) + S(patch(0), dk, 1, 0.8) + stitch(patch(1.4), c2, 0.8) + stitch(patch(2.9), c2, 0.7) + [[m - 5, -31], [out(6.6), -31], [m - 5.4, -15], [out(6.8), -15]].map(([a, y]) => dot(s * a, y, 0.9, copper)).join('')
        + S(`M${at(out(13), -5)} Q${at(m + 4, -8.6)} ${at(m - 9, -5.4)}`, dk, 1.1, 0.5) + S(`M${at(m + 8, -0.4)} Q${at(m + 6.4, -9.2)} ${at(m, -9.4)} Q${at(m - 6.4, -9.2)} ${at(m - 8, -0.4)}`, LINE, 1.3, 0.85) + seam }];
    }
    if (w.cut === 'parachute') { // un ballon de toile légère, serré à la cheville par un cordon
      const y = ankleOf(w), n = m - 8.6; return [{ d: shape([[11, -47], [23.6 + bw * 1.1, -46], [out(13.8), -36], [out(15.8), -25], [out(14.8), y - 6.4], [out(10), y - 1.4], [out(8.8), y + 1.4], [m, y + 2.6], [n + 0.8, y + 1.4], [n, y - 1.4], [2.2, y - 6], [1.4, -25], [1.6, -36], [2.4, -46]]), c, leg: true, inner: soft(s * (m + 3), -30, 9, 7, lit(c, 0.6), 0.5, 0.1) + S(`M${at(out(9), -41)} h${s * 8} v11 h${s * -8}Z`, dk, 1, 0.55) + S(`M${at(out(9), -38.6)} h${s * 8}`, dk, 0.9, 0.5)
        + S([-7, -3.6, 0, 3.6, 7].map((a) => `M${at(m + a, y - 1.6)} Q${at(m + a * 1.2, y - 6)} ${at(m + a * 1.7, y - 9 - (a % 2 ? 2 : 0))}`).join(' '), dk, 1.1, 0.6) + S(`M${at(out(13), -20)} Q${at(m + 3, -15.6)} ${at(3, -20.4)}`, dk, 1, 0.35) + S(`M${at(n - 2, y - 1.4)} Q${at(m, y + 0.4)} ${at(out(12), y - 1.4)}`, dk, 1.3, 0.85) + S(`M${at(1.2, -34)} Q${at(1.8, -26)} ${at(2, y - 6)}`, LINE, 1.2, 0.7) }, ...toggle(s * out(9), y, s, c2, tint(INK))];
    }
    if (w.cut === 'bermuda') return [{ d: shape([[11, -47], [23.2 + bw * 1.1, -45], [out(12.8), -33], [out(13.8), -22], [out(14.4), -14.8], [out(13.6), -13.2], [m, -12.4], [m - 9.6, -13.2], [1.9, -14.8], [1.5, -24], [1.5, -34], [2.4, -46]]), c, leg: true, inner: soft(s * (m + 1), -29, 8, 9, lit(c, 0.7), 0.5, 0.1) + stitch(`M${at(out(10.4), -44)} Q${at(out(11.4), -26)} ${at(out(12), -14)}`, lit(c, 0.5), 0.8) + S(`M${at(out(12.6), -21)} Q${at(m + 3, -17.6)} ${at(3, -21)}`, dk, 1, 0.45) + S(`M${at(-2, -14.6)} Q${at(m, -12.6)} ${at(out(16), -14.8)}`, lit(c, 0.6), 2, 0.75) + seam }];
    const d = sm([[11, -47], [22.6 + bw * 1.1, -45], [out(12.4), -33], [out(13.4), -20], [out(14.8), -9], [out(13.6), -0.6], [m + 9.6, -1.6], [m + 7.6, -9], [m, -11.6], [m - 7.6, -9], [m - 9.4, -1.6], [2, -0.8], [0.8, -8], [1.5, -20], [1, -34], [2, -46]].map(([a, y]) => [s * a, y]));
    return [{ d, c, leg: true, inner: soft(s * (m + 1), -27, 9, 8, lit(c, 0.55), 0.55, 0.1) + stitch(`M${at(out(10.6), -44)} Q${at(out(11.4), -24)} ${at(out(11.8), -13)}`, c2, 0.8)
      + S(`M${at(out(14), -14.6)} Q${at(m + 4, -10.6)} ${at(m - 6, -15)} M${at(out(13), -20)} Q${at(m + 5, -16.6)} ${at(m - 3, -19.4)} M${at(1.6, -12)} Q${at(m - 8, -9.6)} ${at(m - 5, -13)}`, dk, 1.1, 0.55) + S(`M${at(out(13), -13)} Q${at(m + 5, -9.4)} ${at(m - 3, -13.2)}`, lit(c, 0.5), 0.9, 0.6)
      + S(`M${at(m + 9.6, -0.4)} Q${at(m + 8, -11.4)} ${at(m, -11.6)} Q${at(m - 8, -11.4)} ${at(m - 9.4, -0.4)}`, LINE, 1.3, 0.85) + S(`M${at(1, -33)} Q${at(1.6, -20)} ${at(0.8, -8)} L${at(2, 0)}`, LINE, 1.2, 0.8) }];
  }
  // Le petit cordon de la cheville : une boucle et son bouton.
  const toggle = (x, y, s, c, bead) => { const d = [[0, -2.2], [3.4, -3], [4.6, -0.4], [2.6, 1.6], [0.4, 0.6]].map(([a, b]) => [x + s * a, y + b]); return [{ d: sm(d), c, leg: true, inner: dot(x + s * 1, y - 0.6, 1.5, bead) }]; };
  // La même, en marche : autour de la hanche, du genou et de la cheville (J : draw.js, walk) ; tone : la couleur de cette jambe, plus sombre au loin.
  function stepCut(X, { H, N, A, F, u1, m, u2 }, tone) {
    const w = X.wear; if (!cutOf(w)) return null; const c = tone(X.tint(w.legsC)), c2 = tone(X.tint(w.legsC2)), L = Math.hypot(A[0] - N[0], A[1] - N[1]) || 1, down = [(A[0] - N[0]) / L, (A[1] - N[1]) / L], go = (p, k) => [p[0] + down[0] * k, p[1] + down[1] * k], fade = [H[0], -36, H[0], -20], dk = dim(c, 0.45), wash = (k) => { const p = F(N, m, 4); return soft(r1(p[0]), r1(p[1]), 8, 7, lit(c, k), 0.5, 0.1); };
    if (w.cut === 'travail') { const patch = (k) => line([F(lerp(H, N, 0.45), u1, 8 - k), F(N, m, 9 - k), F(lerp(N, A, 0.62), u2, 8.4 - k), F(lerp(N, A, 0.62), u2, k - 8), F(N, m, k - 8), F(lerp(H, N, 0.45), u1, k - 8)]) + 'Z'; return [{ d: sm([F(H, u1, 11.2), F(N, m, 11.4), F(A, u2, 10.8), go(F(A, u2, 10), 1.4), go(A, 0.4), go(F(A, u2, -7), 3.8), go(F(A, u2, -11), 3.4), F(A, u2, -11.2), F(N, m, -11), F(H, u1, -11.8)]), c, leg: true, fade, inner: P(patch(0), lit(c, 0.2)) + S(patch(0), dk, 1, 0.8) + stitch(patch(1.5), c2, 0.8) + stitch(patch(2.9), c2, 0.7) }]; }
    if (w.cut === 'parachute') { const K = lerp(N, A, 0.4), end = go(A, (ankleOf(w) + 8) * 0.9), a = F(end, u2, 8.4); return [{ d: sm([F(H, u1, 12), F(N, m, 14.6), F(K, u2, 14.8), go(F(end, u2, 11), -3), a, go(end, 1.4), F(end, u2, -8.6), go(F(end, u2, -11), -3), F(K, u2, -14.6), F(N, m, -14), F(H, u1, -12)]), c, leg: true, fade, inner: wash(0.6) + S([-6, -2, 2, 6].map((q) => line([go(F(end, u2, q), -1.6), go(F(end, u2, q * 1.7), -8)])).join(' '), dk, 1.1, 0.6) + S(line([F(end, u2, 12), go(end, 0.4), F(end, u2, -12)]), dk, 1.3, 0.85) }, ...toggle(a[0], a[1], 1, c2, tone(X.tint(INK)))]; }
    if (w.cut === 'bermuda') { const K = lerp(N, A, 0.44), brim = [go(F(K, u2, 13.2), 0.4), go(K, 1.8), go(F(K, u2, -13), 0.4)]; return [{ d: sm([F(H, u1, 11.8), F(N, m, 13), go(F(K, u2, 13.6), -1), ...brim, go(F(K, u2, -13.4), -1), F(N, m, -12.6), F(H, u1, -12)]), c, leg: true, fade, inner: wash(0.7) + stitch(line([H, N, K]), lit(c, 0.5), 0.8) + S(line(brim), lit(c, 0.6), 2.2, 0.75) }]; }
    const hem = [go(F(A, u2, 11), 1.6), go(A, 1), go(F(A, u2, -6), 5), go(F(A, u2, -11.6), 5.4)], fold = (k, a, b) => line([go(F(A, u2, a), -k), go(A, 2.4 - k), go(F(A, u2, b), -k)]).replace(' L', ' Q').replace(' L', ' ');
    return [{ d: sm([F(H, u1, 11.6), F(N, m, 12.6), F(A, u2, 12.6), ...hem, F(A, u2, -13), F(N, m, -12), F(H, u1, -12)]), c, leg: true, fade: [H[0], -36, H[0], -20], inner: soft(r1(F(N, m, 4)[0]), r1(F(N, m, 4)[1]), 8, 7, lit(c, 0.55), 0.5, 0.1) + stitch(line([H, N, go(A, -4)]), c2, 0.8) + S(fold(4.4, 12, -8) + ' ' + fold(9, 11, -4), dim(c, 0.45), 1.1, 0.55) + S(line(hem), LINE, 1.3, 0.85) }];
  }

  // ---------- Les montantes à plateforme ----------
  // Leurs chaussettes hautes, rayées, sur la patte : on les voit pattes nues, sous un short ou une jupe.
  const socked = (w) => w.feet === 'plateforme' && (!w.legs || w.legs === 'jupe' || (w.legs === 'short' && !cutOf(w)));
  const shoe = (X, x) => { const w = X.wear; if (w.feet !== 'plateforme') return null; const c = X.tint(SOCK), c2 = X.tint(WHITE), box = (a, b, col) => P(`M${x - 30} ${a} H${x + 30} V${b} H${x - 30}Z`, col); return socked(w) ? box(-28.4, -8, c) + box(-25.6, -22.6, c2) + box(-19.8, -16.8, c2) + S(`M${x - 30} -28.4 H${x + 30}`, LINE, 1.6, 0.9) : ''; };
  // La languette à tête de chat, et la chaussure.
  function platform(X, x) {
    const { wear: w, W, tint } = X, f = 1 + W * 0.09, c = tint(w.feetC), c2 = tint(w.feetC2), dk = dim(c, 0.5), at = (a, y) => `${r1(x + a)} ${r1(y)}`, floor = (y, col) => P(`M${at(-30, y)} Q${at(0, y + 1.4)} ${at(30, y)} V12 H${r1(x - 30)}Z`, col), pen = tint(INK);
    const tongue = `M${at(-5, -9)} L${at(-5.8, -20.6)} L${at(-2.2, -18)} Q${at(0, -18.6)} ${at(2.2, -18)} L${at(5.8, -20.6)} L${at(5, -9)}Z`, bow = `M${at(0, -9.4)} C${at(-2.6, -13.4)} ${at(-8.2, -12.8)} ${at(-6.6, -9.8)} C${at(-5.4, -8)} ${at(-2.6, -8.6)} ${at(0, -9.4)} C${at(2.6, -13.4)} ${at(8.2, -12.8)} ${at(6.6, -9.8)} C${at(5.4, -8)} ${at(2.6, -8.6)} ${at(0, -9.4)}`;
    return [{ d: sm([[-7.6, -15], [-10.8, -11], [-12.6, -6], [-13, -1], [-12.6, 2.6], [0, 3.6], [12.6, 2.6], [13, -1], [12.6, -6], [10.8, -11], [7.6, -15], [0, -15.6]].map(([a, y]) => [x + a * f, y])), c, leg: true, inner: P(`M${at(-6.4, -17)} H${r1(x + 6.4)} L${at(4.4, -6)} H${r1(x - 4.4)}Z`, dk) + stitch(`M${at(-12, -6.6)} Q${at(0, -11.4)} ${at(12, -6.6)}`, lit(c, 0.5), 0.8) + floor(-4.4, tint(WHITE)) + S(`M${at(-30, -0.9)} Q${at(0, 0.6)} ${at(30, -0.9)}`, tint(LIME), 1.7) + S(`M${at(-30, -4.4)} Q${at(0, -3)} ${at(30, -4.4)}`, dk, 1.1, 0.9) },
      { d: tongue, c: lit(c, 0.14), leg: true, inner: dot(x - 2.1, -15.2, 0.85, pen) + dot(x + 2.1, -15.2, 0.85, pen) + S(`M${at(-1.4, -13.3)} q0.7 0.9 1.4 0 q0.7 0.9 1.4 0`, pen, 0.7) + S(bow, dk, 2.6) + S(bow, c2, 1.5) + dot(x, -9.4, 1.3, c2) }];
  }

  // ---------- Les chaussures de skate ----------
  // Rembourrées : elles débordent de la patte. De face, puis en marche (rot : un point du pied, draw.js).
  function shoeCut(X, x) {
    const { wear: w, W, tint } = X; if (w.feet === 'plateforme') return platform(X, x); if (w.feet !== 'skate') return null; const f = 1 + W * 0.09, c = tint(w.feetC), green = tint(w.feetC2), dk = dim(c, 0.6), at = (a, y) => `${r1(x + a)} ${r1(y)}`, slab = (y, col) => P(`M${at(-30, y)} Q${at(0, y + 1.6)} ${at(30, y)} V12 H${r1(x - 30)}Z`, col);
    const bow = `M${at(0, -9.6)} C${at(-3, -15.6)} ${at(-9.4, -14.6)} ${at(-7.4, -10.6)} C${at(-6, -8.4)} ${at(-3, -8.8)} ${at(0, -9.6)} C${at(3, -15.6)} ${at(9.4, -14.6)} ${at(7.4, -10.6)} C${at(6, -8.4)} ${at(3, -8.8)} ${at(0, -9.6)}`;
    return [{ d: sm([[-7.4, -13], [-11, -8], [-12.4, -2.4], [-11.6, 2], [0, 3], [11.6, 2], [12.4, -2.4], [11, -8], [7.4, -13], [0, -14.6]].map(([a, y]) => [x + a * f, y])), c, leg: true, inner: S(`M${at(-12, -2.6)} Q${at(0, -9)} ${at(12, -2.6)}`, lit(c, 0.4), 0.8, 0.8) + slab(-1.9, tint(CREAM)) + slab(0.6, tint(GUM)) + S(`M${at(-30, -1.9)} Q${at(0, -0.3)} ${at(30, -1.9)}`, dk, 1, 0.9)
      + P(`M${at(-3.4, -14.8)} H${r1(x + 3.4)} L${at(3, -11.8)} H${r1(x - 3)}Z`, tint(TOMATO)) + S(`M${at(-5.4, -5.6)} Q${at(0, -3.8)} ${at(5.4, -5.6)}`, dk, 3) + S(`M${at(-5.4, -5.8)} Q${at(0, -4)} ${at(5.4, -5.8)}`, green, 1.8) + S(bow, dk, 2.8) + S(bow, green, 1.6) + dot(x, -9.6, 1.5, green) }];
  }
  function shoeStep(X, rot, tone, { N, A }) {
    const w = X.wear; if (w.feet !== 'skate' && w.feet !== 'plateforme') return null; const [c, green, cream, gum] = [w.feetC, w.feetC2, CREAM, GUM].map((k) => tone(X.tint(k))), dk = dim(c, 0.6), at = (...q) => line(q.map(rot));
    if (w.feet === 'plateforme') {
      const [pen, white, lime] = [SOCK, WHITE, LIME].map((k) => tone(X.tint(k))), high = lerp(N, A, 0.1), foot = lerp(N, A, 0.94), ring = (t, col, n) => { const p = lerp(high, foot, t), L = Math.hypot(A[0] - N[0], A[1] - N[1]) || 1, v = [(-(A[1] - N[1]) / L) * 14, ((A[0] - N[0]) / L) * 14]; return S(line([[p[0] - v[0], p[1] - v[1]], [p[0] + v[0], p[1] + v[1]]]), col, n); };
      return [...(socked(w) ? [{ d: sm(taper([high, lerp(high, foot, 0.5), foot], () => 13.6 * (1 + X.W * 0.08))), c: pen, leg: true, inner: ring(0.26, white, 3) + ring(0.6, white, 3) }] : []),
        { d: sm([[-10, -4], [-7.8, -9.6], [-0.6, -10.6], [6.2, -5.8], [12.6, -0.8], [16, 4.2], [16, 9.4], [13.6, 11.6], [1, 12], [-9.6, 11.6], [-11.4, 6]].map(rot)), c, leg: true, inner: stitch(at([8.6, -3], [9.6, 1], [9.4, 5]), lit(c, 0.5), 0.8) + band(at([-16, 9.2], [20, 9.2]), white, 7) + S(at([-16, 8.6], [20, 8.6]), lime, 1.7) + S(at([-16, 5.6], [20, 5.6]), dk, 1.1, 0.9) + S(at([3, -8], [1.6, -3.6]) + ' ' + at([6.6, -5.2], [4.8, -1]) + ' ' + at([10, -2.4], [7.8, 1.4]), dk, 2.8) + S(at([3, -8], [1.6, -3.6]) + ' ' + at([6.6, -5.2], [4.8, -1]) + ' ' + at([10, -2.4], [7.8, 1.4]), green, 1.7) }];
    }
    return [{ d: sm([[-9.6, 1], [-7.4, -5.4], [0, -7.6], [6, -3.6], [12.6, 1.2], [16, 6.2], [13.6, 10.8], [1, 11.4], [-9, 10.8], [-10.8, 6]].map(rot)), c, leg: true, inner: S(at([8, 0], [9.6, 4], [10, 8]), lit(c, 0.4), 0.8, 0.8) + band(at([-16, 10], [20, 10]), cream, 5) + band(at([-16, 11.6], [20, 11.6]), gum, 2.4) + S(at([-16, 7.5], [20, 7.5]), dk, 1, 0.9) + S(at([3.4, -5.4], [2, -1.4]) + ' ' + at([7.2, -3], [5.4, 1]) + ' ' + at([10.6, -0.4], [8.4, 3]), green, 1.9) }];
  }
  // Assis, la semelle vue de dessous : crème au bord, gomme au milieu, ses crans ; la plateforme, un liseré vert autour.
  function sole(X, x) {
    const { wear: w, tint } = X; if (w.feet !== 'skate' && w.feet !== 'plateforme') return null; const oval = (a, b, y0, y1) => sm([[x - a, -6], [x - b, y0 + 2], [x, y0], [x + b, y0 + 2], [x + a, -6], [x + b * 0.9, y1], [x - b * 0.9, y1]]);
    if (w.feet === 'plateforme') return P(`M${x - 20} -30 H${x + 20} V6 H${x - 20}Z`, tint(w.feetC)) + P(oval(8.8, 7, -17.4, 1), tint(WHITE)) + S(oval(7.2, 5.6, -15.6, -0.6), tint(LIME), 1.6) + S([-12.6, -10, -7.4, -4.8].map((y) => `M${r1(x - 4)} ${y} q4 1.4 8 0`).join(' '), dim(tint(WHITE), 0.45), 1, 0.8);
    return P(`M${x - 20} -30 H${x + 20} V6 H${x - 20}Z`, tint(w.feetC)) + P(oval(8.4, 6.6, -17, 0.4), tint(CREAM)) + P(oval(6.6, 5, -15, -1), tint(GUM)) + S([-12.4, -9.8, -7.2, -4.6].map((y) => `M${r1(x - 4.6)} ${y} q${4.6} 1.4 9.2 0`).join(' '), dim(tint(GUM), 0.45), 1, 0.8);
  }

  // ---------- La planche, dans le dos ----------
  // De face, elle dépasse des deux côtés, avec ses roues ; en marche, on la voit par la tranche. Ses bretelles passent devant (bag).
  const hasBack = (w) => w.bag === 'planche';
  function back(X, side) {
    const w = X.wear; if (!hasBack(w)) return ''; const c = X.tint(w.bagC), grip = X.tint('#26252B'), lime = X.tint(LIME), steel = X.tint(STEEL), at = side ? ([a, b]) => [-20.6 - a * 0.26 + b * 0.97, -69 + a * 0.97 + b * 0.26] : ([a, b]) => [a * 0.74 - b * 0.67, -61 + a * 0.67 + b * 0.74], wheel = (a, b, r = 4.4) => { const [x, y] = at([a, b]); return { d: sm(Array.from({ length: 8 }, (_, i) => [x + r * cos((i * PI) / 4), y + r * sin((i * PI) / 4)])), c: lime, inner: dot(x, y, r * 0.42, steel) }; };
    if (side) return body([...[-17, 17].map((a) => ({ d: sm([[a - 2.4, 2], [a + 2.4, 2], [a + 1.6, 8], [a - 1.6, 8]].map(at)), c: steel })), wheel(-17, 9), wheel(17, 9), { d: sm([[-31, 4.6], [-27, 0], [-20, -2.6], [0, -3], [20, -2.6], [27, 0], [31, 4.6], [29, 6], [21, 1.4], [0, 1], [-21, 1.4], [-29, 6]].map(at)), c, inner: S(line([[-24, -2.6], [0, -3], [24, -2.6]].map(at)), grip, 2.4) }]);
    const l = 56 + X.bw * 0.7, deck = (k) => sm([[k - l, 0], [k - l + 3, -7 + k * 0.7], [11 - l, k - 10.4], [0, k - 10.8], [l - 11, k - 10.4], [l - 3 - k, -7 + k * 0.7], [l - k, 0], [l - 3 - k, 7 - k * 0.7], [l - 11, 10.4 - k], [0, 10.8 - k], [11 - l, 10.4 - k], [k - l + 3, 7 - k * 0.7]].map(at)); // (il s'arrondit : elle dépasse toujours)
    return body([wheel(19 - l, -12.4), wheel(19 - l, 12.4), wheel(l - 19, -12.4), wheel(l - 19, 12.4), { d: deck(0), c, inner: P(deck(2.6), grip) + [15 - l, 23 - l, l - 23, l - 15].map((a) => { const [x, y] = at([a, -3]), [u, v] = at([a, 3]); return dot(x, y, 0.8, steel) + dot(u, v, 0.8, steel); }).join('') }]);
  }

  // ---------- Les sacs, devant lui : les bretelles de la planche, la boîte de sardines ----------
  function bag(X, cx = 0) {
    const w = X.wear; if (w.bag === 'planche') { const d = both((s) => `M${cx + s * 13} -91 Q${cx + s * 17} -74 ${cx + s * (16 + X.bw * 0.6)} -56 `), dark = X.tint('#2A2930'); return ink(d, dark, 3.8) + both((s) => { const x = r1(cx + s * 15.6); return `<rect x="${r1(x - 3)}" y="-77.4" width="6" height="5" rx="1.2" fill="${X.tint(LIME)}" stroke="${LINE}" stroke-width=".9"/>` + S(`M${r1(x - 1.4)} -74.9 h2.8`, dark, 1.2); }); }
    if (w.bag !== 'sardines') return null; const c = X.tint(w.bagC), red = X.tint(w.bagC2), x = cx + 26 + X.bw * 0.5, y = -47, pale = lit(c, 0.5), dk = dim(c, 0.5), dark = X.tint('#2A2930'), box = (a, b) => sm([[x - a + 3.6, y - b], [x + a - 3.6, y - b], [x + a, y - b + 3.4], [x + a, y + b - 3.4], [x + a - 3.6, y + b], [x - a + 3.6, y + b], [x - a, y + b - 3.4], [x - a, y - b + 3.4]]);
    const fish = `M${r1(x - 10)} ${y} q3.4 -4 7 -0.2 l2.2 -2.4 v5.2 l-2.2 -2.4 q-3.6 3.8 -7 -0.2Z`;
    return ink(`M${cx + 14} -91 Q${cx + 20} -76 ${r1(x - 7)} ${y - 11.6}`, dark, 2.6) + [-7.4, 8].map((a) => `<circle cx="${r1(x + a)}" cy="${y - 12}" r="2" fill="none" stroke="${LINE}" stroke-width="2.6"/><circle cx="${r1(x + a)}" cy="${y - 12}" r="2" fill="none" stroke="${c}" stroke-width="1.3"/>`).join('')
      + body([{ d: box(13.4, 10.6), c, inner: S(box(12.2, 9.4), red, 1.5) + S(box(10.8, 8), dk, 1) + P(box(10.4, 7.6), pale) + P(`M${r1(x + 3)} ${y - 7.6} H${r1(x + 9.4)} V${y + 7.6} H${r1(x + 3)}Z`, dark) + P(fish, red) + dot(x - 8, y - 0.8, 0.6, pale) + S(`M${r1(x + 5)} ${y - 3.4} h3.4 M${r1(x + 5)} ${y + 0.4} h3.4 M${r1(x + 5)} ${y + 4} h3.4`, dim(c, 0.2), 1.7) + P(`M${r1(x)} ${y - 8.6} h4 v17.2 h-4Z`, c) + S(`M${r1(x + 1.3)} ${y - 8} v16`, lit(c, 0.8), 1.1) + S(`M${r1(x)} ${y - 8.4} v16.8 M${r1(x + 4)} ${y - 8.4} v16.8`, dk, 0.9) }], { light: [x - 14, x + 16] })
      + `<circle cx="${r1(x + 2)}" cy="${y - 11}" r="2.6" fill="none" stroke="${LINE}" stroke-width="2.6"/><circle cx="${r1(x + 2)}" cy="${y - 11}" r="2.6" fill="none" stroke="${pale}" stroke-width="1.3"/>`;
  }

  // ---------- Le casque audio, autour du cou ----------
  const hasNeck = (w) => !!w.phones || w.top === 'capuche';
  function neck(X, cx = 0) {
    const w = X.wear; if (!w.phones) return null; const c = X.tint(w.phones), dark = X.tint(w.phones2), e = X.W * 1.7, pale = X.tint(WHITE), round = (x, y, a, b) => sm(Array.from({ length: 8 }, (_, i) => [x + a * cos((i * PI) / 4), y + b * sin((i * PI) / 4)]));
    return both((s) => ink(`M${cx + s * (15 + e)} -84.4 Q${cx + s * (27 + e)} -84.6 ${cx + s * (26.4 + e)} -97`, dark, 4.2) + S(`M${cx + s * (16 + e)} -84.4 Q${cx + s * (26.6 + e)} -84.6 ${cx + s * (26.2 + e)} -96`, c, 1.2)) + body([-1, 1].flatMap((s) => [{ d: round(cx + s * (10.4 + e), -76.6, 6, 7.4), c: dark }, { d: round(cx + s * (13.2 + e), -76.4, 6.8, 7.8), c, inner: S(round(cx + s * (13.2 + e), -76.4, 4.8, 5.6), pale, 0.9) + paw(cx + s * (13.2 + e), -76, 1.3, pale) + soft(cx + s * (13.2 + e) - 2.4, -80.4, 3.2, 1.9, '#FFFFFF', 0.4, 0.1) }]));
  }

  // ---------- Le casque de skate ----------
  // Une calotte ronde ; un liseré vert borde chaque trou, et son oreille en sort. T : { put, ink } (draw.js).
  function hat(X, { put, ink: pen }) {
    const w = X.wear; if (w.hat !== 'casque') return null; const c = X.tint(w.hatC || INK), green = X.tint(w.hatC2 || LIME), ck = X.W * 2.3, hole = X.tint('#17161B'), e = ck * 0.95, k = max(0, 1 - X.G.ear[0]), low = (x, y) => r1(y + k * (13 + 0.24 * abs(x))), lip = (s) => `M${s * 21.4} ${low(21.4, -148.6)} Q${s * 31.4} ${low(31.4, -141.6)} ${r1(s * (38.2 + e * 0.2))} ${low(36, -126.6)}`, rim = `M${r1(-40 - e)} -112 Q${r1(-22 - e * 0.5)} -119 0 -120 Q${r1(22 + e * 0.5)} -119 ${r1(40 + e)} -112`;
    both((s) => { const d = `M${r1(s * (38.6 + e))} -112 Q${r1(s * (38 + e))} -88 ${r1(s * (17 + ck * 0.8))} -73.4`; pen(ink(d, X.tint('#2A2930'), 1.9)); return ''; });
    put([{ d: sm(mir([[0, low(0, -156.6)], [11.6, low(11.6, -154.8)], [22, low(22, -149.4)], [30.4, low(30.4, -141)], [36.6 + e * 0.2, low(36.6, -130.6)], [40 + e * 0.7, -119.6 + 6 * k], [40.6 + e, -110.4], [22 + e * 0.5, -117.4], [0, -118.6]])), c, inner: soft(-10, -146, 12, 7, '#FFFFFF', 0.22, 0.1) + [[0, -149.4, 4.6, 1.9], [-14, -143.6, 4, 2.1], [14, -143.6, 4, 2.1], [-7.4, -135.6, 4.4, 2.3], [7.4, -135.6, 4.4, 2.3]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${r1(y + k * (y + 116) * -0.5)}" rx="${a}" ry="${b}" fill="${hole}"/>`).join('')
      + paw(-25, -128, 1.9, green) + P('M19.6 -127 q3.8 -4.4 7.8 -0.2 l2.6 -2.6 v5.6 l-2.6 -2.6 q-4 4 -7.8 -0.2Z', X.tint(TOMATO)) + dot(22, -127.8, 0.65, X.tint(WHITE)) + both((s) => S(lip(s), dim(green, 0.55), 4.6) + S(lip(s), green, 2.8)) + S(rim, dim(green, 0.55), 5) + S(rim, green, 3.2) }]);
    return true;
  }
  return { top, topCut, outer, hood, sleeve, armCut, waist, knee, leg, legCut, stepCut, shoe, shoeCut, shoeStep, sole, hasBack, back, bag, hasNeck, neck, hat };
}
