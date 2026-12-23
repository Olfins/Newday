// Les trois paysages dessinés ici (la Chine, la grande ville, le chalet sous la neige), plan par plan, du ciel au premier
// plan ; views.js les assemble en une image, ou les laisse séparés pour la fenêtre de la pièce (depth.js). Au loin, l'air
// voile les couleurs ; le pied de chaque plan se perd dans la brume, et le suivant s'en détache. Module pur : du texte SVG.
// Repère : la vue fait 86 × 133 ; chaque plan déborde de chaque côté, de ce que la fenêtre peut découvrir en glissant.
import { blob } from '../bonsai/lofi.js';
import { lin, mix, P, S, sm, soft } from './draw.js';

const f1 = (n) => String(Math.round(n * 10) / 10), LN = '#2A2230', LOW = 137;
const SUNSET = { chine: [22, 60], ville: [36, 62], neige: [57, 66] }; // où le soleil se couche : entre deux sommets, entre deux tours
export const SKY = { day: ['#7FB6DA', '#CFE6EE'], dusk: ['#5D5C8C', '#F2A66B'], night: ['#0E1A33', '#2A3B63'] };
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const poly = (...p) => 'M' + p.map(([x, y]) => f1(x) + ' ' + f1(y)).join(' L') + 'Z';
// Une colline : sa ligne de crête (des points), fermée en bas.
const hill = (pts, low = LOW) => sm([[pts[0][0] - 1, low], ...pts, [pts.at(-1)[0] + 1, low]]);

// Les étoiles, d'un bord à l'autre du ciel : toujours les mêmes, répétées dans ce qui dépasse de la vue.
export function starsOf(n, deep, x0, x1, r = [0.3, 0.55]) {
  let o = ''; for (let i = 0; i < n; i++) for (const s of [-86, 0, 86]) { const x = ((i * 37.3) % 86) + s; if (x > x0 && x < x1) o += `<circle cx="${f1(x)}" cy="${f1((i * 23.7) % deep)}" r="${i % 5 ? r[0] : r[1]}" fill="#F3EBD2" opacity="${f1(0.5 + (i % 3) * 0.2)}"/>`; }
  return o;
}

