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

// ---- Places libres : un meuble se pose n'importe où, sur une grille de 0,25 unité ----
// Une place est une clé : soit une ancienne zone ('mur-g'…, gardée pour les sauvegardes et la boutique),
// soit 'face:u:t' — face back / left / right (contre ce mur, u le centre le long du mur, t l'écart au mur)
// ou free (au sol, tourné vers nous : u = x du centre, t = z du centre).
export const ROOM = { x0: -6.55, x1: 6.55, z0: 0, z1: 7.95 };
export const GRID = 0.25;
const snap = (v) => Math.round(v / GRID) * GRID;
const num = (v) => String(Math.round(v * 100) / 100);
export const keyOf = (face, u, t) => face + ':' + num(u) + ':' + num(t);
export function parseKey(key) {
  const m = /^(back|left|right|free):(-?[\d.]+):(-?[\d.]+)$/.exec(key || '');
  return m ? { face: m[1], u: +m[2], t: +m[3] } : null;
}
// La face d'une place : back, left, right ou free.
export const faceOf = (key) => (ZONES[key] ? ZONES[key].face : (parseKey(key) || {}).face);
// La zone (au sens de frame) d'une place, à la taille exacte du meuble.
export function zoneOf(key, spec) {
  if (ZONES[key]) return ZONES[key];
  const p = parseKey(key);
  if (!p || !spec) return null;
  const { w, d } = spec, { u, t } = p;
  if (p.face === 'back') return { face: 'back', x0: u - w / 2, x1: u + w / 2, z1: ROOM.z1 - t, z0: ROOM.z1 - t - d };
  if (p.face === 'left') return { face: 'left', x0: ROOM.x0 + t, x1: ROOM.x0 + t + d, z0: u - w / 2, z1: u + w / 2 };
  if (p.face === 'right') return { face: 'right', x1: ROOM.x1 - t, x0: ROOM.x1 - t - d, z0: u - w / 2, z1: u + w / 2 };
  return { face: 'free', x0: u - w / 2, x1: u + w / 2, z0: t - d / 2, z1: t + d / 2 };
}
// Un meuble haut contre le mur du fond cache-t-il la fenêtre ?
export function hidesWindow(key, spec, win) {
  if (!spec || !spec.tall || faceOf(key) !== 'back' || !BAYS[win]) return false;
  const [x0, x1] = footprint(key, spec), b = BAYS[win].x;
  return x1 > b - WIN.w / 2 + 0.05 && x0 < b + WIN.w / 2 - 0.05;
}
// Un meuble (spec : { cat, w, d, tall }) tient-il à cette place, fenêtre comprise ?
export function fits(spec, zoneId, win) {
  if (!spec) return false;
  if (!ZONES[zoneId]) {
    const z = zoneOf(zoneId, spec);
    return !!z && z.x0 >= ROOM.x0 - 0.01 && z.x1 <= ROOM.x1 + 0.01 && z.z0 >= ROOM.z0 - 0.01 && z.z1 <= ROOM.z1 + 0.01 && !hidesWindow(zoneId, spec, win);
  }
  const z = ZONES[zoneId];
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
  const z = zoneOf(zoneId, spec), { len, deep } = dims(z);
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
const overlap = (a, b, e = 0.02) => a[0] < b[1] - e && b[0] < a[1] - e && a[2] < b[3] - e && b[2] < a[3] - e;
export { overlap };
// L'ordre de dessin de meubles posés n'importe où (peintre) : celui qui est entièrement derrière d'abord ;
// côte à côte, le plus éloigné du milieu d'abord (on voit son flanc intérieur, que l'autre peut cacher).
export function paintOrder(list) { // list : [[clé, emprise]]
  const behind = ([, a], [, b]) => {
    if (a[2] >= b[3] - 0.02) return true;
    if (b[2] >= a[3] - 0.02) return false;
    return Math.abs((a[0] + a[1]) / 2) > Math.abs((b[0] + b[1]) / 2);
  };
  const out = [];
  for (const it of list) { let i = out.length; while (i > 0 && behind(it, out[i - 1]) && !behind(out[i - 1], it)) i--; out.splice(i, 0, it); }
  // une passe de plus : l'insertion peut laisser un couple mal rangé quand les emprises se croisent en biais
  for (let n = 0; n < out.length; n++) for (let i = 0; i + 1 < out.length; i++) if (behind(out[i + 1], out[i]) && !behind(out[i], out[i + 1])) [out[i], out[i + 1]] = [out[i + 1], out[i]];
  return out.map(([k]) => k);
}

// Le glisser : le centre voulu (x, z) au sol → la place la plus juste. Près d'un mur (moins de SNAP),
// le meuble s'y cale, tourné vers la pièce ; une table garde un peu de recul (le chat s'assoit derrière).
export const SNAP = 0.8;
export function placeFor(spec, x, z) {
  const back = spec.cat === 'table' ? 0.9 : 0, w = spec.w, d = spec.d;
  const gaps = [['back', ROOM.z1 - (z + d / 2)], ['left', x - w / 2 - ROOM.x0], ['right', ROOM.x1 - (x + w / 2)]];
  // contre un mur de côté, le meuble est tourné : sa longueur suit z
  const side = (f) => (f === 'left' ? x - d / 2 - ROOM.x0 : ROOM.x1 - (x + d / 2));
  gaps[1][1] = side('left'); gaps[2][1] = side('right');
  const near = gaps.filter(([, g]) => g < SNAP + back).sort((a, b) => a[1] - b[1])[0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (near && near[0] === 'back') return keyOf('back', snap(clamp(x, ROOM.x0 + w / 2, ROOM.x1 - w / 2)), back);
  if (near) return keyOf(near[0], snap(clamp(z, ROOM.z0 + w / 2, ROOM.z1 - w / 2)), back);
  return keyOf('free', snap(clamp(x, ROOM.x0 + w / 2, ROOM.x1 - w / 2)), snap(clamp(z, ROOM.z0 + d / 2, ROOM.z1 - d / 2)));
}
// Les places voisines d'une place, de la plus proche à la plus lointaine (spirale sur la grille).
export function* around(key, spec, far = 6) {
  const p = parseKey(key);
  if (!p) return;
  yield key;
  for (let r = 1; r * GRID <= far; r++) {
    const ring = [];
    if (p.face === 'free') { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) ring.push([i, j]); }
    else ring.push([-r, 0], [r, 0]);
    ring.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const [i, j] of ring) yield keyOf(p.face, p.u + i * GRID, p.t + j * GRID);
  }
  if (p.face !== 'free') { // le mur est plein : on essaie au sol, devant
    const z = zoneOf(key, spec), cx = (z.x0 + z.x1) / 2, cz = (z.z0 + z.z1) / 2;
    yield* around(keyOf('free', snap(cx), snap(cz)), spec, far);
  }
}
// Le nom d'une place, pour les lecteurs d'écran : celui de la zone d'origine la plus proche.
export function spotLabel(key, spec) {
  if (ZONES[key]) return ZONES[key].label;
  const z = zoneOf(key, spec || { w: 1, d: 1 });
  if (!z) return '';
  const cx = (z.x0 + z.x1) / 2, cz = (z.z0 + z.z1) / 2;
  return Object.values(ZONES).filter((o) => !o.small).sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - cx, (a.z0 + a.z1) / 2 - cz) - Math.hypot((b.x0 + b.x1) / 2 - cx, (b.z0 + b.z1) / 2 - cz))[0].label;
}
