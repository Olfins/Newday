// La pièce libre : où est chaque chose, au centième près, et ce qui est rangé. Module pur, testé dans
// scripts/free.test.mjs.
//
// Données : s.lib.free = { v: 1, at: { id: [x, z, a, y] }, wall: { id: [mur, u, v] }, win: [u, v], mute }
//   at : ce qui est posé au sol ou sur un meuble (x, z : le centre ; a : l'angle ; y : la hauteur de sa base) ;
//        'rug' est le tapis principal (son motif reste dans s.lib.set.rug), 'rug:…' les autres (rugs.js : y est leur rang).
//   wall : les cadres accrochés (mur 'l', 'b' ou 'r' ; u le long du mur, v la hauteur du centre), jamais dans at.
//        Le tableau de tâches y est aussi pendant que l'app tourne, mais il s'enregistre à part (board.js : s.lib.board).
//   win : la fenêtre, sur le mur du fond (u : le milieu, v : le bas de la vitre).
// Ce qui est possédé et absent de at (ou de wall) est rangé. L'ancienne pièce (s.lib.room, par zones) n'est
// jamais modifiée : la première fois, elle est reprise telle quelle (voir migrate) ; revenir en arrière la retrouve.
import { BAYS, frame, PLACES, WIN as WIN0 } from './places.js';
import { boardOf, isBoard, MODELS } from './board.js';
import { hasItem, homeOf, itemOf, specOf } from './home.js';
import { countRugs, isRug, kindOf, MAX_RUGS, pileOf, ranked, rugIdOf, rugSpot } from './rugs.js';
import { footAt, prismsAt, shapeOf, topUnder } from './shapes.js';
import { PAINTED } from './views4.js';
import { overlaps, pushOut } from './geom.js';
import { XW } from './view.js';

export const ROOM = { x0: -6.55, x1: 6.55, z0: 0, z1: 7.95 };
// Devant, la pièce s'arrête où l'écran s'arrête : les coins avant sont coupés.
export const inRoom = (x, z, m = 0) => x >= ROOM.x0 + m && x <= ROOM.x1 - m && z >= ROOM.z0 + m && z <= ROOM.z1 - m && Math.abs(x) <= 6.047 + (z / 0.661) * 0.503 - m * 1.2;
const PLACE_CATS = ['bed', 'sofa', 'table', 'store', 'floor', 'obj', 'sol'];