// Un paysage à une heure : [[far (depth.js), [x, y, largeur, hauteur], [le dessin…]]…].
export function sheetsOf(id, phase) {
  const night = phase === 'night', dusk = phase === 'dusk', [s0, s1] = SKY[phase] || SKY.day;
  const hour = (c) => (night ? mix(c, '#16223F', 0.58) : dusk ? mix(mix(c, '#E27B4E', 0.16), '#3B2A4A', 0.12) : c), T = (c, air = 0) => mix(hour(c), s1, air);
  const lit = (c, air) => (night || dusk ? '#FFD98A' : T(c, air)), glow = (x, y, r, k = 1) => (night || dusk ? soft(x, y, r, r, '#FFC261', (night ? 0.5 : 0.34) * k, 0.05) : '');
  // une forme peinte : c en haut (y0), voilée d'air vers le bas (y1), et son trait d'encre
  const fill = (d, c, [y0, a0], [y1, a1], line = 0.5) => { const [g, u] = lin(0, y0, 0, y1, [[0, T(c, a0), 1], [1, T(c, a1), 1]]); return g + (line ? S(d, T(LN, a0), line, 0.55) : '') + P(d, u); };
  const dark = (d, k = 0.16) => P(d, night ? '#0A1226' : dusk ? '#3A2440' : '#33455A', k), pale = (d, k = 0.35) => P(d, night ? '#8FA6D8' : dusk ? '#FFD3A0' : '#FFFFFF', night ? k * 0.4 : k);

  // ---- le ciel ----
  const [g, u] = lin(0, 0, 0, 133, [[0, s0, 1], [0.75, s1, 1]]), sky = [g, P(rect(-24, -6, 134, 144), u)];
  if (night) sky.push(starsOf(28, 70, -23, 109, [0.35, 0.6]), soft(66, 18, 12, 12, '#F7E9B8', 0.25, 0.1), P('M66.6 11.9 a6 6 0 1 0 5.2 8.6 a5.2 5.2 0 0 1 -5.2 -8.6Z', '#F4E8C4'));
  else {
    const [x, y] = dusk ? SUNSET[id] : [68, 18]; sky.push(soft(x, y, dusk ? 24 : 16, dusk ? 24 : 16, dusk ? '#FFC27A' : '#FFF4C8', 0.5, 0.12), `<circle cx="${x}" cy="${y}" r="${dusk ? 7 : 5.5}" fill="${dusk ? '#FFB46A' : '#FFF3C4'}"/>`);
    for (const [cx, cy, w] of [[18, 22, 14], [52, 36, 11], [-14, 40, 10], [100, 27, 13]]) { const d = sm([[cx - w, cy], [cx - w * 0.62, cy - 3.4], [cx - w * 0.2, cy - 5], [cx + w * 0.1, cy - 7], [cx + w * 0.45, cy - 5.4], [cx + w * 0.7, cy - 3], [cx + w, cy], [cx, cy + 1.2]]); sky.push(P(d, dusk ? '#F6C7A6' : '#FFFFFF', 0.85), P(rect(cx - w * 0.8, cy - 1, w * 1.6, 1.4), dusk ? '#C98F8E' : '#BBD6E4', 0.4)); }
  }
  const out = [[0.16, [-24, -6, 134, 144], sky]];

  if (id === 'chine') {
    // des pitons, de plus en plus proches ; la pagode sur sa colline ; le lac ; la rive et ses bambous
    const peak = ([x, w, h], b) => sm([[x - w * 0.52, b], [x - w * 0.46, b - h * 0.45], [x - w * 0.34, b - h * 0.8], [x - w * 0.08, b - h], [x + w * 0.2, b - h * 0.93], [x + w * 0.38, b - h * 0.62], [x + w * 0.52, b]]);
    const cut = ([x, w, h], b) => sm([[x + w * 0.02, b - h * 0.98], [x + w * 0.2, b - h * 0.93], [x + w * 0.38, b - h * 0.62], [x + w * 0.52, b], [x + w * 0.2, b], [x + w * 0.12, b - h * 0.5]]);
    const row = (L, b, c, a0, a1, k) => L.map((p) => fill(peak(p, b), c, [b - p[2], a0], [b - 4, a1], 0.45) + dark(cut(p, b - 1), k)).join('') + P(rect(-20, b - 6, 126, LOW - b + 6), T(c, a1));
    out.push([0.137, [-20, 32, 126, 74], [row([[-15, 17, 26], [97, 18, 34], [1, 15, 40], [82, 17, 26], [17, 18, 30], [43, 21, 36], [31, 14, 48], [111, 15, 24]], 90, '#7F9F9A', 0.4, 0.86, 0.06), soft(43, 92, 70, 12, T('#F4F1EA', 0.3), 0.7, 0.2)]]);
    const near = [[-11, 28, 44], [96, 32, 54], [9, 25, 60]], tufts = near.map(([x, w, h]) => [[-0.16, -0.94, 0.2], [0.14, -0.97, 0.15], [-0.36, -0.7, 0.13], [0.33, -0.66, 0.12]].map(([i, j, r]) => blob(x + w * i, 104 + h * j, w * r, w * r * 0.62, { seed: x + i })).join(' ')).join(' ');
    out.push([0.105, [-16, 38, 118, 76], [row(near, 104, '#668C80', 0.1, 0.66, 0.12), P(tufts, T('#3F6B55', 0.16)), soft(40, 106, 66, 11, T('#F4F1EA', 0.2), 0.75, 0.25)]]);
    const roof = (y, w) => `M${f1(62 - w)} ${y} Q${f1(62 - w * 0.6)} ${y - 0.6} 62 ${f1(y - 4.6)} Q${f1(62 + w * 0.6)} ${y - 0.6} ${f1(62 + w)} ${y} Q62 ${f1(y + 1)} ${f1(62 - w)} ${y}Z`, tier = [[96, 6, 5], [88.6, 5, 4.6], [81.6, 4, 4.2]];
    out.push([0.068, [-11, 60, 108, 70], [
      fill(hill([[-10, 124], [20, 121], [36, 112], [48, 100], [62, 95.6], [78, 98], [96, 93]]), '#5C8A6E', [94, 0], [124, 0.42]), P([[44, 101, 6], [50, 97.6, 5], [76, 95, 6.4], [84, 94, 7.6], [93, 91, 8]].map(([x, y, r]) => blob(x, y, r, r * 0.62, { seed: x, flatBottom: 0.5 })).join(' '), T('#3E6B4C')), pale([[43, 99, 3.4], [75, 93, 3.6], [83, 91.6, 4.2]].map(([x, y, r]) => blob(x, y, r, r * 0.4, { seed: x + 1 })).join(' '), 0.16),
      glow(62, 88, 15), ...tier.map(([y, w, h]) => fill(rect(62 - w, y - h, w * 2, h), '#B24A3E', [y - h, 0], [y, 0.05]) + dark(rect(62 + w * 0.35, y - h, w * 0.65, h)) + P(rect(60.8, y - h + 1.2, 2.4, h - 1.6), lit('#6B2F2A'))), ...tier.map(([y, w, h]) => fill(roof(y - h + 0.6, w + 3.6), '#4A3A3E', [y - h - 4, 0], [y - h, 0.1], 0.4)), S('M62 73.4 V68', T('#4A3A3E'), 0.8),
    ]]);
    out.push([0.036, [-7, 112, 100, 26], [fill(hill([[-7, 116], [20, 115.4], [60, 116], [93, 115.6]]), '#83AFB8', [114, 0.3], [136, 0]), dark(sm([[36, 116.4], [62, 116], [96, 116], [96, 119], [70, 123], [50, 119]]), 0.12), S('M4 121 h12 M24 119.6 h9 M70 126.4 h14 M38 124 h10 M10 128 h9 M56 130.6 h12', night ? '#9DB6E0' : '#FFFFFF', 0.5, night ? 0.3 : 0.6)]]);
    const cane = (x, b, w) => S(`M${x} 138 Q${x + b} 60 ${x + b * 2.2} -4`, T('#4E7A45'), w) + S(`M${x - w * 0.2} 138 Q${x + b - w * 0.2} 60 ${x + b * 2.2 - w * 0.2} -4`, T('#9CC07A'), w * 0.3, 0.7) + [22, 44, 66, 88, 110].map((y) => { const t = (138 - y) / 142, X = x + 2 * t * (1 - t) * b + t * t * b * 2.2; return S(`M${f1(X - w * 0.55)} ${y} h${f1(w * 1.1)}`, T('#2F4F30'), 0.5); }).join('');
    const leaf = (x, y, a, l) => { const c = Math.cos(a), s = Math.sin(a); return `M${f1(x)} ${f1(y)} Q${f1(x + c * l * 0.5 - s * l * 0.16)} ${f1(y + s * l * 0.5 + c * l * 0.16)} ${f1(x + c * l)} ${f1(y + s * l)} Q${f1(x + c * l * 0.5 + s * l * 0.1)} ${f1(y + s * l * 0.5 - c * l * 0.1)} ${f1(x)} ${f1(y)}Z`; }, fan = (L) => L.map(([x, y, l, f]) => [0.15, 0.6, 1.1, 1.65].map((a) => leaf(x, y, f ? Math.PI - a : a, l)).join('')).join('');
    out.push([0.012, [-4, -4, 94, 142], [cane(7, -3, 1.9), cane(2.6, -1.6, 2.4), P(fan([[2, 8, 12], [1, 30, 11], [3, 52, 12], [5, 74, 9], [88, -2, 14, 1], [90, 10, 12, 1]]), T('#3D6B3C')), P(fan([[0, 18, 10], [2, 42, 9], [90, 2, 10, 1]]), T('#7FA85E')),
      fill(blob(8, 134, 20, 12, { seed: 4 }), '#6F7F78', [122, 0], [136, 0]), fill(blob(80, 135, 15, 8, { seed: 9 }), '#64766F', [127, 0], [138, 0]), fill(hill([[-4, 129], [14, 131.4], [34, 131.6], [60, 131.2], [78, 129.6], [90, 128]], 139), '#557D52', [128, 0], [138, 0]),
      P([...Array(26)].map((_, i) => leaf(-2 + i * 3.6 + (i % 3), 134, -Math.PI / 2 + ((i % 5) - 2) * 0.16, 7 + (i % 4) * 2.4)).join(''), T('#46703F')), P([...Array(12)].map((_, i) => leaf(1 + i * 7.6, 135, -Math.PI / 2 + ((i % 3) - 1) * 0.25, 7 + (i % 3) * 2)).join(''), T('#86AE62'))]]);
  }

  if (id === 'ville') {
    // la ville au loin, deux rangs de tours, les toits du quartier, la terrasse et ses plantes
    const panes = (x, y, w, h, dx, dy, a, b, skip = 4) => { let d = ''; for (let r = 0; y + r * dy + b < y + h; r++) for (let i = 0; i * dx + a < w; i++) if ((r * 3 + i * 5 + Math.round(x)) % skip) d += rect(x + i * dx, y + r * dy, a, b); return d; };
    const tower = ([x, w, h, c, top = 0], air, low, on) => { const y = 133 - h; return (top ? P(rect(x + w / 2 - 0.9, y - top, 1.8, top) + rect(x + w / 2 - 2.6, y - 3, 5.2, 3), T(c, air)) : '') + fill(rect(x, y, w, h), c, [y, air], [low, air + 0.34]) + dark(rect(x + w * 0.74, y, w * 0.26, h), 0.2) + pale(rect(x, y, w * 0.74, 0.9), 0.4) + P(panes(x + 1.3, y + 3, w * 0.74 - 1.6, h, 3, 4.8, 1.8, 2.7), on ? lit('#BBD6E6', air) : T('#D5E6EE', air), night || dusk ? 0.9 : 0.6); };
    const far = [...Array(20)].map((_, i) => [-20 + i * 6.4, 5 + ((i * 7) % 4), 34 + ((i * 29) % 23)]);
    out.push([0.137, [-20, 70, 126, 68], [fill(far.map(([x, w, h]) => rect(x, 133 - h, w, h)).join(''), '#7F98AC', [78, 0.42], [118, 0.8], 0.4), P(far.map(([x, w, h], i) => (i % 2 ? rect(x + 1.2, 133 - h + 3, 1.1, 1.4) + rect(x + 3, 133 - h + 8, 1.1, 1.4) : rect(x + 2, 133 - h + 5, 1.1, 1.4))).join(''), lit('#D5E6EE', 0.4), 0.7), soft(43, 118, 70, 14, T('#EAF2F4', 0.6), 0.6, 0.2)]]);
    out.push([0.105, [-15, 60, 116, 78], [[-14, 13, 56, '#8496AC'], [2, 14, 60, '#6E7F96'], [32, 18, 52, '#7D8EA2'], [66, 18, 64, '#6A7B92'], [88, 13, 50, '#7F90A6']].map((b) => tower(b, 0.2, 128, true))]);
    out.push([0.07, [-11, 34, 108, 104], [glow(58, 47, 6, 0.7), ...[[-10, 10, 44, '#62738A'], [18, 13, 76, '#56677F'], [52, 12.5, 88, '#495A72', 9], [84, 13, 42, '#5C6D84']].map((b) => tower(b, 0.04, 130, true))]]);
    const block = ([x, w, h, c]) => fill(rect(x, 133 - h, w, h + 4), c, [133 - h, 0], [136, 0.06]) + dark(rect(x + w * 0.8, 133 - h, w * 0.2, h + 4), 0.18) + P(rect(x - 0.8, 133 - h - 1.6, w + 1.6, 2), T('#5D5F6A')) + P(panes(x + 2, 133 - h + 4, w * 0.8 - 2, h, 4.6, 6.6, 2.5, 3.7, 5), lit('#A9C2CF'), 0.95);
    out.push([0.04, [-8, 94, 102, 44], [...[[-7, 19, 27, '#9A7263'], [28, 20, 30, '#8C6B5F'], [66, 27, 28, '#97766A'], [12, 16.5, 21, '#A8897A'], [48, 18.5, 20, '#B09382']].map(block), P(rect(34, 96, 1, 6) + rect(40, 96, 1, 6), T('#4A3F3E')), fill('M33 97 h9 v-6 l-4.5 -2.6 l-4.5 2.6Z', '#7C5B48', [88, 0], [97, 0]), P(rect(72, 99, 2.4, 6) + rect(88, 98, 2.4, 7), T('#6B4A40')), glow(20, 120, 10, 0.6), glow(57, 122, 10, 0.6)]]);
    const bush = (L, c, k = 1) => P(L.map(([x, y, r]) => blob(x, y, r, r * 0.82 * k, { seed: x + y, lumps: 9, depth: 0.2 })).join(' '), T(c)), B = [[-1, 121, 11], [9, 126, 9], [19, 131, 7], [87, 123, 10], [78, 128, 8], [69, 132, 6]];
    out.push([0.012, [-4, 104, 94, 34], [bush(B, '#2F5140'), bush(B.map(([x, y, r]) => [x - 1, y - 1.6, r * 0.72]), '#4B7A55'), bush(B.map(([x, y, r]) => [x - 2, y - 3, r * 0.36]), '#7FA868'), P([[2, 115], [9, 121], [-1, 125], [15, 127], [84, 118], [89, 116], [77, 124], [72, 129]].map(([x, y]) => blob(x, y, 1.3, 1.3, { seed: x })).join(' '), T('#E48A7E')),
      fill(rect(-4, 129.6, 94, 9), '#8B7466', [129, 0], [137, 0]), P(rect(-4, 129.2, 94, 1.8), T('#B79F8C'))]]);
  }

  if (id === 'neige') {
    // les sommets, la forêt enneigée, le chalet, les grands sapins, la neige sous la fenêtre
    const snow = '#F4F7FA', blue = (d, k = 0.5) => P(d, T('#A9BEDA'), k), M = [[-26, 78, 47], [-6, 74, 50], [28, 35, 28], [75, 61, 24], [108, 56, 22]]; // x, sommet, demi-largeur (jamais derrière les montants)
    const mount = ([x, y, w]) => { const n = (k, j) => [x + w * k, y + (88 - y) * j]; return fill(poly([x, y], n(0.3, 0.26), n(0.42, 0.44), n(0.72, 0.72), n(1, 1), n(-1, 1), n(-0.66, 0.7), n(-0.44, 0.42), n(-0.2, 0.22)), '#93A9C4', [y, 0.04], [90, 0.5]) + dark(poly([x, y], n(0.3, 0.26), n(0.42, 0.44), n(0.72, 0.72), n(1, 1), n(0.3, 1), n(0.16, 0.6), n(0.04, 0.34)), 0.2) + P(poly([x, y], n(0.3, 0.26), n(0.4, 0.4), n(0.24, 0.34), n(0.17, 0.46), n(0.06, 0.32), n(-0.07, 0.5), n(-0.16, 0.34), n(-0.3, 0.44), n(-0.36, 0.36), n(-0.2, 0.22)), T(snow, 0.06), 0.96) + blue(poly([x, y], n(0.3, 0.26), n(0.4, 0.4), n(0.24, 0.34), n(0.17, 0.46), n(0.06, 0.32)), 0.55); };
    out.push([0.137, [-20, 34, 126, 74], [M.slice(0, 2).concat(M.slice(3)).map(mount), mount(M[2]), P(rect(-20, 87, 126, 30), T('#C9D8E6', 0.4))]]);
    const fir = (x, y, h, air = 0, k = 1) => { let d = '', w = '', b = ''; for (let i = 0; i < 4; i++) { const t = y - h + h * 0.2 * i, e = y - h * 0.68 + h * 0.2 * i, r = h * (0.13 + 0.07 * i), m = (t + e) / 2; d += `M${f1(x)} ${f1(t)} Q${f1(x + r * 0.36)} ${f1(m)} ${f1(x + r)} ${f1(e)} Q${f1(x)} ${f1(e + h * 0.05)} ${f1(x - r)} ${f1(e)} Q${f1(x - r * 0.36)} ${f1(m)} ${f1(x)} ${f1(t)}Z`; w += `M${f1(x)} ${f1(t)} Q${f1(x - r * 0.36)} ${f1(m)} ${f1(x - r)} ${f1(e)} Q${f1(x - r * 0.5)} ${f1(e - h * 0.02)} ${f1(x - r * 0.34)} ${f1(e - h * 0.06)} Q${f1(x + r * 0.1)} ${f1(m)} ${f1(x + r * 0.4)} ${f1(m + h * 0.03)} Q${f1(x + r * 0.2)} ${f1(m - h * 0.04)} ${f1(x)} ${f1(t)}Z`; b += rect(x - h * 0.03, y - h * 0.1, h * 0.06, h * 0.1); } return P(b, T('#6A4A38', air)) + S(d, T(LN, air), 0.5 * k, 0.5) + P(d, T('#3B6655', air)) + P(w, T(snow, air), 0.95); };
    const wood = (n, y, h, air, a = -16, s = 118) => [...Array(n)].map((_, i) => fir(a + ((i + 0.5) * s) / n + ((i * 13) % 5) - 2, y + ((i * 7) % 4) + 1.5 * Math.sin(i), h + ((i * 11) % 5), air, 0.7)).join('');
    out.push([0.105, [-16, 74, 118, 60], [wood(17, 95, 15, 0.38), fill(hill([[-16, 95], [6, 92], [30, 98], [54, 94], [78, 90], [102, 95]]), '#E3EBF2', [90, 0.12], [118, 0.34], 0.4), blue(sm([[24, 99], [54, 95.4], [70, 97], [60, 106], [36, 108]]), 0.24)]]);
    out.push([0.068, [-11, 80, 108, 58], [fir(12, 116, 23), fir(22, 119, 19), fir(84, 114, 24), fir(94, 112, 20), fir(-6, 114, 22), soft(43, 118, 60, 14, T('#FFFFFF'), 0.5, 0.3), fill(hill([[-11, 113], [10, 116], [34, 114], [54, 111.6], [76, 112], [97, 109]]), snow, [110, 0], [136, 0.1], 0.4),
      glow(50, 110, 19), fill(poly([64, 116], [72, 113.4], [72, 104], [64, 106]), '#6B4430', [104, 0], [116, 0]), fill(rect(43.4, 105.6, 20.6, 10.6), '#9A6644', [105, 0], [116, 0]), S('M43.6 108.4 h20.2 M43.6 111 h20.2 M43.6 113.6 h20.2', T('#5E3B28'), 0.35, 0.6), fill(poly([43.8, 106.4], [53.7, 97.4], [63.6, 106.4]), '#86563A', [97, 0], [106, 0]), P(rect(46.4, 108.2, 4.2, 4.6) + rect(56.8, 108.2, 4.2, 4.6) + rect(52.2, 101, 3, 3), lit('#5F5A58')), S('M48.5 108.2 v4.6 M58.9 108.2 v4.6', T('#5E3B28'), 0.5),
      P(rect(64.6, 90.6, 3, 7), T('#7A5240')), P(rect(64, 89.4, 4.2, 1.8), T(snow)), night ? '' : [[67, 85, 2.2], [69, 80.6, 3], [72.4, 76, 3.8]].map(([x, y, r]) => soft(x, y, r, r, T('#FFFFFF', 0.1), 0.6, 0.3)).join(''), fill(poly([53.7, 95], [62, 92], [75.4, 104.4], [66.6, 107.6]), snow, [92, 0.04], [107, 0.1], 0.6), blue(poly([54.6, 97], [62.6, 94], [75.4, 104.4], [66.6, 107.6]), 0.34), fill('M40.6 106.4 L53.7 94.4 L66.8 106.4 L66.8 108.4 L53.7 97.4 L40.6 108.4Z', snow, [94, 0], [108, 0], 0.6),
      blue(sm([[42, 116.6], [56, 117], [73, 114], [84, 117], [66, 122], [48, 121]]), 0.4), blue(sm([[49, 118], [52, 118], [46, 126], [38, 137], [28, 137], [40, 126]]), 0.3)]]);
    out.push([0.036, [-7, 78, 100, 60], [fir(0, 130, 40, 0, 1.2), fir(11, 132, 27), fir(88, 130, 45, 0, 1.2), fir(76, 132, 24), fill(hill([[-7, 126], [14, 128], [40, 130.6], [66, 129], [93, 125]]), snow, [124, 0], [138, 0.16], 0.4), blue(sm([[-6, 129], [12, 130.4], [26, 133], [8, 137], [-6, 137]]), 0.35), blue(sm([[70, 131.4], [92, 128], [92, 137], [74, 137]]), 0.35)]]);
    const twig = (x, y, s) => { let d = '', w = ''; for (let i = 0; i < 9; i++) { const px = x + s * i * 3, py = y + i * 0.9 + i * i * 0.07, l = 7.4 - i * 0.55; d += `M${f1(px)} ${f1(py)} q${f1(s * l * 0.35)} ${f1(-l * 0.2)} ${f1(s * l)} ${f1(-l * 0.35)} q${f1(-s * l * 0.4)} ${f1(l * 0.35)} ${f1(-s * l)} ${f1(l * 0.35 + 0.9)}Z M${f1(px)} ${f1(py)} q${f1(s * l * 0.4)} ${f1(l * 0.3)} ${f1(s * l * 0.8)} ${f1(l * 0.75)} q${f1(-s * l * 0.6)} ${f1(-l * 0.2)} ${f1(-s * l * 0.8)} ${f1(-l * 0.75 + 1)}Z`; w += blob(px + s * 1.4, py - 0.9, 3, 1.3, { seed: i + x }) + ' '; } return P(d, T('#2F5646')) + P(w, T('#FFFFFF')); };
    out.push([0.012, [-4, -4, 94, 142], [twig(-4, 5, 1), twig(-5, 17, 0.72), twig(91, 1, -0.68), fill(hill([[-4, 127.6], [16, 129.4], [40, 131.6], [64, 130.8], [90, 126.6]], 139), '#FFFFFF', [126, 0], [138, 0.12], 0.5), blue(sm([[-4, 131], [20, 132.4], [44, 134], [30, 138], [-4, 138]]), 0.3)]]);
  }
  return out.map(([far, box, o]) => ({ far, box, o: o.flat(2).join('') }));
}
