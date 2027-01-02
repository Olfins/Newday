// La journée du chat : selon l'heure, ce qu'il fait et où, dans la pièce libre (free.js). Module pur, testé dans
// scripts/routine.test.mjs. Il suit les meubles où qu'ils soient et quel que soit leur sens : il dort dans son
// panier ou sur le lit, se pose sous la fenêtre, écrit à sa table, s'installe sur le canapé…
// Un but : { do, pose, x, y, z, on (l'article qui le porte, ou null), cup, wave, work, behind, item, wander,
//            face (vers où il se tourne, comme pose.a : 0 vers nous ; absent : peu importe), foot (par où il monte),
//            seat (sa place en volume, r3d/seats.js), watch (ce qu'il regarde), act (gratter, manger) }.
// do : sleep, stretch, coffee, walk, window, item, write, sofa ; pose : comme draw.js (sleep, sit, front, walk).
// Comment il y va (contourner, sauter) : catSim.js.
import { itemOf } from './home.js';
import { SURF } from './models.js';
import { seatsOf } from './r3d/seats.js';
import { isRug } from './rugForms.js';
import { distPoly, inPoly, OVERHEAD, prismsAt, shapeOf, topUnder, worldOf } from './shapes.js';
import { D, EYE, XW } from './view.js';

// [heure de début, activité]. La dernière ligne commencée l'emporte.
export const DAY = [[0, 'sleep'], [6.5, 'stretch'], [7.5, 'coffee'], [9.5, 'walk'], [12, 'window'], [14, 'item'], [16, 'walk'], [18, 'sofa'], [21.5, 'sleep']];
export const activityOf = (hour) => DAY.reduce((a, [h, id]) => (hour >= h ? id : a), DAY[0][1]);

// Ce qu'il fait près de chaque petit meuble : la pose, et où se mettre : dessus (on : à sa place assise ou couchée,
// r3d/seats.js), ou à côté (dx vers le milieu de la pièce). act : ce qu'il y fait, juste en face (r3d/gestures.js).
const NEAR = {
  arbre: { pose: 'sit', on: 'sit' }, // tout en haut
  panier: { pose: 'sleep', on: 'lie' },
  coussin: { pose: 'sit', on: 'sit' },
  gamelle: { pose: 'sit', act: 'eat' },
  griffoir: { pose: 'front', wave: true, act: 'scratch' },
  laine: { pose: 'sit', dx: 1.24, dz: 0.1 },
  lampadaire: { pose: 'sit', dx: 0.95, dz: 0.1 },
  plante: { pose: 'sit', dx: 1.05, dz: 0.1 },
  tresse: { pose: 'sit', on: 'sit' }, // (le pouf tressé, home.js : c'est de la déco, mais il n'a pas lu l'étiquette)
};
const ORDER = Object.keys(NEAR);
const RUG0 = { x: -0.75, z: 2.775 };

// Une place par terre où il ne tient pas : contre un mur, ou contre un autre meuble (self : celui où il s'installe) ; ce qu'il peut
// pousser ne le gêne pas.
export const PUSHABLE = 2.6; // ce qui pèse moins, il le pousse en passant
const taken = (at, x, z, self) => Math.abs(x) > XW - 0.55 || z > 7.5 || z < 0.5 || Object.entries(at || {}).some(([id, P]) => { const sh = id === self || isRug(id) || (P.y || 0) > 0.5 ? null : shapeOf(id); return !!sh && (sh.mass > PUSHABLE || sh.tall) && prismsAt(sh, P).some((p) => p.y0 < OVERHEAD && distPoly(p.poly, x, z) < 0.55); });
// Une place prise : un objet posé à cette hauteur, à moins d'un corps de chat de (x, z). Il ne s'y installe pas : il
// pousserait l'objet contre le dossier, le meuble avec, puis croirait qu'on bouge le meuble sous lui et s'en irait.
const ROOMY = 0.5;
export function crowded(at, x, z, y, self) {
  for (const [id, P] of Object.entries(at || {})) {
    if (id === self || isRug(id) || !((P.y || 0) > 0.01) || Math.abs((P.y || 0) - y) > 0.3) continue;
    const sh = shapeOf(id);
    if (sh && prismsAt(sh, P).some((p) => distPoly(p.poly, x, z) < ROOMY)) return true;
  }
  return false;
}

