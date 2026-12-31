// Les places de chaque meuble, en volume : où poser le bassin (u le long du meuble, t depuis son dos, y la hauteur du
// coussin), vers où il regarde (turn, en quarts de tour, par rapport au meuble), dans quelle pose, par où il monte
// (foot : le point du sol, devant), et de combien le coussin s'enfonce. Module pur, testé dans scripts/r3d.test.mjs.
// Le chat assis a 0,42 d'épaisseur dans le dos : t = l'avant du dossier + 0,40 (le dos s'appuie, sans traverser).
import { itemOf } from '../home.js';
import { worldOf, shapeOf } from '../shapes.js';

// sit et lie : [u, t, options] ; options : pose (poses.js ; sinon assis dans le coussin, ou roulé en boule), side (-1 : la
// même pose, de l'autre côté), turn, y, front (l'avant du meuble à cet endroit).
// round : pas de sens (un coussin rond) : il nous fait face. side : une chaise, il monte par le côté.
// long : un lit vu de côté ; il s'y met dans l'axe, le dos à la tête de lit : on voit son visage depuis les pieds du lit,
// et son dos, en partie caché, depuis la tête.
export const SEATS = {
  // les canapés : une place par coussin, le dos au dossier ; couché, il s'étend sur deux coussins
  'sofa:velours': { y: 1.15, sit: [[1.05, 1.03], [2.25, 1.03, { side: -1 }]], lie: [[1.65, 1.26]], front: 1.7, sink: 0.085, soft: 0.62 },
  'sofa:pouf': { y: 0.81, sit: [[1.4, 0.95], [0.85, 0.95], [1.95, 0.95]], lie: [[1.4, 1.08]], front: 1.62, sink: 0.07, soft: 0.6 },
  'sofa:banane': { y: 1.02, sit: [[1.8, 0.88], [1.15, 1.02], [2.45, 1.02]], lie: [[1.8, 1.05]], front: 1.5, sink: 0.09, soft: 0.64 },
  'sofa:angle': { y: 1.15, sit: [[2.1, 1.14], [3.22, 1.14, { side: -1, front: 2.45 }], [1.24, 1.16]], lie: [[3.22, 1.62, { pose: 'loaf', side: -1, front: 2.45 }], [2.45, 1.3, { front: 2.45 }]], front: 1.7, sink: 0.085, soft: 0.62 },
  'sofa:griffe': { y: 1.15, sit: [[1.28, 0.98]], lie: [[1.84, 1.14]], front: 1.66, sink: 0.08, soft: 0.6 },
  'sofa:club': { y: 1.14, sit: [[1, 1.22, { pose: 'nest' }]], lie: [[1, 1.22, { pose: 'doze' }]], front: 1.66, sink: 0.09, soft: 0.6 },
  'sofa:chesterfield': { y: 1.18, sit: [[1.2, 1.1], [2.8, 1.1, { side: -1 }]], lie: [[2, 1.26]], front: 1.72, sink: 0.07, soft: 0.6 },
  // les lits : roulé en boule sur la couette, ou assis au milieu
  'bed:bois': { y: 1.81, long: [2.6, 1.1], sit: [[2.7, 1.0]], lie: [[2.62, 1.12]], front: 2.2, sink: 0.13, soft: 0.8 },
  'bed:futon': { y: 0.79, long: [2.45, 1.02], sit: [[2.5, 0.95]], lie: [[2.46, 1.06]], front: 2.1, sink: 0.08, soft: 0.75 },
  'bed:barreaux': { y: 1.85, long: [2.6, 1.1], sit: [[2.7, 1.0]], lie: [[2.66, 1.12]], front: 2.2, sink: 0.13, soft: 0.8 },
  'bed:cabane': { y: 1.71, long: [2.55, 1.1], sit: [[2.6, 0.94, { pose: 'rest' }]], lie: [[2.6, 1.16]], front: 2.3, sink: 0.12, soft: 0.8 },
  'bed:baldaquin': { y: 2.09, long: [2.7, 1.2], sit: [[2.7, 1.1]], lie: [[2.75, 1.22]], front: 2.4, sink: 0.14, soft: 0.8 },
  'bed:nuage': { y: 1.53, long: [2.5, 1.15], sit: [[2.5, 1.0]], lie: [[2.5, 1.16]], front: 2.3, sink: 0.14, soft: 0.8 },
  // derrière une table : sur la chaise, sur le tabouret
  'table:bureau': { y: 0.97, sit: [[1.3, -0.5, { pose: 'perch' }]], lie: [], front: -0.2, side: 1.5, sink: 0.03, soft: 0.34 },
  'table:ronde': { y: 0.955, sit: [[0.9, -0.55, { pose: 'perch' }]], lie: [], front: -0.2, side: 1.2, sink: 0.025, soft: 0.3 },
  // les petits meubles où il se pose
  'floor:coussin': { y: 0.64, round: true, sit: [[0, -0.12]], lie: [[0, -0.1, { pose: 'loaf' }]], front: 0.86, sink: 0.13, soft: 0.6 },
  'sol:tresse': { y: 0.66, round: true, sit: [[0, -0.06]], lie: [[0, -0.05, { pose: 'loaf' }]], front: 0.8, sink: 0.05, soft: 0.6 },
  'floor:panier': { y: 0.35, sit: [[0, 0.1, { pose: 'peek' }]], lie: [[0, 0.1, { pose: 'curl' }]], front: 0.76, sink: 0.05, soft: 0.6 },
  'floor:arbre': { y: 3.19, round: true, sit: [[0.2, 0.2, { pose: 'perch' }]], lie: [], front: 0.7, sink: 0.03, soft: 0.42 },
};
const FOOT = 0.72; // le pied du meuble : à cette distance devant l'assise

