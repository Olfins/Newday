// Les paysages vus par la fenêtre de la pièce, au format de la fenêtre (86 × 133). Module pur : du texte SVG.
// Jour, crépuscule ou nuit : la même scène, avec sa lumière ; la nuit, les fenêtres s'allument.
// La vie animée (oiseaux, moulin, bateaux, neige…) vient de src/bonsai/Window.js (WindowLife, en 86 × 165) :
// elle est centrée sur ce dessin, décalé de 16 vers le bas. Sept paysages sont des images peintes ; la Chine, la ville et le
// chalet sous la neige sont dessinés (scenes.js). Où trouver les images peintes : lands.js (hors du web, dans pics.js ; sur
// le web, des fichiers à part, chargés seulement quand on les regarde).
// viewSvg : le paysage en une image (la boutique, l'app hors du web) ; planesOf : le même en plans, du ciel au premier plan,
// que la fenêtre de la pièce fait glisser l'un derrière l'autre (depth.js, Outside.web.js).
import { lin, P, soft } from './draw.js';
import { PLANS } from './plans.js';
import { sheetsOf, starsOf } from './scenes.js';

export const VW = 86, VH = 133, VY = 16; // VY : le décalage vertical par rapport à la vie animée
const f1 = (n) => String(Math.round(n * 10) / 10), f3 = (n) => String(Math.round(n * 1000) / 1000);
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;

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
export const lightsOf = (id) => SKYLINE[id].lit;
let srcOf = (id, kind = 'land') => 'pieces/' + kind + '-' + id + '.webp'; // kind : 'land' (l'image entière) ou 'plan' (découpée en plans)
export const setLandSrc = (f) => { srcOf = f; };
let n = 0; // un nom unique par image : la même peut être affichée deux fois dans la page
// Le même paysage en morceaux, pour la pièce en volume (r3d/room3d.js) : l'image du jour, les couleurs du soir et de la
// nuit (douze nombres : trois lignes de trois, puis ce qu'on ajoute), et ce qui s'allume par-dessus (du dessin, sans image).
export const paintedParts = (id) => ({ src: srcOf(id), dusk: { m: DUSK, over: svgOf(paintedOver(id, 'dusk')) }, night: { m: NIGHT, over: svgOf(paintedOver(id, 'night')) } });
const NIGHT = [0.2, 0.04, 0.03, 0.03, 0.27, 0.05, 0.05, 0.07, 0.36, 0.015, 0.03, 0.08], DUSK = [0.84, 0.06, 0, 0.06, 0.68, 0.02, 0.05, 0.06, 0.56, 0.05, 0.02, 0.05];
const svgOf = (o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${o.join('')}</svg>`;
// chaque couleur : une part d'elle-même, assombrie, plus la teinte de l'heure
const toned = (fid, M, w, h) => `<filter id="${fid}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feColorMatrix type="matrix" values="${[0, 3, 6].map((i, r) => `${f3(M[i])} ${f3(M[i + 1])} ${f3(M[i + 2])} 0 ${f3(M[9 + r])}`).join(' ')} 0 0 0 1 0"/></filter>`;
function paintedSvg(id, phase) {
  const fid = 'vu' + ++n, filter = phase === 'day' ? '' : toned(fid, phase === 'night' ? NIGHT : DUSK, VW, VH);
  return svgOf([filter, `<image href="${srcOf(id)}" x="0" y="0" width="${VW}" height="${VH}" preserveAspectRatio="none"${filter ? ` filter="url(#${fid})"` : ''}/>`, ...paintedOver(id, phase)]);
}
// La lune, les étoiles, la lueur du couchant et les lumières allumées.
const paintedOver = (id, phase) => [...skyOver(id, phase, 0, VW), ...SKYLINE[id].lit.map((l) => lamp(l, phase))];
function skyOver(id, phase, x0, x1) {
  const { moon: [x, y], stars } = SKYLINE[id];
  if (phase === 'night') return [starsOf(24, stars, x0, x1), soft(x, y, 13, 13, '#F7E9B8', 0.28, 0.1), P(`M${x + 1} ${y - 5.6} a5.6 5.6 0 1 0 4.4 8.2 a4.8 4.8 0 0 1 -4.4 -8.2Z`, '#F4E8C4')];
  if (phase === 'dusk') { const [g, u] = lin(0, 0, 0, 80, [[0, '#5D5C8C', 0.5], [0.6, '#F6AE66', 0.4], [1, '#F6AE66', 0]]); return [g, P(rect(x0, 0, x1 - x0, 80), u)]; }
  return [];
}
const lamp = ([x, y, r], phase) => (phase === 'day' ? '' : soft(x, y, r * 1.7, r * 1.7, '#FFC261', phase === 'night' ? 0.6 : 0.45, 0.05) + (r < 6 ? soft(x, y, r * 0.4, r * 0.4, '#FFE7A8', 0.95, 0.5) : ''));

export const viewSvg = (id, phase = 'day') => (painted(id) ? paintedSvg(id, phase) : svgOf(sheetsOf(id, phase).map((s) => s.o)));

// ---- Le paysage en plans ----
// Du ciel au premier plan : [{ far : de combien il glisse (depth.js), box : sa place dans le paysage (x, y, largeur, hauteur ;
// il déborde de la vue), svg(phase), life : ce qui bouge juste devant lui ('far' au loin, 'mid' à mi-chemin, 'near' tout près) }].
const inBox = ([x, y, w, h], o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f3(x)} ${f3(y)} ${f3(w)} ${f3(h)}" preserveAspectRatio="none">${o.join('')}</svg>`;
// L'air entre les plans, et l'heure. q : 0 au fond, 1 tout près. Au loin, tout est plus clair et plus doux ; tout près, plus
// sombre et plus franc. Le soir, l'air est doré, la nuit il est bleu. Douze nombres, comme NIGHT et DUSK.
const GOLD = [0.965, 0.682, 0.4];
function airOf(q, phase) {
  const c = 0.8 + 0.28 * q, b = 1.1 - 0.16 * q, s = 0.8 + 0.3 * q, k = b * c * (1 - s), o = b * 0.5 * (1 - c), g = [0.213 * k, 0.715 * k, 0.072 * k], d = b * c * s;
  const A = [d + g[0], g[1], g[2], g[0], d + g[1], g[2], g[0], g[1], d + g[2]]; if (phase === 'day') return [...A, o, o, o];
  const M = phase === 'night' ? NIGHT : DUSK, w = phase === 'dusk' ? 0.4 * (1 - q) : 0, up = phase === 'night' ? 1.45 - 0.75 * q : 1, row = (i) => M.slice(i * 3, i * 3 + 3);
  return [...[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => (1 - w) * row(i).reduce((t, v, n) => t + v * A[n * 3 + j], 0))), ...[0, 1, 2].map((i) => (1 - w) * (o * row(i).reduce((t, v) => t + v, 0) + up * M[9 + i]) + w * GOLD[i])];
}
export function planesOf(id) {
  const near = (L) => L.map((p, i) => ({ ...p, life: [i === (id === 'montagne' ? 1 : 0) && 'far', i === L.length - 2 && 'mid', i === L.length - 1 && 'near'].filter(Boolean) }));
  // (un dessin est fait une fois par moment ; jamais partagé avec une autre vue : ses dégradés ont des noms à lui)
  if (!painted(id)) { const made = { day: sheetsOf(id, 'day') }; return near(made.day.map(({ far, box }, i) => ({ far, box, svg: (phase) => inBox(box, [(made[phase] = made[phase] || sheetsOf(id, phase))[i].o]) }))); }
  const { size: [aw, ah], list, lit = [] } = PLANS[id];
  return near(list.map(([far, x, y, w, h, ax, ay, sw, sh], i) => ({ far, box: [x, y, w, h], svg(phase) {
    // (l'image est en points : le reste du dessin, en unités du paysage, s'y pose à l'échelle)
    const fid = 'vp' + ++n, over = [...(i ? [] : skyOver(id, phase, x, x + w)), ...SKYLINE[id].lit.map((l, j) => ((lit[j] || 1) === i ? lamp(l, phase) : ''))].join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" preserveAspectRatio="none">${i || phase !== 'day' ? toned(fid, i ? airOf(i / (list.length - 1), phase) : phase === 'night' ? NIGHT : DUSK, sw, sh) : ''}<g${i || phase !== 'day' ? ` filter="url(#${fid})"` : ''}><image href="${srcOf(id, 'plan')}" x="${-ax}" y="${-ay}" width="${aw}" height="${ah}" preserveAspectRatio="none"/></g>${over ? `<g transform="scale(${f3(sw / w)} ${f3(sh / h)}) translate(${f3(-x)} ${f3(-y)})">${over}</g>` : ''}</svg>`;
  } })));
}