// ---- Les cadres et la fenêtre ----
// Ce qui s'accroche aux murs : w × h, ses couleurs, et la place où il arrive (at : le mur, u, v). Les cinq « pic: » sont
// offerts à tout le monde ; la photo encadrée et la déco murale s'achètent (home.js) et s'accrochent comme eux. low : ce qui dépasse
// du mur ne descend pas plus bas (ce qui est posé devant, ou le chat en haut de son arbre, ne passe pas au travers).
export const PICS = {
  'pic:1': { w: 0.8, h: 1.5, c: '#EBCB9A', d: '#B4583F', at: ['l', 5.4, 7.05] },
  'pic:2': { w: 0.8, h: 1.5, c: '#8FB4C4', d: '#5C7F6C', at: ['l', 6.5, 5.95] },
  'pic:3': { w: 1.2, h: 1.9, c: '#9DBFC6', d: '#2F4A63', at: ['l', 4, 6.85] },
  'pic:4': { w: 0.9, h: 1.4, c: '#F0C68E', d: '#3F6350', at: ['r', 3.95, 7.2] },
  'pic:5': { w: 0.9, h: 1.4, c: '#E9CE96', d: '#A9503F', at: ['r', 5.75, 7.1] },
  'obj:cadre': { w: 1.6, h: 2, c: '#E6D5AF', d: '#D8842F', wood: '#A9782F', at: ['b', 4.7, 6.4] },
  'mur:tenture': { w: 1.9, h: 2.7, at: ['b', -4.6, 5.9] },
  'mur:assiettes': { w: 2, h: 1.95, at: ['b', 4.6, 6.2] },
  'mur:miroir': { w: 1.42, h: 2.44, at: ['b', 4.5, 5.6] },
  'mur:applique': { w: 0.8, h: 0.8, low: 3.6, at: ['b', -3.5, 6] },
  'mur:affiche': { w: 1.7, h: 2.3, at: ['b', -4.7, 5.8] },
  'mur:etagere': { w: 2.36, h: 1.26, low: 3.7, at: ['b', 4.7, 5.3] },
  ...Object.fromEntries(Object.entries(MODELS).map(([k, { w, h, low, at }]) => ['board:' + k, { w, h, low, at }])),
};
export const isPic = (id) => Object.hasOwn(PICS, id);
export const isGift = (id) => isPic(id) && id.startsWith('pic:');
// La fenêtre. w, h : l'ouverture dans le mur ; deep : l'épaisseur du mur (le châssis est au fond) ; bar : ce qu'on voit des
// montants du châssis, tout autour du carreau ; rod, out : la tringle, au-dessus de l'ouverture et de chaque côté ; pane :
// largeur et hauteur du carreau par où entre le jour (la lumière de la pièce est réglée dessus).
export const WIN = { w: 3.45, h: 5.3, deep: 1.15, bar: 0.1, rod: 0.52, out: 0.945, pane: [3.1, 4.8] };
// La place que prend la fenêtre sur le mur, rideaux, tringle et appui compris : des cadres sont accrochés tout autour, elle ne change pas.
const SIDE = 2.8;
export const winRect = ({ u, v }) => [u - SIDE, u + SIDE, v - 0.5, v + 6.15];
export const picRect = (id, { u, v }) => { const p = PICS[id]; return [u - p.w / 2 - 0.12, u + p.w / 2 + 0.12, v - p.h / 2 - 0.12, v + p.h / 2 + 0.12]; };
// Les limites d'un mur pour le centre d'un cadre (le bord avant des murs de côté est hors champ ; plus bas que le dossier
// d'un canapé, il aurait l'air posé par terre).
export function wallBounds(w, pw, ph, low = 1.9) {
  const v = [low + ph / 2, 9.5 - ph / 2];
  if (w === 'b') return { u: [-XW + 0.15 + pw / 2, XW - 0.15 - pw / 2], v };
  return { u: [1.4 + pw / 2, 7.9 - pw / 2], v };
}
const WIN_U = [-XW + 0.2 + SIDE, XW - 0.2 - SIDE], WIN_V = [1.3, 2.95];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const apart = (a, b) => a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2];
// Glisse un rectangle du mur hors de ceux qu'il chevauche, sans sortir de ses limites (null : pas de place ici).
function slideOut(at, rectOf, b, others) {
  at = { u: clamp(at.u, b.u[0], b.u[1]), v: clamp(at.v, b.v[0], b.v[1]) };
  for (let n = 0; n < 8; n++) {
    const r = rectOf(at), hit = others.find((o) => !apart(r, o));
    if (!hit) return at;
    // le plus court pour en sortir, le long du mur ou en hauteur
    const moves = [[hit[0] - r[1] - 1e-4, 0], [hit[1] - r[0] + 1e-4, 0], [0, hit[2] - r[3] - 1e-4], [0, hit[3] - r[2] + 1e-4]].sort((a, c) => Math.hypot(...a) - Math.hypot(...c));
    const ok = moves.map(([du, dv]) => ({ u: at.u + du, v: at.v + dv })).find((q) => q.u >= b.u[0] - 1e-6 && q.u <= b.u[1] + 1e-6 && q.v >= b.v[0] - 1e-6 && q.v <= b.v[1] + 1e-6);
    if (!ok) return null;
    at = ok;
  }
  return null;
}
// La fenêtre glissée en (u, v) : là où elle peut aller, sur le mur du fond, sans recouvrir un cadre (null : elle reste).
export function placeWindow(L, u, v) {
  const others = Object.entries(L.wall || {}).filter(([, q]) => q.w === 'b').map(([o, q]) => picRect(o, q));
  return slideOut({ u, v }, winRect, { u: WIN_U, v: WIN_V }, others);
}
// Un cadre glissé sur un mur, en (u, v) : la place la plus proche, dans le mur, sans chevaucher la fenêtre ni un autre cadre.
export function placePic(L, id, w, u, v) {
  const p = PICS[id], others = [...(w === 'b' && L.win ? [winRect(L.win)] : []), ...Object.entries(L.wall || {}).filter(([o, q]) => o !== id && q.w === w).map(([o, q]) => picRect(o, q))];
  const at = slideOut({ u, v }, (q) => picRect(id, q), wallBounds(w, p.w, p.h, p.low), others);
  return at && { w, ...at };
}
// Où un cadre s'accroche en arrivant : à sa place, ou juste à côté si elle est prise ; sinon au bout de mur libre le plus
// proche (sur le même mur d'abord) ; null si les murs sont pleins.
export function hang(L, id) {
  const [w0, u0, v0] = PICS[id].at, near = placePic(L, id, w0, u0, v0); if (near) return near;
  for (const w of [w0, ...['b', 'l', 'r'].filter((o) => o !== w0)]) {
    const uu = w === w0 ? u0 : w === 'b' ? 0 : 4.6; let best = null, far = Infinity;
    for (let u = -6; u <= 8; u += 0.5) for (let v = 4; v <= 8.5; v += 0.5) {
      const q = placePic(L, id, w, u, v), d = Math.hypot(u - uu, v - v0);
      if (q && d < far && Math.abs(q.u - u) < 0.01 && Math.abs(q.v - v) < 0.01) { best = q; far = d; }
    }
    if (best) return best;
  }
  return null;
}

