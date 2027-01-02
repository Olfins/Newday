// Les paysages vus par la fenêtre de la pièce, au format de la fenêtre (86 × 133). Module pur : du texte SVG.
// Jour, crépuscule ou nuit : la même scène, avec sa lumière ; la nuit, les fenêtres s'allument.
// La vie animée (oiseaux, moulin, bateaux, neige…) vient de src/bonsai/Window.js (WindowLife, en 86 × 165) :
// elle est centrée sur ce dessin, décalé de 16 vers le bas. Les dix paysages sont des images peintes (à plat, au rendu 3D).
// Où les trouver : lands.js (hors du web, dans pics.js ; sur le web, des fichiers à part, chargés seulement quand on les
// regarde).
// viewSvg : le paysage en une image (la boutique, l'app hors du web) ; planesOf : le même en plans, du ciel au premier plan,
// que la fenêtre de la pièce fait glisser l'un derrière l'autre (depth.js, Outside.web.js).
import { lin, P, soft } from './draw.js';
import { PLANS } from './plans.js';

export const VW = 86, VH = 133, VY = 16; // VY : le décalage vertical par rapport à la vie animée
const f1 = (n) => String(Math.round(n * 10) / 10), f3 = (n) => String(Math.round(n * 1000) / 1000);
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;

