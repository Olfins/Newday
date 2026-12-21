// La pièce du chat, en perspective : murs de côté, sol fuyant, meubles en volume. Module pur : du texte SVG.
// x : gauche/droite (−6,6 à 6,6), y : hauteur, z : profondeur (0 devant, 8 au mur du fond).
// Chaque objet a UN contour derrière toutes ses formes : aucune couture. Lumière commune, en haut à gauche.
// La baie vitrée est un vrai trou : le paysage (src/bonsai/Window.js) est placé derrière par Room.js.
// Le chat est posé par-dessus par Room.js, pour pouvoir bouger sans redessiner la pièce.
import { blob } from '../bonsai/lofi.js';
import { LINE, lin, mix, P, S, sm, soft } from './draw.js';
import { BEDS, itemOf, SOFAS, SPOTS } from './home.js';

export const W = 560, H = 420;
const EYE = 5.6, D = 8, F = 368, HY = 150, CX = 280, XW = 6.6, SH = '#120D0A';
const k = (z) => F / (z + D);
export const pr = (x, y, z) => [CX + x * k(z), HY + (EYE - y) * k(z)];
const f1 = (n) => String(Math.round(n * 10) / 10);
const path = (ps) => 'M' + ps.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + ' Z';
const quad = (ps) => path(ps.map((p) => pr(...p)));
const ln = (a, b) => { const [p, q] = [pr(...a), pr(...b)]; return `M${f1(p[0])} ${f1(p[1])} L${f1(q[0])} ${f1(q[1])}`; };
let n = 0;
const nid = () => 'rm' + ++n;

// La place au sol des meubles fixes : [x0, x1, z0, z1]. Un test refuse tout chevauchement avec SPOTS et le chat.
export const FEET = { chevet: [-3.15, -2.5, 6.9, 7.8], lit: [-6.5, -3.35, 2.2, 7.8], canape: [2.4, 5.7, 6, 7.7], commode: [5.35, 6.55, 2.1, 4.7], table: [1.75, 3.7, 1.25, 2.7] };

// La vitre, en unités du dessin.
const WX0 = -1.95, WX1 = 1.6, WY = 7.9;
const [gx, gy] = pr(WX0, WY, 8), [gx1, gy1] = pr(WX1, 0.15, 8);
export const GLASS_BOX = { x: gx, y: gy, w: gx1 - gx, h: gy1 - gy };

// La taille du chat à la profondeur z, et là où il se tient selon le moment.
export const catScale = (z) => 0.0262 * k(z);
export const CAT_AT = {
  day: { x: -0.75, y: 0, z: 1.35, pose: 'front' },
  dusk: { x: 3.45, y: 1.45, z: 6.4, pose: 'sit' },
  night: { x: -4.75, y: 1.9, z: 4.1, pose: 'sleep' },
};
// La lumière de la pièce : une couleur et sa force, mélangée à toutes les autres.
export const ambient = (phase) => (phase === 'night' ? ['#0D2030', 0.42] : phase === 'dusk' ? ['#7A4218', 0.18] : ['#FFE7C2', 0.05]);

// Les murs de la boutique, dans la lumière de cette pièce.
const WALL_C = { base: '#5F8A76', lambris: '#5F8A76', vert: '#3E6351', bordeaux: '#7D3F40', raye: '#56806D', ocre: '#B98750', washi: '#CBBB97' };