// Les places d'un meuble posé (pose : x, z, a, y) : { sit: [place], lie: [place] } ; une place : { x, y, z, face (son
// sens, comme pose.a), foot: [x, z], sink, soft, pose }. null : ce meuble n'a pas de place assise.
export function seatsOf(id, pose) {
  const S = SEATS[id], sh = S && shapeOf(id);
  if (!S || !sh) return null;
  const flat = sh.kind !== 'model', cu = flat ? 0 : sh.cu, ct = flat ? 0 : sh.ct, w = flat ? 0 : itemOf(id).w;
  // couché en travers d'un meuble de côté : la tête au fond, pour qu'on voie tout son corps
  const away = Math.sin(pose.a || 0) > 0.5 ? -1 : 1;
  // un lit de côté : dans son axe ; il monte par le long côté qui donne sur la pièce
  const along = S.long && Math.abs(Math.sin(pose.a || 0)) > 0.7 ? S.long : null, wall = along && (worldOf(pose, 0, 1)[0] - pose.x) * pose.x > 0;
  const at = (lying) => ([u, t, o = {}]) => {
    // (rond : il nous fait face, donc t va vers nous, même si le meuble est tourné)
    const [x, z] = S.round ? worldOf(pose, u - cu, 0).map((v, i) => (i ? v - t : v)) : worldOf(pose, u - cu, t - ct), from = S.round ? { ...pose, a: 0 } : pose; // (rond : il monte par-devant)
    // une chaise : il monte par le côté libre, celui du milieu de la pièce ; sinon par-devant
    const side = S.side ? (worldOf(pose, w - cu, 0)[0] - pose.x) * pose.x > 0 ? -1 : 1 : 0, foot = side ? worldOf(pose, u - cu + side * S.side, t - ct) : wall ? worldOf(pose, u - cu, -FOOT - ct) : worldOf(from, u - cu, (o.front ?? S.front) + FOOT - ct);
    return { x, y: (pose.y || 0) + (o.y ?? S.y), z, face: S.round ? 0 : (pose.a || 0) + ((o.turn || 0) * Math.PI) / 2, foot, sink: S.sink, soft: S.soft, pose: o.pose || null, side: o.side || (lying && !o.pose ? away : 1) };
  };
  if (along) return { sit: [at(false)([...along, { turn: 1, pose: (S.sit[0][2] || {}).pose && 'peek' }])], lie: [at(true)([...along, { turn: 1, pose: 'curl' }])] };
  return { sit: S.sit.map(at(false)), lie: S.lie.map(at(true)) };
}
export const seatInfo = (id) => SEATS[id] || null;
