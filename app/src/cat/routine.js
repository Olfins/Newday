// La journée du chat : selon l'heure, ce qu'il fait et où, dans la pièce (unités de roomArt.js).
// Module pur, testé dans scripts/routine.test.mjs. Il suit les meubles posés, où qu'ils soient :
// il dort dans son lit (ou son panier), se pose devant la fenêtre, écrit à sa table, s'installe sur le canapé…
// do : ce qu'il fait (sleep, stretch, coffee, walk, window, item, write, sofa) ; pose : comme draw.js ;
// x, y, z : là où il se tient ; to : pour la marche, l'autre bout du chemin ;
// behind : la zone du meuble qui passe devant lui (assis derrière une table) ; work : son activité.
import { anchors } from './roomArt.js';
import { BAYS, faceOf } from './places.js';

// [heure de début, activité]. La dernière ligne commencée l'emporte.
export const DAY = [[0, 'sleep'], [6.5, 'stretch'], [7.5, 'coffee'], [9.5, 'walk'], [12, 'window'], [14, 'item'], [16, 'walk'], [18, 'sofa'], [21.5, 'sleep']];

const RUG = { x: -0.75, y: 0, z: 1.35 };
// Ce qu'il fait près de chaque petit meuble : la pose et où se mettre (dx vers le centre de la pièce).
const NEAR = {
  arbre: { pose: 'sit', dx: -0.12, y: 3.2, dz: 0 }, // tout en haut
  panier: { pose: 'sleep', dx: 0, y: 0.25, dz: -0.05 },
  coussin: { pose: 'sit', dx: 0, y: 0.38, dz: 0 },
  gamelle: { pose: 'sit', dx: 1, y: 0, dz: 0.1 },
  griffoir: { pose: 'front', dx: 0.95, y: 0, dz: 0.1, wave: true },
  laine: { pose: 'sit', dx: 1, y: 0, dz: 0.1 },
  lampadaire: { pose: 'sit', dx: 0.95, y: 0, dz: 0.1 },
  plante: { pose: 'sit', dx: 1.05, y: 0, dz: 0.1 },
};
const ORDER = Object.keys(NEAR);

export const activityOf = (hour) => DAY.reduce((a, [h, id]) => (hour >= h ? id : a), DAY[0][1]);
const xyz = ([x, y, z]) => ({ x, y, z });

// Les petits meubles posés, du plus attirant au moins attirant.
const floorItems = (A) => Object.entries(A).filter(([, a]) => a.cat === 'floor' && NEAR[a.k]).sort((a, b) => ORDER.indexOf(a[1].k) - ORDER.indexOf(b[1].k));
const first = (A, cat) => Object.entries(A).find(([, a]) => a.cat === cat);
function near(a) {
  const n = NEAR[a.k], side = a.floor[0] > 0 ? -1 : 1; // du côté du centre de la pièce
  return { pose: n.pose, x: a.floor[0] + side * n.dx, y: n.y, z: a.floor[2] + n.dz, wave: !!n.wave, item: 'floor:' + a.k };
}
// Où il dort : son panier, sinon son lit, sinon roulé en boule sur le tapis.
function sleepSpot(A) {
  const p = floorItems(A).find(([, a]) => a.k === 'panier');
  if (p) return near(p[1]);
  const b = first(A, 'bed');
  return b ? { pose: 'sleep', ...xyz(b[1].top), x: b[1].top[0] + (b[1].side ? 0 : 0.4) } : { pose: 'sleep', ...RUG };
}
// Où il se pose le soir : le canapé, sinon le lit, sinon le tapis.
function seatSpot(A) {
  const s = first(A, 'sofa') || first(A, 'bed');
  return s ? { pose: 'sit', ...xyz(s[1].seat), x: s[1].seat[0] + (s[1].cat === 'bed' && !s[1].side ? 0.5 : 0) } : { pose: 'sit', ...RUG };
}

// Un meuble vient d'être posé : il se met devant, côté pièce, et le regarde (null si la place est inconnue).
export function visitAt(home, spot) {
  const a = anchors(home)[spot];
  if (!a) return null;
  const [x0, x1, z0, z1] = a.foot, c = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (a.side) { const left = x0 < 0; return { do: 'visit', pose: 'sit', x: c(left ? x1 + 0.9 : x0 - 0.9, -5.6, 5.6), y: 0, z: c((z0 + z1) / 2 - 0.4, 0.6, 6.8) }; }
  // à côté, du côté du milieu de la pièce, sans le cacher
  const mid = (x0 + x1) / 2;
  return { do: 'visit', pose: 'sit', x: c(mid > 0 ? x0 - 0.8 : x1 + 0.8, -5.6, 5.6), y: 0, z: c(z0 + 0.2, 0.6, 6.8) };
}
// Dans la boutique : là où il est au moment de la journée, sans bouger.
export function stillAt(home, phase) {
  const A = anchors(home);
  if (phase === 'night') return { do: 'sleep', ...sleepSpot(A) };
  if (phase === 'dusk') return { do: 'sofa', ...seatSpot(A) };
  return { do: 'day', pose: 'front', ...RUG };
}

// hour : l'heure (avec les minutes en décimales) ; home : voir homeOf.
export function routineAt(hour, home) {
  const act = activityOf(hour), A = anchors(home);
  if (act === 'sleep') return { do: 'sleep', ...sleepSpot(A) };
  if (act === 'stretch') return { do: 'stretch', pose: 'front', ...RUG };
  if (act === 'coffee') return { do: 'coffee', pose: 'front', cup: true, x: 0.75, y: 0, z: 1.05 };
  if (act === 'walk') return { do: 'walk', pose: 'walk', x: -2.1, y: 0, z: 1.15, to: 0.55 };
  if (act === 'window') {
    // assis sous la fenêtre : sur le meuble qui s'y trouve, s'il est bas ; sinon par terre
    const bx = (BAYS[home.win] || BAYS.c).x, under = Object.entries(A).find(([z, a]) => faceOf(z) === 'back' && Math.abs(a.top[0] - bx) < 1.6 && a.cat !== 'floor');
    if (under && under[1].top[1] < 2.75) return { do: 'window', pose: 'sit', x: bx + 0.2, y: under[1].top[1], z: under[1].top[2] };
    return { do: 'window', pose: 'sit', x: under ? bx + 1.6 : bx, y: 0, z: under ? 5.2 : 6.5 };
  }
  if (act === 'sofa') return { do: 'sofa', ...seatSpot(A) };
  // L'après-midi : une heure sur deux à sa table (il écrit), sinon près d'un petit meuble, sinon une sieste.
  const tb = first(A, 'table'), list = floorItems(A), h = Math.floor(hour);
  if (tb && (h % 2 === 0 || !list.length)) return { do: 'write', pose: 'sit', ...xyz(tb[1].sit), behind: tb[0], work: 'ecrire' };
  if (list.length) return { do: 'item', ...near(list[h % list.length][1]) };
  const s = seatSpot(A);
  return { do: 'sofa', ...s, pose: s.y ? 'sleep' : 'sit' };
}
