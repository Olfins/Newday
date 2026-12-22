// La pièce du chat, en perspective : murs de côté, sol fuyant, meubles en volume. Module pur : du texte SVG.
// x : gauche/droite (−6,6 à 6,6), y : hauteur, z : profondeur (0 devant, 8 au mur du fond).
// Chaque meuble est décrit en volumes dans son propre repère (voir places.js) puis posé contre son mur :
// la perspective se calcule toute seule. Un seul contour derrière toutes les formes d'un meuble : aucune couture.
// La fenêtre est un vrai trou : le paysage est placé derrière par Room.js ; le chat est posé par-dessus.
import { blob } from '../bonsai/lofi.js';
import { LINE, lin, mix, P, S, sm, soft } from './draw.js';
import { catById, DUVETS, itemOf, RUGS, specOf, tintOf, WALLS } from './home.js';
import { BAYS, faceOf, footprint, frame, paintOrder, WIN, ZONES } from './places.js';

export const W = 560, H = 420;
const EYE = 5.6, D = 8, F = 368, HY = 150, CX = 280, XW = 6.6, SH = '#120D0A';
const k = (z) => F / (z + D);
export const pr = (x, y, z) => [CX + x * k(z), HY + (EYE - y) * k(z)];
const f1 = (n) => String(Math.round(n * 10) / 10);
let box = null; // les limites du dessin, pour cadrer les vignettes
const see = (p) => { if (box) { box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]); box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]); } return p; };
const path = (ps) => 'M' + ps.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + ' Z';
let faces = null; // les faces dessinées, pour savoir ce qui est sous le doigt
const quad = (ps) => { const q = ps.map((p) => see(pr(...p))); if (faces) faces.push(q); return path(q); };
const ln = (a, b) => { const [p, q] = [see(pr(...a)), see(pr(...b))]; return `M${f1(p[0])} ${f1(p[1])} L${f1(q[0])} ${f1(q[1])}`; };
let n = 0;
const nid = () => 'rm' + ++n;

// La vitre de la fenêtre, à l'écran, selon sa travée.
export function glassBox(win) {
  const x = (BAYS[win] || BAYS.c).x, [a, b] = pr(x - WIN.w / 2, WIN.y1, 8), [c, d] = pr(x + WIN.w / 2, WIN.y0, 8);
  return { x: a, y: b, w: c - a, h: d - b };
}

// La taille du chat à la profondeur z ; celle d'un meuble ou d'un objet posé.
export const catScale = (z) => 0.0262 * k(z);
const floorScale = (z) => 0.0232 * k(z);
const objScale = (z) => 0.026 * k(z);
// La lumière de la pièce : une couleur et sa force, mélangée à toutes les autres.
export const ambient = (phase) => (phase === 'night' ? ['#0D2030', 0.42] : phase === 'dusk' ? ['#7A4218', 0.18] : ['#FFE7C2', 0.05]);
const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; };

