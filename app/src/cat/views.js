// Les paysages vus par la fenêtre de la pièce, au format de la fenêtre (86 × 133). Module pur : du texte SVG.
// Jour, crépuscule ou nuit : la même scène, avec sa lumière ; la nuit, les fenêtres s'allument.
// La vie animée (oiseaux, moulin, bateaux, neige…) vient de src/bonsai/Window.js (WindowLife, en 86 × 165) :
// elle est centrée sur ce dessin, décalé de 16 vers le bas. Sept paysages sont des images peintes ; la Chine, la ville et le
// chalet sous la neige sont encore dessinés ici. Où trouver les images peintes : lands.js (hors du web, dans pics.js ; sur le
// web, des fichiers à part, chargés seulement quand on les regarde).
import { mix, P, S, sm, soft, lin } from './draw.js';

export const VW = 86, VH = 133, VY = 16; // VY : le décalage vertical par rapport à la vie animée
const f1 = (n) => String(Math.round(n * 10) / 10);
const LN = '#2A2230';

const SKY = {
  day: ['#7FB6DA', '#CFE6EE'], dusk: ['#5D5C8C', '#F2A66B'], night: ['#0E1A33', '#2A3B63'],
};
// Une rangée de collines ou de montagnes : y de base, amplitude, graine.
const ridge = (y, amp, seed, n = 7, sharp = 0) => {
  const pts = [[-4, VH + 4], [-4, y]];
  for (let i = 0; i <= n; i++) { const x = (i * (VW + 8)) / n - 4, r = Math.sin(seed * 9.1 + i * 2.3) * 0.5 + 0.5; pts.push([x, y - amp * (sharp ? (i % 2 ? r : 0.25 * r) : 0.4 + 0.6 * r)]); }
  pts.push([VW + 4, y], [VW + 4, VH + 4]);
  return sharp ? 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + 'Z' : sm(pts);
};
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const tri = (x, y, w, h) => `M${f1(x - w / 2)} ${f1(y)} L${f1(x)} ${f1(y - h)} L${f1(x + w / 2)} ${f1(y)}Z`;