// ---- Le tableau de tâches : un seul à la fois ----
export const boardIn = (L) => Object.keys((L && L.wall) || {}).find(isBoard) || null;
// La pièce avec ce tableau : à la place de l'autre s'il y en a un (ou juste à côté s'il n'y tient pas) ; null : les murs sont pleins.
// at : [mur, u, v], sa place si on la connaît.
export function hangBoard(L, id, at = null) {
  const old = boardIn(L), wall = { ...L.wall }, q = old ? [wall[old].w, wall[old].u, wall[old].v] : at; if (old) delete wall[old];
  const M = { ...L, wall }, p = (q && (placePic(M, id, ...q) || near(M, id, q))) || hang(M, id);
  return p ? { ...M, wall: { ...wall, [id]: p } } : null;
}
// La place libre la plus proche de là, sur le même mur.
function near(L, id, [w, u0, v0]) {
  let best = null, far = Infinity;
  for (let u = -6; u <= 8; u += 0.5) for (let v = 4; v <= 8.5; v += 0.5) { const q = placePic(L, id, w, u, v), d = q ? Math.hypot(q.u - u0, q.v - v0) : Infinity; if (d < far) { best = q; far = d; } }
  return best;
}
// ---- Ce qui se pose ----
export const placeable = (id) => id === 'rug' || (isRug(id) && !!itemOf(id)) || isPic(id) || (!!itemOf(id) && PLACE_CATS.includes(itemOf(id).cat.id) && !!shapeOf(id));
// Tout ce qu'on a et qui peut aller dans la pièce : le lit offert, les achats, les tapis (le principal, sous le nom 'rug', n'y est
// qu'une fois ; le damier offert aussi), les cadres offerts.
export function ownedPieces(S) {
  const main = homeOf(S || {}).rug, own = Object.keys((S.lib && S.lib.own) || {}).filter((id) => hasItem(S, id) && id !== 'rug:' + main);
  return [...new Set(['bed:bois', ...own, 'rug', ...(main === 'damier' ? [] : ['rug:damier']), ...Object.keys(PICS).filter(isGift), ...(boardOf(S) ? ['board:' + boardOf(S).k] : [])])].filter(placeable);
}

// La pièce en images (RoomFlat.js) n'a que quatre vues de ces meubles : lâchés, ils y vont au quart de tour le plus proche.
export const squared = (id, a = 0) => (PAINTED.has(id) ? Math.round(a / (Math.PI / 2)) * (Math.PI / 2) : a);