// Les points utiles de chaque article posé, dans la pièce : top (le milieu du dessus), sit (sa place assise, en volume :
// r3d/seats.js), lie (sa place couchée), desk (le dessus de la table), behind (derrière une table sans chaise).
// sit et lie : la première place libre (rien de posé dessus), sinon aucune (null).
export function anchorsOf(at) {
  const out = {};
  for (const [id, pose] of Object.entries(at || {})) {
    if (isRug(id)) continue;
    const it = itemOf(id), sh = shapeOf(id);
    if (!it || !sh) continue;
    const cat = it.cat.id, P = prismsAt(sh, pose), y0 = pose.y || 0;
    const a = { id, cat, k: it.k, pose, prisms: P, kind: sh.kind };
    if (sh.kind === 'model') {
      const L = (u, t) => worldOf(pose, u - sh.cu, t - sh.ct), h = (SURF[cat] || {})[it.k] || sh.h;
      const at3 = (u, t, y) => { const [x, z] = L(u, t), top = topUnder(P, x, z, y0 + h + 0.3); return [x, y == null ? (top ? top.y : y0 + h) : y0 + y, z]; };
      a.top = at3(it.w / 2, it.d / 2);
      // (un meuble l'empêche de s'asseoir derrière elle : à un bout, le plus près du milieu de la pièce d'abord)
      if (cat === 'table') { const ends = [at3(-0.62, it.d / 2, 0), at3(it.w + 0.62, it.d / 2, 0)].sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])); a.desk = at3(it.w / 2, it.d / 2, h); a.behind = at3(it.w / 2, -0.62, 0); a.place = [a.behind, ...ends].find(([x, , z]) => !taken(at, x, z, id)) || null; }
    } else a.top = [pose.x, y0 + sh.h, pose.z];
    // ses places : au fond du coussin, le dos au dossier ; dans son panier, sur le coussin, en haut de l'arbre…
    const S3 = seatsOf(id, pose), open = (list) => list.find((p) => !crowded(at, p.x, p.z, p.y, id)) || null;
    a.sit = S3 && open(S3.sit); a.lie = S3 && open(S3.lie);
    // les petits meubles où il s'installe : pas si un objet y est posé
    const n = NEAR[it.k];
    if (n && n.on) a.full = !a[n.on];
    out[id] = a;
  }
  return out;
}