const paint = (phase) => {
  const amb = ambient(phase), on = phase !== 'day', night = phase === 'night';
  const t = (c) => mix(c, ...amb), dk = (c, a) => mix(c, '#14201A', a), lt = (c, a) => mix(c, '#FFF1DC', a);
  // Un petit objet : [forme, couleur, détails]. Tous les contours d'abord, puis les volumes. w : demi-largeur.
  const toy = (list, w = 14) => list.map(([d]) => S(d, LINE, 2.4)).join('') + list.map(([d, c, more, raw]) => {
    if (raw) return P(d, c) + (more || '');
    const [g, u] = lin(-w, 0, w, 0, [[0, lt(t(c), 0.24), 1], [0.45, t(c), 1], [1, dk(t(c), 0.28), 1]]);
    return g + P(d, u) + (more || '');
  }).join('');
  const glow = (y, r, a) => (on ? soft(0, y, r, r * 0.9, '#FFC46E', night ? a : a * 0.7, 0.05) : '');
  // Une plante en pot, posée en (0, 0).
  const plant = (s, seed, pot = '#CF8A68') => {
    const py = -13 * s;
    const L = [[-58, 0], [56, 0], [-36, 1], [34, 1], [-14, 2], [15, 2], [0, 3]].map(([r, i]) => {
      const q = s * (0.9 + ((seed + i) % 3) * 0.07);
      return [`<g transform="translate(0 ${f1(py)}) rotate(${r + (seed % 5) - 2})">`, `M0 0 C${f1(-7 * q)} ${f1(-9 * q)} ${f1(-5 * q)} ${f1(-22 * q)} 0 ${f1(-28 * q)} C${f1(5 * q)} ${f1(-22 * q)} ${f1(7 * q)} ${f1(-9 * q)} 0 0Z`, t(['#4F7A56', '#5F8C60', '#76A26C', '#8DB67A'][i])];
    });
    const d = `M${-10 * s} ${-15 * s} H${10 * s} L${7.5 * s} -1 Q0 ${1.5 * s} ${-7.5 * s} -1Z`;
    return L.map(([g, e]) => g + S(e, LINE, 2.2) + '</g>').join('') + S(d, LINE, 2.4) + L.map(([g, e, c]) => g + P(e, c) + S(`M0 0 V${f1(-22 * s)}`, dk(c, 0.4), 0.9, 0.5) + '</g>').join('') + P(d, t(pot)) + soft(5 * s, -7 * s, 5 * s, 7 * s, '#14201A', 0.3, 0.1);
  };
  const lamp = (s, a) => {
    const sh = `M${-8 * s} ${-31 * s} H${8 * s} L${13 * s} ${-14 * s} Q0 ${-11 * s} ${-13 * s} ${-14 * s}Z`, ft = `M${-5 * s} 0 Q${-8 * s} ${-9 * s} 0 ${-14 * s} Q${8 * s} ${-9 * s} ${5 * s} 0Z`;
    return (on ? soft(0, -20 * s, 78 * s, 70 * s, '#FFC46E', a, 0.05) : '') + S(ft, LINE, 2) + S(sh, LINE, 2) + P(ft, t('#C48A6A')) + P(sh, on ? '#FFE3A6' : t('#F6E2C4')) + soft(0, -18 * s, 10 * s, 8 * s, '#FFFBE8', on ? 0.9 : 0.3, 0.1);
  };
  const flame = (x, y) => (on ? soft(x, y - 3, 16, 16, '#FFC46E', 0.55, 0.05) : '') + P(`M${x} ${y - 7} Q${x + 3} ${y - 2} ${x} ${y} Q${x - 3} ${y - 2} ${x} ${y - 7}Z`, '#FFD98E');
  const mug = () => toy([['M7 -10 q8 1 -1 7 l-.6 -2 q4 -2.4 1 -3Z', '#EADFC8'], ['M-7.5 -13 H7.5 L6.5 -1 Q0 2 -6.5 -1Z', '#EADFC8', `<ellipse cx="0" cy="-13" rx="7.4" ry="2.2" fill="${lt(t('#EADFC8'), 0.4)}"/><ellipse cx="0" cy="-12.6" rx="5.8" ry="1.5" fill="#4A2A22"/>`]], 9) + (on ? '' : S('M-2.5 -17 q-2.5 -4 0 -8 M3 -17 q2.5 -4 0 -9', '#FFF6E6', 1.2, 0.55));

  // Les objets, posés en (0, 0), hauts d'environ 30.
  const OBJ = {
    sablier: () => toy([['M-8 -4 Q-7 -13 -1.6 -15.5 Q-7 -18 -8 -27 H8 Q7 -18 1.6 -15.5 Q7 -13 8 -4Z', '#DCE9E4', P('M-6.6 -4 Q-5 -9.5 0 -10 Q5 -9.5 6.6 -4Z M-5.6 -23 H5.6 Q4 -18.4 0 -16.4 Q-4 -18.4 -5.6 -23Z', t('#DDB067')) + S('M0 -16 V-9', t('#DDB067'), 1)], ['M-10 -4 H10 V0 H-10Z', '#8F613D'], ['M-10 -31 H10 V-27 H-10Z', '#8F613D']], 11),
    lampe: () => glow(-22, 62, 0.45) + toy([['M-1.3 -24 H1.3 V-3 H-1.3Z', '#C9A66B'], ['M-9 -3 Q0 -6 9 -3 V0 H-9Z', '#C9A66B'], ['M-14 -21 Q-13 -31 0 -31.5 Q13 -31 14 -21 Q0 -18 -14 -21Z', on ? '#4FA27E' : '#2F6B55', on ? P('M-12.6 -21 Q0 -18.4 12.6 -21 Q0 -22.6 -12.6 -21Z', '#FFE9B0') : '']], 14),
    globe: () => toy([['M-7 -2.5 Q0 -5 7 -2.5 V0 H-7Z', '#8F613D'], ['M-1.2 -7 H1.2 V-2 H-1.2Z', '#C9A66B'], [blob(0, -18, 11.5, 11.5, { lumps: 3, depth: 0, seed: 1 }), '#6FA9C9', P(blob(-4, -21, 5, 4, { lumps: 4, depth: 0.25, seed: 3 }) + blob(4.5, -14, 4.4, 4.8, { lumps: 4, depth: 0.25, seed: 8 }), t('#7FA065'))]], 13) + S('M9 -28 Q17 -17 8 -7', t('#C9A66B'), 1.8),
    pendule: () => toy([['M-13 0 Q-13 -29 0 -30 Q13 -29 13 0Z', '#8F613D', `<circle cx="0" cy="-16" r="8.4" fill="${t('#F3E6C8')}" stroke="${t('#C9A66B')}" stroke-width="1.6"/>` + S('M0 -16 V-22 M0 -16 L4 -14', LINE, 1.3)], ['M-15 -2.4 H15 V0 H-15Z', '#5C412D']], 14),
    bougie: () => toy([['M-9 -16 H-2 V-1 H-9Z', '#F1E6CE'], ['M2 -23 H9 V-1 H2Z', '#F1E6CE'], ['M-12 -2 H12 L10 0 H-10Z', '#C9A66B']], 12) + flame(-5.5, -17) + flame(5.5, -24),
    theiere: () => toy([['M9 -14 Q17 -15 17 -23 L20 -23 Q20 -9 10 -7Z', '#4E7A6B'], ['M-9 -17 Q-20 -18 -18 -9 Q-16 -4 -9 -5 L-10 -7.6 Q-14.6 -7 -15.4 -10.4 Q-15.4 -14.6 -9 -13.8Z', '#4E7A6B'], [sm([[-7, -21], [7, -21], [12.5, -11], [7, -0.6], [-7, -0.6], [-12.5, -11]]), '#4E7A6B'], ['M-7 -20 Q0 -26 7 -20 Q0 -18 -7 -20Z', '#5F8E7E'], [blob(0, -25, 2, 2, { lumps: 3, depth: 0 }), '#C9A66B']], 13),
    cactus: () => toy([['M4 -20 Q11 -19 10 -27 Q12.6 -30 14.4 -27 Q15.4 -14 4 -14Z', '#6B9864'], [sm([[-6, -11], [-7, -24], [0, -33], [7, -24], [6, -11]]), '#6B9864', S('M-2.6 -29 V-12 M2.6 -29 V-12', dk(t('#6B9864'), 0.4), 0.8, 0.5) + soft(0, -33, 3.4, 2.4, t('#E58FA0'), 1, 0.7)], ['M-9 -12 H9 L7 0 H-7Z', '#D9A98C']], 11),
    radio: () => S('M8 -20 L16 -34', t('#C9A66B'), 1.6) + toy([['M-17 -18 Q-17 -21 -14 -21 H14 Q17 -21 17 -18 V-1 H-17Z', '#9A4A3E', `<circle cx="-7.4" cy="-11" r="6.4" fill="${dk(t('#EADBC0'), 0.25)}"/>` + S('M-11 -13.6 H-4 M-12 -11 H-3 M-11 -8.4 H-4', LINE, 0.9, 0.6) + P('M2 -17.4 H14 V-11.4 H2Z', on ? '#FFE3A6' : t('#F3E6C8')) + `<circle cx="5" cy="-6" r="2" fill="${t('#C9A66B')}"/><circle cx="11" cy="-6" r="2" fill="${t('#C9A66B')}"/>`]], 17),
  };
  // Les meubles à poser au sol, dans l'échelle du chat (debout, il mesure 165).
  const wicker = '#B98A58', post = '#CDB58C';
  const FLOOR = {
    laine: () => S('M12 -4 q14 6 24 0 t16 1', LINE, 3.4) + S('M12 -4 q14 6 24 0 t16 1', t('#C4776E'), 1.8) + toy([[blob(0, -15, 16, 15, { lumps: 3, depth: 0 }), '#C4776E', S('M-13 -20 Q0 -30 12 -22 M-15 -13 Q0 -24 15 -14 M-12 -6 Q2 -16 14 -7 M-8 -27 Q-2 -14 -10 -3 M5 -29 Q12 -16 6 -2', dk(t('#C4776E'), 0.4), 1.2, 0.5)]], 16),
    gamelle: () => toy([['M-22 -15 Q0 -20 22 -15 L27 -1 Q0 4 -27 -1Z', '#3F7A78', P('M-20 -15 Q0 -26 20 -15 Q0 -9 -20 -15Z', t('#9C6B45')) + [[-9, -17], [-1, -19], [7, -17], [2, -15], [-4, -14.6], [12, -15.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${t('#C08A5A')}"/>`).join('') + S('M-9 -6 q4 -4 8 0 q4 4 8 0', t('#EADBC0'), 1.8, 0.9)]], 25),
    coussin: () => toy([[sm([[-38, -10], [-24, -21], [0, -24], [24, -21], [38, -10], [24, 0], [0, 2], [-24, 0]]), '#C99A35', S('M-34 -8 Q0 6 34 -8', dk(t('#C99A35'), 0.45), 1.4, 0.45) + soft(0, -19, 5, 2.4, dk(t('#C99A35'), 0.4), 0.7, 0.3)]], 38),
    griffoir: () => toy([['M-8 -56 Q0 -60 8 -56 V-5 H-8Z', post, S(Array.from({ length: 11 }, (_, i) => `M-8 ${-52 + i * 4.3} q8 3 16 0`).join(' '), dk(t(post), 0.45), 1, 0.5)], [sm([[-13, -58], [0, -66], [13, -58], [11, -53], [-11, -53]]), '#3F6350'], ['M-26 -7 Q0 -11 26 -7 V-1 Q0 3 -26 -1Z', '#3F6350']], 26) + S('M11 -56 q9 10 5 21', t('#C9A66B'), 1.2) + toy([[blob(16, -32, 4.6, 4.6, { lumps: 5, depth: 0.15 }), '#C4776E']], 20),
    plante: () => plant(2.3, 6, '#B9704E'),
    panier: () => toy([['M-44 -22 Q0 -34 44 -22 L38 -2 Q0 5 -38 -2Z', wicker, S('M-42 -16 Q0 -6 42 -16 M-40 -9 Q0 1 40 -9 ' + Array.from({ length: 13 }, (_, i) => `M${-36 + i * 6} -20 l${f1((6 - i) * 0.4)} 19`).join(' '), dk(t(wicker), 0.5), 1.2, 0.45)], [sm([[-36, -22], [-18, -31], [18, -31], [36, -22], [16, -16], [-16, -16]]), '#EADBC0']], 44),
    lampadaire: () => glow(-136, 120, 0.5) + toy([['M-1.8 -122 H1.8 V-4 H-1.8Z', '#C9A66B'], ['M-16 -4 Q0 -8 16 -4 V0 Q0 3 -16 0Z', '#5C412D']], 14) + toy([['M-16 -152 H16 L25 -120 Q0 -114 -25 -120Z', on ? '#FFE3A6' : '#F0DDBB', '', on]], 25),
    arbre: () => toy([
      ['M-30 -60 H-20 V-6 H-30Z', post], ['M20 -98 H30 V-6 H20Z', post], ['M-10 -140 H0 V-92 H-10Z', post],
      ...[[-26, -58, 28], [12, -96, 30], [-5, -138, 24]].map(([x, y, w]) => [`M${x - w} ${y - 6} Q${x} ${y - 10} ${x + w} ${y - 6} V${y} Q${x} ${y + 4} ${x - w} ${y}Z`, '#6E8F7A']),
      ['M-4 -40 H18 V-6 H-4Z', '#6E8F7A', `<ellipse cx="7" cy="-20" rx="7.6" ry="10" fill="#1E2A24"/>`], ['M-42 -7 Q0 -12 42 -7 V-1 Q0 4 -42 -1Z', '#6E8F7A'],
    ], 40) + S('M34 -92 V-74', t('#C9A66B'), 1.2) + toy([[blob(34, -70, 4.6, 4.6, { lumps: 5, depth: 0.15 }), '#C4776E']], 40),
  };
  return { amb, on, night, t, dk, lt, toy, plant, lamp, mug, OBJ, FLOOR };
};

const g = (x, y, s, inner) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(s * 1000) / 1000})">${inner}</g>`;
// L'échelle d'un meuble posé au sol, à sa profondeur.
const floorScale = (z) => 0.0232 * k(z);

// La pièce entière. home : voir homeOf (home.js) ; only : une seule catégorie, sur fond vide (vignettes).
function draw(home, phase, only) {
  const { amb, on, night, t, dk, lt, plant, lamp, mug, OBJ, FLOOR } = paint(phase);
  const want = (c) => !only || only === c;
  const o = [], add = (...a) => o.push(...a);
  // Un meuble : des faces, un seul contour derrière toutes, bords arrondis (r).
  const obj = (fs, r = 1.2) => add(
    fs.map(([d]) => `<path d="${d}" fill="${LINE}" stroke="${LINE}" stroke-width="${r + 2}" stroke-linejoin="round"/>`).join(''),
    fs.map(([d, c]) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${r}" stroke-linejoin="round"/>`).join(''));
  const cube = (x0, x1, y0, y1, z0, z1, c0) => {
    const c = t(c0), a = [];
    if (x0 > 0) a.push([quad([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]), dk(c, 0.13)]);
    if (x1 < 0) a.push([quad([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]), dk(c, 0.26)]);
    if (y1 < EYE) a.push([quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), lt(c, 0.2)]);
    a.push([quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]), c]);
    return a;
  };
  const shadow = (x0, x1, z0, z1, op = 0.45) => {
    const a = pr((x0 + x1) / 2 + 0.15, 0, (z0 + z1) / 2 - 0.15), w = ((x1 - x0) / 2 + 0.75) * k((z0 + z1) / 2), h = (pr(0, 0, z0 - 0.7)[1] - pr(0, 0, z1 + 0.4)[1]) / 2;
    add(soft(f1(a[0]), f1(a[1]), f1(w), f1(h), SH, op, 0.6));
  };
  const grad = (q, d, rule) => add(q[0], rule ? `<path d="${d}" fill="${q[1]}" fill-rule="evenodd"/>` : P(d, q[1]));
  const wd = '#8F613D', wall0 = WALL_C[home.wall] || WALL_C.base, wall = t(wall0);
  const hole = quad([[WX0, 0.15, 8], [WX1, 0.15, 8], [WX1, WY, 8], [WX0, WY, 8]]);

  if (want('shell')) {
    // ---------- coque ----------
    const fl = t('#9C6B45'), light = home.wall === 'washi' ? 0.7 : 1; // mur clair : des coins moins sombres
    grad(lin(0, 30, 0, 290, [[0, dk(wall, 0.24 * light), 1], [0.5, wall, 1], [1, lt(wall, 0.1), 1]]), `M0 0H${W}V${H}H0Z ${hole}`, true);
    grad(lin(0, 0, pr(-XW, 0, 8)[0], 0, [[0, dk(wall, 0.42 * light), 1], [1, dk(wall, 0.2 * light), 1]]), quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 10, 8], [-XW, 10, -4]]));
    grad(lin(W, 0, pr(XW, 0, 8)[0], 0, [[0, dk(wall, 0.3 * light), 1], [1, dk(wall, 0.12 * light), 1]]), quad([[XW, 0, -4], [XW, 0, 8], [XW, 10, 8], [XW, 10, -4]]));
    motif();
    add(P(quad([[-XW, 10, -4], [XW, 10, -4], [XW, 10, 8], [-XW, 10, 8]]), dk(wall, 0.46 * light)));
    grad(lin(0, 279, 0, 420, [[0, dk(fl, 0.3), 1], [0.35, fl, 1], [1, dk(fl, 0.12), 1]]), quad([[-XW, 0, -4], [XW, 0, -4], [XW, 0, 8], [-XW, 0, 8]]));
    let pl = '';
    for (let i = -6; i <= 6; i++) { pl += ln([i, 0, -3], [i, 0, 8]); for (const z of [(i * 3 + 24) % 8, (i * 3 + 28) % 8]) pl += ln([i, 0, z], [i + 1, 0, z]); }
    add(S(pl, dk(fl, 0.4), 0.9, 0.55));
    // plinthes : elles s'arrêtent au cadre de la baie
    const fx0 = WX0 - 0.22, fx1 = WX1 + 0.22;
    add(P(quad([[-XW, 0, 8], [fx0, 0, 8], [fx0, 0.5, 8], [-XW, 0.5, 8]]) + ' ' + quad([[fx1, 0, 8], [XW, 0, 8], [XW, 0.5, 8], [fx1, 0.5, 8]]), lt(wall, 0.28)), P(quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 0.5, 8], [-XW, 0.5, -4]]), dk(wall, 0.08)), P(quad([[XW, 0, -4], [XW, 0, 8], [XW, 0.5, 8], [XW, 0.5, -4]]), wall));

    // ---------- baie vitrée : cadre, balcon, rideaux ----------
    const frame = t('#5C412D'), B0 = GLASS_BOX.y + GLASS_BOX.h, x0 = GLASS_BOX.x, x1 = x0 + GLASS_BOX.w;
    add(`<path d="${quad([[fx0, 0, 8], [fx1, 0, 8], [fx1, WY + 0.25, 8], [fx0, WY + 0.25, 8]])} ${hole}" fill="${frame}" fill-rule="evenodd"/>`);
    add(P(`M${f1(x0)} ${f1(B0 - 7)}H${f1(x1)}V${f1(B0)}H${f1(x0)}Z`, t('#6B6A5C')), S(`M${f1(x0)} ${f1(B0 - 42)} H${f1(x1)} M${f1(x0)} ${f1(B0 - 9)} H${f1(x1)} ` + Array.from({ length: 9 }, (_, i) => `M${f1(x0 + 4 + i * 9)} ${f1(B0 - 42)} V${f1(B0 - 9)}`).join(' '), t('#33403A'), 1.3));
    add(P(`M${f1(x0 + 6)} ${f1(GLASS_BOX.y)} h16 L${f1(x0 + 8)} ${f1(B0 - 50)} h-8 V${f1(GLASS_BOX.y + 70)}Z`, '#FFFFFF', night ? 0.05 : 0.12));
    add(S(ln([(WX0 + WX1) / 2, 0.1, 8], [(WX0 + WX1) / 2, WY, 8]), frame, 3.2), S(hole, dk(frame, 0.4), 0.8, 0.6));
    const cu = t('#EFE2C4');
    const curt = (a, b) => {
      const [x0, y0] = pr(a, 8.7, 7.8), [x1, y1] = pr(b, 0.1, 7.8), w = x1 - x0, ym = (y0 + y1) / 2;
      const d = `M${f1(x0)} ${f1(y0)} H${f1(x1)} Q${f1(x1 - 1.5)} ${f1(ym)} ${f1(x1 + 1)} ${f1(y1)} q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.38)} 0 Q${f1(x0 + 1.5)} ${f1(ym)} ${f1(x0)} ${f1(y0)}Z`;
      add(S(d, LINE, 1.6));
      grad(lin(f1(x0), 0, f1(x1), 0, [[0, dk(cu, 0.2), 1], [0.16, lt(cu, 0.15), 1], [0.36, dk(cu, 0.14), 1], [0.54, lt(cu, 0.15), 1], [0.74, dk(cu, 0.14), 1], [0.9, lt(cu, 0.1), 1], [1, dk(cu, 0.16), 1]]), d);
    };
    curt(-2.75, -1.75); curt(1.4, 2.35);
    add(S(ln([-3, 8.8, 7.8], [2.6, 8.8, 7.8]), LINE, 4), S(ln([-3, 8.8, 7.8], [2.6, 8.8, 7.8]), t('#C79A5E'), 2.4));

    // ---------- murs : photos, étagère, guirlande ----------
    const pic = (x, z0, z1, y0, y1, c, d) => {
      const p = (a, b) => [x, y0 + (y1 - y0) * b, z0 + (z1 - z0) * a], q4 = (m) => quad([p(m, m), p(1 - m, m), p(1 - m, 1 - m), p(m, 1 - m)]);
      add(S(q4(0), LINE, 1.6), P(q4(0), t('#F3E3D3')), P(q4(0.1), t(c)), P(quad([p(0.1, 0.1), p(0.9, 0.1), p(0.9, 0.34), p(0.6, 0.6), p(0.35, 0.32), p(0.1, 0.5)]), t(d)));
    };
    for (const a of [[5, 5.8, 6.3, 7.8, '#EBCB9A', '#B4583F'], [6.1, 6.9, 5.2, 6.7, '#8FB4C4', '#5C7F6C'], [4.9, 5.7, 4.3, 5.7, '#F0C98C', '#B9705A'], [3.4, 4.6, 5.5, 7.6, '#9DBFC6', '#2F4A63']]) pic(-XW, ...a);
    for (const a of [[3.5, 4.4, 6.5, 7.9, '#F0C68E', '#3F6350'], [4.3, 5.1, 4.8, 6.1, '#A9C4B0', '#5C7F6C'], [5.3, 6.2, 6.4, 7.8, '#E9CE96', '#A9503F']]) pic(XW, ...a);
    obj(cube(2.95, 5.5, 5.35, 5.55, 7.4, 8, wd), 0.8);
    {
      const fs = []; let x = 3.1;
      ['#C4776E', '#3F6350', '#E3BE86', '#7FA08C', '#B9863F', '#A9503F', '#6E7FA8'].forEach((c, i) => {
        const w = 0.15 + (i % 3) * 0.04, h = 0.8 + ((i * 5) % 4) * 0.1;
        fs.push([quad([[x, 5.55, 7.5], [x + w, 5.55, 7.5], [x + w, 5.55 + h, 7.5], [x, 5.55 + h, 7.5]]), t(c)]); x += w + 0.03;
      });
      obj(fs, 0.4);
    }
    top('etagere', () => plant(0.62, 9));
    {
      let d = ''; const bs = [];
      for (let i = 0; i <= 60; i++) {
        const x = -6.5 + i * (13 / 60), [a, b] = pr(x, 9.35 - 0.55 * Math.abs(Math.sin((x + 6.6) * 0.72)), 7.95);
        d += (i ? 'L' : 'M') + f1(a) + ' ' + f1(b); if (i % 4 === 2) bs.push([a, b + 2]);
      }
      add(S(d, dk(wall, 0.5), 0.8, 0.8), bs.map(([a, b]) => soft(f1(a), f1(b), 9, 9, '#FFD27E', on ? 0.5 : 0.25, 0.05) + `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="#FFE9B0"/>`).join(''));
    }

    // ---------- table de nuit ----------
    const c = FEET.chevet; shadow(...c, 0.3); obj(cube(c[0], c[1], 0, 1.9, c[2], c[3], wd));
    { const [a, b] = pr(-2.82, 1.9, 7.3); add(g(a, b, 1, lamp(0.62, night ? 0.5 : 0.36))); }
  }

  // Ce qu'on a posé à un emplacement du haut, sinon ce qui s'y trouve d'origine.
  function top(spot, base) {
    const sp = SPOTS[spot], it = itemOf(home.put[spot]), [a, b] = pr(sp.x, sp.y, sp.z);
    if (it) add(soft(f1(a + 2), f1(b), f1(15 * sp.s), f1(4 * sp.s), SH, 0.35, 0.3));
    add(g(a, b, it ? sp.s : 1, it ? OBJ[it.k]() : base()));
  }
  // Les meubles au sol, à leur place.
  function floor(spot) {
    const it = itemOf(home.put[spot]), sp = SPOTS[spot];
    if (!it) return;
    const [a, b] = pr(sp.x, 0, sp.z), s = floorScale(sp.z);
    add(soft(f1(a + 3), f1(b), f1(46 * s), f1(8 * s), SH, 0.5, 0.45), g(a, b, s, FLOOR[it.k]()));
  }
  // Le motif du papier peint, dans la perspective ; il contourne la baie vitrée.
  function motif() {
    const m = home.wall, over = WY + 0.25;
    if (m === 'raye') {
      let d = '';
      for (let i = 0; i < 17; i++) {
        const x = -6.4 + i * 0.78, w = 0.34, lo = x + w > WX0 - 0.22 && x < WX1 + 0.22 ? over : 0.5;
        d += quad([[x, lo, 8], [x + w, lo, 8], [x + w, 10, 8], [x, 10, 8]]);
      }
      for (const s of [-XW, XW]) for (let i = 0; i < 15; i++) { const z = -3.6 + i * 0.78; d += quad([[s, 0.5, z], [s, 0.5, z + 0.34], [s, 10, z + 0.34], [s, 10, z]]); }
      add(P(d, lt(wall, 0.22), 0.5));
    }
    if (m === 'lambris') {
      const c = dk(wall, 0.16), y = 2.9;
      add(P(quad([[-XW, 0.5, 8], [WX0 - 0.22, 0.5, 8], [WX0 - 0.22, y, 8], [-XW, y, 8]]) + ' ' + quad([[WX1 + 0.22, 0.5, 8], [XW, 0.5, 8], [XW, y, 8], [WX1 + 0.22, y, 8]]), c));
      let d = '';
      for (const s of [-XW, XW]) { add(P(quad([[s, 0.5, -4], [s, 0.5, 8], [s, y, 8], [s, y, -4]]), dk(wall, 0.3))); for (let z = -3; z < 8; z += 0.9) d += ln([s, 0.5, z], [s, y, z]); d += ln([s, y, -4], [s, y, 8]); }
      for (let x = -6.2; x < 6.6; x += 0.7) if (x < WX0 - 0.3 || x > WX1 + 0.3) d += ln([x, 0.5, 8], [x, y, 8]);
      add(S(d + ln([-XW, y, 8], [WX0 - 0.22, y, 8]) + ln([WX1 + 0.22, y, 8], [XW, y, 8]), dk(wall, 0.5), 1, 0.6));
    }
    if (m === 'ocre' || m === 'washi') {
      const c = m === 'ocre' ? lt(wall, 0.35) : dk(wall, 0.25);
      if (m === 'ocre') for (const [x, y, a, b] of [[160, 110, 60, 34], [190, 220, 40, 50], [390, 120, 60, 36], [60, 150, 50, 90], [520, 180, 46, 80]]) add(soft(x, y, a, b, c, 0.35, 0.05));
      else { let d = ''; for (let i = 0; i < 46; i++) { const x = i % 2 ? 345 + ((i * 37) % 200) : 8 + ((i * 53) % 190), y = 50 + ((i * 71) % 210); d += `M${x} ${y} q${6 + (i % 4) * 2} ${(i % 5) - 2} ${14 + (i % 3) * 5} ${(i % 3) - 1}`; } add(S(d, c, 0.8, 0.4)); }
    }
  }

  const pil = (x, y, z, w, h, c, pat) => {
    const [a, b] = pr(x, y, z), X = w * k(z), Y = h * k(z), i = nid();
    const d = sm([[a - X, b - Y], [a, b - Y * 1.12], [a + X, b - Y], [a + X * 0.93, b], [a + X, b + Y * 0.8], [a, b + Y], [a - X, b + Y * 0.8], [a - X * 0.93, b]]);
    let sq = ''; if (pat) for (let j = 0; j < 24; j++) if ((j + Math.floor(j / 6)) % 2) sq += `M${f1(a - X + (j % 6) * X / 3)} ${f1(b - Y * 1.1 + Math.floor(j / 6) * Y * 0.55)}h${f1(X / 3)}v${f1(Y * 0.55)}h${f1(-X / 3)}Z`;
    add(S(d, LINE, 2.4), P(d, t(c)), `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${sq ? P(sq, t(pat), 0.6) : ''}${soft(f1(a - X * 0.3), f1(b - Y * 0.5), f1(X), f1(Y * 0.8), '#FFF3E0', 0.35, 0.1)}${soft(f1(a + X * 0.5), f1(b + Y * 0.9), f1(X * 1.2), f1(Y * 0.7), '#14201A', 0.3, 0.1)}</g>`);
  };

  if (want('bed')) {
    // ---------- lit ----------
    const bed = BEDS[home.bed] || BEDS.bleu;
    shadow(...FEET.lit);
    obj(cube(-6.5, -3.35, 0, 3.6, 7.45, 7.8, wd), 3);
    obj(cube(-6.45, -3.4, 0, 0.9, 2.45, 7.4, wd));
    obj(cube(-6.4, -3.5, 0.9, 1.55, 2.5, 7.4, '#EFE6D2'), 3);
    pil(-5.7, 2.15, 6.9, 0.72, 0.62, '#D9A441', '#EFE0B8'); pil(-4.25, 2.15, 6.9, 0.72, 0.62, '#EDE2C8'); pil(-5, 1.95, 6.2, 0.62, 0.46, '#A9503F');
    // couette : dessus, retombées et ourlet ondulé en une seule forme
    const x0 = -6.55, x1 = -3.2, z0 = 2.25, z1 = 5.75, y = 1.85, c = t(bed.c), m = bed.m ? t(bed.m) : lt(c, 0.6);
    const topPts = [[x0 + 0.02, y * 0.8, z0], [x0 + 0.05, y, z0 + 0.35], [x0 + 0.05, y, 4], [x0, y, z1], [-4.9, y + 0.13, z1 + 0.12], [x1, y, z1]], side = [[x1 + 0.2, 0.75, z1], [x1 + 0.28, 0.42, 4.9], [x1 + 0.2, 0.62, 4.1], [x1 + 0.28, 0.4, 3.3], [x1 + 0.2, 0.5, 2.6]];
    const front = [[x1 - 0.05, 0.4, z0 - 0.1], [-3.9, 0.6, z0 - 0.15], [-4.6, 0.38, z0 - 0.15], [-5.3, 0.6, z0 - 0.15], [-6, 0.4, z0 - 0.15], [x0, 0.55, z0 - 0.1]];
    const d = sm([...topPts, ...side, ...front].map((p) => pr(...p))), i = nid();
    let pat = '';
    if (bed.motif === 'carreaux') {
      let q = '';
      for (let a = 0; a < 5; a++) q += quad([[x0 + 0.2 + a * 0.7, y, z0], [x0 + 0.45 + a * 0.7, y, z0], [x0 + 0.45 + a * 0.7, y, z1], [x0 + 0.2 + a * 0.7, y, z1]]) + quad([[x0 + 0.2 + a * 0.7, 0.2, z0], [x0 + 0.45 + a * 0.7, 0.2, z0], [x0 + 0.45 + a * 0.7, y, z0], [x0 + 0.2 + a * 0.7, y, z0]]);
      let r = ''; for (let b = 0; b < 5; b++) r += quad([[x0, y, z0 + 0.3 + b * 0.7], [x1, y, z0 + 0.3 + b * 0.7], [x1, y, z0 + 0.55 + b * 0.7], [x0, y, z0 + 0.55 + b * 0.7]]);
      pat = P(q, m, 0.45) + P(r, m, 0.45);
    } else if (bed.motif) {
      for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) {
        const [x, yy] = pr(x0 + 0.5 + a * 0.85 + (b % 2) * 0.4, y, z0 + 0.4 + b * 0.75), s = k(z0 + 0.4 + b * 0.75) * 0.17;
        if (bed.motif === 'etoiles') { pat += P('M' + Array.from({ length: 8 }, (_, e) => `${f1(x + Math.cos(e * 0.785) * s * (e % 2 ? 0.42 : 1.15))} ${f1(yy + Math.sin(e * 0.785) * s * (e % 2 ? 0.26 : 0.7))}`).join('L') + 'Z', m, 0.85); continue; }
        for (let e = 0; e < 5; e++) pat += `<ellipse cx="${f1(x + Math.cos(e * 1.257) * s)}" cy="${f1(yy + Math.sin(e * 1.257) * s * 0.55)}" rx="${f1(s * 0.72)}" ry="${f1(s * 0.42)}" fill="${m}" opacity=".8"/>`;
        pat += `<ellipse cx="${f1(x)}" cy="${f1(yy)}" rx="${f1(s * 0.5)}" ry="${f1(s * 0.3)}" fill="${t('#F0C070')}"/>`;
      }
    }
    const [xr, yf] = pr(x1, y, z0), [xr2, yr2] = pr(x1, y, z1), [gs, us] = lin(0, f1(yf - 5), 0, f1(yf + 46), [[0, SH, 0.06], [1, SH, 0.36]]);
    add(S(d, LINE, 3), P(d, c), `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">`, soft(120, 270, 110, 60, '#FFF1DC', 0.3, 0.1), pat,
      P(path([[xr, yf], [xr2, yr2], [xr2 + 60, yr2], [xr2 + 60, yf + 70], [xr, yf + 70]]), dk(c, 0.24)), gs, P(path([[-20, yf], [xr, yf], [xr, yf + 80], [-20, yf + 80]]), us), soft(f1(xr), f1(yf + 14), 9, 34, lt(c, 0.05), 0.45, 0.1), soft(60, f1(yf), 130, 6, lt(c, 0.25), 0.6, 0.1));
    for (const x of [-3.9, -4.6, -5.3, -6]) { const [a, b] = pr(x, 0.6, z0 - 0.15); add(S(`M${f1(a)} ${f1(b)} q-3 -14 1 -30`, dk(c, 0.5), 2.4, 0.22)); }
    add('</g>');
    const [a, b] = pr(-6.5, y + 0.05, 5.7), [a2] = pr(-3.25, y, 5.7), mid = (a + a2) / 2;
    add(P(sm([[a, b - 1], [mid, b - 5], [a2, b - 1], [a2 + 3, b + 9], [mid, b + 8], [a - 6, b + 9]]), lt(c, 0.5)));
  }

  if (!only) floor('fenetre');

  if (want('sofa')) {
    // ---------- canapé : coque ronde, accoudoirs pris dans la masse ----------
    const [x0, x1, z, z1] = FEET.canape, c = t((SOFAS[home.sofa] || SOFAS.bordeaux).c); shadow(x0, x1, z, z1);
    const s = k(z), [a, yb] = pr(x0, 0.35, z), [b] = pr(x1, 0.35, z), bk = pr(0, 3.35, z1)[1], bl2 = pr(x0, 0, z)[0] + 6, br = pr(x1, 0, z)[0] - 6, ya = pr(0, 2.05, z)[1], ys = pr(0, 1.5, z)[1], yst = pr(0, 1.5, z1 - 0.5)[1], w = 0.42 * s, m = (a + b) / 2;
    const legs = `M${f1(a + 7)} ${f1(yb)} v5 M${f1(b - 7)} ${f1(yb)} v5`;
    add(S(legs, LINE, 5), S(legs, t(wd), 3));
    const back = sm([[bl2 + 5, bk], [(bl2 + br) / 2, bk - 1.5], [br - 5, bk], [br + 1, bk + 7], [br + 2, yb - 14], [bl2 - 2, yb - 14], [bl2 - 1, bk + 7]]);
    const seat = sm([[a + w, yst], [b - w, yst], [b - w + 3, ys + 3], [b - w + 2, yb], [a + w - 2, yb], [a + w - 3, ys + 3]]);
    const armD = (l, r) => sm([[l + 2.5, ya - 5], [(l + r) / 2, ya - 7.5], [r - 2.5, ya - 5], [r + 0.4, ya + 2], [r, yb - 3], [r - 3, yb + 1], [l + 3, yb + 1], [l, yb - 3], [l - 0.4, ya + 2]]);
    const A = armD(a, a + w), Bm = armD(b - w, b);
    add([back, seat, A, Bm].map((d) => S(d, LINE, 2.8)).join(''));
    grad(lin(0, f1(bk), 0, f1(yst + 4), [[0, lt(c, 0.22), 1], [0.3, c, 1], [1, dk(c, 0.36), 1]]), back); add(S(`M${f1(m)} ${f1(bk + 4)} V${f1(yst)}`, dk(c, 0.5), 1.4, 0.4));
    grad(lin(0, f1(yst), 0, f1(yb), [[0, dk(c, 0.2), 1], [0.3, lt(c, 0.18), 1], [0.5, c, 1], [1, dk(c, 0.34), 1]]), seat);
    add(S(`M${f1(m)} ${f1(yst + 2)} V${f1(ys + 9)} M${f1(a + w)} ${f1(ys + 9.5)} Q${f1(m)} ${f1(ys + 11)} ${f1(b - w)} ${f1(ys + 9.5)}`, dk(c, 0.5), 1.3, 0.4));
    pil(4.85, 1.98, 6.7, 0.42, 0.42, home.sofa === 'ocre' ? '#EADBC0' : '#E0B257');
    add(soft(f1(a + w + 3), f1(ys - 4), 6, 16, SH, 0.3, 0.2), soft(f1(b - w - 3), f1(ys - 4), 6, 16, SH, 0.3, 0.2));
    const [ga, ua] = lin(0, f1(ya - 7), 0, f1(yb), [[0, lt(c, 0.3), 1], [0.35, lt(c, 0.04), 1], [1, dk(c, 0.22), 1]]); add(ga, P(A, ua), P(Bm, ua));
  }

  if (want('rug')) {
    // ---------- tapis ----------
    const x0 = -2.7, x1 = 3.9, z0 = 0.75, z1 = 4.4, K = { damier: '#EADFC4', jute: '#C6A26A', raye: '#EADFC4', persan: '#8E3A34' }, kind = K[home.rug] ? home.rug : 'damier', A = t(K[kind]);
    const box = (m, e = m) => quad([[x0 + m, 0, z0 + e], [x1 - m, 0, z0 + e], [x1 - m, 0, z1 - e], [x0 + m, 0, z1 - e]]);
    const ring = (r) => sm(Array.from({ length: 16 }, (_, i) => pr(0.6 + Math.cos(i * 0.3927) * 3.3 * r, 0, 2.55 + Math.sin(i * 0.3927) * 1.85 * r)));
    const all = kind === 'jute' ? ring(1) : box(0);
    add(`<path d="${all}" fill="${A}" stroke="${LINE}" stroke-opacity=".55" stroke-width="5" stroke-linejoin="round"/><path d="${all}" fill="${A}" stroke="${A}" stroke-width="3.4" stroke-linejoin="round"/>`);
    if (kind === 'damier') {
      let d = ''; const nx = 9, nz = 5, dx = (x1 - x0 - 0.3) / nx, dz = (z1 - z0 - 0.24) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) { const a = x0 + 0.15 + i * dx, e = z0 + 0.12 + j * dz; d += quad([[a, 0, e], [a + dx, 0, e], [a + dx, 0, e + dz], [a, 0, e + dz]]); }
      add(P(d, t('#BF9558'), 0.75));
    }
    if (kind === 'jute') add(S([0.88, 0.74, 0.6, 0.46, 0.32, 0.17].map(ring).join(' '), dk(A, 0.35), 1.5, 0.5), S(ring(0.81), t('#EADFC4'), 3, 0.7));
    if (kind === 'raye') {
      let d = ''; for (let i = 0; i < 8; i++) { const e = z0 + 0.2 + i * 0.44; d += quad([[x0 + 0.1, 0, e], [x1 - 0.1, 0, e], [x1 - 0.1, 0, e + 0.2], [x0 + 0.1, 0, e + 0.2]]); }
      add(P(d, t('#4B6C8C'), 0.85));
    }
    if (kind === 'persan') {
      const cr = t('#E3C893'), nv = t('#2E3F5E'), dia = (x, z, a, b) => quad([[x - a, 0, z], [x, 0, z + b], [x + a, 0, z], [x, 0, z - b]]), zc = (z0 + z1) / 2, xc = (x0 + x1) / 2;
      let small = ''; for (let i = 0; i < 12; i++) for (const z of [z0 + 0.32, z1 - 0.32]) small += dia(x0 + 0.5 + i * 0.51, z, 0.13, 0.1);
      for (let i = 0; i < 5; i++) for (const x of [x0 + 0.32, x1 - 0.32]) small += dia(x, z0 + 0.72 + i * 0.55, 0.12, 0.14);
      add(P(box(0.14), nv), P(box(0.52), A), S(box(0.14) + box(0.52), cr, 1.4, 0.9), P(small, cr, 0.9), P(dia(xc, zc, 1.9, 0.95), nv), P(dia(xc, zc, 1.45, 0.72), cr), P(dia(xc, zc, 1.1, 0.54), A), P(dia(xc, zc, 0.45, 0.24), cr), P([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => dia(xc + a * 2.1, zc + b * 0.85, 0.36, 0.22)).join(''), cr, 0.8));
    }
  }

  if (!only) {
    // ---------- commode ----------
    shadow(...FEET.commode);
    obj(cube(5.35, 6.55, 0.15, 2.7, 2.1, 4.7, '#B98A58'), 2);
    {
      let d = '', kn = ''; const c = dk(t('#B98A58'), 0.13);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const y0 = 0.35 + i * 0.77, z0 = 2.25 + j * 1.2, [a, b] = pr(5.34, y0 + 0.33, z0 + 0.54);
        d += quad([[5.34, y0, z0], [5.34, y0 + 0.66, z0], [5.34, y0 + 0.66, z0 + 1.08], [5.34, y0, z0 + 1.08]]); kn += `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="${t('#C79A5E')}"/>`;
      }
      add(P(d, lt(c, 0.14)), S(d, dk(c, 0.5), 0.8, 0.5), kn);
    }
    { const [a, b] = pr(5.95, 2.7, 4.2); add(g(a, b, 1, lamp(0.85, night ? 0.5 : 0.36))); }
    top('commode', () => plant(0.78, 4));

    // ---------- table basse ----------
    const [x0, x1, z0, z1] = FEET.table; shadow(x0, x1, z0, z1, 0.42);
    for (const [x, z] of [[x0 + 0.2, z1 - 0.15], [x1 - 0.2, z1 - 0.15], [x0 + 0.2, z0 + 0.15], [x1 - 0.2, z0 + 0.15]]) { const d = ln([x, 0, z], [x, 0.9, z]); add(S(d, LINE, 6.4), S(d, t(mix(wd, '#14201A', 0.15)), 4.4)); }
    obj(cube(x0, x1, 0.9, 1.08, z0, z1, '#CFA273'), 4);
    obj([...cube(1.98, 2.72, 1.08, 1.2, 1.55, 2.2, '#3F6350'), ...cube(2.05, 2.66, 1.2, 1.31, 1.6, 2.15, '#C9A66B')], 0.6);
    top('table', mug);
    floor('gauche'); floor('droite');

    // ---------- plantes suspendues, lumière ----------
    add(hang(34, 26, 1, 11), hang(528, 22, 0.95, 17));
    if (!night) grad(lin(0, 280, 0, 420, [[0, phase === 'dusk' ? '#FFB07A' : '#FFF0C0', 0.3], [1, '#FFF0C0', 0]]), quad([[WX0, 0, 7.9], [WX1, 0, 7.9], [WX1 + 0.1, 0, 0.6], [WX0 + 0.2, 0, 0.6]]));
    const i = nid(); // coins un peu plus sombres
    add(`<radialGradient id="${i}" cx=".5" cy=".52" r=".75"><stop offset=".5" stop-color="#050E0A" stop-opacity="0"/><stop offset="1" stop-color="#050E0A" stop-opacity="${night ? 0.55 : 0.32}"/></radialGradient><rect width="${W}" height="${H}" fill="url(#${i})"/>`);
  }
  function hang(x, len, s, seed) {
    const y = len + 16 * s, c = ['#4F7A56', '#6B9864', '#86B075'].map(t); let a = ''; const b = ['', '', ''];
    for (let v = 0; v < 6; v++) {
      const sx = x + (v - 2.5) * 5.4 * s, l = (30 + ((seed * (v + 3)) % 5) * 9) * s, dir = v < 3 ? -1 : 1;
      for (let q = 0; q * 7 * s < l; q++) {
        // une feuille : deux arcs, tournée d'un côté puis de l'autre
        const lx = sx + dir * (4 * Math.sin(q * 0.8) + q * 0.8) * s, ly = y - 4 + q * 7 * s, r = (q % 2 ? 0.66 : -0.66), ux = Math.sin(r) * 4.8 * s, uy = Math.cos(r) * 4.8 * s;
        const d = `M${f1(lx + ux)} ${f1(ly - uy)}Q${f1(lx + uy)} ${f1(ly + ux)} ${f1(lx - ux)} ${f1(ly + uy)}Q${f1(lx - uy)} ${f1(ly - ux)} ${f1(lx + ux)} ${f1(ly - uy)}Z`;
        a += d; b[(q + v) % 3] += d;
      }
    }
    const pot = `M${f1(x - 15 * s)} ${f1(y - 12 * s)} H${f1(x + 15 * s)} Q${f1(x + 13 * s)} ${f1(y + 5 * s)} ${x} ${f1(y + 6 * s)} Q${f1(x - 13 * s)} ${f1(y + 5 * s)} ${f1(x - 15 * s)} ${f1(y - 12 * s)}Z`;
    return S(`M${x} 0 L${f1(x - 14 * s)} ${f1(y - 12 * s)} M${x} 0 L${f1(x + 14 * s)} ${f1(y - 12 * s)}`, LINE, 1.2, 0.8) + S(pot, LINE, 2.4) + S(a, LINE, 2) + P(pot, t('#D9A98C')) + b.map((d, i) => P(d, c[i])).join('');
  }
  return o.join('');
}

const wrap = (inner, box) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>`;
export const roomSvg = (home, phase) => wrap(draw(home, phase), `0 0 ${W} ${H}`);

// La vignette d'un article dans la boutique.
const VIEW = { bed: '4 168 214 190', sofa: '330 178 118 128', rug: '146 288 300 118', wall: '0 0 250 210' };
export function itemSvg(id) {
  const it = itemOf(id), c = it.cat.id, home = { put: {}, [c]: it.k }, p = paint('day');
  if (c === 'obj') return wrap(soft(1, 0, 17, 3, SH, 0.4, 0.3) + p.OBJ[it.k](), '-24 -38 48 42');
  if (c === 'floor') return wrap(soft(2, 0, 46, 6, SH, 0.45, 0.4) + p.FLOOR[it.k](), it.tall ? '-92 -158 184 166' : '-58 -76 116 84');
  return wrap(draw(home, 'day', c === 'wall' ? 'shell' : c), VIEW[c]);
}