// ---- La pièce, lue des données ----
const r3 = (n) => Math.round(n * 1000) / 1000;
const poseOk = (p) => Array.isArray(p) && p.length >= 2 && p.slice(0, 4).every((n) => n == null || Number.isFinite(n));
export function layoutOf(S) {
  const L = furnished(S), b = boardOf(S);
  return (b && b.at && hangBoard(L, 'board:' + b.k, b.at)) || L;
}
function furnished(S) {
  const lib = (S && S.lib) || {}, f = lib.free;
  if (!f || f.v !== 1) return migrate(S);
  const own = new Set(ownedPieces(S)), wall = {};
  let at = {};
  Object.entries(f.at || {}).forEach(([id, p]) => { if (own.has(id) && !isPic(id) && poseOk(p)) at[id] = { x: p[0], z: p[1], a: p[2] || 0, y: p[3] || 0 }; });
  oneEach(at, homeOf(S).rug);
  if (snagged(at)) at = untangle(raised(at)); // rien ne se chevauche
  Object.entries(f.wall || {}).forEach(([id, p]) => { if (own.has(id) && isPic(id) && !isBoard(id) && Array.isArray(p) && ['l', 'b', 'r'].includes(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2])) wall[id] = { w: p[0], u: p[1], v: p[2] }; });
  const win = Array.isArray(f.win) && Number.isFinite(f.win[0]) && Number.isFinite(f.win[1]) ? { u: f.win[0], v: f.win[1] } : { u: 0, v: WIN0.y0 };
  return hungUp({ at, wall, win, mute: !!f.mute }, Object.keys(f.at || {}).filter((id) => own.has(id)));
}
// Les tapis lus des données : jamais deux fois le même (le motif du principal a pu changer sur un appareil resté à l'ancienne version),
// quatre au plus (ceux du dessus d'abord), et leurs rangs sans trou.
function oneEach(at, main) {
  if (at['rug:' + main]) { if (!at.rug) at.rug = at['rug:' + main]; delete at['rug:' + main]; }
  pileOf(at, main).slice(0, -MAX_RUGS).forEach(({ id }) => delete at[id]);
  Object.assign(at, ranked(at));
}
// Une photo posée au sol ou sur un meuble, du temps où c'était un objet : elle s'accroche au mur.
function hungUp(L, ids) {
  for (const id of ids) if (isPic(id) && !L.wall[id]) { const q = hang(L, id); if (q) L.wall[id] = q; }
  return L;
}
const spot = (p) => [p.w, r3(p.u), r3(p.v)];
// Tout ce qui fait la pièce, tableau compris, en un seul texte : a-t-elle changé ?
export const stampOf = (L) => { const id = boardIn(L); return JSON.stringify([serialize(L), id && [id, ...spot(L.wall[id])]]); };
export function serialize(L) {
  const at = {}, wall = {};
  Object.entries(L.at).forEach(([id, p]) => { at[id] = [r3(p.x), r3(p.z), r3(p.a || 0), r3(p.y || 0)]; });
  Object.entries(L.wall).forEach(([id, p]) => { if (!isBoard(id)) wall[id] = spot(p); });
  return { v: 1, at, wall, win: [r3(L.win.u), r3(L.win.v)], mute: !!L.mute };
}
// La pièce d'avant (par zones) reprise telle quelle : même place, même sens, objets sur leurs meubles.
export function migrate(S) {
  const home = homeOf(S || {}), at = {};
  const turn = { back: 0, free: 0, left: Math.PI / 2, right: -Math.PI / 2 };
  Object.entries(home.at).forEach(([zone, id]) => {
    const sp = specOf(id), sh = shapeOf(id);
    if (!sp || !sh) return;
    const f = frame(zone, sp), face = zoneFace(zone);
    const [x, , z] = sh.kind === 'model' ? f(sh.cu, 0, sh.ct) : f(sp.w / 2, 0, sp.d / 2);
    // contre le mur de gauche, un lit garde sa tête au fond, comme avant (on le voit par le pied)
    const a = sh.kind !== 'model' ? 0 : face === 'left' && sp.cat === 'bed' ? -Math.PI / 2 : turn[face] || 0;
    at[id] = { x, z, a, y: 0 };
  });
  // les objets sur leurs meubles, au milieu du dessus
  Object.entries(home.on).forEach(([zone, id]) => {
    const host = home.at[zone], sp = specOf(host), sh = shapeOf(id), hs = shapeOf(host);
    if (isPic(id) || !sp || !sh || !hs || !at[host]) return;
    const [x, , z] = frame(zone, sp)(sp.w / 2, 0, sp.d / 2), top = topUnder(prismsAt(hs, at[host]), x, z);
    at[id] = { x, z, a: 0, y: top ? top.y : 0 };
  });
  at.rug = { x: 0, z: 2.775, a: 0, y: 0 };
  const wall = Object.fromEntries(Object.entries(PICS).filter(([id]) => isGift(id)).map(([id, p]) => [id, { w: p.at[0], u: p.at[1], v: p.at[2] }]));
  return hungUp({ at: untangle(at), wall, win: { u: (BAYS[home.win] || BAYS.c).x, v: WIN0.y0 }, mute: false }, Object.values(home.on));
}
const zoneFace = (zone) => { const m = /^(back|left|right|free):/.exec(zone); return m ? m[1] : (PLACES.appart.zones[zone] || {}).face || 'free'; };