const spot = (p, extra) => ({ x: p[0], y: p[1], z: p[2], ...extra });
// s'installer à cette place (r3d/seats.js) de cet article
const place = (a, p, extra) => ({ x: p.x, y: p.y, z: p.z, on: a.id, face: p.face, foot: p.foot, seat: p, ...extra });
const floorItems = (A) => Object.values(A).filter((a) => (a.cat === 'floor' || a.id === 'sol:tresse') && NEAR[a.k] && !(a.pose.y > 0.01) && !a.full).sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || (a.id < b.id ? -1 : 1));
// le premier (par son nom) de cette sorte, posé au sol, qui a cette place (key) libre
const first = (A, cat, key) => Object.values(A).filter((a) => a.cat === cat && !(a.pose.y > 0.01) && (!key || a[key])).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
const rugSpot = (ctx) => (ctx.rug ? { x: ctx.rug.x, y: 0, z: ctx.rug.z } : { x: RUG0.x, y: 0, z: RUG0.z });
function near(a) {
  const n = NEAR[a.k], side = a.pose.x > 0 ? -1 : 1; // du côté du milieu de la pièce
  if (n.on) return place(a, a[n.on], { pose: n.pose, item: a.id, wave: false });
  // à côté d'un objet, il se tourne vers lui, de trois quarts pour nous ; pour s'en servir, il se met juste derrière, face à
  // nous (par le côté, si l'objet est tourné ou contre le mur du fond)
  const behind = n.act && Math.abs(Math.sin(a.pose.a || 0)) < 0.7 && a.pose.z < 6.1, dx = n.act ? (behind ? 0.4 : 1.02) : n.dx, dz = n.act ? (behind ? 0.9 : 0.3) : n.dz;
  return { pose: n.pose, x: a.pose.x + side * dx, y: 0, z: a.pose.z + dz, wave: !!n.wave, item: a.id, on: null, act: n.act || null, face: n.act ? Math.atan2(-side * dx, dz) : -side * 0.95, watch: [a.pose.x, 0.6, a.pose.z] };
}
// Où il dort : son panier, sinon son lit, sinon roulé en boule sur le tapis.
function sleepSpot(A, ctx) {
  const p = floorItems(A).find((a) => a.k === 'panier');
  if (p) return near(p);
  const b = first(A, 'bed', 'lie');
  return b ? place(b, b.lie, { pose: 'sleep' }) : { pose: 'sleep', on: null, face: 0, ...rugSpot(ctx) };
}
// Où il se pose le soir : le canapé, sinon le lit, sinon le tapis.
function seatSpot(A, ctx) {
  const s = first(A, 'sofa', 'sit') || first(A, 'bed', 'sit');
  return s ? place(s, s.sit, { pose: 'sit' }) : { pose: 'sit', on: null, face: 0, ...rugSpot(ctx) };
}
// Sa sieste : couché sur le canapé, sinon sur le lit, sinon sur le tapis.
function napSpot(A, ctx) {
  const s = first(A, 'sofa', 'lie') || first(A, 'bed', 'lie');
  return s ? place(s, s.lie, { pose: 'sleep' }) : { pose: 'sit', on: null, face: 0, ...rugSpot(ctx) };
}
// Sa table pour écrire : il faut pouvoir s'asseoir derrière elle, la table entre lui et nous. Sur sa chaise, sinon par terre
// (a.place : derrière elle, ou à un bout) ; jamais à côté, à écrire dans le vide.
function deskOf(A) {
  return Object.values(A).filter((a) => a.cat === 'table' && (a.sit || a.place) && a.behind[2] > a.pose.z + 0.3 && a.behind[2] < 7.5).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
}
function writeSpot(tb) {
  const p = tb.sit ? place(tb, tb.sit) : spot(tb.place, { on: null });
  return { ...p, do: 'write', pose: 'sit', behind: tb.id, work: 'ecrire', desk: tb.desk, face: Math.atan2(tb.desk[0] - p.x, p.z - tb.desk[2]) };
}
// Combien de lui on ne voit pas, assis en (x, z), par terre (ou à la hauteur y) : 0 (rien ne le cache) à 3 (tout). L'œil est devant la pièce,
// un peu en hauteur (view.js) ; trois points de sa poitrine, et ce qui se trouve entre eux et nous.
export function hiddenAt(A, x, z, y = 0, h = 1.05, w = 0.35) { // (h, w : à quelle hauteur de lui, et de quelle largeur ; boardVisit.js regarde aussi son visage)
  const P = Object.values(A).flatMap((a) => a.prisms); let n = 0;
  for (const dx of [-w, 0, w]) for (let t = 0.02; t < 0.5; t += 0.015) {
    const Z = z - (D + z) * t; if (Z < 0) break;
    const X = (x + dx) * (1 - t), Y = y + h + (EYE - y - h) * t;
    if (P.some((p) => Y > p.y0 && Y < p.y1 && inPoly(p.poly, X, Z))) { n++; break; }
  }
  return n;
}
// Par terre, face à la fenêtre : juste dessous, sinon à côté, là où on le voit ; null si les meubles le cachent partout.
function windowFloor(A, u, z) {
  const P = Object.values(A).flatMap((a) => a.prisms), free = (x) => Math.abs(x) < XW - 0.75 && P.every((p) => p.y0 > 1.6 || distPoly(p.poly, x, z) > 0.45);
  const xs = [0, -1.3, 1.3, -2, 2, -2.7, 2.7].map((d) => u + d).filter(free);
  for (const most of [0, 1]) { const x = xs.find((v) => hiddenAt(A, v, z) <= most); if (x != null) return x; }
  return null;
}
// Sous la fenêtre : sur le meuble bas qui s'y trouve, tourné vers elle (de la place pour ses pattes devant le mur) ; sur
// un canapé ou un lit, à sa place ; sinon par terre.
function windowSpot(A, ctx) {
  const win = ctx.win || { u: 0, v: 2.75 }, u = win.u;
  for (const a of Object.values(A)) if ((a.cat === 'sofa' || a.cat === 'bed') && a.sit && a.sit.z > 5.4 && Math.abs(a.sit.x - u) < 1.6 && !(a.pose.y > 0.01)) return place(a, a.sit, { pose: 'sit' });
  // (juste sous la fenêtre ; si des objets y sont posés, un peu à côté, sur le même meuble)
  for (const dx of [0.2, -0.4, 0.8, -1]) {
    for (let z = 7.05; z > 5.4; z -= 0.1) {
      for (const a of Object.values(A)) {
        if (a.cat !== 'store' && a.cat !== 'table') continue;
        const t = topUnder(a.prisms, u + dx, z);
        if (t && t.y < (win.v || 2.75) + 0.05 && t.y > 0.3) {
          if (crowded(ctx.at, u + dx, z, t.y, a.id)) break;
          return { pose: 'sit', x: u + dx, y: t.y, z, on: a.id, face: Math.PI * 0.84, watch: [u, (win.v || 2.75) + 1.6, 12] };
        }
      }
    }
  }
  // par terre, là où on le voit ; caché partout : sur son canapé (ou son lit), d'où il voit la fenêtre aussi bien
  const x = windowFloor(A, u, 6.6), s = x == null && (first(A, 'sofa', 'sit') || first(A, 'bed', 'sit'));
  if (s) return place(s, s.sit, { pose: 'sit' });
  const X = x == null ? u : x;
  return { pose: 'sit', x: X, y: 0, z: 6.6, on: null, face: X === u ? Math.PI * 0.84 : Math.atan2(u - X, -1.8), watch: [u, (win.v || 2.75) + 1.6, 12] };
}