// Les paysages peints (pics.js), de jour : au crépuscule et la nuit, leurs couleurs passent aux teintes de l'heure, la
// lune et les étoiles se lèvent dans le ciel dégagé, et des lumières s'allument. moon : [x, y] ; stars : jusqu'où descend
// le ciel ; front : ce qui passe devant elles, nuage, sommet ou branche, [gauche, haut, droite, bas] ; lit : les lumières du
// soir, [x, y, rayon] pour une lampe, [x, y, largeur, hauteur] pour une fenêtre (x, y : le milieu). Une lumière ajoutée ou
// déplacée : relancer scripts/art/plans.mjs, qui trouve le plan de chacune.
const panes = (w, h, ...at) => at.map(([x, y]) => [x, y, w, h]);
const SKYLINE = {
  jardin: { moon: [22, 16], stars: 34, front: [[66, 25, 86, 36]], lit: [[17, 91.4, 6], [18.8, 91.4, 3.4, 3], [14.2, 91.6, 1.5, 2.6]] }, // la lanterne de pierre, à deux ouvertures
  foret: { moon: [58, 13], stars: 18, lit: [] },
  ferme: { moon: [22, 14], stars: 26, lit: [[42.5, 56, 6], [38.5, 57.4, 1.5, 2.1], [46.2, 53.4, 1, 1.9], [42, 53, 0.8, 1.3]] },
  montagne: { moon: [34, 10], stars: 12, front: [[57, 3, 72, 12]], lit: [[58.8, 64.8, 2.2]] },
  mer: { moon: [24, 14], stars: 22, lit: [[53.1, 58.4, 2.6], [72.2, 42, 1.6]] }, // le voilier, la maison de la pointe
  noel: { moon: [24, 12], stars: 18, lit: [[43.3, 67, 11], [43.35, 52.4, 1.8], ...panes(1, 1.9, [16.4, 66.8], [13.5, 73.7], [13.5, 77.6], [23, 73.7], [26.9, 73.6], [58.8, 64], [60.8, 73], [66.7, 67.8], [65, 73.2], [68.6, 73.3], [72, 76.7]), ...panes(1.6, 1.9, [9.1, 77.7], [25.8, 68.2], [74.2, 64.2], [77, 77], [84.3, 64.3]), ...panes(2.3, 2.4, [58.5, 67.7], [74.3, 70.3])] }, // le sapin et son étoile, les maisons
  paris: { moon: [22, 13], stars: 26, lit: [[59.2, 40, 5], [60.1, 110.3, 2.6], ...panes(1.3, 3.8, [20.4, 90.3], [31.7, 84.1], [43.8, 81.4]), ...panes(1.3, 4.8, [27.8, 95.7], [36.2, 90], [40.6, 97.5]), [65.1, 90.5, 1.9, 4.8], ...panes(1.9, 6.8, [57.7, 98.2], [65, 101.1])] }, // la tour, la lanterne de la rue, des fenêtres
  chine: { moon: [60, 14], stars: 40, front: [[3, 13, 32, 24], [40, 28, 64, 38], [0, 8, 13, 21]], lit: [[62, 88, 9], [62, 94, 2.3, 3.2], [62, 86.2, 2.3, 1.7], [62, 79.4, 2.3, 1.5]] }, // la pagode
  ville: { moon: [70, 16], stars: 44, front: [[6, 14, 29, 23.5], [42, 28, 61, 38]], lit: [
    ...panes(1.8, 2.8, [4.1, 77.3], [7.2, 82.1], [4.1, 86.9], [10.1, 86.9], [7.1, 91.7], [10.1, 96.5], [4.1, 101.4], [20.2, 61.3], [26.2, 61.3], [23.2, 66.1], [20.2, 70.9], [26.2, 70.9], [26.2, 75.7], [20.2, 80.5], [23.2, 85.4], [20.2, 90.1], [26.2, 90.1], [23.2, 94.9], [26.3, 99.7], [20.2, 104.5],
      [57.2, 49.3], [54.2, 58.9], [57.2, 63.8], [54.3, 68.5], [57.2, 73.3], [54.2, 82.9], [57.2, 82.9], [57.2, 87.7], [54.3, 97.3], [57.2, 102.1], [54.3, 106.9], [68.2, 73.3], [77.2, 73.3], [71.2, 78.1], [68.2, 82.9], [74.2, 82.9], [77.3, 87.7], [71.2, 87.7], [68.2, 92.5], [74.2, 92.5], [77.2, 97.3], [71.2, 97.3], [37.2, 85.3], [43.2, 90.1], [43.2, 94.8]),
    ...panes(2.5, 3.7, [73.9, 110.8], [83.1, 110.8], [69.3, 117.5], [35.8, 115.4], [31.2, 122], [40.5, 122], [15.3, 117.8], [55.8, 125.5])] },
  neige: { moon: [53, 14], stars: 40, front: [[5, 14, 32, 23.5], [62, 15.5, 77, 23.5], [40, 28, 64, 37.5], [0, 7, 10, 15], [25, 34, 32, 40]], lit: [[53.8, 108, 9], [53.8, 102.3, 2.8, 2.8], [47.3, 110.3, 1.4, 4.1], ...panes(1.7, 4.1, [49.7, 110.3], [57.7, 110.3], [60.2, 110.3])] }, // le chalet
};
export const painted = (id) => Object.hasOwn(SKYLINE, id);
export const lightsOf = (id) => SKYLINE[id].lit;
let srcOf = (id, kind = 'land') => 'pieces/' + kind + '-' + id + '.webp'; // kind : 'land' (l'image entière) ou 'plan' (découpée en plans)
export const setLandSrc = (f) => { srcOf = f; };
export const planSrc = (id) => srcOf(id, 'plan');
let n = 0; // un nom unique par image : la même peut être affichée deux fois dans la page
// Le même paysage en morceaux, pour la pièce en volume (r3d/room3d.js) : l'image du jour, les couleurs du soir et de la
// nuit (douze nombres : trois lignes de trois, puis ce qu'on ajoute), et ce qui s'allume par-dessus (du dessin, sans image).
export const paintedParts = (id) => ({ src: srcOf(id), dusk: { m: DUSK, over: svgOf(paintedOver(id, 'dusk')) }, night: { m: NIGHT, over: svgOf(paintedOver(id, 'night')) } });
const NIGHT = [0.2, 0.04, 0.03, 0.03, 0.27, 0.05, 0.05, 0.07, 0.36, 0.015, 0.03, 0.08], DUSK = [0.84, 0.06, 0, 0.06, 0.68, 0.02, 0.05, 0.06, 0.56, 0.05, 0.02, 0.05];
const svgOf = (o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${o.join('')}</svg>`;
// chaque couleur : une part d'elle-même, assombrie, plus la teinte de l'heure
const toned = (fid, M, w, h) => `<filter id="${fid}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feColorMatrix type="matrix" values="${[0, 3, 6].map((i, r) => `${f3(M[i])} ${f3(M[i + 1])} ${f3(M[i + 2])} 0 ${f3(M[9 + r])}`).join(' ')} 0 0 0 1 0"/></filter>`;
export function viewSvg(id, phase = 'day') {
  const fid = 'vu' + ++n, filter = phase === 'day' ? '' : toned(fid, phase === 'night' ? NIGHT : DUSK, VW, VH);
  return svgOf([filter, `<image href="${srcOf(id)}" x="0" y="0" width="${VW}" height="${VH}" preserveAspectRatio="none"${filter ? ` filter="url(#${fid})"` : ''}/>`, ...paintedOver(id, phase)]);
}
// La lune, les étoiles, la lueur du couchant et les lumières allumées.
const paintedOver = (id, phase) => [...skyOver(id, phase, 0, VW), ...SKYLINE[id].lit.map((l) => lamp(l, phase))];
// Les étoiles, d'un bord à l'autre du ciel : toujours les mêmes, répétées dans ce qui dépasse de la vue (la peinture s'y
// continue en miroir), jamais devant un nuage ou un sommet, ni dans le creux de la lune.
function starsOf({ moon, stars, front = [] }, x0, x1) {
  let o = ''; for (let i = 0; i < 24; i++) for (const s of [-VW, 0, VW]) { const x = ((i * 37.3) % VW) + s, y = (i * 23.7) % stars, m = x < 0 ? -x : x > VW ? 2 * VW - x : x; if (x > x0 && x < x1 && Math.hypot(x - moon[0], y - moon[1]) > 6.2 && !front.some(([a, b, c, d]) => m > a && m < c && y > b && y < d)) o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${i % 5 ? 0.3 : 0.55}" fill="#F3EBD2" opacity="${f1(0.5 + (i % 3) * 0.2)}"/>`; }
  return o;
}
// real : la vraie lune d'aujourd'hui ({ d : sa partie éclairée, turn, lit }, univers/lune.js ; d vide : ciel couvert) ; rien : le croissant de toujours.
function skyOver(id, phase, x0, x1, real) {
  const { moon: [x, y] } = SKYLINE[id];
  if (phase === 'night' && real) return real.d ? [starsOf(SKYLINE[id], x0, x1), soft(x, y, 13, 13, '#F7E9B8', 0.08 + 0.26 * real.lit, 0.1), real.lit < 0.004 ? '' : `<g transform="translate(${x} ${y}) rotate(${real.turn})">${P(real.d, '#F4E8C4')}</g>`] : [];
  if (phase === 'night') return [starsOf(SKYLINE[id], x0, x1), soft(x, y, 13, 13, '#F7E9B8', 0.28, 0.1), P(`M${x + 1} ${y - 5.6} a5.6 5.6 0 1 0 4.4 8.2 a4.8 4.8 0 0 1 -4.4 -8.2Z`, '#F4E8C4')];
  if (phase === 'dusk') { const [g, u] = lin(0, 0, 0, 80, [[0, '#5D5C8C', 0.5], [0.6, '#F6AE66', 0.4], [1, '#F6AE66', 0]]); return [g, P(rect(x0, 0, x1 - x0, 80), u)]; }
  return [];
}
function lamp([x, y, r, h], phase) {
  if (phase === 'day') return ''; const night = phase === 'night';
  if (h) return P(rect(x - r / 2 - 0.7, y - h / 2 - 0.7, r + 1.4, h + 1.4), '#FFC261', night ? 0.22 : 0.16) + P(rect(x - r / 2, y - h / 2, r, h), '#FFE0A0', night ? 0.92 : 0.8);
  return soft(x, y, r * 1.7, r * 1.7, '#FFC261', night ? 0.6 : 0.45, 0.05) + (r < 6 ? soft(x, y, r * 0.4, r * 0.4, '#FFE7A8', 0.95, 0.5) : '');
}

// ---- Le paysage en plans ----
// L'air entre les plans, et l'heure. q : 0 au fond, 1 tout près. Au loin, tout est plus clair et plus doux ; tout près, plus
// sombre et plus franc. Le soir, l'air est doré, la nuit il est bleu. Douze nombres, comme NIGHT et DUSK.
const GOLD = [0.965, 0.682, 0.4];
function airOf(q, phase) {
  const c = 0.8 + 0.28 * q, b = 1.1 - 0.16 * q, s = 0.8 + 0.3 * q, k = b * c * (1 - s), o = b * 0.5 * (1 - c), g = [0.213 * k, 0.715 * k, 0.072 * k], d = b * c * s;
  const A = [d + g[0], g[1], g[2], g[0], d + g[1], g[2], g[0], g[1], d + g[2]]; if (phase === 'day') return [...A, o, o, o];
  const M = phase === 'night' ? NIGHT : DUSK, w = phase === 'dusk' ? 0.4 * (1 - q) : 0, up = phase === 'night' ? 1.45 - 0.75 * q : 1, row = (i) => M.slice(i * 3, i * 3 + 3);
  return [...[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => (1 - w) * row(i).reduce((t, v, n) => t + v * A[n * 3 + j], 0))), ...[0, 1, 2].map((i) => (1 - w) * (o * row(i).reduce((t, v) => t + v, 0) + up * M[9 + i]) + w * GOLD[i])];
}
// Du ciel au premier plan : [{ far : de combien il glisse (depth.js), box : sa place dans le paysage (x, y, largeur, hauteur ;
// il déborde de la vue), svg(phase), life : ce qui bouge juste devant lui ('far' au loin, 'mid' à mi-chemin, 'near' tout près) }].
export function planesOf(id) {
  const { size: [aw, ah], list, lit = [] } = PLANS[id];
  return list.map(([far, x, y, w, h, ax, ay, sw, sh], i) => ({ far, box: [x, y, w, h], life: [i === (id === 'montagne' ? 1 : 0) && 'far', i === list.length - 2 && 'mid', i === list.length - 1 && 'near'].filter(Boolean), svg(phase, real) {
    // (l'image est en points : le reste du dessin, en unités du paysage, s'y pose à l'échelle)
    const fid = 'vp' + ++n, over = [...(i ? [] : skyOver(id, phase, x, x + w, real)), ...SKYLINE[id].lit.map((l, j) => ((lit[j] || 1) === i ? lamp(l, phase) : ''))].join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" preserveAspectRatio="none">${i || phase !== 'day' ? toned(fid, i ? airOf(i / (list.length - 1), phase) : phase === 'night' ? NIGHT : DUSK, sw, sh) : ''}<g${i || phase !== 'day' ? ` filter="url(#${fid})"` : ''}><image href="${srcOf(id, 'plan')}" x="${-ax}" y="${-ay}" width="${aw}" height="${ah}" preserveAspectRatio="none"/></g>${over ? `<g transform="scale(${f3(sw / w)} ${f3(sh / h)}) translate(${f3(-x)} ${f3(-y)})">${over}</g>` : ''}</svg>`;
  } }));
}