// ---------- Les surfaces : où le chat dort, s'assoit, où se posent les objets ----------
// surf : la hauteur de la surface ; seat : où s'asseoir (u, t en fractions de w, d) ; sit : derrière une table.
const SURF = {
  bed: { bois: 1.82, futon: 0.84, barreaux: 1.86, cabane: 1.3, baldaquin: 1.95, nuage: 1.55 },
  sofa: { velours: 1.15, pouf: 0.78, banane: 1.02, angle: 1.12, griffe: 1.15, club: 1.12, chesterfield: 1.15 },
  table: { basse: 1.08, bureau: 1.75, ronde: 1.6, verre: 1.3 },
  store: { classique: 2.68, buffet: 1.62, haute: 3.92 },
};
// Les meubles posés, du fond vers nous.
export const drawOrder = (home) => paintOrder(Object.entries(home.at || {}).filter(([, id]) => specOf(id)).map(([z, id]) => [z, footprint(z, specOf(id))]));
// Les points utiles de chaque meuble posé, en coordonnées de la pièce.
export function anchors(home) {
  const out = {};
  Object.entries(home.at || {}).forEach(([zone, id]) => {
    const it = itemOf(id), sp = specOf(id);
    if (!it || !sp) return;
    const f = frame(zone, sp), y = (SURF[it.cat.id] || {})[it.k] || 0, side = faceOf(zone) === 'left' || faceOf(zone) === 'right';
    out[zone] = {
      id, cat: it.cat.id, k: it.k, foot: footprint(zone, sp), side,
      top: f(sp.w / 2, y, sp.d / 2), // le milieu de la surface
      seat: f(sp.w * (it.k === 'angle' ? 0.4 : 0.5), y, sp.d * (it.cat.id === 'sofa' ? 0.62 : 0.5)),
      sit: f(sp.w / 2, it.k === 'bureau' || it.k === 'ronde' ? 0.95 : 0, it.cat.id === 'table' ? -0.62 : sp.d / 2), // derrière la table, tourné vers nous
      floor: f(sp.w / 2, 0, sp.d / 2),
    };
  });
  return out;
}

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
    return L.map(([g, e]) => g + S(e, LINE, 2.2) + '</g>').join('') + S(d, LINE, 2.4) + L.map(([g, e, c]) => g + P(e, c) + S(`M0 0 V${f1(-22 * s)}`, dk(c, 0.4), 0.9, 0.5) + '</g>').join('') + (() => { const [g, u] = lin(-10 * s, 0, 10 * s, 0, [[0, lt(t(pot), 0.22), 1], [0.45, t(pot), 1], [1, dk(t(pot), 0.3), 1]]); return g + P(d, u); })() + S(`M${f1(-9.2 * s)} ${f1(-12.6 * s)} H${f1(9.2 * s)}`, dk(t(pot), 0.35), 1.2, 0.6);
  };
  const flame = (x, y) => (on ? soft(x, y - 3, 16, 16, '#FFC46E', 0.55, 0.05) : '') + P(`M${x} ${y - 7} Q${x + 3} ${y - 2} ${x} ${y} Q${x - 3} ${y - 2} ${x} ${y - 7}Z`, '#FFD98E');
  const catHead = (x, y, r) => sm([[x - r, y], [x - r * 0.92, y - r * 0.7], [x - r * 0.85, y - r * 1.5], [x - r * 0.3, y - r * 1.02], [x + r * 0.3, y - r * 1.02], [x + r * 0.85, y - r * 1.5], [x + r * 0.92, y - r * 0.7], [x + r, y], [x + r * 0.6, y + r * 0.72], [x, y + r * 0.86], [x - r * 0.6, y + r * 0.72]]);

  // Les objets, posés en (0, 0), hauts d'environ 30.
  const OBJ = {
    souris: () => S('M12 -3 q8 2 10 -4 t8 -2', LINE, 2.6) + S('M12 -3 q8 2 10 -4 t8 -2', t('#C9A9A0'), 1.2) + toy([[sm([[-13, -1], [-10, -8], [0, -12], [10, -6], [13, -1]]), '#9C8F86', soft(-6, -6, 3.4, 2.4, t('#E7B3AD'), 1, 0.7) + `<circle cx="-9" cy="-5" r="1.2" fill="${LINE}"/>`], [blob(-4, -11, 3.6, 3.4, { lumps: 3, depth: 0 }), '#9C8F86', soft(-4, -11, 2, 2, t('#E7B3AD'), 1, 0.7)]], 13),
    cactus: () => toy([['M4 -20 Q11 -19 10 -27 Q12.6 -30 14.4 -27 Q15.4 -14 4 -14Z', '#6B9864'], [sm([[-6, -11], [-7, -24], [0, -33], [7, -24], [6, -11]]), '#6B9864', S('M-2.6 -29 V-12 M2.6 -29 V-12', dk(t('#6B9864'), 0.4), 0.8, 0.5) + soft(0, -33, 3.4, 2.4, t('#E58FA0'), 1, 0.7)], ['M-9 -12 H9 L7 0 H-7Z', '#D9A98C']], 11),
    livres: () => toy([['M-15 -6 H13 V0 H-15Z', '#3F6350', S('M-13 -3 H11', t('#C9A66B'), 0.8, 0.8)], ['M-13 -12 H14 V-6 H-13Z', '#A8433A', S('M-11 -9 H12', t('#EADBC0'), 0.8, 0.8)], ['M-11 -17.5 H11 V-12 H-11Z', '#C99A35'], ['M-9 -22 H10 V-17.5 H-9Z', '#33496E']], 15),
    cadre: () => toy([['M-12 -30 H12 V-2 H-12Z', '#B98A58', P('M-9 -27 H9 V-5 H-9Z', t('#F3E3C8')) + P(catHead(0, -13, 5.4), t('#C98A4E')) + P('M-7 -5 Q0 -11 7 -5Z', t('#C98A4E')) + soft(-3, -22, 6, 4, '#FFFFFF', 0.25, 0.1)], ['M-3 -2 L-7 1 H7 L3 -2Z', '#8F613D']], 13),
    lampe: () => glow(-22, 62, 0.45) + toy([['M-1.3 -24 H1.3 V-3 H-1.3Z', '#C9A66B'], ['M-9 -3 Q0 -6 9 -3 V0 H-9Z', '#C9A66B'], ['M-14 -21 Q-13 -31 0 -31.5 Q13 -31 14 -21 Q0 -18 -14 -21Z', on ? '#4FA27E' : '#2F6B55', on ? P('M-12.6 -21 Q0 -18.4 12.6 -21 Q0 -22.6 -12.6 -21Z', '#FFE9B0') : '']], 14),
    bocal: () => toy([['M-9 -20 Q-11 -10 -9 -1 Q0 1.5 9 -1 Q11 -10 9 -20Z', '#CFE3E0', P('M-8 -12 Q0 -9 8 -12 L8.6 -2 Q0 0.4 -8.6 -2Z', t('#B97A4A')) + [[-4, -7], [3, -6], [0, -9.6], [5, -10], [-5, -11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${t('#8C5532')}"/>`).join('') + soft(-5, -15, 2, 5, '#FFFFFF', 0.5, 0.1)], ['M-10 -24 H10 V-19.5 H-10Z', '#A8433A'], [blob(0, -26, 3, 2.4, { lumps: 3, depth: 0 }), '#A8433A']], 11),
    radio: () => S('M8 -20 L16 -34', t('#C9A66B'), 1.6) + toy([['M-17 -18 Q-17 -21 -14 -21 H14 Q17 -21 17 -18 V-1 H-17Z', '#9A4A3E', `<circle cx="-7.4" cy="-11" r="6.4" fill="${dk(t('#EADBC0'), 0.25)}"/>` + S('M-11 -13.6 H-4 M-12 -11 H-3 M-11 -8.4 H-4', LINE, 0.9, 0.6) + P('M2 -17.4 H14 V-11.4 H2Z', on ? '#FFE3A6' : t('#F3E6C8')) + `<circle cx="5" cy="-6" r="2" fill="${t('#C9A66B')}"/><circle cx="11" cy="-6" r="2" fill="${t('#C9A66B')}"/>`]], 17),
    globe: () => toy([['M-7 -2.5 Q0 -5 7 -2.5 V0 H-7Z', '#8F613D'], ['M-1.2 -7 H1.2 V-2 H-1.2Z', '#C9A66B'], [blob(0, -18, 11.5, 11.5, { lumps: 3, depth: 0, seed: 1 }), '#6FA9C9', P(blob(-4, -21, 5, 4, { lumps: 4, depth: 0.25, seed: 3 }) + blob(4.5, -14, 4.4, 4.8, { lumps: 4, depth: 0.25, seed: 8 }), t('#7FA065'))]], 13) + S('M9 -28 Q17 -17 8 -7', t('#C9A66B'), 1.8),
    pendule: () => toy([['M-13 0 Q-13 -29 0 -30 Q13 -29 13 0Z', '#8F613D', `<circle cx="0" cy="-16" r="8.4" fill="${t('#F3E6C8')}" stroke="${t('#C9A66B')}" stroke-width="1.6"/>` + S('M0 -16 V-22 M0 -16 L4 -14', LINE, 1.3)], ['M-15 -2.4 H15 V0 H-15Z', '#5C412D']], 14),
    boule: () => toy([['M-11 -6 Q0 -9 11 -6 L9 0 H-9Z', '#8F613D'], [blob(0, -17, 12, 12, { lumps: 3, depth: 0 }), '#BFDCE6', P('M-11 -13 Q0 -10 11 -13 Q10 -8 0 -7 Q-10 -8 -11 -13Z', '#F6F4EE') + P(catHead(0, -14, 3.6), t('#3A3A40')) + [[-6, -24], [4, -26], [7, -19], [-3, -20], [1, -23]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#FFFFFF"/>`).join('') + soft(-5, -23, 3, 4, '#FFFFFF', 0.55, 0.1)]], 13),
    maneki: () => toy([[sm([[-11, 0], [-12, -12], [-8, -20], [8, -20], [12, -12], [11, 0]]), '#F4EEE2', soft(0, -8, 5, 5, t('#C9A66B'), 1, 0.7) + S('M-9 -17 Q0 -14 9 -17', t('#B5402F'), 2.2)], [sm([[-11, -20], [-11, -28], [-9, -36], [-4, -30], [4, -30], [9, -36], [11, -28], [11, -20], [0, -17]]), '#F4EEE2', S('M-6 -26 q2 -2 4 0 M2 -26 q2 -2 4 0', LINE, 1.1, 0.8) + soft(-8, -32, 2, 2.4, t('#E58FA0'), 1, 0.6) + soft(8, -32, 2, 2.4, t('#E58FA0'), 1, 0.6) + soft(0, -23, 1.6, 1.2, t('#E58FA0'), 1, 0.6)], [sm([[10, -20], [13, -26], [14, -36], [18, -38], [19, -30], [16, -20]]), '#F4EEE2', soft(16.5, -36, 2.6, 2.6, t('#C9A66B'), 1, 0.7)]], 14),
    aquarium: () => toy([['M-18 -30 H18 V-2 H-18Z', '#9CC6CF', P('M-17 -22 H17 V-3 H-17Z', t('#4F93A6')) + P('M-17 -22 Q-8 -24 0 -22 T17 -22', '#CFE8EC', 0.6) + P('M-16 -3 Q-8 -8 -4 -3Z M6 -3 Q11 -9 15 -3Z', t('#C9B07A')) + S('M-12 -3 q-2 -6 1 -11 M-9 -3 q2 -7 -1 -12 M10 -3 q-3 -5 0 -10', t('#5F8C60'), 1.6) + P(sm([[-2, -13], [3, -16], [8, -13], [3, -10]]), on ? '#F7A04A' : t('#F08A2E')) + P('M-2 -13 L-6 -16 L-6 -10Z', t('#F08A2E')) + `<circle cx="5" cy="-13.6" r=".8" fill="${LINE}"/>` + [[0, -19, 1], [-3, -24, 0.7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#FFFFFF" stroke-width=".6"/>`).join('') + soft(-12, -24, 3, 6, '#FFFFFF', 0.4, 0.1)], ['M-19 -2 H19 V1 H-19Z', '#3A3A40'], ['M-19 -32 H19 V-29 H-19Z', '#3A3A40']], 19) + (on ? soft(0, -16, 30, 22, '#7FD0E0', 0.25, 0.05) : ''),
  };
  // Les petits meubles à poser au sol, dans l'échelle du chat (debout, il mesure 165).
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
  return { amb, on, night, t, dk, lt, toy, plant, flame, catHead, OBJ, FLOOR };
};

const g = (x, y, s, inner) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(s * 1000) / 1000})">${inner}</g>`;

// ---------- Les meubles en volumes ----------
// Chaque modèle dessine avec B (voir piece) dans son repère : u le long du mur, v vers le haut, t depuis le mur.
// L'ordre compte : du mur vers nous, puis de u = 0 vers u = w.
const WD = '#8F613D', BRASS = '#C9A66B';
const MODELS = {
  bed: {
    bois: (B, w, d) => {
      B.box(0, 0.32, 0, 3, 0, d, WD, 3);
      B.box(0.32, w - 0.28, 0.12, 0.9, 0.05, d - 0.05, WD);
      B.box(0.34, w - 0.3, 0.9, 1.42, 0.1, d - 0.1, '#EFE6D2', 3);
      B.pil(0.85, 1.78, d * 0.28, 0.55, 0.42, '#EDE2C8'); B.pil(0.85, 1.78, d * 0.7, 0.55, 0.42, '#D9A441', '#EFE0B8');
      B.duvet(1.3, w - 0.22, 1.38, 1.82, 0, d + 0.06);
      B.box(w - 0.28, w, 0, 1.6, 0, d, WD, 3);
    },
    futon: (B, w, d) => {
      B.box(0, w, 0, 0.22, 0, d, '#CDB98A', 1);
      B.line([[0.05, 0.22, d * 0.33], [w - 0.05, 0.22, d * 0.33]], B.dk('#CDB98A', 0.3), 0.9, false); B.line([[0.05, 0.22, d * 0.66], [w - 0.05, 0.22, d * 0.66]], B.dk('#CDB98A', 0.3), 0.9, false);
      B.box(0.12, w - 0.12, 0.22, 0.52, 0.12, d - 0.1, '#F1E8D6', 7);
      B.pil(0.62, 0.7, d / 2, 0.52, 0.3, '#E2D6BE');
      B.duvet(1.05, w - 0.16, 0.5, 0.84, 0.06, d - 0.02);
    },
    barreaux: (B, w, d) => {
      const ir = '#2E2E34', bars = (u, v0, v1) => { for (let i = 1; i < 7; i++) B.line([[u, v0, (d * i) / 7], [u, v1, (d * i) / 7]], ir, 1.3); B.line([[u, v1, 0.07], [u, v1, d - 0.07]], ir, 2.4); B.line([[u, v0, 0.07], [u, v0, d - 0.07]], ir, 2.4); };
      B.box(0, 0.14, 0, 2.9, 0, 0.14, ir, 1.4); bars(0.07, 1, 2.75); B.box(0, 0.14, 0, 2.9, d - 0.14, d, ir, 1.4);
      B.ball(0.07, 2.98, 0.07, 0.13, BRASS); B.ball(0.07, 2.98, d - 0.07, 0.13, BRASS);
      B.box(0.14, w - 0.14, 0.72, 0.95, 0.04, d - 0.04, ir, 1);
      B.box(0.16, w - 0.16, 0.95, 1.45, 0.08, d - 0.08, '#F2EEE4', 3);
      B.pil(0.75, 1.8, d * 0.3, 0.5, 0.4, '#F2EEE4'); B.pil(0.75, 1.8, d * 0.7, 0.5, 0.4, '#C4776E');
      B.duvet(1.15, w - 0.2, 1.4, 1.86, 0, d + 0.05);
      B.box(w - 0.14, w, 0, 1.95, 0, 0.14, ir, 1.4); bars(w - 0.07, 1.05, 1.8); B.box(w - 0.14, w, 0, 1.95, d - 0.14, d, ir, 1.4);
      B.ball(w - 0.07, 2.03, 0.07, 0.12, BRASS); B.ball(w - 0.07, 2.03, d - 0.07, 0.12, BRASS);
    },
    cabane: (B, w, d) => {
      const wd = '#D7B88A', E = 3.6, R = 5.2;
      B.box(0, 0.18, 0, E, 0, 0.18, wd); B.box(w - 0.18, w, 0, E, 0, 0.18, wd);
      B.line([[0.09, E, 0.09], [w - 0.09, E, 0.09]], wd, 3);
      B.box(0.1, w - 0.1, 0, 0.42, 0.1, d - 0.1, '#BF9862', 2);
      B.box(0.14, w - 0.14, 0.42, 0.92, 0.14, d - 0.12, '#F1E8D6', 4);
      B.pil(0.75, 1.22, d * 0.32, 0.5, 0.38, '#EDE2C8'); B.pil(0.75, 1.22, d * 0.7, 0.5, 0.38, '#7FA08C');
      B.duvet(1.15, w - 0.2, 0.88, 1.3, 0.05, d - 0.02);
      B.box(0, 0.18, 0, E, d - 0.18, d, wd); B.box(w - 0.18, w, 0, E, d - 0.18, d, wd);
      for (const u of [0.09, w - 0.09]) B.line([[u, E, 0.09], [u, R, d / 2], [u, E, d - 0.09]], wd, 3);
      B.line([[0.09, R, d / 2], [w - 0.09, R, d / 2]], wd, 3.4); B.line([[0.09, E, d - 0.09], [w - 0.09, E, d - 0.09]], wd, 3);
      // une guirlande de fanions sous le toit
      const cs = ['#C4776E', '#E3BE86', '#7FA08C', '#6E7FA8'];
      for (let i = 0; i < 9; i++) { const u0 = 0.3 + (i * (w - 0.6)) / 9, u1 = u0 + (w - 0.6) / 9; B.tri([[u0, E - 0.05, d - 0.1], [u1, E - 0.05, d - 0.1], [(u0 + u1) / 2, E - 0.5, d - 0.1]], cs[i % 4]); }
    },
    baldaquin: (B, w, d) => {
      const wd = '#5A3A28', vo = '#EFE5D2';
      B.box(0, 0.16, 0, 5.9, 0, 0.16, wd); B.box(w - 0.16, w, 0, 5.9, 0, 0.16, wd);
      B.drape([[0.2, 5.75, 0.05], [w - 0.2, 5.75, 0.05], [w - 0.2, 1.1, 0.05], [0.2, 1.1, 0.05]], vo, 9);
      B.box(0.08, w - 0.08, 0.15, 1.02, 0.04, d - 0.04, wd, 2);
      B.box(0.12, w - 0.12, 1.02, 1.55, 0.1, d - 0.1, '#F4EEE2', 3);
      B.pil(0.7, 1.9, d * 0.24, 0.45, 0.4, '#F4EEE2'); B.pil(0.7, 1.9, d * 0.56, 0.45, 0.4, BRASS); B.pil(0.75, 1.85, d * 0.82, 0.42, 0.36, '#F4EEE2');
      B.duvet(1.2, w - 0.18, 1.5, 1.96, 0, d + 0.06);
      B.box(0, 0.16, 0, 5.9, d - 0.16, d, wd); B.box(w - 0.16, w, 0, 5.9, d - 0.16, d, wd);
      for (const [u0, u1] of [[0.08, 0.75], [w - 0.75, w - 0.08]]) B.drape([[u0, 5.75, d], [u1, 5.75, d], [(u0 + u1) / 2 + 0.12, 3, d], [u1 - 0.05, 0.9, d], [u0 + 0.05, 0.9, d], [(u0 + u1) / 2 - 0.12, 3, d]], vo, 5);
      B.drape([[0, 5.95, d + 0.02], [w, 5.95, d + 0.02], ...Array.from({ length: 9 }, (_, i) => [w - (i * w) / 8, i % 2 ? 5.35 : 5.6, d + 0.02])], BRASS, 6);
    },
    nuage: (B, w, d) => {
      const cl = '#F4F1EA', puffs = [];
      for (let i = 0; i < 6; i++) { const u = 0.4 + (i * (w - 0.8)) / 5; puffs.push([u, 0.85, 0.5, 0.62], [u + 0.2, 0.7, d - 0.5, 0.7]); }
      puffs.push([0.45, 1.5, d / 2, 0.62]);
      B.puffs(puffs, cl);
      B.pil(0.8, 1.62, d / 2, 0.55, 0.36, '#DCE7F0');
      B.duvet(1.25, w - 0.3, 1.18, 1.55, 0.25, d - 0.15, 10);
    },
  },
  sofa: {
    velours: (B, w, d, c) => {
      B.feet([[0.3, d - 0.25], [w - 0.3, d - 0.25]], 0.36, WD);
      B.box(0.1, w - 0.1, 0.36, 2.05, 0, 0.62, c, 10);
      B.box(0.45, w - 0.45, 0.36, 1.15, 0.5, d - 0.04, c, 7);
      B.line([[w / 2, 1.15, 0.62], [w / 2, 1.15, d - 0.05], [w / 2, 0.45, d - 0.05]], B.dk(c, 0.45), 1.2, false);
      B.pil(w * 0.72, 1.55, 0.8, 0.42, 0.42, lum(c) > 0.55 ? '#C9A23A' : '#E0B257');
      B.box(0, 0.52, 0.36, 1.55, 0.12, d, c, 9); B.box(w - 0.52, w, 0.36, 1.55, 0.12, d, c, 9);
    },
    pouf: (B, w, d, c) => {
      B.box(0.12, w - 0.12, 0.65, 1.1, 0, 0.6, c, 14);
      B.box(0.05, w - 0.05, 0, 0.72, 0.12, d - 0.05, c, 16);
      for (const tt of [0.85, d - 0.35]) for (let i = 0; i < 4; i++) B.ball(0.5 + (i * (w - 1)) / 3 + (tt > 1 ? 0.2 : 0), 0.73, tt, 0.04, B.dk(c, 0.4));
    },
    banane: (B, w, d, c) => {
      // une courbe : le dossier recule au milieu, les bouts reviennent vers nous
      const N = 12, tc = (u) => 0.2 + 0.55 * (2 * u / w - 1) ** 2, U = Array.from({ length: N + 1 }, (_, i) => (i * w) / N);
      B.feet([[0.5, tc(0.5) + 0.9], [w / 2, tc(w / 2) + 0.9], [w - 0.5, tc(w - 0.5) + 0.9]], 0.3, BRASS);
      B.poly([...U.map((u) => [u, 1.9 - 0.5 * Math.abs(2 * u / w - 1) ** 3, tc(u)]), ...U.slice().reverse().map((u) => [u, 0.35, tc(u)])], c, 3);
      B.poly([...U.map((u) => [u, 1.02, tc(u) + 0.15]), ...U.slice().reverse().map((u) => [u, 1.02, Math.min(d, tc(u) + 1.05)])], B.lt(c, 0.12), 3);
      B.poly([...U.map((u) => [u, 1.02, Math.min(d, tc(u) + 1.05)]), ...U.slice().reverse().map((u) => [u, 0.3, Math.min(d, tc(u) + 1.05)])], B.dk(c, 0.12), 3);
      B.line(U.slice(1, -1).map((u) => [u, 1.6 - 0.4 * Math.abs(2 * u / w - 1) ** 3, tc(u) + 0.02]), B.lt(c, 0.3), 1.4, false);
    },
    angle: (B, w, d, c) => {
      B.feet([[0.3, 1.5], [w - 0.3, d - 0.2]], 0.3, WD);
      B.box(0, w, 0.32, 2, 0, 0.55, c, 9);
      B.box(0.4, w - 0.05, 0.32, 1.12, 0.45, 1.65, c, 6);
      B.box(w - 1.55, w - 0.05, 0.32, 1.12, 1.6, d, c, 6);
      B.line([[w / 3, 1.12, 0.55], [w / 3, 1.12, 1.6]], B.dk(c, 0.45), 1.1, false); B.line([[(2 * w) / 3 - 0.2, 1.12, 0.55], [(2 * w) / 3 - 0.2, 1.12, 1.6]], B.dk(c, 0.45), 1.1, false);
      for (const [u, col] of [[w * 0.2, '#E3BE86'], [w * 0.45, B.lt(c, 0.35)], [w * 0.7, '#E3BE86']]) B.pil(u, 1.5, 0.75, 0.36, 0.36, col);
      B.box(0, 0.45, 0.32, 1.45, 0.1, 1.65, c, 8);
    },
    griffe: (B, w, d, c) => {
      const sisal = '#CDB58C', rope = (u0, u1, top) => { for (let v = 0.25; v < top - 0.1; v += 0.16) B.line([[u0, v, d - 0.2], [u1, v + 0.03, d - 0.2]], B.dk(sisal, 0.35), 0.9, false); };
      B.box(0.45, w - 0.55, 0.32, 1.95, 0, 0.6, c, 9);
      B.box(0.5, w - 0.6, 0.32, 1.15, 0.5, d - 0.05, c, 7);
      B.box(0, 0.5, 0, 1.6, 0.15, d - 0.15, sisal, 2); rope(0.02, 0.48, 1.6);
      B.box(0, 0.56, 1.6, 1.72, 0.08, d - 0.1, c, 4);
      B.box(w - 0.6, w, 0, 2.6, 0.15, d - 0.15, sisal, 2); rope(w - 0.58, w - 0.02, 2.6);
      B.box(w - 0.75, w, 2.6, 2.78, 0, d - 0.05, c, 5);
      B.line([[w - 0.35, 2.6, d - 0.05], [w - 0.35, 2.05, d - 0.05]], BRASS, 1, false); B.ball(w - 0.35, 1.95, d - 0.05, 0.12, '#C4776E');
      // la niche sous l'assise
      B.hole(w / 2, 0.36, d - 0.02, 0.38, 0.22);
    },
    club: (B, w, d) => {
      // un fauteuil club : dossier en tonneau qui descend en courbe vers des accoudoirs roulés, assise rebondie
      const c = '#9A5B33', N = 10, arc = (u0, u1, v0, v1, k) => Array.from({ length: N + 1 }, (_, i) => { const u = u0 + ((u1 - u0) * i) / N, x = (2 * (u - u0)) / (u1 - u0) - 1; return [u, v1 - k * x * x]; }).concat([[u1, v0], [u0, v0]]);
      B.feet([[0.3, 0.3], [w - 0.3, 0.3], [0.3, d - 0.25], [w - 0.3, d - 0.25]], 0.26, '#3E2618');
      // le dossier : une épaisseur (derrière) puis sa face, au sommet arrondi qui rejoint les accoudoirs
      B.poly(arc(0.05, w - 0.05, 0.26, 2.05, 0.62).map(([u, v]) => [u, v, 0.08]), B.dk(c, 0.18), 12);
      B.poly(arc(0.12, w - 0.12, 0.26, 1.98, 0.58).map(([u, v]) => [u, v, 0.6]), c, 12);
      // l'assise : un gros coussin, et le bourrelet de devant
      B.box(0.52, w - 0.52, 0.26, 0.95, 0.55, d - 0.02, B.dk(c, 0.06), 9);
      B.box(0.5, w - 0.5, 0.95, 1.18, 0.6, d - 0.08, c, 12);
      // les accoudoirs : bas, avec un rouleau qui déborde un peu, et une rangée de clous dorés
      for (const [u0, u1] of [[0, 0.56], [w - 0.56, w]]) {
        B.box(u0 + 0.03, u1 - 0.03, 0.26, 1.18, 0.5, d - 0.02, B.dk(c, 0.05), 8);
        B.box(u0, u1, 1.1, 1.42, 0.42, d + 0.02, c, 13);
        for (let i = 0; i <= 5; i++) B.ball(u0 + 0.07 + ((u1 - u0 - 0.14) * i) / 5, 1.05, d - 0.01, 0.028, BRASS);
      }
      B.shine(w * 0.4, 1.68, 0.61, c); B.shine(w * 0.45, 1.1, d - 0.12, c);
    },
    chesterfield: (B, w, d) => {
      const c = '#5E1F1D';
      B.feet([[0.3, d - 0.25], [w - 0.3, d - 0.25], [w / 2, d - 0.25]], 0.3, '#3A2218');
      B.box(0.15, w - 0.15, 0.3, 2.05, 0, 0.62, c, 9);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) if ((i + r) % 2 === 0) B.ball(0.45 + (i * (w - 0.9)) / 8, 1.3 + r * 0.25, 0.64, 0.035, B.dk(c, 0.5));
      for (let i = 0; i < 3; i++) B.box(0.6 + (i * (w - 1.2)) / 3 + 0.02, 0.6 + ((i + 1) * (w - 1.2)) / 3 - 0.02, 0.3, 1.15, 0.55, d - 0.05, c, 6);
      for (const [u0, u1] of [[0, 0.62], [w - 0.62, w]]) {
        B.box(u0, u1, 0.3, 1.95, 0.1, d, c, 12);
        for (let r = 0; r < 4; r++) B.ball((u0 + u1) / 2 + (r % 2 ? 0.1 : -0.1), 0.6 + r * 0.32, d + 0.01, 0.035, B.dk(c, 0.5));
      }
    },
  },
  table: {
    basse: (B, w, d) => {
      const c = '#CFA273', leg = B.dk(WD, 0.15);
      for (const [u, t] of [[0.2, 0.15], [w - 0.2, 0.15], [0.2, d - 0.15], [w - 0.2, d - 0.15]]) B.box(u - 0.07, u + 0.07, 0, 0.9, t - 0.07, t + 0.07, leg, 2);
      B.box(0, w, 0.9, 1.08, 0, d, c, 4);
    },
    bureau: (B, w, d, c) => {
      const ch = '#6E4A33';
      B.box(w / 2 - 0.42, w / 2 + 0.42, 0.95, 2.25, -0.98, -0.86, ch, 2); // la chaise, derrière
      B.box(w / 2 - 0.42, w / 2 + 0.42, 0.82, 0.95, -0.98, -0.2, ch, 2);
      B.box(0, 0.85, 0, 1.6, 0.03, d - 0.03, c, 2);
      B.box(w - 0.14, w, 0, 1.6, 0.05, 0.19, c, 1.4); B.box(w - 0.14, w, 0, 1.6, d - 0.19, d - 0.05, c, 1.4);
      B.box(-0.05, w + 0.05, 1.6, 1.75, -0.02, d + 0.02, c, 2);
      B.drawer(0.08, 0.77, 0.88, 1.5, d - 0.03, c); B.drawer(0.08, 0.77, 0.12, 0.8, d - 0.03, c);
    },
    ronde: (B, w, d) => {
      const c = '#B98450';
      // un tabouret, derrière : trois pieds fins et une assise ronde
      for (const [du, dt] of [[-0.28, -0.12], [0.28, -0.12], [0, 0.2]]) B.box(w / 2 + du - 0.04, w / 2 + du + 0.04, 0, 0.86, -0.55 + dt - 0.04, -0.55 + dt + 0.04, '#7A5236', 1.2);
      B.cyl(w / 2, -0.55, 0.4, 0.86, 0.95, '#7A5236');
      B.cyl(w / 2, d / 2, 0.55, 0, 0.12, c);
      B.box(w / 2 - 0.1, w / 2 + 0.1, 0.12, 1.48, d / 2 - 0.1, d / 2 + 0.1, c, 3);
      B.cyl(w / 2, d / 2, 0.9, 1.46, 1.6, c);
    },
    verre: (B, w, d) => {
      for (const [u, t] of [[0.1, 0.1], [w - 0.1, 0.1], [0.1, d - 0.1], [w - 0.1, d - 0.1]]) B.box(u - 0.04, u + 0.04, 0, 1.2, t - 0.04, t + 0.04, BRASS, 1.4);
      B.box(0.05, w - 0.05, 1.12, 1.2, 0.05, d - 0.05, BRASS, 1);
      B.glass(-0.06, w + 0.06, 1.2, 1.3, -0.06, d + 0.06);
    },
  },
  store: {
    classique: (B, w, d, c) => {
      B.feet([[0.15, d - 0.1], [w - 0.15, d - 0.1]], 0.15, B.dk(c, 0.4));
      B.box(0, w, 0.15, 2.55, 0, d, c, 2);
      B.box(-0.05, w + 0.05, 2.55, 2.68, -0.03, d + 0.05, B.dk(c, 0.12), 2);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) B.drawer(0.1 + i * (w / 2 - 0.05), w / 2 - 0.05 + i * (w / 2 - 0.05), 0.3 + r * 0.75, 0.95 + r * 0.75, d, c);
    },
    buffet: (B, w, d, c) => {
      for (const [u, t] of [[0.2, 0.15], [w - 0.2, 0.15], [0.2, d - 0.15], [w - 0.2, d - 0.15]]) B.box(u - 0.05, u + 0.05, 0, 0.5, t - 0.05, t + 0.05, B.dk(c, 0.4), 1.4);
      B.box(0, w, 0.5, 1.62, 0, d, c, 2);
      const q = w / 4;
      B.slats(0.08, q - 0.04, 0.6, 1.5, d, c); B.slats(3 * q + 0.04, w - 0.08, 0.6, 1.5, d, c);
      B.drawer(q + 0.04, 3 * q - 0.04, 1.08, 1.5, d, c); B.drawer(q + 0.04, 3 * q - 0.04, 0.6, 1.02, d, c);
    },
    haute: (B, w, d, c) => {
      B.feet([[0.12, d - 0.1], [w - 0.12, d - 0.1]], 0.12, B.dk(c, 0.4));
      B.box(0, w, 0.12, 3.78, 0, d, c, 2);
      B.box(-0.07, w + 0.07, 3.78, 3.92, -0.04, d + 0.07, B.dk(c, 0.12), 2);
      for (let r = 0; r < 5; r++) B.drawer(0.1, w - 0.1, 0.25 + r * 0.7, 0.85 + r * 0.7, d, c, 2);
    },
  },
};

// La pièce entière. home : voir homeOf (home.js). opt.only : une partie seulement, sur fond vide (vignettes) ;
// opt.zone : un seul meuble, pour le reposer devant le chat assis derrière.
function draw(home, phase, opt = {}) {
  const { amb, on, night, t, dk, lt, plant, flame, catHead, OBJ, FLOOR } = paint(phase);
  const { only, zone: alone } = opt, want = (c) => !alone && (!only || only === c);
  const o = [], add = (...a) => o.push(...a);
  // Un meuble : des faces, un seul contour derrière toutes, bords arrondis (r).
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
  const wall0 = (WALLS[home.wall] || WALLS.base).c, wall = t(wall0), bx = (BAYS[home.win] || BAYS.c).x, WX0 = bx - WIN.w / 2, WX1 = bx + WIN.w / 2;
  const hole = path([[WX0, WIN.y0, 8], [WX1, WIN.y0, 8], [WX1, WIN.y1, 8], [WX0, WIN.y1, 8]].map((p) => pr(...p)));
  const pil = (x, y, z, w, h, c, pat) => {
    const [a, b] = see(pr(x, y, z)), X = w * k(z), Y = h * k(z), i = nid();
    see([a - X, b - Y * 1.1]); see([a + X, b + Y]);
    const d = sm([[a - X, b - Y], [a, b - Y * 1.12], [a + X, b - Y], [a + X * 0.93, b], [a + X, b + Y * 0.8], [a, b + Y], [a - X, b + Y * 0.8], [a - X * 0.93, b]]);
    let sq = ''; if (pat) for (let j = 0; j < 24; j++) if ((j + Math.floor(j / 6)) % 2) sq += `M${f1(a - X + (j % 6) * X / 3)} ${f1(b - Y * 1.1 + Math.floor(j / 6) * Y * 0.55)}h${f1(X / 3)}v${f1(Y * 0.55)}h${f1(-X / 3)}Z`;
    return S(d, LINE, 2.4) + P(d, t(c)) + `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${sq ? P(sq, t(pat), 0.6) : ''}${soft(f1(a - X * 0.3), f1(b - Y * 0.5), f1(X), f1(Y * 0.8), '#FFF3E0', 0.35, 0.1)}${soft(f1(a + X * 0.5), f1(b + Y * 0.9), f1(X * 1.2), f1(Y * 0.7), '#14201A', 0.3, 0.1)}</g>`;
  };

  // Un meuble posé dans sa zone.
  function piece(zone, id) {
    const it = itemOf(id), sp = specOf(id), f = frame(zone, sp), L = [], col = tintOf(home, id);
    const P3 = (u, v, tt) => see(pr(...f(u, v, tt))), K3 = (u, v, tt) => k(f(u, v, tt)[2]);
    const fill = (d, c, r = 1.2, op) => L.push({ d, c, r, op });
    const B = {
      dk, lt,
      box(u0, u1, v0, v1, t0, t1, c, r = 1.2) { const a = f(u0, v0, t0), b = f(u1, v1, t1); cube(Math.min(a[0], b[0]), Math.max(a[0], b[0]), v0, v1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), c).forEach(([d, cc]) => fill(d, cc, r)); },
      poly(pts, c, r = 1.2) { const q = pts.map((p) => P3(...p)); if (faces) faces.push(q); fill(sm(q), t(c), r); },
      tri(pts, c) { const q = pts.map((p) => P3(...p)); if (faces) faces.push(q); fill(path(q), t(c), 1); },
      drape(pts, c, folds) {
        const q = pts.map((p) => P3(...p)), d = sm(q), _f = faces && faces.push(q), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1]));
        let fl = ''; for (let i = 1; i < folds; i++) { const x = x0 + ((x1 - x0) * i) / folds; fl += `M${f1(x)} ${f1(y0 + 3)} Q${f1(x + 2)} ${f1((y0 + y1) / 2)} ${f1(x - 1)} ${f1(y1 - 2)}`; }
        const i = nid(); fill(d, t(c), 1.4); L.push({ raw: `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${S(fl, dk(t(c), 0.25), 2, 0.5)}</g>` });
      },
      line(pts, c, w = 1.2, out = true) { const q = pts.map((p) => P3(...p)), d = 'M' + q.map((p) => p.map(f1).join(' ')).join(' L');
        if (faces) for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1], [x, y] = q[i], L2 = Math.hypot(x - a, y - b) || 1, e = Math.max(4, w * 2), nx = (-(y - b) / L2) * e, ny = ((x - a) / L2) * e; faces.push([[a + nx, b + ny], [x + nx, y + ny], [x - nx, y - ny], [a - nx, b - ny]]); } L.push({ line: d, c: t(c), w, out }); },
      ball(u, v, tt, r, c) { const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt); if (faces) faces.push([[a - R, b - R], [a + R, b - R], [a + R, b + R], [a - R, b + R]]); L.push({ raw: `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(R + 0.6)}" fill="${LINE}" opacity=".7"/><circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(R)}" fill="${t(c)}"/>` + (R > 2 ? soft(f1(a - R * 0.3), f1(b - R * 0.3), f1(R * 0.5), f1(R * 0.4), '#FFFFFF', 0.5, 0.2) : '') }); },
      star(u, v, tt, r, c) { const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt); L.push({ raw: S('M' + Array.from({ length: 10 }, (_, e) => `${f1(a + Math.sin(e * 0.628) * R * (e % 2 ? 0.45 : 1))} ${f1(b - Math.cos(e * 0.628) * R * (e % 2 ? 0.45 : 1))}`).join('L') + 'Z', LINE, 1.6) + P('M' + Array.from({ length: 10 }, (_, e) => `${f1(a + Math.sin(e * 0.628) * R * (e % 2 ? 0.45 : 1))} ${f1(b - Math.cos(e * 0.628) * R * (e % 2 ? 0.45 : 1))}`).join('L') + 'Z', t(c)) }); },
      pil(u, v, tt, w, h, c, pat) { const p = f(u, v, tt); L.push({ raw: pil(p[0], p[1], p[2], w, h, c, pat) }); },
      // Des boules qui se fondent en une seule forme (un nuage) : tous les contours, puis tous les remplissages.
      puffs(list, c) { list.forEach(([u, v, tt, r]) => { const [a, b] = P3(u, v, tt), R = r * K3(u, v, tt); if (faces) faces.push([[a - R, b - R], [a + R, b - R], [a + R, b + R], [a - R, b + R]]); see([a - R, b - R]); see([a + R, b + R]); fill(`M${f1(a - R)} ${f1(b)} a${f1(R)} ${f1(R * 0.82)} 0 1 0 ${f1(2 * R)} 0 a${f1(R)} ${f1(R * 0.82)} 0 1 0 ${f1(-2 * R)} 0Z`, t(c), 1); }); L.push({ raw: '' }); },
      feet(list, h, c) { list.forEach(([u, tt]) => B.box(u - 0.08, u + 0.08, 0, h, tt - 0.08, tt + 0.08, c, 1.4)); },
      cyl(u, tt, r, v0, v1, c) {
        const p = f(u, 0, tt), [a, b1] = see(pr(p[0], v1, p[2])), [, b0] = pr(p[0], v0, p[2]), R = r * k(p[2]), ry = Math.abs(pr(p[0], v1, p[2] - r)[1] - pr(p[0], v1, p[2] + r)[1]) / 2, ry0 = Math.abs(pr(p[0], v0, p[2] - r)[1] - pr(p[0], v0, p[2] + r)[1]) / 2;
        see([a - R, b1 - ry]); see([a + R, b0 + ry0]);
        if (faces) faces.push([[a - R, b1 - ry], [a + R, b1 - ry], [a + R, b0 + ry0], [a - R, b0 + ry0]]);
        fill(`M${f1(a - R)} ${f1(b1)} L${f1(a - R)} ${f1(b0)} A${f1(R)} ${f1(ry0)} 0 0 0 ${f1(a + R)} ${f1(b0)} L${f1(a + R)} ${f1(b1)} Z`, dk(t(c), 0.15), 1.4);
        if (v1 < EYE) fill(`M${f1(a - R)} ${f1(b1)} a${f1(R)} ${f1(ry)} 0 1 0 ${f1(2 * R)} 0 a${f1(R)} ${f1(ry)} 0 1 0 ${f1(-2 * R)} 0Z`, lt(t(c), 0.16), 1.4);
      },
      glass(u0, u1, v0, v1, t0, t1) {
        const a = f(u0, v0, t0), b = f(u1, v1, t1), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[2], b[2]), z1 = Math.max(a[2], b[2]);
        const top = quad([[x0, v1, z0], [x1, v1, z0], [x1, v1, z1], [x0, v1, z1]]), fr = quad([[x0, v0, z0], [x1, v0, z0], [x1, v1, z0], [x0, v1, z0]]);
        L.push({ raw: P(top, t('#A9CFCB'), 0.42) + P(fr, t('#6E9C98'), 0.6) + S(top + fr, t('#E8F4F2'), 1, 0.8) + S(ln([x0 + 0.3, v1, z1 - 0.2], [x0 + 0.9, v1, z0 + 0.2]), '#FFFFFF', 1.4, 0.5) });
      },
      // La façade : un tiroir, des lattes, une niche.
      drawer(u0, u1, v0, v1, tt, c, knobs = 1) {
        const q = path([P3(u0, v0, tt + 0.01), P3(u1, v0, tt + 0.01), P3(u1, v1, tt + 0.01), P3(u0, v1, tt + 0.01)]), [a, b] = P3((u0 + u1) / 2, (v0 + v1) / 2, tt);
        L.push({ raw: P(q, lt(t(c), 0.12)) + S(q, dk(t(c), 0.5), 0.8, 0.55) + (knobs === 2 ? [-1, 1].map((s) => { const [x, y] = P3((u0 + u1) / 2 + s * (u1 - u0) * 0.25, (v0 + v1) / 2, tt); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="${t(BRASS)}"/>`; }).join('') : `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="${t(BRASS)}"/>`) });
      },
      slats(u0, u1, v0, v1, tt, c) { let s = ''; for (let i = 1; i < 6; i++) { const u = u0 + ((u1 - u0) * i) / 6; s += 'M' + P3(u, v0, tt + 0.01).map(f1).join(' ') + ' L' + P3(u, v1, tt + 0.01).map(f1).join(' '); } B.drawer(u0, u1, v0, v1, tt, c); L.push({ raw: S(s, dk(t(c), 0.45), 0.9, 0.6) }); },
      hole(u, v, tt, rx, ry) { const [a, b] = P3(u, v, tt), K = K3(u, v, tt); L.push({ raw: P(`M${f1(a - rx * K)} ${f1(b)} V${f1(b - ry * K * 2)} a${f1(rx * K)} ${f1(rx * K)} 0 0 1 ${f1(2 * rx * K)} 0 V${f1(b)}Z`, '#1E1612', 0.9) }); },
      shine(u, v, tt, c) { const [a, b] = P3(u, v, tt); L.push({ raw: soft(f1(a), f1(b), f1(0.35 * K3(u, v, tt)), f1(0.12 * K3(u, v, tt)), lt(t(c), 0.6), 0.55, 0.2) }); },
      duvet(u0, u1, v0, v1, t0, t1, r = 5) {
        const du = DUVETS[home.duvet] || DUVETS.bleu, c = du.c, m = du.m ? t(du.m) : lt(t(c), 0.6);
        B.box(u0, u1, v0, v1, t0, t1, c, r);
        B.box(u0 - 0.05, u0 + 0.35, v1 - 0.06, v1 + 0.05, t0, t1, lt(c, 0.45), r); // le revers
        if (!du.motif) return;
        let pat = '';
        if (du.motif === 'carreaux') {
          for (let i = 0; u0 + 0.6 + i * 0.6 < u1; i++) pat += path([P3(u0 + 0.6 + i * 0.6, v1, t0), P3(u0 + 0.78 + i * 0.6, v1, t0), P3(u0 + 0.78 + i * 0.6, v1, t1), P3(u0 + 0.6 + i * 0.6, v1, t1)]) + path([P3(u0 + 0.6 + i * 0.6, v0, t1), P3(u0 + 0.78 + i * 0.6, v0, t1), P3(u0 + 0.78 + i * 0.6, v1, t1), P3(u0 + 0.6 + i * 0.6, v1, t1)]);
          for (let j = 0; j < 3; j++) { const tt = t0 + ((t1 - t0) * (j + 0.6)) / 3.2; pat += path([P3(u0 + 0.4, v1, tt), P3(u1, v1, tt), P3(u1, v1, tt + 0.15), P3(u0 + 0.4, v1, tt + 0.15)]); }
          L.push({ raw: P(pat, m, 0.45) });
          return;
        }
        for (let i = 0; u0 + 0.75 + i * 0.75 < u1; i++) for (let j = 0; j < 3; j++) {
          const tt = t0 + ((t1 - t0) * (j + 0.5)) / 3, [x, y] = P3(u0 + 0.75 + i * 0.75 + (j % 2) * 0.3, v1, tt), s = K3(u0, v1, tt) * 0.16;
          if (du.motif === 'etoiles') { pat += P('M' + Array.from({ length: 8 }, (_, e) => `${f1(x + Math.cos(e * 0.785) * s * (e % 2 ? 0.42 : 1.15))} ${f1(y + Math.sin(e * 0.785) * s * (e % 2 ? 0.26 : 0.7))}`).join('L') + 'Z', m, 0.85); continue; }
          for (let e = 0; e < 5; e++) pat += `<ellipse cx="${f1(x + Math.cos(e * 1.257) * s)}" cy="${f1(y + Math.sin(e * 1.257) * s * 0.55)}" rx="${f1(s * 0.72)}" ry="${f1(s * 0.42)}" fill="${m}" opacity=".8"/>`;
          pat += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(s * 0.5)}" ry="${f1(s * 0.3)}" fill="${t('#F0C070')}"/>`;
        }
        L.push({ raw: pat });
      },
    };
    if (it.cat.id === 'floor') { const p = f(sp.w / 2, 0, sp.d / 2), [a, b] = see(pr(...p)), s = floorScale(p[2]); see([a - 50 * s, b - (sp.tall ? 160 : 70) * s]); see([a + 50 * s, b + 6]); add(soft(f1(a + 3), f1(b), f1(46 * s), f1(8 * s), SH, 0.5, 0.45), g(a, b, s, FLOOR[it.k]())); return; }
    MODELS[it.cat.id][it.k](B, sp.w, sp.d, col);
    add(L.filter((x) => x.d || (x.line && x.out)).map((x) => (x.d ? `<path d="${x.d}" fill="${LINE}" stroke="${LINE}" stroke-width="${x.r + 2.2}" stroke-linejoin="round"/>` : S(x.line, LINE, x.w + 2.2))).join(''));
    add(L.map((x) => (x.d ? `<path d="${x.d}" fill="${x.c}" stroke="${x.c}" stroke-width="${x.r}" stroke-linejoin="round"${x.op ? ` opacity="${x.op}"` : ''}/>` : x.line ? S(x.line, x.c, x.w) : x.raw)).join(''));
    // ce qui est posé dessus
    const ob = itemOf((home.on || {})[zone]);
    if (ob) { const y = (SURF[it.cat.id] || {})[it.k] || 0, p = f(sp.w / 2, y, sp.d / 2), [a, b] = see(pr(...p)), s = objScale(p[2]); add(soft(f1(a + 2), f1(b), f1(15 * s), f1(4 * s), SH, 0.35, 0.3), g(a, b, s, OBJ[ob.k]())); }
  }

  if (want('shell')) shell();
  if (want('rug')) rug();
  if (!only || only === 'piece') {
    for (const z of drawOrder(home)) {
      if (alone && !alone.includes(z)) continue;
      const id = (home.at || {})[z], sp = specOf(id);
      if (!sp) continue;
      if (!alone && sp.cat !== 'floor') shadow(...footprint(z, sp), 0.42);
      piece(z, id);
    }
  }
  if (!only && !alone) {
    add(hang(34, 26, 1, 11), hang(528, 22, 0.95, 17));
    if (!night) grad(lin(0, 280, 0, 420, [[0, phase === 'dusk' ? '#FFB07A' : '#FFF0C0', 0.26], [1, '#FFF0C0', 0]]), quad([[WX0, 0, 7.9], [WX1, 0, 7.9], [WX1 + 0.4 * Math.sign(bx || 1), 0, 1.2], [WX0 + 0.4 * Math.sign(bx || 1), 0, 1.2]]));
    const i = nid(); // coins un peu plus sombres
    add(`<radialGradient id="${i}" cx=".5" cy=".52" r=".75"><stop offset=".5" stop-color="#050E0A" stop-opacity="0"/><stop offset="1" stop-color="#050E0A" stop-opacity="${night ? 0.55 : 0.32}"/></radialGradient><rect width="${W}" height="${H}" fill="url(#${i})"/>`);
  }

  function shell() {
    const fl = t('#9C6B45'), light = lum(wall0) > 0.55 ? 0.7 : 1; // mur clair : des coins moins sombres
    grad(lin(0, 30, 0, 290, [[0, dk(wall, 0.24 * light), 1], [0.5, wall, 1], [1, lt(wall, 0.1), 1]]), `M0 0H${W}V${H}H0Z ${hole}`, true);
    grad(lin(0, 0, pr(-XW, 0, 8)[0], 0, [[0, dk(wall, 0.42 * light), 1], [1, dk(wall, 0.2 * light), 1]]), quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 10, 8], [-XW, 10, -4]]));
    grad(lin(W, 0, pr(XW, 0, 8)[0], 0, [[0, dk(wall, 0.3 * light), 1], [1, dk(wall, 0.12 * light), 1]]), quad([[XW, 0, -4], [XW, 0, 8], [XW, 10, 8], [XW, 10, -4]]));
    motif();
    add(P(quad([[-XW, 10, -4], [XW, 10, -4], [XW, 10, 8], [-XW, 10, 8]]), dk(wall, 0.46 * light)));
    grad(lin(0, 279, 0, 420, [[0, dk(fl, 0.3), 1], [0.35, fl, 1], [1, dk(fl, 0.12), 1]]), quad([[-XW, 0, -4], [XW, 0, -4], [XW, 0, 8], [-XW, 0, 8]]));
    let pl = '';
    for (let i = -6; i <= 6; i++) { pl += ln([i, 0, -3], [i, 0, 8]); for (const z of [(i * 3 + 24) % 8, (i * 3 + 28) % 8]) pl += ln([i, 0, z], [i + 1, 0, z]); }
    add(S(pl, dk(fl, 0.4), 0.9, 0.55));
    add(P(quad([[-XW, 0, 8], [XW, 0, 8], [XW, 0.5, 8], [-XW, 0.5, 8]]), lt(wall, 0.28)), P(quad([[-XW, 0, -4], [-XW, 0, 8], [-XW, 0.5, 8], [-XW, 0.5, -4]]), dk(wall, 0.08)), P(quad([[XW, 0, -4], [XW, 0, 8], [XW, 0.5, 8], [XW, 0.5, -4]]), wall));

    // ---------- la fenêtre : cadre, croisillons, appui, rideaux ----------
    const frame0 = t('#F1E9DA'), fx0 = WX0 - 0.2, fx1 = WX1 + 0.2, mid = (WX0 + WX1) / 2, ym = WIN.y0 + (WIN.y1 - WIN.y0) * 0.62;
    add(`<path d="${quad([[fx0, WIN.y0 - 0.2, 8], [fx1, WIN.y0 - 0.2, 8], [fx1, WIN.y1 + 0.2, 8], [fx0, WIN.y1 + 0.2, 8]])} ${hole}" fill="${frame0}" fill-rule="evenodd" stroke="${LINE}" stroke-width="1.6"/>`);
    add(S(ln([mid, WIN.y0, 8], [mid, WIN.y1, 8]) + ln([WX0, ym, 8], [WX1, ym, 8]), LINE, 4.4), S(ln([mid, WIN.y0, 8], [mid, WIN.y1, 8]) + ln([WX0, ym, 8], [WX1, ym, 8]), frame0, 2.6));
    add(S(hole, dk(frame0, 0.4), 0.8, 0.6));
    const [gx, gy] = pr(WX0, WIN.y1, 8);
    add(P(`M${f1(gx + 5)} ${f1(gy + 2)} h14 l-20 46 h-8 Z`, '#FFFFFF', night ? 0.05 : 0.12));
    const sill = cube(fx0 - 0.15, fx1 + 0.15, WIN.y0 - 0.42, WIN.y0 - 0.2, 7.5, 8, '#F1E9DA');
    add(sill.map(([d]) => `<path d="${d}" fill="${LINE}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>`).join(''), sill.map(([d, c]) => P(d, c)).join(''));
    const cu = t('#EFE2C4');
    const curt = (a, b) => {
      const [x0, y0] = pr(a, 8.7, 7.8), [x1, y1] = pr(b, WIN.y0 - 0.6, 7.8), w = x1 - x0, ym2 = (y0 + y1) / 2;
      const d = `M${f1(x0)} ${f1(y0)} H${f1(x1)} Q${f1(x1 - 1.5)} ${f1(ym2)} ${f1(x1 + 1)} ${f1(y1)} q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.34)} 0 q${f1(-w * 0.17)} 2.5 ${f1(-w * 0.38)} 0 Q${f1(x0 + 1.5)} ${f1(ym2)} ${f1(x0)} ${f1(y0)}Z`;
      add(S(d, LINE, 1.6));
      grad(lin(f1(x0), 0, f1(x1), 0, [[0, dk(cu, 0.2), 1], [0.16, lt(cu, 0.15), 1], [0.36, dk(cu, 0.14), 1], [0.54, lt(cu, 0.15), 1], [0.74, dk(cu, 0.14), 1], [0.9, lt(cu, 0.1), 1], [1, dk(cu, 0.16), 1]]), d);
    };
    curt(WX0 - 0.95, WX0 - 0.1); curt(WX1 + 0.1, WX1 + 0.95);
    add(S(ln([WX0 - 1.2, 8.8, 7.8], [WX1 + 1.2, 8.8, 7.8]), LINE, 4), S(ln([WX0 - 1.2, 8.8, 7.8], [WX1 + 1.2, 8.8, 7.8]), t('#C79A5E'), 2.4));

    // ---------- murs : photos, guirlande ----------
    const pic = (x, z0, z1, y0, y1, c, d) => {
      const p = (a, b) => [x, y0 + (y1 - y0) * b, z0 + (z1 - z0) * a], q4 = (m) => quad([p(m, m), p(1 - m, m), p(1 - m, 1 - m), p(m, 1 - m)]);
      add(S(q4(0), LINE, 1.6), P(q4(0), t('#F3E3D3')), P(q4(0.1), t(c)), P(quad([p(0.1, 0.1), p(0.9, 0.1), p(0.9, 0.34), p(0.6, 0.6), p(0.35, 0.32), p(0.1, 0.5)]), t(d)));
    };
    for (const a of [[5, 5.8, 6.3, 7.8, '#EBCB9A', '#B4583F'], [6.1, 6.9, 5.2, 6.7, '#8FB4C4', '#5C7F6C'], [3.4, 4.6, 5.9, 7.8, '#9DBFC6', '#2F4A63']]) pic(-XW, ...a);
    for (const a of [[3.5, 4.4, 6.5, 7.9, '#F0C68E', '#3F6350'], [5.3, 6.2, 6.4, 7.8, '#E9CE96', '#A9503F']]) pic(XW, ...a);
    {
      let d = ''; const bs = [];
      for (let i = 0; i <= 60; i++) {
        const x = -6.5 + i * (13 / 60), [a, b] = pr(x, 9.35 - 0.55 * Math.abs(Math.sin((x + 6.6) * 0.72)), 7.95);
        d += (i ? 'L' : 'M') + f1(a) + ' ' + f1(b); if (i % 4 === 2) bs.push([a, b + 2]);
      }
      add(S(d, dk(wall, 0.5), 0.8, 0.8), bs.map(([a, b]) => soft(f1(a), f1(b), 9, 9, '#FFD27E', on ? 0.5 : 0.25, 0.05) + `<circle cx="${f1(a)}" cy="${f1(b)}" r="1.7" fill="#FFE9B0"/>`).join(''));
    }
  }

  // Le motif du mur, dans la perspective, sur les trois murs ; il contourne la fenêtre.
  function motif() {
    const m = home.wall, W3 = (w, a, b) => (w === 'b' ? [a, b, 8] : [w === 'l' ? -XW : XW, b, a]);
    const span = (w) => (w === 'b' ? [-XW, XW] : [-3, 8]);
    const wq = (w, a0, a1, b0, b1) => quad([W3(w, a0, b0), W3(w, a1, b0), W3(w, a1, b1), W3(w, a0, b1)]);
    const wl = (w, a0, b0, a1, b1) => ln(W3(w, a0, b0), W3(w, a1, b1));
    // une petite forme (en unités du mur, y vers le bas) posée à plat sur le mur
    const at = (w, a, b, s) => { const p = pr(...W3(w, a, b)), q = pr(...W3(w, a + 0.01, b)), K = k(W3(w, a, b)[2]); return (x, y) => [p[0] + ((q[0] - p[0]) / 0.01) * x * s, p[1] + ((q[1] - p[1]) / 0.01) * x * s + K * y * s]; };
    const shape = (T, pts) => sm(pts.map(([x, y]) => T(x, y)));
    const id = nid(), c = (fn) => { o.push(fn); };
    const clip = ['b', 'l', 'r'].map((w) => (w === 'b'
      ? wq(w, -XW, WX0 - 0.2, 0.5, 10) + wq(w, WX1 + 0.2, XW, 0.5, 10) + wq(w, WX0 - 0.2, WX1 + 0.2, 0.5, WIN.y0 - 0.2) + wq(w, WX0 - 0.2, WX1 + 0.2, WIN.y1 + 0.2, 10)
      : wq(w, -4, 8, 0.5, 10))).join(' ');
    const begin = `<clipPath id="${id}"><path d="${clip}"/></clipPath><g clip-path="url(#${id})">`;
    let inner = '';
    const each = (step, bstep, fn, off = 0.5) => { for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); let r = 0; for (let b = 0.9; b < 10; b += bstep, r++) for (let a = a0 + (r % 2) * step * off; a < a1; a += step) fn(w, a, b, r); } };
    if (m === 'raye' || m === 'larges') {
      const [p, wd] = m === 'raye' ? [0.78, 0.34] : [1.3, 0.62]; let d = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); for (let a = a0; a < a1; a += p) d += wq(w, a, a + wd, 0.5, 10); }
      inner += P(d, m === 'raye' ? lt(wall, 0.22) : t('#F1E4C4'), m === 'raye' ? 0.5 : 0.85);
    }
    if (m === 'lambris') {
      const y = 2.4; let d = '', panel = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); panel += wq(w, a0, a1, 0.5, y); for (let a = a0; a < a1; a += 0.7) d += wl(w, a, 0.5, a, y); d += wl(w, a0, y, a1, y); }
      inner += P(panel, dk(wall, 0.16)) + S(d, dk(wall, 0.5), 1, 0.6);
    }
    if (m === 'boisclair') {
      let d = '', alt = '', knot = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); let i = 0; for (let a = a0; a < a1; a += 0.62, i++) { d += wl(w, a, 0.5, a, 10); if (i % 3 === 1) alt += wq(w, a, a + 0.62, 0.5, 10); if (i % 4 === 2) { const T = at(w, a + 0.3, 2 + ((i * 3.7) % 6), 0.09); knot += shape(T, [[-1, 0], [0, -0.6], [1, 0], [0, 0.6]]); } } }
      inner += P(alt, lt(wall, 0.12), 0.7) + S(d, dk(wall, 0.35), 1, 0.7) + P(knot, dk(wall, 0.3), 0.7);
    }
    if (m === 'metro' || m === 'briques') {
      const [tw, th] = m === 'metro' ? [0.72, 0.36] : [1, 0.44]; let d = '', var1 = '', var2 = '';
      for (const w of ['b', 'l', 'r']) {
        const [a0, a1] = span(w);
        for (let r = 0, b = 0.5; b < 10; b += th, r++) {
          d += wl(w, a0, b, a1, b);
          for (let a = a0 - (r % 2) * tw * 0.5, i = 0; a < a1; a += tw, i++) { d += wl(w, a, b, a, b + th); if (m === 'briques' && (i * 7 + r * 3) % 5 === 0) var1 += wq(w, a + 0.04, a + tw - 0.04, b + 0.04, b + th - 0.04); if (m === 'briques' && (i * 5 + r * 2) % 7 === 0) var2 += wq(w, a + 0.04, a + tw - 0.04, b + 0.04, b + th - 0.04); }
        }
      }
      inner += m === 'metro' ? S(d, dk(wall, 0.2), 1, 0.8) + P(var1, '#FFFFFF', 0.1) : P(var1, dk(wall, 0.18), 0.8) + P(var2, lt(wall, 0.12), 0.8) + S(d, lt(wall, 0.42), 1.3, 0.85);
    }
    if (m === 'beton') {
      let d = '', dots = '';
      for (const w of ['b', 'l', 'r']) { const [a0, a1] = span(w); for (let a = a0; a < a1; a += 2.4) d += wl(w, a, 0.5, a, 10); for (let b = 1.9; b < 10; b += 1.6) d += wl(w, a0, b, a1, b); for (let a = a0 + 0.5; a < a1; a += 1.2) for (let b = 1.1; b < 10; b += 1.6) dots += shape(at(w, a, b, 0.07), [[-1, 0], [0, -1], [1, 0], [0, 1]]); }
      for (const [x, y, a, b] of [[150, 120, 70, 40], [400, 90, 60, 30], [80, 200, 40, 60], [480, 210, 40, 70]]) inner += soft(x, y, a, b, lt(wall, 0.25), 0.35, 0.05);
      inner += S(d, dk(wall, 0.18), 0.9, 0.6) + P(dots, dk(wall, 0.35), 0.8);
    }
    if (m === 'fleuri') {
      let pet = '', mid = '', leaf = '';
      each(0.95, 0.85, (w, a, b) => {
        const T = at(w, a, b, 0.13);
        for (let e = 0; e < 5; e++) { const ang = e * 1.257, cx = Math.cos(ang) * 0.95, cy = Math.sin(ang) * 0.95; pet += shape(T, [[cx - 0.6, cy], [cx, cy - 0.6], [cx + 0.6, cy], [cx, cy + 0.6]]); }
        mid += shape(T, [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]);
        leaf += shape(T, [[1.2, 1], [2.2, 1.2], [2.8, 2], [1.8, 1.9]]);
      });
      inner += P(leaf, t('#6E9C78'), 0.8) + P(pet, t('#F1E6D0'), 0.9) + P(mid, t('#D9A441'));
    }
    if (m === 'chats') {
      let a1 = '', a2 = '';
      each(1.15, 1.05, (w, a, b, r) => { const d = shape(at(w, a, b, 0.24), [[-1, 0], [-0.92, -0.7], [-0.85, -1.5], [-0.3, -1.02], [0.3, -1.02], [0.85, -1.5], [0.92, -0.7], [1, 0], [0.6, 0.72], [0, 0.86], [-0.6, 0.72]]); if ((Math.round(a * 3) + r) % 2) a1 += d; else a2 += d; });
      inner += P(a1, t('#F7ECE4'), 0.95) + P(a2, t('#B9654E'), 0.75);
    }
    if (m === 'etoile') {
      let st = '', dot = '';
      each(0.9, 0.8, (w, a, b, r) => {
        const j = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453, rnd = j - Math.floor(j), T = at(w, a + rnd * 0.5, b + rnd * 0.4, rnd > 0.75 ? 0.2 : 0.09);
        if (rnd > 0.55) st += shape(T, [[0, -1], [0.22, -0.22], [1, 0], [0.22, 0.22], [0, 1], [-0.22, 0.22], [-1, 0], [-0.22, -0.22]]);
        else dot += shape(T, [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]);
      });
      inner += soft(200, 90, 200, 40, '#6E7FB8', 0.18, 0.05) + P(dot, '#F3EBD2', 0.7) + P(st, '#F7E3A6', 0.95);
    }
    if (m === 'ocre') for (const [x, y, a, b] of [[160, 110, 60, 34], [190, 220, 40, 50], [390, 120, 60, 36], [60, 150, 50, 90], [520, 180, 46, 80]]) inner += soft(x, y, a, b, lt(wall, 0.35), 0.35, 0.05);
    if (m === 'washi') { let d = ''; for (let i = 0; i < 46; i++) { const x = i % 2 ? 345 + ((i * 37) % 200) : 8 + ((i * 53) % 190), y = 50 + ((i * 71) % 210); d += `M${x} ${y} q${6 + (i % 4) * 2} ${(i % 5) - 2} ${14 + (i % 3) * 5} ${(i % 3) - 1}`; } inner += S(d, dk(wall, 0.25), 0.8, 0.4); }
    if (inner) c(begin + inner + '</g>');
  }

  function rug() {
    const x0 = -2.9, x1 = 2.9, z0 = 0.85, z1 = 4.7, K = { damier: '#EADFC4', jute: '#C6A26A', raye: '#EADFC4', persan: '#8E3A34' }, kind = RUGS[home.rug] ? home.rug : 'damier', A = t(K[kind]);
    const bx2 = (m, e = m) => quad([[x0 + m, 0, z0 + e], [x1 - m, 0, z0 + e], [x1 - m, 0, z1 - e], [x0 + m, 0, z1 - e]]);
    const ring = (r) => sm(Array.from({ length: 16 }, (_, i) => see(pr(Math.cos(i * 0.3927) * 2.9 * r, 0, 2.75 + Math.sin(i * 0.3927) * 1.9 * r))));
    const all = kind === 'jute' ? ring(1) : bx2(0);
    add(`<path d="${all}" fill="${A}" stroke="${LINE}" stroke-opacity=".55" stroke-width="5" stroke-linejoin="round"/><path d="${all}" fill="${A}" stroke="${A}" stroke-width="3.4" stroke-linejoin="round"/>`);
    if (kind === 'damier') {
      let d = ''; const nx = 8, nz = 5, dx = (x1 - x0 - 0.3) / nx, dz = (z1 - z0 - 0.24) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) { const a = x0 + 0.15 + i * dx, e = z0 + 0.12 + j * dz; d += quad([[a, 0, e], [a + dx, 0, e], [a + dx, 0, e + dz], [a, 0, e + dz]]); }
      add(P(d, t('#BF9558'), 0.75));
    }
    if (kind === 'jute') add(S([0.88, 0.74, 0.6, 0.46, 0.32, 0.17].map(ring).join(' '), dk(A, 0.35), 1.5, 0.5), S(ring(0.81), t('#EADFC4'), 3, 0.7));
    if (kind === 'raye') {
      let d = ''; for (let i = 0; i < 8; i++) { const e = z0 + 0.2 + i * 0.46; d += quad([[x0 + 0.1, 0, e], [x1 - 0.1, 0, e], [x1 - 0.1, 0, e + 0.2], [x0 + 0.1, 0, e + 0.2]]); }
      add(P(d, t('#4B6C8C'), 0.85));
    }
    if (kind === 'persan') {
      const cr = t('#E3C893'), nv = t('#2E3F5E'), dia = (x, z, a, b) => quad([[x - a, 0, z], [x, 0, z + b], [x + a, 0, z], [x, 0, z - b]]), zc = (z0 + z1) / 2, xc = (x0 + x1) / 2;
      let small = ''; for (let i = 0; i < 11; i++) for (const z of [z0 + 0.32, z1 - 0.32]) small += dia(x0 + 0.5 + i * 0.49, z, 0.13, 0.1);
      for (let i = 0; i < 5; i++) for (const x of [x0 + 0.32, x1 - 0.32]) small += dia(x, z0 + 0.75 + i * 0.58, 0.12, 0.14);
      add(P(bx2(0.14), nv), P(bx2(0.52), A), S(bx2(0.14) + bx2(0.52), cr, 1.4, 0.9), P(small, cr, 0.9), P(dia(xc, zc, 1.7, 0.95), nv), P(dia(xc, zc, 1.3, 0.72), cr), P(dia(xc, zc, 1, 0.54), A), P(dia(xc, zc, 0.4, 0.24), cr), P([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => dia(xc + a * 1.9, zc + b * 0.9, 0.32, 0.22)).join(''), cr, 0.8));
    }
  }
  function hang(x, len, s, seed) {
    const y = len + 16 * s, c = ['#4F7A56', '#6B9864', '#86B075'].map(t); let a = ''; const b = ['', '', ''];
    for (let v = 0; v < 6; v++) {
      const sx = x + (v - 2.5) * 5.4 * s, l = (30 + ((seed * (v + 3)) % 5) * 9) * s, dir = v < 3 ? -1 : 1;
      for (let q = 0; q * 7 * s < l; q++) {
        const lx = sx + dir * (4 * Math.sin(q * 0.8) + q * 0.8) * s, ly = y - 4 + q * 7 * s, r = (q % 2 ? 0.66 : -0.66), ux = Math.sin(r) * 4.8 * s, uy = Math.cos(r) * 4.8 * s;
        const d = `M${f1(lx + ux)} ${f1(ly - uy)}Q${f1(lx + uy)} ${f1(ly + ux)} ${f1(lx - ux)} ${f1(ly + uy)}Q${f1(lx - uy)} ${f1(ly - ux)} ${f1(lx + ux)} ${f1(ly - uy)}Z`;
        a += d; b[(q + v) % 3] += d;
      }
    }
    const pot = `M${f1(x - 15 * s)} ${f1(y - 12 * s)} H${f1(x + 15 * s)} Q${f1(x + 13 * s)} ${f1(y + 5 * s)} ${x} ${f1(y + 6 * s)} Q${f1(x - 13 * s)} ${f1(y + 5 * s)} ${f1(x - 15 * s)} ${f1(y - 12 * s)}Z`;
    return S(`M${x} 0 L${f1(x - 14 * s)} ${f1(y - 12 * s)} M${x} 0 L${f1(x + 14 * s)} ${f1(y - 12 * s)}`, LINE, 1.2, 0.8) + S(pot, LINE, 2.4) + S(a, LINE, 2) + P(pot, t('#D9A98C')) + b.map((d, i) => P(d, c[i])).join('');
  }
  void flame; void catHead; void plant;
  return o.join('');
}

