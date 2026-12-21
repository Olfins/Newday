// Les lieux du chat : leurs zones au sol, où va la fenêtre, et ce qui rentre où. Module pur, sans dessin.
// L'appartement est le premier lieu ; un autre (un café, plus tard) n'aura qu'à décrire les siens ici.
//
// Repère de la pièce (celui de roomArt.js) : x de gauche à droite, y vers le haut, z en profondeur
// (0 devant, 8 au mur du fond). Un meuble est décrit dans SON repère : u le long du mur (0 à w),
// v vers le haut, t en partant du mur (0 à d). La zone le pose contre son mur, face à la pièce.

// face : back (contre le fond), left / right (contre un mur de côté), free (au milieu, tourné vers nous).
// len : la place le long du mur ; deep : la profondeur ; only : les rayons acceptés (sinon tous).
export const PLACES = {
  appart: {
    label: 'Appartement',
    zones: {
      'fond-g': { label: 'Au fond, à gauche', face: 'back', x0: -6.5, x1: -2.3, z0: 5.45, z1: 7.95, bay: 'g' },
      'fond-c': { label: 'Au fond, au milieu', face: 'back', x0: -2.1, x1: 2.1, z0: 5.45, z1: 7.95, bay: 'c' },
      'fond-d': { label: 'Au fond, à droite', face: 'back', x0: 2.3, x1: 6.5, z0: 5.45, z1: 7.95, bay: 'd' },
      'mur-g': { label: 'Contre le mur de gauche', face: 'left', x0: -6.55, x1: -4.05, z0: 1, z1: 5.25 },
      'mur-d': { label: 'Contre le mur de droite', face: 'right', x0: 4.05, x1: 6.55, z0: 1, z1: 5.25 },
      centre: { label: 'Au milieu', face: 'free', x0: -2.3, x1: 2.3, z0: 2, z1: 4.7 },
      'coin-g': { label: 'Devant, à gauche', face: 'free', x0: -6.3, x1: -3.9, z0: 0, z1: 0.95, only: ['floor'], small: true },
      'coin-d': { label: 'Devant, à droite', face: 'free', x0: 3.9, x1: 6.3, z0: 0, z1: 0.95, only: ['floor'], small: true },
    },
    // La fenêtre se met dans une des travées du fond ; rien de haut ne peut se mettre devant.
    bays: { g: { label: 'À gauche', x: -4.4 }, c: { label: 'Au milieu', x: 0 }, d: { label: 'À droite', x: 4.4 } },
    win: { w: 3.1, y0: 2.75, y1: 7.55 },
    start: { win: 'c', at: { 'mur-g': 'bed:bois' } }, // un nouveau joueur : un lit, rien d'autre
  },
};
export const ZONES = PLACES.appart.zones;
export const BAYS = PLACES.appart.bays;
export const WIN = PLACES.appart.win;

const dims = (z) => {
  const side = z.face === 'left' || z.face === 'right';
  return { len: side ? z.z1 - z.z0 : z.x1 - z.x0, deep: side ? z.x1 - z.x0 : z.z1 - z.z0 };
};

// Un meuble (spec : { cat, w, d, tall }) tient-il dans la zone, fenêtre comprise ?
export function fits(spec, zoneId, win) {
  const z = ZONES[zoneId];
  if (!z || !spec) return false;
  if (z.only && !z.only.includes(spec.cat)) return false;
  if (z.small && (spec.tall || spec.w > 2.4)) return false;
  if (spec.tall && z.bay && z.bay === win) return false;
  const { len, deep } = dims(z);
  return spec.w <= len + 0.01 && spec.d <= deep + 0.01;
}
// La fenêtre peut-elle aller dans cette travée ? Pas derrière un meuble haut.
export const bayFree = (bay, tallAt) => !Object.entries(ZONES).some(([id, z]) => z.bay === bay && tallAt(id));

// Où se pose le meuble dans sa zone, en partant du mur : contre lui, sauf les tables et les petits
// meubles, au bord de la zone côté pièce (il reste de la place derrière pour s'asseoir).
export function frame(zoneId, spec) {
  const z = ZONES[zoneId], { len, deep } = dims(z);
  const front = spec.cat === 'table' || spec.cat === 'floor';
  const tb = z.face === 'free' ? (front ? deep - spec.d : (deep - spec.d) / 2) : front ? deep - spec.d : 0, ub = (len - spec.w) / 2;
  // (u, v, t) dans le repère du meuble → (x, y, z) dans la pièce
  if (z.face === 'left') return (u, v, t) => [z.x0 + tb + t, v, z.z1 - ub - u];
  if (z.face === 'right') return (u, v, t) => [z.x1 - tb - t, v, z.z1 - ub - u];
  return (u, v, t) => [z.x0 + ub + u, v, z.z1 - tb - t]; // fond et milieu : le « mur » est au loin
}
// L'emprise au sol d'un meuble posé : [x0, x1, z0, z1].
export function footprint(zoneId, spec) {
  const f = frame(zoneId, spec), a = f(0, 0, 0), b = f(spec.w, 0, spec.d);
  return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])];
}
// L'ordre de dessin : du fond vers nous.
export const DRAW_ORDER = ['fond-g', 'fond-c', 'fond-d', 'mur-g', 'mur-d', 'centre', 'coin-g', 'coin-d'];
