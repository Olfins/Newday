// Le dessin du chat, en SVG (chaînes de texte, sans React) : testé dans scripts/cat.test.mjs, affiché par Cat.js.
// Le chat est d'un seul tenant : les contours de toutes ses parties sont tracés DERRIÈRE l'ensemble,
// les raccords (épaules, hanches, menton) se fondent, et la même lumière passe sur tout le corps.
// Il reste pourtant en calques (queue, corps, tête, visage, patte levée) pour pouvoir l'animer.
// Repère : (0, 0) est le sol entre les pattes ; le chat mesure environ 150 de haut, vers le haut.
import { blob, mute, PAPER, taper as taper0 } from '../bonsai/lofi.js';
import { colorsOf, eyesOf, HAIR } from './catalog.js';

export const BOX = '-68 -168 136 178'; // cadre du chat entier
export const HEAD_BOX = '-52 -166 104 108'; // cadre de la tête

const r1 = (n) => Math.round(n * 10) / 10;
export const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const P = (d, fill, op = 1) => `<path d="${d}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const S = (d, c, w = 1, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;

// Courbe lisse et fermée passant par les points. fur : longueur des mèches (poil long).
export function sm(pts, { fur = 0 } = {}) {
  const n = pts.length, at = (i) => pts[(i + n) % n];
  if (!fur) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += ` C${r1(b[0] + (c[0] - a[0]) / 6)} ${r1(b[1] + (c[1] - a[1]) / 6)} ${r1(c[0] - (e[0] - b[0]) / 6)} ${r1(c[1] - (e[1] - b[1]) / 6)} ${r1(c[0])} ${r1(c[1])}`;
    }
    return d + ' Z';
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2));
    for (let j = 0; j < k; j++) {
      const t = j / k, q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  const cx = out.reduce((v, p) => v + p[0], 0) / out.length, cy = out.reduce((v, p) => v + p[1], 0) / out.length;
  return 'M' + out.map(([x, y], i) => {
    const L = Math.hypot(x - cx, y - cy) || 1, saw = (i % 4) / 3, down = 0.55 + 0.45 * Math.max(0, (y - cy) / L);
    return r1(x + ((x - cx) / L) * fur * saw * down) + ' ' + r1(y + ((y - cy) / L) * fur * saw * down + saw * fur * 0.35);
  }).join(' L') + ' Z';
}
// Membre effilé, au bout arrondi.
const taper = (sp, w) => {
  const p = taper0(sp, w), n = sp.length, [a, b] = [sp[n - 2], sp[n - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = w(1) * 0.42;
  return [...p.slice(0, n), [b[0] + ((b[0] - a[0]) / L) * r, b[1] + ((b[1] - a[1]) / L) * r], ...p.slice(n)];
};
// Identifiants des dégradés et des découpes : uniques dans toute la page.
let u = 0;
const nid = () => 'nd' + ++u;
export const LINE = '#33201F';
const SH = '#3A1C12';
const stop = (o, c, a) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
// Tache douce, sans bord net.
const soft = (cx, cy, rx, ry, c, op = 1, hold = 0.55) => { const i = nid(); return `<radialGradient id="${i}">${stop(0, c, op)}${stop(hold, c, op)}${stop(1, c, 0)}</radialGradient><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${i})"/>`; };
const lin = (x0, y0, x1, y1, stops) => { const i = nid(); return [`<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}">${stops.map((s) => stop(...s)).join('')}</linearGradient>`, `url(#${i})`]; };