const wrap = (inner, vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;
export const roomSvg = (home, phase) => wrap(draw(home, phase), `0 0 ${W} ${H}`);
// Quelques meubles, à leur place, sur fond transparent : ceux qui passent devant le chat.
export const pieceSvg = (home, phase, zones) => wrap(draw(home, phase, { zone: [].concat(zones) }), `0 0 ${W} ${H}`);
// Les meubles devant le chat, là où il se tient (x, y, z) : tout entiers plus près de nous, et qui le croisent à l'écran.
export function inFront(home, a) {
  const cx = pr(a.x, a.y, a.z)[0], half = 60 * catScale(a.z);
  return Object.entries(anchors(home)).filter(([z, m]) => z === a.behind || (m.foot[3] <= a.z + 0.05 && !(a.y > 0 && m.cat === 'floor') && (() => { const xs = [m.foot[0], m.foot[1]].flatMap((x) => [pr(x, 0, m.foot[2])[0], pr(x, 0, m.foot[3])[0]]); return Math.max(...xs) > cx - half && Math.min(...xs) < cx + half; })())).map(([z]) => z);
}

// La vignette d'un article dans la boutique. tint : une couleur à essayer.
// Les vignettes de la boutique : le même dessin que dans la pièce, et UNE échelle par catégorie
// (un cactus reste plus petit qu'un aquarium, un pouf plus petit qu'un canapé d'angle), tous posés sur la même ligne de sol.
const boxes = {};
function furnBox(id, tint) {
  const it = itemOf(id), home = it.cat.id === 'duvet' ? { duvet: it.k, at: { centre: 'bed:bois' } } : { at: { centre: id }, tint: tint ? { [id]: tint } : {} };
  box = [1e9, 1e9, -1e9, -1e9];
  const svg = draw(home, 'day', { only: 'piece' }), b = box;
  box = null;
  return [svg, b];
}
function catBox(c, tall) {
  const key = c + (tall ? '+' : '');
  if (!boxes[key]) {
    let W = 0, Hh = 0;
    for (const k of Object.keys(catById(c).items)) { if (!!catById(c).items[k].tall !== tall) continue; const [, [x0, y0, x1, y1]] = furnBox(c + ':' + k); W = Math.max(W, x1 - x0); Hh = Math.max(Hh, y1 - y0); }
    boxes[key] = [W, Hh];
  }
  return boxes[key];
}
export function itemSvg(id, tint) {
  const it = itemOf(id), c = it.cat.id, p = paint('day');
  if (c === 'obj') return wrap(soft(1, 0, 17, 3, SH, 0.4, 0.3) + p.OBJ[it.k](), '-24 -38 48 42');
  if (c === 'floor') return wrap(soft(2, 0, 46, 6, SH, 0.45, 0.4) + p.FLOOR[it.k](), it.tall ? '-92 -158 184 166' : '-66 -106 132 114');
  if (c === 'wall') { const g = glassBox('c'), [gd, gu] = lin(0, g.y, 0, g.y + g.h, [[0, '#8FC0DD', 1], [1, '#DCEDF2', 1]]); return wrap(gd + `<rect x="${f1(g.x)}" y="${f1(g.y)}" width="${f1(g.w)}" height="${f1(g.h)}" fill="${gu}"/>` + draw({ wall: it.k, win: 'c', at: {} }, 'day', { only: 'shell' }), '60 10 300 250'); } // un ciel clair derrière la vitre
  if (c === 'rug') return wrap(draw({ rug: it.k, at: {} }, 'day', { only: 'rug' }), '150 240 260 150');
  const [svg, [x0, y0, x1, y1]] = furnBox(id, tint), [Wc, Hc] = c === 'duvet' ? [x1 - x0, y1 - y0] : catBox(c, !!it.tall), m = 8, cx = (x0 + x1) / 2;
  const top = m + Hc * 0.06; // les courbes (rideaux, coussins) dépassent un peu de leurs points de contrôle
  return wrap(svg, `${f1(cx - Wc / 2 - m)} ${f1(y1 - Hc - top)} ${f1(Wc + 2 * m)} ${f1(Hc + top + m)}`);
}

// Où mettre le cercle à toucher : une zone (au sol), le dessus d'un meuble (objet) ou une travée (fenêtre).
export function spotPt(home, kind, id, spec) {
  if (kind === 'top') { const a = anchors(home)[id]; return a ? [a.top[0], a.top[1] + 0.9, a.top[2]] : [0, 0, 4]; }
  if (kind === 'bay') return [(BAYS[id] || BAYS.c).x, WIN.y0 + 1.4, 8];
  // au bord avant du meuble (ou de la zone vide), côté pièce : les cercles ne se chevauchent pas
  const a = anchors(home)[id], z = ZONES[id] || { face: faceOf(id) }, [x0, x1, z0, z1] = a ? a.foot : spec && !ZONES[id] ? footprint(id, spec) : [z.x0, z.x1, z.z0, z.z1];
  if (z.face === 'left') return [x1, 0, (z0 + z1) / 2];
  if (z.face === 'right') return [x0, 0, (z0 + z1) / 2];
  return [(x0 + x1) / 2, 0, z0];
}

// ---- Le glisser (Room.js) ----
// Un point de l'écran (unités du dessin) → le point du sol qu'il touche : [x, z], ou null au-dessus de l'horizon.
export function toFloor(sx, sy) {
  const kk = (sy - HY) / EYE;
  return kk > 0.5 ? [(sx - CX) / kk, F / kk - D] : null;
}
// Ce qu'on peut saisir : chaque meuble (ses limites à l'écran) et chaque objet posé dessus, du fond vers nous.
export function hitBoxes(home) {
  const out = [], bare = { ...home, on: {} };
  for (const z of drawOrder(home)) {
    box = [1e9, 1e9, -1e9, -1e9]; faces = [];
    draw(bare, 'day', { zone: [z] });
    // ses faces (un meuble est fait de boîtes), sinon l'enveloppe de sa boîte (plantes, lampes…), un peu élargies
    const polys = faces.length >= 3 ? faces.map((q) => grow(q, 3)) : [hull3d(footprint(z, specOf(home.at[z])), box[1])];
    out.push({ kind: 'at', key: z, id: home.at[z], box, polys });
    box = null; faces = null;
  }
  const A = anchors(home);
  Object.entries(home.on || {}).forEach(([z, id]) => { const o = objAt(A, z); if (o) out.push({ kind: 'on', key: z, id, box: [o.x - 24 * o.s, o.y - 38 * o.s, o.x + 24 * o.s, o.y + 4 * o.s], o }); });
  return out;
}
// Où se dessine l'objet posé sur un meuble : le point à l'écran et l'échelle (pour itemSvg, viewBox -24 -38 48 42).
export function objAt(A, z) {
  const a = A[z];
  if (!a) return null;
  const [x, y] = pr(...a.top);
  return { x, y, s: objScale(a.top[2]) };
}
// La place que prendra le meuble : son emprise au sol, en pointillés (ok : place libre ; sinon, en rouge doux).
export function ghostSvg(spot, spec, ok = true) {
  const [x0, x1, z0, z1] = footprint(spot, spec), c = ok ? '#F0D69A' : '#E58C7A';
  const d = path([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]].map((p) => pr(...p)));
  return wrap(`<path d="${d}" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="2" stroke-dasharray="6 5" stroke-linejoin="round"/>`, `0 0 ${W} ${H}`);
}
// La grille du sol, tous les 0,5 (les cases de 0,25 sont trop serrées pour l'œil) : visible seulement pendant le glisser.
let grid = null;
export function gridSvg() {
  if (grid) return grid;
  const L = [];
  for (let x = -6.5; x <= 6.51; x += 0.5) L.push(ln([x, 0, 0], [x, 0, 7.95]));
  for (let z = 0; z <= 7.951; z += 0.5) L.push(ln([-6.55, 0, z], [6.55, 0, z]));
  return (grid = wrap(`<path d="${L.join(' ')}" stroke="#F4E7C8" stroke-opacity="0.16" stroke-width="1"/>`, `0 0 ${W} ${H}`));
}
// Le point d'appui d'un meuble à l'écran (le milieu de son emprise, au sol) : ce qui suit le doigt.
export function footPt(spot, spec) {
  const [x0, x1, z0, z1] = footprint(spot, spec);
  return pr((x0 + x1) / 2, 0, (z0 + z1) / 2);
}
// La silhouette d'un meuble pour le toucher : l'enveloppe de la boîte (emprise × hauteur) vue à l'écran ;
// la hauteur est retrouvée depuis le haut du dessin (top, à l'écran).
export const depthScale = k;
function hull3d([x0, x1, z0, z1], top) {
  const h = Math.max(0.3, ...[z0, z1].map((z) => EYE - (top - HY) / k(z)));
  const pts = [];
  for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, h]) pts.push(pr(x, y, z));
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...pts].reverse()) { while (hi.length > 1 && cross(hi.at(-2), hi.at(-1), p) <= 0) hi.pop(); hi.push(p); }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}
const grow = (q, e) => { const cx = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length; return q.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / d) * e, y + ((y - cy) / d) * e]; }); };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
// Ce qui est sous le doigt (x, y en unités du dessin) : le plus en avant, les objets avant les meubles.
// min : la plus petite cible, en unités du dessin (44 px à l'écran).
export function pickAt(boxes, x, y, min = 0) {
  const list = [...boxes].sort((p, q) => (p.kind === q.kind ? 0 : p.kind === 'on' ? 1 : -1));
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i], [x0, y0, x1, y1] = b.box, px = Math.max(0, (min - (x1 - x0)) / 2), py = Math.max(0, (min - (y1 - y0)) / 2);
    if (!(x >= x0 - px && x <= x1 + px && y >= y0 - py && y <= y1 + py)) continue;
    if (px || py || !b.polys || b.polys.some((q) => inside(q, x, y))) return b; // un petit : toute sa zone de 44 px ; un grand : sa silhouette

  }
  return null;
}
