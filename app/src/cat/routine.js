// La journée du chat : selon l'heure, ce qu'il fait et où, dans la pièce libre (free.js). Module pur, testé dans
// scripts/routine.test.mjs. Il suit les meubles où qu'ils soient et quel que soit leur sens : il dort dans son
// panier ou sur le lit, se pose sous la fenêtre, écrit à sa table, s'installe sur le canapé…
// Un but : { do, pose, x, y, z, on (l'article qui le porte, ou null), cup, wave, work, behind, item, wander }.
// do : sleep, stretch, coffee, walk, window, item, write, sofa ; pose : comme draw.js (sleep, sit, front, walk).
// Comment il y va (contourner, sauter) : catSim.js.
import { itemOf } from './home.js';
import { SURF } from './models.js';
import { distPoly, prismsAt, shapeOf, topUnder, worldOf } from './shapes.js';

// [heure de début, activité]. La dernière ligne commencée l'emporte.
export const DAY = [[0, 'sleep'], [6.5, 'stretch'], [7.5, 'coffee'], [9.5, 'walk'], [12, 'window'], [14, 'item'], [16, 'walk'], [18, 'sofa'], [21.5, 'sleep']];
export const activityOf = (hour) => DAY.reduce((a, [h, id]) => (hour >= h ? id : a), DAY[0][1]);

// Ce qu'il fait près de chaque petit meuble : la pose et où se mettre (dx vers le milieu de la pièce ; y : dessus).
const NEAR = {
  arbre: { pose: 'sit', dx: 0, y: 3.2, dz: 0 }, // tout en haut
  panier: { pose: 'sleep', dx: 0, y: 0.3, dz: -0.05 },
  coussin: { pose: 'sit', dx: 0, y: 0.6, dz: 0 },
  gamelle: { pose: 'sit', dx: 1, y: 0, dz: 0.1 },
  griffoir: { pose: 'front', dx: 0.95, y: 0, dz: 0.1, wave: true },
  laine: { pose: 'sit', dx: 1, y: 0, dz: 0.1 },
  lampadaire: { pose: 'sit', dx: 0.95, y: 0, dz: 0.1 },
  plante: { pose: 'sit', dx: 1.05, y: 0, dz: 0.1 },
};
const TWO = ['velours', 'griffe', 'chesterfield'];
const ORDER = Object.keys(NEAR);
const RUG0 = { x: -0.75, z: 2.775 };

// Une place prise : un objet posé à cette hauteur, à moins d'un corps de chat de (x, z). Il ne s'y installe pas : il
// pousserait l'objet contre le dossier, le meuble avec, puis croirait qu'on bouge le meuble sous lui et s'en irait.
const ROOMY = 0.5;
export function crowded(at, x, z, y, self) {
  for (const [id, P] of Object.entries(at || {})) {
    if (id === self || id === 'rug' || !((P.y || 0) > 0.01) || Math.abs((P.y || 0) - y) > 0.3) continue;
    const sh = shapeOf(id);
    if (sh && prismsAt(sh, P).some((p) => distPoly(p.poly, x, z) < ROOMY)) return true;
  }
  return false;
}

// Les points utiles de chaque article posé, dans la pièce : top (le milieu du dessus), seat (où s'asseoir),
// bed (où dormir), sit (derrière une table, sur sa chaise s'il y en a une), desk (le dessus de la table).
// seat et bed : la place prévue si elle est libre, sinon une autre sur le même dessus, sinon aucune (null).
export function anchorsOf(at) {
  const out = {};
  for (const [id, pose] of Object.entries(at || {})) {
    if (id === 'rug') continue;
    const it = itemOf(id), sh = shapeOf(id);
    if (!it || !sh) continue;
    const cat = it.cat.id, P = prismsAt(sh, pose), y0 = pose.y || 0;
    const a = { id, cat, k: it.k, pose, prisms: P, kind: sh.kind };
    if (sh.kind === 'model') {
      const L = (u, t) => worldOf(pose, u - sh.cu, t - sh.ct), h = (SURF[cat] || {})[it.k] || sh.h;
      const at3 = (u, t, y) => { const [x, z] = L(u, t), top = topUnder(P, x, z, y0 + h + 0.3); return [x, y == null ? (top ? top.y : y0 + h) : y0 + y, z]; };
      // la première place libre parmi ces points (u, t) : sur le dessus visé, et sans objet posé dessus
      const free = (pts) => {
        for (const [u, t] of pts) {
          const [x, z] = L(u, t), top = topUnder(P, x, z, y0 + h + 0.3);
          if (top && !crowded(at, x, z, top.y, id)) return [x, top.y, z];
        }
        return null;
      };
      a.top = at3(it.w / 2, it.d / 2);
      // sur un canapé à deux coussins, il prend une place, pas le milieu
      const su = it.w * (it.k === 'angle' ? 0.4 : TWO.includes(it.k) ? 0.35 : 0.5), st = it.d * (cat === 'sofa' ? 0.62 : 0.5);
      a.seat = free([[su, st], ...[0.22, -0.22, 0.34, -0.34].map((f) => [Math.min(it.w * 0.85, Math.max(it.w * 0.15, su + f * it.w)), st])]);
      if (cat === 'bed') a.bed = free([[it.w / 2 + 0.4, it.d / 2], [it.w / 2 - 0.4, it.d / 2], [it.w / 2 + 0.4, it.d * 0.3], [it.w / 2 - 0.4, it.d * 0.3], [it.w / 2 + 0.4, it.d * 0.7], [it.w / 2 - 0.4, it.d * 0.7], [it.w / 2, it.d / 2]]);
      if (cat === 'table') { const chair = it.k === 'bureau' || it.k === 'ronde'; a.sit = at3(it.w / 2, -0.62, chair ? 0.95 : 0); a.chair = chair; a.desk = at3(it.w / 2, it.d / 2, h); }
    } else a.top = [pose.x, y0 + sh.h, pose.z];
    // dans son panier, sur le coussin, en haut de l'arbre : pas si un objet y est posé
    const n = NEAR[it.k];
    if (n && n.y) a.full = crowded(at, pose.x + (pose.x > 0 ? -1 : 1) * n.dx, pose.z + n.dz, y0 + n.y, id);
    out[id] = a;
  }
  return out;
}

