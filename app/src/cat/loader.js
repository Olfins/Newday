// L'écran de chargement de la pièce (RoomLoader.web.js) : ses temps, et ce dont son logo LED est fait. Rien à l'écran ici.
import { CAT_LOGO } from '../components/logo.js';

// ---- Ses temps (en millisecondes) ----
// D'abord le fond sombre seul (DARK) : une pièce prête tout de suite n'a pas à faire clignoter un logo. Une fois allumé, le logo
// reste au moins HOLD, puis tout s'efface en FADE. Sans internet, une phrase le dit au bout de LATE.
export const DARK = 200, HOLD = 600, FADE = 350, LATE = 10000;
// L'écran est là depuis t : son logo a-t-il paru ? et, si la pièce est prête, dans combien de temps s'efface-t-il ?
export const lit = (t) => t >= DARK;
export const leaveIn = (t) => (lit(t) ? Math.max(0, DARK + HOLD - t) : 0);

// ---- Son logo : trois couches de lumière, chacune découpée par le tracé (un masque) ----
// Le logo tient dans un carré de 18 (de 3 à 21). pad : ce que la couche a en plus de chaque côté, en part de ce carré.
const f3 = (n) => Math.round(n * 1000) / 1000;
function maskOf(width, { blur = 0, pad = 0 } = {}) {
  const at = f3(3 - 18 * pad), side = f3(18 + 36 * pad);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at} ${at} ${side} ${side}">${blur ? `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter>` : ''}`
    + `<path d="${CAT_LOGO}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${blur ? ' filter="url(#b)"' : ''}/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`;
}
export const SIZE = 132, HALO = 24 / SIZE; // le logo, et ce que sa lueur déborde (sans quoi elle serait coupée)
export const TUBE = maskOf(0.8), GLOW = maskOf(1.3, { blur: 0.9, pad: HALO }), LINE = TUBE; // le tube éteint, la lueur, la ligne

// ---- Son contour qui se dessine ----
// Le logo est fixe. Une étincelle part d'entre ses oreilles et suit son contour, toujours à la même vitesse ; derrière elle, le
// trait reste allumé. Le tour fini (DRAW), la tête reste allumée un moment, puis s'éteint, et tout recommence (LOOP).
export const DRAW = 1200, LOOP = 2200;
// Le tour de l'étincelle, depuis le haut, dans le sens d'une montre. pts : des points du contour, tous à la même distance l'un de
// l'autre. → [{ s : la part du tour déjà faite ; x, y ; a : l'angle autour du centre, de 0 à 360 }]
export function tourOf(pts) {
  const n = pts.length, next = (i) => pts[(i + 1) % n], angle = ([x, y]) => ((Math.atan2(x - 12, 12 - y) * 180) / Math.PI + 360) % 360;
  if (pts.reduce((sum, p, i) => sum + ((angle(next(i)) - angle(p) + 540) % 360) - 180, 0) < 0) return tourOf([...pts].reverse()); // (le tracé tourne dans l'autre sens)
  const i = Math.max(0, pts.findIndex((p, j) => angle(p) - angle(next(j)) > 180)), [p, q] = [pts[i], next(i)], k = (12 - p[0]) / (q[0] - p[0] || 1), y = p[1] + (q[1] - p[1]) * k; // le haut : là où l'angle repasse à zéro
  return [{ s: 0, x: 12, y, a: 0 }, ...pts.map((_, j) => { const at = pts[(i + 1 + j) % n]; return { s: (j + 1 - k) / n, x: at[0], y: at[1], a: angle(at) }; }), { s: 1, x: 12, y, a: 360 }];
}
// Ce qui bouge : par transform et opacity seulement. Préparer la 3D occupe le fil de la page ; le navigateur anime ces deux-là sans
// lui, alors qu'un trait dessiné autrement se figerait. Le trait est donc éclairé par deux demi-disques, qui tournent avec l'étincelle
// et couvrent le demi-tour qu'elle vient de faire : l'un ne se voit que dans la moitié droite du logo (right), l'autre dans la gauche
// (left). (le premier part un rien après la ligne du milieu, le second attend son tour : sinon, un filet de lumière au menton)
// L'étincelle n'est jamais tout à fait pleine (0,99) : la carte graphique apprend dès le début à la dessiner transparente, au lieu
// de s'arrêter pour ça au moment où elle s'éteint.
export function framesOf(tour) {
  const pc = (s) => f3((100 * s * DRAW) / LOOP) + '%', go = (p) => `transform:translate(${f3(((p.x - 12) / 18) * 100)}%,${f3(((p.y - 12) / 18) * 100)}%)`, end = go(tour[tour.length - 1]);
  const half = (name, f) => `@keyframes newday-${name}{${tour.map((p) => `${pc(p.s)}{${f(p.a)}}`).join('')}100%{${f(360)}}}`;
  return half('right', (a) => `transform:rotate(${f3(Math.min(Math.max(a, 4), 180))}deg)`) + half('left', (a) => `transform:rotate(${f3(a)}deg);opacity:${a < 176 ? 0 : 1}`)
    + `@keyframes newday-spark{${tour.map((p) => `${pc(p.s)}{${go(p)};opacity:.99}`).join('')}${pc(1.12)}{${end};opacity:0}100%{${end};opacity:0}}`
    + `@keyframes newday-out{0%,86%{opacity:1}100%{opacity:0}}@keyframes newday-lit{from{opacity:0}to{opacity:1}}.newday-start{${go(tour[0])}}`;
}
const loop = (name) => `newday-${name} ${LOOP}ms linear ${DARK}ms infinite both`;
export const RIGHT = loop('right'), LEFT = loop('left'), SPARK = loop('spark'), OUT = loop('out'), LIT = `newday-lit 150ms ease-out ${DARK}ms both`;