// Les paysages peints (pics.js), de jour : au crépuscule et la nuit, leurs couleurs passent aux teintes de l'heure, la
// lune et les étoiles se lèvent dans le ciel dégagé, et des lumières s'allument. moon : [x, y] ; stars : jusqu'où descend
// le ciel ; lit : les lumières du soir [x, y, rayon].
const SKYLINE = {
  jardin: { moon: [22, 16], stars: 34, lit: [[17, 92, 5]] },
  foret: { moon: [44, 13], stars: 18, lit: [] },
  ferme: { moon: [22, 14], stars: 26, lit: [[37, 53.5, 2.5], [42, 53.5, 2.5]] },
  montagne: { moon: [18, 12], stars: 12, lit: [[54, 61, 2]] },
  mer: { moon: [24, 14], stars: 22, lit: [[52, 58, 3]] },
  noel: { moon: [24, 12], stars: 18, lit: [[45.5, 66, 11], [16, 69, 4], [25, 68, 4], [63, 68, 4], [73, 66, 5]] },
  paris: { moon: [22, 13], stars: 26, lit: [[60, 42, 5], [22, 79, 2.5], [34, 88, 2.5], [48, 84, 2.5], [66, 92, 3], [72, 101, 3], [12, 90, 2.5], [40, 103, 3]] },
};
export const painted = (id) => Object.hasOwn(SKYLINE, id);
let srcOf = (id) => 'pieces/land-' + id + '.webp';
export const setLandSrc = (f) => { srcOf = f; };
let n = 0; // un nom unique par image : la même peut être affichée deux fois dans la page
// Le même paysage en morceaux, pour la pièce en volume (r3d/room3d.js) : l'image du jour, les couleurs du soir et de la
// nuit (douze nombres : trois lignes de trois, puis ce qu'on ajoute), et ce qui s'allume par-dessus (du dessin, sans image).
export const paintedParts = (id) => ({ src: srcOf(id), dusk: { m: DUSK, over: svgOf(paintedOver(id, 'dusk')) }, night: { m: NIGHT, over: svgOf(paintedOver(id, 'night')) } });
const NIGHT = [0.2, 0.04, 0.03, 0.03, 0.27, 0.05, 0.05, 0.07, 0.36, 0.015, 0.03, 0.08], DUSK = [0.84, 0.06, 0, 0.06, 0.68, 0.02, 0.05, 0.06, 0.56, 0.05, 0.02, 0.05];
const svgOf = (o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${o.join('')}</svg>`;
function paintedSvg(id, phase) {
  const fid = 'vu' + ++n, night = phase === 'night';
  // chaque couleur : une part d'elle-même, assombrie, plus la teinte de l'heure
  const M = night ? NIGHT : DUSK;
  const filter = phase === 'day' ? '' : `<filter id="${fid}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${[0, 3, 6].map((i, r) => `${M[i]} ${M[i + 1]} ${M[i + 2]} 0 ${M[9 + r]}`).join(' ')} 0 0 0 1 0"/></filter>`;
  return svgOf([filter, `<image href="${srcOf(id)}" x="0" y="0" width="${VW}" height="${VH}" preserveAspectRatio="none"${filter ? ` filter="url(#${fid})"` : ''}/>`, ...paintedOver(id, phase)]);
}
// La lune, les étoiles, la lueur du couchant et les lumières allumées.
function paintedOver(id, phase) {
  const { moon, stars, lit } = SKYLINE[id], night = phase === 'night', o = [];
  if (night) {
    for (let i = 0; i < 24; i++) o.push(`<circle cx="${f1((i * 37.3) % VW)}" cy="${f1((i * 23.7) % stars)}" r="${i % 5 ? 0.3 : 0.55}" fill="#F3EBD2" opacity="${0.5 + (i % 3) * 0.2}"/>`);
    o.push(soft(moon[0], moon[1], 13, 13, '#F7E9B8', 0.28, 0.1), P(`M${moon[0] + 1} ${moon[1] - 5.6} a5.6 5.6 0 1 0 4.4 8.2 a4.8 4.8 0 0 1 -4.4 -8.2Z`, '#F4E8C4'));
  }
  if (phase === 'dusk') { const [g, u] = lin(0, 0, 0, 80, [[0, '#5D5C8C', 0.5], [0.6, '#F6AE66', 0.4], [1, '#F6AE66', 0]]); o.push(g, P(rect(0, 0, VW, 80), u)); }
  if (phase !== 'day') for (const [x, y, r] of lit) o.push(soft(x, y, r * 1.7, r * 1.7, '#FFC261', night ? 0.6 : 0.45, 0.05), r < 6 ? soft(x, y, r * 0.4, r * 0.4, '#FFE7A8', 0.95, 0.5) : '');
  return o;
}

export function viewSvg(id, phase = 'day') {
  if (painted(id)) return paintedSvg(id, phase);
  const night = phase === 'night', dusk = phase === 'dusk';
  const T = (c) => (night ? mix(c, '#16223F', 0.58) : dusk ? mix(mix(c, '#E27B4E', 0.16), '#3B2A4A', 0.12) : c);
  const lit = (c) => (night || dusk ? '#FFD98A' : T(c)); // une fenêtre, allumée le soir
  const o = [];
  const [s0, s1] = SKY[phase] || SKY.day, [g, u] = lin(0, 0, 0, VH, [[0, s0, 1], [0.75, s1, 1]]);
  o.push(g, P(rect(0, 0, VW, VH), u));
  // soleil, lune, étoiles, nuages
  if (night) {
    let st = ''; for (let i = 0; i < 28; i++) { const x = (i * 37.3) % VW, y = (i * 23.7) % 70; st += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${i % 5 ? 0.35 : 0.6}" fill="#F3EBD2" opacity="${0.5 + (i % 3) * 0.2}"/>`; }
    o.push(st, soft(66, 18, 12, 12, '#F7E9B8', 0.25, 0.1), `<circle cx="66" cy="18" r="6" fill="#F4E8C4"/><circle cx="69" cy="16" r="5.4" fill="${s0}"/>`);
  } else {
    o.push(soft(dusk ? 22 : 68, dusk ? 62 : 18, 16, 16, dusk ? '#FFC27A' : '#FFF4C8', 0.5, 0.15), `<circle cx="${dusk ? 22 : 68}" cy="${dusk ? 62 : 18}" r="${dusk ? 7 : 5.5}" fill="${dusk ? '#FFB46A' : '#FFF3C4'}"/>`);
    for (const [x, y, w] of [[18, 22, 14], [52, 36, 11]]) o.push(P(sm([[x - w, y], [x - w * 0.5, y - 4], [x, y - 6], [x + w * 0.6, y - 4], [x + w, y], [x, y + 1.5]]), dusk ? '#F6C7A6' : '#FFFFFF', 0.85));
  }
  const add = (d, c, line = 0.8) => o.push(line ? S(d, LN, line, 0.5) : '', P(d, T(c)));

  if (id === 'chine') add(ridge(70, 16, 2), '#8FA8A0', 0);
  if (id === 'neige') {
    add(ridge(82, 46, 7, 6, 1), '#9FB2C8', 0.7);
    let caps = ''; // la neige, posée sur les vrais sommets de la crête
    for (let i = 1; i <= 6; i += 2) { const x = (i * (VW + 8)) / 6 - 4, y = 82 - 46 * (Math.sin(7 * 9.1 + i * 2.3) * 0.5 + 0.5), L = (VW + 8) / 6, yl = 82 - 46 * 0.25 * (Math.sin(7 * 9.1 + (i - 1) * 2.3) * 0.5 + 0.5), dy = 7, k1 = dy / (yl - y) * L; caps += `M${f1(x - k1)} ${f1(y + dy)} L${f1(x)} ${f1(y)} L${f1(x + k1)} ${f1(y + dy)} q${f1(-k1 / 2)} -2 ${f1(-k1)} 1 q${f1(-k1 / 2)} -3 ${f1(-k1)} -1Z`; }
    o.push(P(caps, T('#F4F6F8'), 0.9));
    add(ridge(100, 18, 3), '#DCE6EE', 0);
    add('M0 133 V110 Q43 102 86 112 V133Z', '#F1F5F8', 0);
    add('M44 118 h20 v-11 h-20Z', '#8A5A3A'); add('M41 108 L54 98 L67 108Z', '#F4F6F8', 0.7);
    o.push(P(rect(48, 110, 4, 4), lit('#6E665C')), P(rect(56, 110, 4, 4), lit('#6E665C')), P(rect(61, 94, 2.4, 6), T('#6E4A33')));
    for (const x of [10, 22, 74]) add(tri(x, 124, 10, 18) + tri(x, 114, 8, 12), '#3F6A58', 0.5), o.push(P(tri(x, 106, 6, 6), '#F4F6F8', 0.9));
  }
  if (id === 'chine') {
    add(ridge(84, 26, 5, 5, 1), '#A3B5AE', 0);
    o.push(soft(43, 88, 50, 8, '#F4F1EA', 0.55, 0.2));
    add('M56 96 v-6 h12 v6Z M53 90 L62 85 L71 90Z M57 85 v-4 h10 v4Z M54 81 L62 76 L70 81Z M59 76 v-3 h6 v3Z M56 73 L62 68 L68 73Z', '#A8433A', 0.6); // la pagode
    add('M0 133 V112 Q30 104 86 110 V133Z', '#6E9A86', 0);
    add('M0 133 V126 H86 V133Z', '#7FAAB8', 0);
    o.push(S('M8 0 q-6 30 4 60', T('#4F4A40'), 1.2), P('M2 24 q6 -3 9 2 M5 40 q7 -2 9 3 M0 54 q6 -1 9 4', T('#5F8C60')));
  }
  if (id === 'ville') {
    const tower = (x, w, h, c, rows) => { add(rect(x, 133 - h, w, h), c, 0.5); let d = ''; for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(w / 4); i++) if ((r * 3 + i + x) % 4) d += rect(x + 1.2 + i * 4, 133 - h + 3 + r * 5, 2, 2.6); o.push(P(d, lit('#9FC0D8'), night || dusk ? 0.9 : 0.6)); };
    add(rect(0, 90, VW, 43), '#8FA7B8', 0);
    tower(2, 14, 60, '#6E7F96', 10); tower(18, 12, 76, '#5A6A80', 13); tower(32, 18, 52, '#7D8EA2', 9); tower(52, 12, 88, '#4F5E74', 15); o.push(P('M57 45 h2 v-8 h-2Z', T('#4F5E74'))); tower(66, 18, 64, '#6A7B92', 11);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${o.join('')}</svg>`;
}