const spot = (p, extra) => ({ x: p[0], y: p[1], z: p[2], ...extra });
const floorItems = (A) => Object.values(A).filter((a) => a.cat === 'floor' && NEAR[a.k] && !(a.pose.y > 0.01) && !a.full).sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || (a.id < b.id ? -1 : 1));
// le premier (par son nom) de cette sorte, posé au sol, qui a cette place (key) libre
const first = (A, cat, key) => Object.values(A).filter((a) => a.cat === cat && !(a.pose.y > 0.01) && (!key || a[key])).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
const rugSpot = (ctx) => (ctx.rug ? { x: ctx.rug.x, y: 0, z: ctx.rug.z } : { x: RUG0.x, y: 0, z: RUG0.z });
function near(a) {
  const n = NEAR[a.k], side = a.pose.x > 0 ? -1 : 1; // du côté du milieu de la pièce
  return { pose: n.pose, x: a.pose.x + side * n.dx, y: n.y ? (a.pose.y || 0) + n.y : 0, z: a.pose.z + n.dz, wave: !!n.wave, item: a.id, on: n.y ? a.id : null };
}
// Où il dort : son panier, sinon son lit, sinon roulé en boule sur le tapis.
function sleepSpot(A, ctx) {
  const p = floorItems(A).find((a) => a.k === 'panier');
  if (p) return near(p);
  const b = first(A, 'bed', 'bed');
  return b ? spot(b.bed, { pose: 'sleep', on: b.id }) : { pose: 'sleep', on: null, ...rugSpot(ctx) };
}
// Où il se pose le soir : le canapé, sinon le lit, sinon le tapis.
function seatSpot(A, ctx) {
  const s = first(A, 'sofa', 'seat') || first(A, 'bed', 'seat');
  return s ? spot(s.seat, { pose: 'sit', on: s.id }) : { pose: 'sit', on: null, ...rugSpot(ctx) };
}
// Sa table pour écrire : il faut pouvoir s'asseoir derrière elle, la table entre lui et nous.
function deskOf(A) {
  return Object.values(A).filter((a) => a.cat === 'table' && a.sit && a.sit[2] > a.pose.z + 0.3 && a.sit[2] < 7.5).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
}
// Sous la fenêtre : sur le meuble bas qui s'y trouve (le premier dessus trouvé en partant du mur), sinon par terre.
function windowSpot(A, ctx) {
  const win = ctx.win || { u: 0, v: 2.75 }, u = win.u;
  // (juste sous la fenêtre ; si des objets y sont posés, un peu à côté, sur le même meuble)
  for (const dx of [0.2, -0.4, 0.8, -1]) {
    for (let z = 7.7; z > 5.4; z -= 0.1) {
      for (const a of Object.values(A)) {
        if (a.cat === 'obj' || a.cat === 'floor') continue;
        const t = topUnder(a.prisms, u + dx, z);
        if (t && t.y < (win.v || 2.75) + 0.05 && t.y > 0.3) {
          if (crowded(ctx.at, u + dx, z, t.y, a.id)) break;
          return { pose: 'sit', x: u + dx, y: t.y, z, on: a.id };
        }
      }
    }
  }
  return { pose: 'sit', x: u, y: 0, z: 6.6, on: null };
}

// ctx : { at (les poses ; ce qu'on tient n'y est pas), rug, win }.
export function goalAt(hour, ctx) {
  const act = activityOf(hour), A = anchorsOf(ctx.at);
  if (act === 'sleep') return { do: 'sleep', ...sleepSpot(A, ctx) };
  if (act === 'stretch') return { do: 'stretch', pose: 'front', on: null, ...rugSpot(ctx) };
  if (act === 'coffee') return { do: 'coffee', pose: 'front', cup: true, on: null, x: 0.75, y: 0, z: 1.05 };
  if (act === 'walk') return { do: 'walk', pose: 'front', wander: true, on: null, ...rugSpot(ctx) };
  if (act === 'window') return { do: 'window', ...windowSpot(A, ctx) };
  if (act === 'sofa') return { do: 'sofa', ...seatSpot(A, ctx) };
  // L'après-midi : une heure sur deux à sa table (il écrit), sinon près d'un petit meuble, sinon une sieste.
  const tb = deskOf(A), list = floorItems(A), h = Math.floor(hour);
  if (tb && (h % 2 === 0 || !list.length)) return { do: 'write', pose: 'sit', ...spot(tb.sit), on: tb.chair ? tb.id : null, behind: tb.id, work: 'ecrire', desk: tb.desk };
  if (list.length) return { do: 'item', ...near(list[h % list.length]) };
  const s = seatSpot(A, ctx);
  return { do: 'sofa', ...s, pose: s.y ? 'sleep' : 'sit' };
}
// Dans la boutique : là où il est au moment de la journée, sans bouger.
export function stillGoal(ctx, phase) {
  const A = anchorsOf(ctx.at);
  if (phase === 'night') return { do: 'sleep', ...sleepSpot(A, ctx) };
  if (phase === 'dusk') return { do: 'sofa', ...seatSpot(A, ctx) };
  return { do: 'day', pose: 'front', on: null, ...rugSpot(ctx) };
}