// parts : { d, c, inner, fade: [x0,y0,x1,y1] } ; fade va du raccord (invisible) vers le bout (trait visible).
const outline = (parts) => parts.map((p) => S(p.d, LINE, 2.7)).join('');
const body = (parts, o) => outline(parts) + fill(parts, o);
function fill(parts, { light = [-34, 46], under = [] } = {}) {
  let r = '';
  parts.forEach((p, i) => {
    const id = nid();
    const below = [...under, ...parts.slice(0, i)];
    if (p.fade && below.length) {
      const un = nid(), [gd, gu] = lin(...p.fade, [[0, LINE, 0], [0.45, LINE, 0.12], [1, LINE, 0.34]]);
      r += `<clipPath id="${un}">${below.map((q) => `<path d="${q.d}"/>`).join('')}</clipPath>${gd}<g clip-path="url(#${un})"><path d="${p.d}" fill="${gu}" transform="translate(1.6 2.4)"/></g>`;
    }
    r += `<clipPath id="${id}"><path d="${p.d}"/></clipPath>` + P(p.d, p.c) + `<g clip-path="url(#${id})">${p.inner || ''}</g>`;
    if (p.fade && below.length) { const [gd, gu] = lin(...p.fade, [[0, LINE, 0], [0.4, LINE, 0], [1, LINE, 0.85]]); r += gd + S(p.d, gu, 1.1); }
  });
  const all = nid(), [g1, u1] = lin(light[0], -90, light[1], -60, [[0, '#FFE9C4', 0.2], [0.35, '#FFE9C4', 0], [0.55, SH, 0], [1, SH, 0.3]]), [g2, u2] = lin(0, -60, 0, 4, [[0, SH, 0], [1, SH, 0.2]]);
  return r + `<clipPath id="${all}">${parts.map((q) => `<path d="${q.d}"/>`).join('')}</clipPath>${g1}${g2}<g clip-path="url(#${all})"><rect x="-90" y="-175" width="180" height="190" fill="${u1}"/><rect x="-90" y="-175" width="180" height="190" fill="${u2}"/></g>`;
}
const mir = (h) => [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
// Rayure en pointe, comme un vrai tigré.
const stripe = (x0, y0, x1, y1, w, c, b = 2, op = 0.8) => {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, h = w / 2;
  return P(`M${x0 + nx * h} ${y0 + ny * h} Q${mx + nx * (b + h)} ${my + ny * (b + h)} ${x1} ${y1} Q${mx + nx * (b - h)} ${my + ny * (b - h)} ${x0 - nx * h} ${y0 - ny * h} Z`, c, op);
};
const bald = (x, y, r) => soft(x, y, r * 1.3, r, '#D9A99A', 0.95, 0.6) + S(`M${x - 2.5} ${y} l1 -2.2 M${x + 1} ${y + 1.4} l1 -2.2 M${x + 2.6} ${y - 1.4} l.8 -1.8`, '#6E5146', 0.7, 0.6);

// look : l'apparence choisie (voir catalog.js). state : ce qui change avec les habitudes et le moment :
//   weight 0 à 3, care 0 à 1, mood happy | calm | low | closed, pose front | sit | walk | sleep,
//   wave (patte levée), cup (tasse à la main), wear (vêtements), tint (lumière de la pièce).
// Renvoie les calques { back, front } dans l'ordre d'affichage.
export function catLayers(look, state = {}) {
  const { weight: W = 0, care = 1, pose = 'front', wear = {}, mood = 'happy', wave = false, cup = false, tint = (c) => c } = state;
  const { pattern, eye, ears, tail, spots = [] } = look, hair = HAIR[look.hair].fur, eyes = eyesOf(look);
  const K = colorsOf(look);
  for (const n of ['base', 'mark', 'mark2', 'pale']) {
    if (care < 1) K[n] = mix(mute(K[n], 0.6 * (1 - care)), '#8B857B', 0.3 * (1 - care));
    K[n] = tint(K[n]);
  }
  const X = { K, pattern, eyes, eye, ears, hair, W, care, mood, wear, tint, spots, fur: hair * 2.8 + (care < 0.5 ? 1.3 : 0), limb: pattern === 'siamois' ? K.mark : K.base, sock: pattern === 'bicolore' || pattern === 'calico' || spots.includes('chaussettes') };
  if (pose === 'sleep') return [{ id: 'all', back: '', front: sleep(X) }];
  if (pose === 'walk') return [{ id: 'all', back: '', front: walk(X) }];
  const { fur, limb, sock } = X, sit = pose === 'sit', bw = 4.6 * W, T = pattern === 'tigre', parts = [], tailParts = [], bushy = tail === 'touffue' ? 1 : hair;

  // queue
  const tl = tail === 'courte' ? [[10, -14], [24, -17], [32, -25]] : [[8, -12], [28 + bw, -8], [42 + bw, -17], [45 + bw, -35], [39 + bw, -48], [43 + bw, -60]];
  const tip = tl.at(-1);
  tailParts.push({
    d: sm(taper(tl, (t) => (9 + bushy * 7) * (0.85 + 0.4 * Math.sin(Math.PI * Math.min(1, t)))), { fur: Math.max(fur, bushy * 2.2) * 0.8 }), c: limb,
    inner: (T ? tl.slice(1).map(([x, y], i) => {
      // une rayure en travers de la queue, perpendiculaire à sa direction
      const a = tl[i], b = tl[i + 2] || [x, y], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * 11, ny = ((b[0] - a[0]) / L) * 11;
      return S(`M${r1(x - nx)} ${r1(y - ny)} L${r1(x + nx)} ${r1(y + ny)}`, K.mark, 3.6, 0.7);
    }).join('') : '') + (sock ? soft(tip[0], tip[1], 13, 15, pattern === 'calico' ? K.mark2 : K.pale, 1, 0.75) : ''),
  });

  // jambes, fondues dans les hanches
  const leg = (s) => {
    const x = s * (sit ? 16 + bw * 0.5 : 11 + bw * 0.42);
    if (sit) {
      const y = -8;
      return { d: sm([[x - 9, y], [x - 7.5, y - 8.5], [x, y - 11.5], [x + 7.5, y - 8.5], [x + 9, y], [x + 6.5, y + 7], [x, y + 9], [x - 6.5, y + 7]]), c: sock ? K.pale : limb, fade: [x, -24, x, -6], inner: soft(x, y + 2, 4.4, 3.8, '#DE9F97', 0.95, 0.7) + [-4.8, 0, 4.8].map((a) => soft(x + a, y - 5 - (a ? 0 : 1.4), 2, 2.2, '#DE9F97', 0.95, 0.7)).join('') };
    }
    return { d: sm([[x - 8.5, -26], [x + 8.5, -26], [x + 9, -9], [x + 10.5 + s, -2], [x + 6, 1.4], [x - 6, 1.4], [x - 10.5 + s, -2], [x - 9, -9]], { fur: fur * 0.3 }), c: limb, fade: [x, -20, x, 0], inner: (sock ? soft(x, -2, 15, 10, K.pale, 1, 0.8) : '') + S(`M${x - 3} 1 v-3.2 M${x + 3} 1 v-3.2`, LINE, 0.9, 0.5) };
  };
  if (!sit) parts.push(leg(-1), leg(1));

  // corps
  const top = -82, hip = sit ? -3 : -8, B = 24 + bw;
  let q = '';
  if (pattern === 'uni' || pattern === 'ecaille') q += soft(-2, -36, 17 + bw, 34, mix(K.base, '#FFF0D8', 0.35), 0.8, 0.2);
  else q += soft(0, -40, 17.5 + bw * 1.05, 40, K.pale, pattern === 'siamois' ? 0.75 : 1, sock ? 0.86 : 0.7);
  if (T) for (const s of [-1, 1]) for (const [y, l] of [[-56, 10], [-45, 13], [-33, 14], [-21, 12]]) q += stripe(s * (B + 3), y, s * (B - l - 2), y + 4, 5, K.mark, s * -2);
  if (pattern === 'tachete') for (const [x, y, r] of [[-20, -48, 4], [-23, -32, 4.6], [-17, -19, 3.6], [20, -52, 4], [23, -37, 5], [19, -20, 4.2], [-15, -61, 3], [15, -63, 3]]) q += P(blob(x * (1 + W * 0.18), y, r, r * 0.8, { lumps: 4, seed: x + 60 }), K.mark, 0.75);
  if (pattern === 'ecaille') for (const [x, y, a, b, c] of [[-20, -54, 13, 10, 1], [18, -40, 14, 13, 2], [-12, -24, 13, 9, 2], [22, -64, 9, 9, 1], [2, -46, 9, 8, 1]]) q += soft(x * (1 + W * 0.18), y, a, b, c === 1 ? K.mark : K.mark2, 0.9, 0.7);
  if (spots.includes('plastron')) q += soft(0, -62, 13, 17, K.pale, 1, 0.75);
  if (pattern === 'calico') q += soft(-24 - bw, -42, 19, 22, K.mark, 1, 0.85) + soft(25 + bw, -22, 17, 20, K.mark2, 1, 0.85);
  if (W) q += S(`M${-10 - bw * 0.5} ${-13 + W * 0.4} Q0 ${-9 + W} ${10 + bw * 0.5} ${-13 + W * 0.4}`, LINE, 1, 0.22);
  if (W > 1) q += S('M-2.6 -29 q2.6 2 5.2 0', LINE, 1, 0.35);
  if (care < 0.5) q += bald(-14, -30, 6) + bald(12, -18, 5);
  q += soft(0, -72, 27 + bw, 15, SH, 0.42, 0.35); // ombre du menton
  parts.push({ d: sm(mir([[0, top], [13 + W, top + 4], [18.5 + bw * 0.55, top + 21], [23.5 + bw, top + 41], [24.5 + bw * 1.25, top + 58], [16 + bw, hip], [0, hip + 2 + W * 0.6]]), { fur: fur * 0.7 }), c: K.base, inner: q });
  if (sit) parts.push(leg(-1), leg(1));

  // pull : même silhouette que le corps, ourlet doux
  const kn = (y0, y1) => { let s = ''; for (let y = y0; y < y1; y += 4.6) s += `M-46 ${y} ` + 'q2 2 4 0 '.repeat(23); return S(s, '#000', 0.6, 0.12); };
  const pull = wear.pull && tint(wear.pull);
  if (pull) parts.push({
    d: sm(mir([[0, top], [14 + W, top + 3], [19.5 + bw * 0.55, top + 20], [25 + bw, top + 41], [26 + bw * 1.25, top + 57], [13 + bw, top + 61.5], [0, top + 62.5]])), c: pull,
    inner: (wear.pull2 ? P('M-60 -53 Q0 -48 60 -53 V-44 Q0 -39 -60 -44Z M-60 -40 Q0 -35 60 -40 V-37.5 Q0 -32.5 -60 -37.5Z', tint(wear.pull2)) : '') + kn(top + 8, top + 56) + S(`M-50 ${top + 55} Q0 ${top + 61} 50 ${top + 55}`, '#000', 0.8, 0.2) + soft(0, -72, 27 + bw, 15, '#1A1020', 0.45, 0.35),
  });

  // bras : l'épaule n'a aucun trait, la patte se détache
  const arm = (s, up) => {
    const sx = s * (15 + bw * 0.5), ex = s * (up ? 50 + bw * 0.6 : cup ? 7.5 : 25 + bw * 0.95), ey = up ? -84 : cup ? -47 : -37;
    const sp = up ? [[s * (17 + bw * 0.5), -67], [s * (26 + bw * 0.6), -60], [s * (38 + bw * 0.6), -62], [ex, ey]]
      : cup ? [[sx - s * 3, -70], [s * (23 + bw), -57], [s * (19 + bw * 0.7), -48], [ex, ey]]
        : [[sx - s * 5, -72], [s * (20 + bw * 0.6), -62], [s * (24.5 + bw * 0.85), -49], [ex, ey]];
    const fade = up ? [s * (18 + bw * 0.5), -66, s * (40 + bw * 0.6), -62] : [sx, -70, ex, ey + (cup ? 6 : 0)];
    const cl = up ? S(`M${ex - 2.4} ${ey - 5} v3 M${ex + 2} ${ey - 5} v3`, LINE, 0.9, 0.5) : S(`M${ex - 2.3} ${ey + 5} v-3 M${ex + 2.1} ${ey + 5} v-3`, LINE, 0.9, 0.5);
    const st = T && !pull ? [1, 2].map((i) => { const [x, y] = sp[i]; return up ? stripe(x - 2, y + 8, x + 2, y - 5, 4, K.mark) : stripe(x + s * 8, y - 1, x - s * 5, y + 3, 4, K.mark, 0); }).join('') : '';
    const res = [{ d: sm(taper(sp, (t) => 11.5 + 0.8 * t), { fur: fur * 0.35 }), c: limb, fade, inner: st + (sock ? soft(ex, ey, 11, 11, K.pale, 1, 0.8) : '') + cl }];
    if (pull) { const e = sp[2], m = [e[0] + (ex - e[0]) * 0.35, e[1] + (ey - e[1]) * 0.35]; res.push({ d: sm(taper([sp[0], sp[1], e, m], (t) => 13.5 + t)), c: pull, fade }); }
    return res;
  };
  parts.push(...arm(-1, false));
  if (!wave) parts.push(...arm(1, false));

  const hp = headParts(X);
  let mug = '', sc = '';
  if (cup) {
    const m = tint('#B8554A');
    mug = S('M6 -55 q7 1 -0.5 7', LINE, 3) + S('M6 -55 q7 1 -0.5 7', m, 1.6) + body([{ d: 'M-6.4 -58 H6.4 L5 -44.5 Q0 -42.4 -5 -44.5 Z', c: m }], { light: [-8, 9] }) + P('M-5.6 -57.6 Q0 -59.6 5.6 -57.6 Q0 -55.6 -5.6 -57.6Z', '#3A2318') + S('M-2 -61 q-2 -3 0 -6 M2.5 -61 q2 -3 0 -7', PAPER, 0.9, 0.5);
  }
  if (wear.scarf) {
    const a = tint(wear.scarf), b = tint(wear.scarf2);
    sc = body([{ d: sm([[6, -74], [17, -72], [18, -46], [12, -44], [8, -46]]), c: a, inner: S('M4 -51 h18 M4 -55.5 h18', b, 2) },
      { d: sm(mir([[0, -80], [18 + W * 2, -80], [22 + W * 2, -74], [15 + W, -67], [0, -64.5]])), c: a, inner: S('M-14 -82 l-3 18 M-5 -82 l-1 20 M6 -82 l1 20 M14 -82 l3 18', b, 2, 0.8) + soft(0, -78, 26, 8, '#1A1020', 0.4, 0.4) }]);
  }
  const layers = [
    { id: 'tail', back: outline(tailParts), front: fill(tailParts) },
    { id: 'body', back: outline(parts), front: fill(parts) + sc + mug },
    // Avec une écharpe ou une tasse, la tête garde son contour devant ; sinon le menton se fond dans le cou.
    { id: 'head', back: mug || sc ? '' : outline(hp.parts), front: (mug || sc ? outline(hp.parts) : '') + fill(hp.parts) + hp.face },
  ];
  if (wave) { const a = arm(1, true); layers.push({ id: 'arm', back: outline(a), front: fill(a, { under: parts }) }); }
  return layers;
}

function headParts(X) {
  const { K, pattern, eyes, eye, ears, hair, W, care, mood, wear, fur, tint, spots } = X, ck = W * 2.3, T = pattern === 'tigre', parts = [];
  const flat = mood === 'low', big = ears === 'grandes' ? 1 : 0, lynx = ears === 'lynx';
  const ear = (s) => {
    const c = pattern === 'calico' || pattern === 'ecaille' ? (s < 0 ? K.mark : K.mark2) : pattern === 'siamois' ? K.mark : K.base;
    if (ears === 'pliees') return { d: sm([[s * 32, -112], [s * 34, -124], [s * 27, -134], [s * 15, -134], [s * 7, -122], [s * 18, -110]]), c };
    const t = ears === 'rondes' ? [[s * 35, -104], [s * 37.5, -126], [s * 31, -139], [s * 20, -138], [s * 7, -122]] : [[s * 35, -104], [s * (36 + big * 4), -128 - big * 2], [s * (34 + big * 5), -145 - big * 8], [s * (30 + big * 5), -147 - big * 8], [s * 19, -136 - big * 3], [s * 5, -122]];
    return { d: sm([...t, [s * 18, -104]], { fur: fur * 0.25 }), c, inner: soft(s * 26, ears === 'rondes' ? -124 : -126, 8, 14, tint('#E3A196'), 0.95, 0.45) + (hair || lynx ? S(`M${s * 18} -118 l${s * 6} -10 M${s * 23} -117 l${s * 5} -11`, K.pale, 2, 0.9) : '') };
  };
  if (lynx) for (const s of [-1, 1]) parts.push({ d: sm([[s * 28.5, -141], [s * 31.5, -150], [s * 35.5, -155], [s * 35, -148], [s * 34, -140]]), c: K.mark });
  parts.push(ear(-1), ear(1));
  let q = '';
  if (pattern === 'calico') q += soft(-27, -119, 25, 22, K.mark, 1, 0.86) + soft(29, -117, 23, 24, K.mark2, 1, 0.86);
  if (pattern === 'ecaille') q += soft(-22, -118, 21, 18, K.mark, 0.95, 0.75) + soft(24, -108, 18, 20, K.mark2, 0.95, 0.75) + soft(-20, -84, 13, 9, K.mark2, 0.8, 0.6) + soft(3, -124, 9, 9, K.mark2, 0.8, 0.6);
  if (spots.includes('oeil')) q += soft(15.5, -101, 16, 17, K.mark, 1, 0.8);
  if (spots.includes('flamme')) q += P(sm([[0, -136], [4.5, -120], [6, -102], [9, -88], [-9, -88], [-6, -102], [-4.5, -120]]), K.pale);
  if (pattern === 'siamois') q += soft(0, -90, 32, 30, K.mark, 0.95, 0.3);
  if (pattern === 'bicolore') q += P(sm([[0, -126], [4, -110], [13, -98], [36 + ck, -87], [32, -64], [-32, -64], [-36 - ck, -87], [-13, -98], [-4, -110]]), K.pale);
  if (T) {
    q += stripe(0, -134, 0, -115, 4.6, K.mark, 0) + stripe(-9.5, -134, -7, -117, 4.2, K.mark, 1) + stripe(9.5, -134, 7, -117, 4.2, K.mark, -1);
    for (const s of [-1, 1]) q += stripe(s * (44 + ck), -97, s * 28, -93, 4.4, K.mark, 1) + stripe(s * (43 + ck), -87, s * 29, -86, 4, K.mark, 0);
  }
  if (pattern === 'tachete') for (const [x, y, r] of [[-9, -122, 3.2], [1, -125, 2.8], [10, -121, 3.2], [-33, -93, 3], [33, -92, 3.2], [-22, -115, 2.4], [23, -116, 2.6]]) q += P(blob(x, y, r, r * 0.8, { lumps: 4, seed: x + 50 }), K.mark, 0.75);
  if (care < 0.5) q += bald(24, -113, 5.5);
  if (spots.includes('joue')) q += P(blob(-25, -90, 5, 4.2, { lumps: 4, seed: 7 }), K.mark, 0.85);
  // museau et joues fondus dans la tête
  if (pattern !== 'siamois') q += soft(0, -83, 21, 13, pattern === 'uni' ? mix(K.base, '#FFF4DC', 0.34) : K.pale, 1, 0.45);
  if (care > 0.5) for (const s of [-1, 1]) q += soft(s * 25, -87, 8, 5.4, '#E8705F', 0.42, 0.15);
  parts.push({ d: sm(mir([[0, -134.5], [17 + ck * 0.3, -131.5], [31 + ck * 0.6, -120], [38 + ck * 0.95, -103], [36.5 + ck * 1.15, -87], [23 + ck, -75 + W * 0.4], [0, -71 + W * 0.7]]), { fur: fur * 0.75 }), c: K.base, inner: q });

  const out = [];
  if (spots.includes('nez')) out.push(P(blob(6.5, -87, 2.2, 1.9, { lumps: 3, seed: 4 }), K.mark, 0.9));
  if (mood === 'happy') out.push(P('M-3.6 -82.8 Q0 -75 3.6 -82.8 Z', '#8C3B3B') + P('M-1.8 -80.2 Q0 -77 1.8 -80.2 Z', '#E39A93'));
  out.push(S(flat ? 'M0 -86 V-83.6 M-5.6 -80.6 Q-2.8 -84 0 -83.6 Q2.8 -84 5.6 -80.6' : 'M0 -86 V-83 M-7.6 -84.4 Q-4.6 -80.4 0 -83 Q4.6 -80.4 7.6 -84.4', pattern === 'siamois' ? '#150C0C' : LINE, 1.3, 0.9));
  out.push(P('M-3.8 -90.4 Q0 -92.2 3.8 -90.4 Q3 -86.8 0 -85.8 Q-3 -86.8 -3.8 -90.4 Z', tint(K.nose)) + soft(-1.2, -90, 1.6, 0.9, '#FFFFFF', 0.5, 0.2));
  for (const s of [-1, 1]) { const dr = flat ? 5 : 0; out.push(S(`M${s * 20} -87 Q${s * 33} -91 ${s * (47 + ck)} ${-90 + dr} M${s * 20} -84 Q${s * 33} -84.5 ${s * (48 + ck)} ${-82 + dr} M${s * 19} -81.5 Q${s * 31} -79 ${s * (44 + ck)} ${-74.5 + dr}`, PAPER, 0.8, 0.7)); }
  const E = (s, c) => {
    const x = s * 15.5, y = -100;
    if (mood === 'closed') return S(`M${x - 6.5} ${y} Q${x} ${y + 5.4} ${x + 6.5} ${y}`, LINE, 1.9, 0.95);
    const D = eye === 'amande' ? sm([[x - s * 8, y + 1.2], [x - s * 4.6, y - 5.4], [x + s * 1.4, y - 7.2], [x + s * 8.8, y - 1.8], [x + s * 4.6, y + 5], [x - s * 3, y + 6]]) : `M${x - 7.4} ${y} a7.4 8.6 0 1 0 14.8 0 a7.4 8.6 0 1 0 -14.8 0Z`;
    const i = nid(), pr = eye === 'amande' ? [3.9, 5.8] : [4.7, 6.4], C = (a, b, rx, ry, f, op = 1) => `<ellipse cx="${a}" cy="${b}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${op}"/>`;
    return `<clipPath id="${i}"><path d="${D}"/></clipPath>` + P(D, c) + `<g clip-path="url(#${i})">` + soft(x, y + 6, 8, 6, mix(c, '#FFF4C8', 0.6), 0.9, 0.2) + C(x - s * 0.6, y, pr[0], pr[1], '#170E10') + C(x - 2.6, y - 3.3, 2.1, 2.5, '#FFFDF5') + C(x + 2.2, y + 3, 1.1, 1.2, '#FFFDF5', 0.85) + soft(x, y - 10, 11, 6, '#170E10', 0.6, 0.2)
      + (eye === 'endormis' && !flat ? P(`M${x - 11} ${y - 12} H${x + 11} V${y - 1.6} Q${x} ${y - 8.4} ${x - 11} ${y - 1.6} Z`, mix(K.base, SH, 0.1)) + S(`M${x - 8} ${y - 3.3} Q${x} ${y - 7} ${x + 8} ${y - 3.3}`, LINE, 1.3, 0.85) : '') + (flat ? P(`M${x - 11} ${y - 12} H${x + 11} V${y - 2} Q${x} ${y - 3.5} ${x - 11} ${y - 1} Z`, mix(K.base, SH, 0.16)) + S(`M${x - 8} ${y - 1.6} Q${x} ${y - 3.4} ${x + 8} ${y - 1.8}`, LINE, 1.4, 0.9) : '') + '</g>' + S(D, LINE, 1.4, 0.95) + (care < 0.5 ? S(`M${x - 5} ${y + 11} q5 2.4 10 0`, LINE, 0.9, 0.3) : '');
  };
  out.push(E(-1, eyes[0]), E(1, eyes[1]));
  if (care < 0.5) out.push(soft(-23, -80, 3, 2.8, '#C2564C', 1, 0.6) + soft(-23.5, -80.8, 1.1, 1, '#F3E2C6', 1, 0.6) + S('M14 -75 q4 -3 8 0 t8 0 M16 -69 q4 -3 8 0 t8 0', '#A8B45C', 1.7, 0.8));
  if (wear.glasses) { const g = tint(wear.glasses); out.push([-1, 1].map((s) => `<circle cx="${s * 15.5}" cy="-99.5" r="11.4" fill="#FFF" fill-opacity=".1" stroke="${LINE}" stroke-width="2.8"/><circle cx="${s * 15.5}" cy="-99.5" r="11.4" fill="none" stroke="${g}" stroke-width="1.6"/>`).join('') + S('M-4.4 -101 Q0 -103.6 4.4 -101 M-26.6 -101.5 L-37 -104 M26.6 -101.5 L37 -104', g, 1.8)); }
  const hat = (pp) => out.push(body(pp, { light: [-34, 40] }));
  if (wear.hat === 'bonnet') {
    const c = tint('#A8433A'), e = tint('#EADBC0');
    let rib = ''; for (let x = -26; x <= 26; x += 5) rib += `M${x} -122 Q${x * 0.9} -142 ${x * 0.5} -154 `;
    hat([{ d: blob(0, -157, 6.8, 6.4, { lumps: 9, depth: 0.1 }), c: e }, { d: sm(mir([[0, -153.5], [14, -150], [25, -138], [29, -122], [0, -122]])), c, inner: S(rib, '#000', 1, 0.16) }, { d: sm(mir([[0, -132], [20, -129.5], [31, -123], [30, -115.5], [18, -119.5], [0, -122.5]])), c: e }]);
  }
  if (wear.hat === 'paille') {
    const c = tint('#DDB970');
    hat([{ d: sm(mir([[0, -132], [26, -129], [43, -119.5], [22, -118], [0, -120.5]])), c, inner: S('M-42 -122 Q0 -131 42 -122', '#8A6A30', 0.8, 0.4) }, { d: sm(mir([[0, -151], [13, -149], [20, -139], [21.5, -127], [0, -128.5]])), c, inner: P('M-30 -136 Q0 -139 30 -136 V-126 Q0 -129 -30 -126Z', tint('#8E3434')) }]);
  }
  if (wear.hat === 'beret') {
    const c = tint('#3B5079');
    out.push(S('M-2 -143 q1 -5 4 -6', LINE, 4.4), S('M-2 -143 q1 -5 4 -6', c, 2.4));
    hat([{ d: sm([[-28, -121], [-34, -133], [-17, -145], [9, -145], [30, -136], [29, -123], [12, -126], [-8, -126]]), c }]);
  }
  return { parts, face: out.join('') };
}

function walk(X) {
  const { K, pattern, eyes, W, fur, limb, sock, tint } = X, bw = W * 4.6, T = pattern === 'tigre', p = [];
  const far = mix(limb, SH, 0.26);
  const leg = (x0, x1, up, c, f) => ({ d: sm([[x0 - 8, -26], [x0 + 8, -26], [x1 + 6, -10 - up], [x1 + 13, -4 - up], [x1 + 11, 1 - up], [x1 - 5, 1 - up], [x1 - 7, -8 - up]]), c, fade: f ? [x0, -24, x1, -4] : null, inner: (sock ? soft(x1 + 4, -3, 16, 9, K.pale, 1, 0.7) : '') + S(`M${x1 + 6.5} ${1 - up} v-3 M${x1 + 10} ${-up} v-2.6`, LINE, 0.9, 0.5) });
  p.push({ d: sm(taper([[-10, -18], [-27, -14], [-41, -23], [-47, -41], [-42, -55], [-47, -66]], (t) => 9 + 2.5 * Math.sin(Math.PI * t)), { fur }), c: limb, inner: T ? S('M-24 -24 q-4 8 -3 17 M-34 -30 q-5 5 -11 9 M-56 -38 q9 4 18 -2 M-52 -53 q9 4 18 0', K.mark, 3.6, 0.7) : '' });
  p.push(leg(-4, -16, 3, far), { d: sm(taper([[8, -62], [19, -53], [28, -46]], () => 10.5)), c: far });
  p.push({ d: sm([[4, -84], [14, -74], [20 + bw, -50], [21.5 + bw * 1.4, -28], [13 + bw, -11], [-6, -10], [-18 - bw * 0.5, -20], [-18 - bw * 0.3, -40], [-12, -62], [-6, -80]], { fur: fur * 0.7 }), c: K.base, inner: (pattern !== 'uni' ? soft(24 + bw, -40, 16, 34, K.pale, 1, 0.75) : '') + (T ? [[-58, 15], [-46, 17], [-34, 17], [-23, 15]].map(([y, l]) => stripe(-22, y, -18 + l, y + 5, 5, K.mark, -1)).join('') : '') + soft(4, -72, 26, 14, SH, 0.42, 0.35) });
  p.push(leg(4, 12, 0, limb, true), { d: sm(taper([[0, -70], [-5, -57], [0, -46], [7, -39]], (t) => 11.5 + t)), c: limb, fade: [0, -70, 4, -40], inner: T ? stripe(-14, -56, 0, -53, 4, K.mark, 0) + stripe(-10, -45, 4, -45, 4, K.mark, 0) : '' });
  const ear = (d, x) => ({ d: sm(d), c: limb, inner: soft(x, -127, 6, 13, tint('#E3A196'), 0.95, 0.4) });
  p.push(ear([[-20, -108], [-22, -134], [-19, -146], [-15, -147], [-4, -136], [6, -122], [-4, -106]], -13), ear([[16, -122], [27, -139], [32, -146], [35, -144], [37, -128], [34, -108]], 31));
  p.push({ d: sm([[8, -131], [26, -127], [37, -114], [41, -99], [43.5, -88], [36, -76.5], [16, -71.5], [-8, -73.5], [-23, -84], [-26, -102], [-17, -121], [-5, -129]], { fur: fur * 0.7 }), c: K.base, inner: (T ? stripe(13, -134, 16, -116, 4.4, K.mark, 0) + stripe(4, -134, 9, -117, 4.2, K.mark, 1) + stripe(22, -133, 22, -118, 4, K.mark, 0) + stripe(-30, -99, -11, -94, 4.4, K.mark, -1) + stripe(-29, -88, -11, -86, 4, K.mark, 0) : '') + soft(34, -83, 16, 11, pattern === 'uni' ? mix(K.base, '#FFF4DC', 0.34) : K.pale, 1, 0.5) + soft(8, -86, 8, 5.4, '#E8705F', 0.42, 0.15) });
  let r = body(p) + P('M34.6 -92 Q38.6 -93.8 42 -91.6 Q41 -88 38.4 -87.2 Q35.4 -88.6 34.6 -92 Z', tint(K.nose)) + S('M38.4 -87.2 v2.6 M29 -84.8 Q33.6 -80.6 38.4 -84.6 Q40.4 -82.6 42 -84', LINE, 1.3, 0.9);
  for (const [x, rx] of [[13.5, 6.8], [35, 4.7]]) r += `<ellipse cx="${x}" cy="-100" rx="${rx}" ry="8.6" fill="${eyes[0]}"/><ellipse cx="${x + 1.2}" cy="-100" rx="${rx * 0.64}" ry="6.4" fill="#170E10"/><ellipse cx="${x - 1}" cy="-103.3" rx="1.9" ry="2.4" fill="#FFFDF5"/><ellipse cx="${x}" cy="-100" rx="${rx}" ry="8.6" fill="none" stroke="${LINE}" stroke-width="1.4"/>`;
  return r + S('M24 -84 Q10 -86 -4 -83 M24 -81 Q12 -79 -1 -73 M43 -86 L56 -90 M43 -83 L57 -81', PAPER, 0.8, 0.65);
}

function sleep(X) {
  const { K, pattern, W } = X, T = pattern === 'tigre';
  const b = body([
    { d: sm([[-40, -8], [-37, -26], [-18, -38 - W * 3], [12, -40 - W * 3], [36, -28], [44, -10], [35, 0], [-30, 0]]), c: K.base, inner: T ? [[-4, -44], [9, -44], [22, -41], [34, -35]].map(([x, y]) => stripe(x, y, x + 3, y + 20, 5.4, K.mark, -2)).join('') : soft(0, -4, 40, 12, K.pale, 0.7) },
    { d: sm(taper([[42, -14], [33, -4], [12, -2.5], [-8, -4]], () => 10)), c: K.base, fade: [44, -20, 24, -2], inner: T ? stripe(32, -14, 28, 2, 4, K.mark, 0) + stripe(20, -12, 18, 4, 4, K.mark, 0) + stripe(8, -12, 6, 4, 4, K.mark, 0) : '' },
  ], { light: [-40, 50] });
  const h = headParts({ ...X, mood: 'closed', wear: {}, fur: 0 });
  return b + `<g transform="translate(-24 -19) rotate(-9) scale(.62) translate(0 98)">${body(h.parts)}${h.face}</g>`;
}

const wrap = (x, box) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${x}</svg>`;
const shadowOf = (state) => soft(0, 0, 34 + (state.weight || 0) * 5, 5, '#000000', 0.4, 0.5);
// Le chat entier dans un seul dessin. Tous les contours d'abord, puis les remplissages.
export function catInner(look, state) {
  const l = catLayers(look, state);
  return l.map((x) => x.back).join('') + l.map((x) => x.front).join('');
}
export const catSvg = (look, state = {}, { box = BOX, shadow = true } = {}) => wrap((shadow ? shadowOf(state) : '') + catInner(look, state), box);