// ---- Rien ne se chevauche ----
const solidsOf = (at, skip) => Object.entries(at).filter(([id]) => id !== skip && !isRug(id)).map(([id, p]) => ({ id, p, sh: shapeOf(id) })).filter((o) => o.sh);
// Une pièce rangée quand les volumes étaient ceux des dessins plats : deux choses s'y chevauchent-elles vraiment ?
// (Le moteur laisse un léger contact ; au-delà, on les écarte ici, tout droit, au lieu de les laisser se bousculer.)
const SNAG = 0.08;
function snagged(at) {
  const L = solidsOf(at).map((o) => { const P = prismsAt(o.sh, o.p); return { P, r: Math.max(...P.flatMap((q) => q.poly.map(([x, z]) => Math.hypot(x - o.p.x, z - o.p.z)))), x: o.p.x, z: o.p.z, sh: o.sh, p: o.p }; });
  if (L.some((o) => { const q = keepIn(o.sh, o.p); return q && Math.hypot(q.x - o.p.x, q.z - o.p.z) > SNAG; })) return true;
  return L.some((A, i) => L.slice(i + 1).some((B) => Math.hypot(A.x - B.x, A.z - B.z) < A.r + B.r && A.P.some((a) => B.P.some((b) => { if (!(a.y0 < b.y1 - 0.01 && b.y0 < a.y1 - 0.01)) return false; const d = pushOut(a.poly, b.poly); return d && Math.hypot(...d) > SNAG; }))));
}
// Un objet posé là où un meuble a maintenant un oreiller ou un accoudoir : il se retrouve dessus, pas dedans.
function raised(at0) {
  const at = { ...at0 };
  for (const [id, p] of Object.entries(at)) { if (isRug(id) || !(p.y > 0.05)) continue; const t = topUnder(solidsOf(at, id).filter((o) => o.sh.kind === 'model').flatMap((o) => prismsAt(o.sh, at[o.id])), p.x, p.z, p.y + 0.9); if (t && t.y > p.y + 0.03) at[id] = { ...p, y: t.y }; }
  return at;
}
// Les articles qui se chevauchent sont écartés (le plus léger bouge), puis gardés dans la pièce.
export function untangle(at0) {
  const at = Object.fromEntries(Object.entries(at0).map(([id, p]) => [id, { ...p }]));
  for (let n = 0; n < 60; n++) {
    let moved = false;
    const L = solidsOf(at);
    for (const o of L) { const q = keepIn(o.sh, at[o.id]); if (q) { at[o.id] = q; moved = true; } }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const A = L[i], B = L[j], PA = prismsAt(A.sh, at[A.id]), PB = prismsAt(B.sh, at[B.id]);
      let push = null;
      for (const a of PA) for (const b of PB) {
        if (!(a.y0 < b.y1 - 0.01 && b.y0 < a.y1 - 0.01)) continue;
        const d = pushOut(a.poly, b.poly);
        if (d && (!push || Math.hypot(...d) > Math.hypot(...push))) push = d;
      }
      if (!push) continue;
      const [who, s] = A.sh.mass <= B.sh.mass ? [A.id, 1.02] : [B.id, -1.02];
      at[who] = { ...at[who], x: at[who].x + push[0] * s, z: at[who].z + push[1] * s };
      moved = true;
    }
    if (!moved) return at;
  }
  // toujours coincé : on lui cherche une vraie place libre
  for (const o of solidsOf(at)) {
    const others = solidsOf(at, o.id).flatMap((q) => prismsAt(q.sh, at[q.id]));
    if (prismsAt(o.sh, at[o.id]).some((a) => others.some((b) => a.y0 < b.y1 - 0.01 && b.y0 < a.y1 - 0.01 && overlaps(a.poly, b.poly, 0.01)))) {
      const s = findSpot(at, o.id, at[o.id], at[o.id].a);
      if (s) at[o.id] = s; else delete at[o.id];
    }
  }
  return at;
}
// Un article qui dépasse de la pièce y revient (null s'il est déjà dedans).
export function keepIn(sh, p) {
  const pts = footAt(sh, p);
  let dx = 0, dz = 0;
  for (const [x, z] of pts) {
    if (x < ROOM.x0) dx = Math.max(dx, ROOM.x0 - x); if (x > ROOM.x1) dx = Math.min(dx, ROOM.x1 - x);
    if (z < ROOM.z0) dz = Math.max(dz, ROOM.z0 - z); if (z > ROOM.z1) dz = Math.min(dz, ROOM.z1 - z);
    const lim = 6.047 + (z / 0.661) * 0.503; // les coins avant, hors champ
    if (z < 0.661 && Math.abs(x) > lim) { if (x < 0) dx = Math.max(dx, -lim - x); else dx = Math.min(dx, lim - x); }
  }
  return dx || dz ? { ...p, x: p.x + dx * 1.001, z: p.z + dz * 1.001 } : null;
}
// Une place libre pour id, la plus proche de near (au sol), sans rien chevaucher ; null si la pièce est pleine.
// o.from : il arrive d'en haut, lâché de cette hauteur ; il tombera sur ce qui est dessous (le sol, ou le dessus
// d'un meuble). La place est libre si rien n'est sur son chemin ni là où il se pose, et s'il y tient tout entier
// (au bord, il basculerait et tomberait ailleurs).
export const HERE = { x: 0, z: 2.6 }, arrival = (id) => { const { by } = itemOf(id) || {}; return by ? { x: by[0], z: by[1] } : HERE; }; // où il arrive, sans qu'on dise où
export function findSpot(at, id, near = arrival(id), a = 0, o = {}) {
  const sh = shapeOf(id);
  if (!sh) return null;
  const others = solidsOf(at, id).flatMap((q) => prismsAt(q.sh, at[q.id])), from = o.from || 0;
  for (let r = 0; r <= 64; r++) {
    const ring = [];
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) ring.push([i, j]);
    ring.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    for (const [i, j] of ring) {
      const pose = { x: r3(near.x + i * 0.25), z: r3(near.z + j * 0.25), a, y: 0 };
      if (sh.kind === 'rug') { if (!keepIn(sh, pose)) return pose; continue; }
      if (!inRoom(pose.x, pose.z) || keepIn(sh, pose)) continue;
      if (from) { const t = topUnder(others, pose.x, pose.z, from); pose.y = t ? r3(t.y) : 0; if (pose.y > 0 && sh.cat !== 'obj') continue; } // (ce qui se pose au sol arrive au sol)
      const P = prismsAt(sh, pose), fall = from ? Math.max(0, from - pose.y) : 0;
      if (P.some((q) => others.some((w) => w.y0 < q.y1 + fall && q.y0 < w.y1 && overlaps(q.poly, w.poly, 0.01)))) continue;
      if (pose.y > 0 && !P.filter((q) => q.y0 <= pose.y + 0.05).every((q) => q.poly.every(([x, z]) => { const t = topUnder(others, pose.x + (x - pose.x) * 0.92, pose.z + (z - pose.z) * 0.92, from); return t && Math.abs(t.y - pose.y) < 0.02; }))) continue;
      return pose;
    }
  }
  return null;
}
// Ce qui ne tient plus sur rien descend sur ce qui est dessous (ou au sol).
export function settle(at0) {
  const at = Object.fromEntries(Object.entries(at0).map(([id, p]) => [id, { ...p }]));
  const ids = Object.keys(at).filter((id) => !isRug(id) && at[id].y > 0.001).sort((a, b) => at[a].y - at[b].y);
  for (const id of ids) {
    const under = solidsOf(at, id).filter((o) => (at[o.id].y || 0) < at[id].y).flatMap((o) => prismsAt(o.sh, at[o.id]));
    const t = topUnder(under, at[id].x, at[id].z, at[id].y + 0.01);
    at[id].y = t ? t.y : 0;
  }
  return at;
}
// Un tapis glissé : son centre, gardé pour qu'il reste entier dans la pièce.
export function placeRug(p, id = 'rug') {
  const sh = shapeOf(id), q = keepIn(sh, p);
  return q ? keepIn(sh, q) || q : p;
}

