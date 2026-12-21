// La journée du chat : selon l'heure, ce qu'il fait et où, dans la pièce (unités de roomArt.js).
// Module pur, testé dans scripts/routine.test.mjs. Les meubles posés changent ses habitudes :
// il dort dans son panier, s'installe au sommet de l'arbre à chat, mange près de sa gamelle…
// do : ce qu'il fait (sleep, stretch, coffee, walk, window, item, sofa) ; pose : comme draw.js ;
// x, y, z : là où il se tient ; to : pour la marche, l'autre bout du chemin ; flip : tourné vers la gauche.
import { SPOTS } from './home.js';

// [heure de début, activité]. La dernière ligne commencée l'emporte.
export const DAY = [[0, 'sleep'], [6.5, 'stretch'], [7.5, 'coffee'], [9.5, 'walk'], [12, 'window'], [14, 'item'], [16, 'walk'], [18, 'sofa'], [21.5, 'sleep']];

const RUG = { x: -0.75, y: 0, z: 1.35 };
// Ce qu'il fait près de chaque meuble : la pose et où se mettre par rapport à lui (dx vers le centre).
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

// Les meubles posés au sol, du plus attirant au moins attirant.
const placed = (home) => Object.entries(home.put || {})
  .filter(([, id]) => id.startsWith('floor:') && NEAR[id.slice(6)])
  .sort((a, b) => ORDER.indexOf(a[1].slice(6)) - ORDER.indexOf(b[1].slice(6)));

function near(spot, id) {
  const n = NEAR[id], sp = SPOTS[spot], side = sp.x > 0 ? -1 : 1; // du côté du centre de la pièce
  return { pose: n.pose, x: sp.x + side * n.dx, y: n.y, z: sp.z + n.dz, wave: !!n.wave, item: id };
}

// hour : l'heure (avec les minutes en décimales) ; home : voir homeOf.
export function routineAt(hour, home) {
  const act = activityOf(hour), list = placed(home), has = (k) => list.find(([, id]) => id === 'floor:' + k);
  if (act === 'sleep') {
    const p = has('panier');
    return { do: 'sleep', ...(p ? near(p[0], 'panier') : { pose: 'sleep', x: -4.75, y: 1.9, z: 4.1 }) };
  }
  if (act === 'stretch') return { do: 'stretch', pose: 'front', ...RUG };
  if (act === 'coffee') return { do: 'coffee', pose: 'front', cup: true, x: 0.75, y: 0, z: 1.05 };
  if (act === 'walk') return { do: 'walk', pose: 'walk', x: -2.1, y: 0, z: 1.15, to: 0.55 };
  if (act === 'window') return { do: 'window', pose: 'sit', x: 0.1, y: 0, z: 5.3 };
  if (act === 'sofa') return { do: 'sofa', pose: 'sit', x: 3.45, y: 1.45, z: 6.4 };
  // L'après-midi : près d'un meuble posé, un autre chaque heure ; sinon une sieste sur le canapé.
  if (!list.length) return { do: 'sofa', pose: 'sleep', x: 3.5, y: 1.5, z: 6.5 };
  const [spot, id] = list[Math.floor(hour) % list.length];
  return { do: 'item', ...near(spot, id.slice(6)) };
}