// ctx : { at (les poses ; ce qu'on tient n'y est pas), rug, win }.
export function goalAt(hour, ctx) {
  const act = activityOf(hour), A = anchorsOf(ctx.at);
  if (act === 'sleep') return { do: 'sleep', ...sleepSpot(A, ctx) };
  if (act === 'stretch') return { do: 'stretch', pose: 'front', on: null, face: 0, ...rugSpot(ctx) };
  if (act === 'coffee') return { do: 'coffee', pose: 'front', cup: true, on: null, face: 0, x: 0.75, y: 0, z: 1.05 };
  if (act === 'walk') return { do: 'walk', pose: 'front', wander: true, on: null, ...rugSpot(ctx) };
  if (act === 'window') return { do: 'window', ...windowSpot(A, ctx) };
  if (act === 'sofa') return { do: 'sofa', ...seatSpot(A, ctx) };
  // L'après-midi : une heure sur deux à sa table (il écrit), sinon près d'un petit meuble, sinon une sieste.
  const tb = deskOf(A), list = floorItems(A), h = Math.floor(hour);
  if (tb && (h % 2 === 0 || !list.length)) return writeSpot(tb);
  if (list.length) return { do: 'item', ...near(list[h % list.length]) };
  return { do: 'sofa', ...napSpot(A, ctx) };
}
// Dans la boutique : là où il est au moment de la journée, sans bouger.
export function stillGoal(ctx, phase) {
  const A = anchorsOf(ctx.at);
  if (phase === 'night') return { do: 'sleep', ...sleepSpot(A, ctx) };
  if (phase === 'dusk') return { do: 'sofa', ...seatSpot(A, ctx) };
  return { do: 'day', pose: 'front', on: null, ...rugSpot(ctx) };
}