// ---- Ce qui est rangé ----
export const storedOf = (S, L) => ownedPieces(S).filter((id) => !(isPic(id) ? L.wall[id] : L.at[id]));
// Un tapis arrive : au-dessus des autres (null : il y en a déjà quatre). main : le motif du tapis principal.
function unroll(at, id, main) { return countRugs(at) >= MAX_RUGS ? null : placeRug({ ...rugSpot(at, kindOf(id, main), main), a: 0, y: countRugs(at) }, id); }
// La boutique : la pièce avec un article de plus, posé sur une place libre (rien n'est enregistré).
export function tryLayout(L, id) {
  if (!placeable(id) || L.at[id] || L.wall[id]) return L;
  if (isBoard(id)) return hangBoard(L, id) || L;
  if (isPic(id)) { const q = hang(L, id); return q ? { ...L, wall: { ...L.wall, [id]: q } } : L; }
  const p = isRug(id) ? unroll(L.at, id) : findSpot(L.at, id);
  return p ? { ...L, at: { ...L.at, [id]: p } } : L;
}

// ---- Actions (sur la copie reçue de update) ----
const libOf = (s) => { s.lib = s.lib || {}; for (const k of ['own', 'set', 'tint']) s.lib[k] = s.lib[k] || {}; return s.lib; };
// La pièce entière, telle qu'elle est maintenant à l'écran.
export function saveLayout(s, L) {
  const lib = libOf(s), id = boardIn(L), b = boardOf(s); lib.free = serialize(L);
  if (id) lib.board = { k: id.slice(6), at: spot(L.wall[id]) }; else if (b && b.at) lib.board = { k: b.k };
  return true;
}
// Un article arrive dans la pièce (acheté, ou sorti des affaires) : sur une place libre, près de near.
export function bringIn(s, id, near) {
  if (!placeable(id) || !(isBoard(id) || ownedPieces(s).includes(id))) return null;
  const L = layoutOf(s);
  if (isBoard(id)) { const M = L.wall[id] ? L : hangBoard(L, id); if (!M) return null; saveLayout(s, M); return M.wall[id]; }
  if (isPic(id)) { if (!L.wall[id]) { const q = hang(L, id); if (!q) return null; L.wall[id] = q; } saveLayout(s, L); return L.wall[id]; }
  if (!L.at[id]) { const p = isRug(id) ? unroll(L.at, id, homeOf(s).rug) : findSpot(L.at, id, near); if (!p) return null; L.at[id] = p; }
  saveLayout(s, L);
  return L.at[id];
}
// Le nom sous lequel ce tapis (son motif) est dans la pièce : 'rug' si c'est le principal.
export const laidAs = (S, kind) => rugIdOf(kind, homeOf(S).rug);
// Ranger : il reste à toi. Ce qui était posé dessus reste dans la pièce (il tombe au sol).
export function putAwayPiece(s, id) {
  const L = layoutOf(s);
  if (isPic(id)) delete L.wall[id]; else { delete L.at[id]; L.at = ranked(settle(L.at)); }
  saveLayout(s, L);
  return true;
}
export function setMute(s, mute) { const L = layoutOf(s); L.mute = !!mute; saveLayout(s, L); return true; }
