// Le chat dans la pièce libre : il va où sa journée le mène (routine.js), contourne les meubles, saute dessus et en
// redescend, pousse les petits objets en passant ; si l'on bouge le meuble où il est, il sursaute et s'en va. Il ne
// reste jamais coincé : s'il n'avance plus, il cherche un autre chemin, puis il saute. Module pur
// (testé dans scripts/catSim.test.mjs). Le moteur (engine.js) l'appelle à chaque image : step(dt, engine).
import { inRoom } from './free.js';
import { isRug, restRug } from './rugs.js';
import { goalAt, stillGoal, PUSHABLE } from './routine.js';
export { goalAt };
import { distPoly, inPoly, OVERHEAD, prismsAt, shapeOf, topUnder } from './shapes.js';

// La grille du sol, pour trouver son chemin : un pas de 0,25.
const G = 0.25, X0 = -6.25, Z0 = 0.6, NX = 51, NZ = 28;
const R = 0.55; // le chat (0,5) et un peu d'air
const SPEED = 2.3; // en marchant, unités par seconde
const cellX = (i) => X0 + i * G, cellZ = (j) => Z0 + j * G;
const clampI = (v, a, b) => Math.max(a, Math.min(b, v));
const toCell = (x, z) => clampI(Math.round((x - X0) / G), 0, NX - 1) + NX * clampI(Math.round((z - Z0) / G), 0, NZ - 1);
const cxz = (c) => [cellX(c % NX), cellZ((c / NX) | 0)];


// Ce qui l'arrête au sol : tout ce qu'il ne peut pas pousser, ce qu'on tient, et ce sur quoi il va monter (goal) : il
// le contourne au lieu de le pousser devant lui.
export function blockers(at, held, goal) {
  const out = [];
  for (const [id, pose] of Object.entries(at)) {
    if (isRug(id)) continue;
    const sh = shapeOf(id);
    if (!sh || (sh.mass <= PUSHABLE && !sh.tall && id !== held && id !== goal)) continue;
    if ((pose.y || 0) > 0.5 && id !== held) continue; // posé sur un meuble : le meuble suffit
    for (const p of prismsAt(sh, pose)) if (p.y0 < OVERHEAD) out.push(p);
  }
  return out;
}
export function gridOf(at, held, r = R, goal = null) {
  const g = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (!inRoom(cellX(i), cellZ(j), 0.45)) g[i + j * NX] = 1;
  for (const p of blockers(at, held, goal)) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const i0 = Math.max(0, Math.floor((x0 - r - X0) / G)), i1 = Math.min(NX - 1, Math.ceil((x1 + r - X0) / G));
    const j0 = Math.max(0, Math.floor((z0 - r - Z0) / G)), j1 = Math.min(NZ - 1, Math.ceil((z1 + r - Z0) / G));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = i + j * NX; if (!g[c] && distPoly(p.poly, cellX(i), cellZ(j)) < r) g[c] = 1; }
  }
  return g;
}
// Les distances à pied depuis s (Dijkstra, huit directions, sans couper les coins) : { d, from }.
const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
export function fieldOf(g, s) {
  const N = NX * NZ, d = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
  const push = (f, c) => { heap.push([f, c]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  d[s] = 0; push(0, s);
  while (heap.length) {
    const [f, c] = pop();
    if (done[c] || f > d[c]) continue; // (d en pleine précision : arrondi, il ferait sauter des cases et des détours absurdes)
    done[c] = 1;
    const ci = c % NX, cj = (c / NX) | 0;
    for (const [di, dj, w] of NB) {
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
      const n = ni + nj * NX;
      if (g[n] || done[n]) continue;
      if (di && dj && (g[ci + di + cj * NX] || g[ci + (cj + dj) * NX])) continue;
      const nd = d[c] + w * G;
      if (nd < d[n]) { d[n] = nd; from[n] = c; push(nd, n); }
    }
  }
  return { d, from };
}
// Un coin du sol où l'on n'arrive pas à pied, parce que le passage est trop étroit : par où sauter, de a (atteint, F) vers b (dans ce coin, T),
// sans passer au travers d'un meuble (P : blockers). [a, b, longueur], ou null. Pendant une visite seulement (goal.leap, duo.js).
const LEAP = 1.7;
function gapTo(F, T, P) {
  let best = null, bd = LEAP; const A = [], B = []; for (let c = 0; c < NX * NZ; c++) if (Number.isFinite(F[c])) A.push(c); else if (Number.isFinite(T[c])) B.push(c);
  for (const b of B) { const [x1, z1] = cxz(b); for (const a of A) { const [x0, z0] = cxz(a), d = Math.hypot(x1 - x0, z1 - z0); if (d >= bd) continue; let ok = true; for (let i = 1; i < 12 && ok; i++) { const x = x0 + ((x1 - x0) * i) / 12, z = z0 + ((z1 - z0) * i) / 12; ok = !P.some((p) => inPoly(p.poly, x, z)); } if (ok) { bd = d; best = [a, b, d]; } } }
  return best;
}
// Les distances depuis s, bonds compris : chaque coin fermé, s'il est à un bond de là où l'on va à pied.
export function reachOf(at, g, s) {
  const d = fieldOf(g, s).d, all = d.slice(), P = blockers(at, null), seen = new Uint8Array(NX * NZ);
  for (let c = 0; c < NX * NZ; c++) { if (g[c] || seen[c] || Number.isFinite(d[c])) continue; const T = fieldOf(g, c).d; for (let q = 0; q < T.length; q++) if (Number.isFinite(T[q])) seen[q] = 1; const j = gapTo(d, T, P); if (!j) continue; const N = fieldOf(g, j[1]).d; for (let q = 0; q < N.length; q++) if (Number.isFinite(N[q])) all[q] = d[j[0]] + j[2] + 1 + N[q]; }
  return all;
}
// La case libre la plus proche de (x, z), à vol d'oiseau (pour se dégager).
export function nearestFree(g, x, z, pref = 0) {
  let best = -1, bd = Infinity;
  for (let c = 0; c < g.length; c++) {
    if (g[c]) continue;
    const [cx, cz] = cxz(c), d = Math.hypot(cx - x, cz - z) + pref * Math.max(0, cz - z);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
// Une ligne droite libre entre deux points ?
function clear(g, a, b) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
  for (let i = 1; i < n; i++) if (g[toCell(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)]) return false;
  return true;
}
// Le chemin de s à la case t, raccourci en lignes droites : des points [x, z].
function pathTo(g, F, s, t, start) {
  const cells = [];
  for (let c = t; c !== -1 && c !== s; c = F.from[c]) cells.push(c);
  cells.reverse();
  const pts = cells.map(cxz), out = [];
  let cur = start, k = 0;
  while (k < pts.length) {
    let far = k;
    for (let m = pts.length - 1; m > k; m--) if (clear(g, cur, pts[m])) { far = m; break; }
    out.push(pts[far]); cur = pts[far]; k = far + 1;
  }
  return out;
}

// Là où il se tient sans bouger (boutique, guide) : son but du moment, dégagé des meubles s'il est au sol.
// hour : à cette heure-là (sa place en ouvrant la pièce), sinon selon la phase du jour.
export function stillPose(L, phase, hour) {
  const ctx = { at: L.at, rug: restRug(L.at), win: L.win }, goal = hour == null ? stillGoal(ctx, phase) : goalAt(hour, ctx);
  if (goal.y > 0.01) return { ...goal, moving: false, left: false };
  const g = gridOf(L.at), c = g[toCell(goal.x, goal.z)] ? nearestFree(g, goal.x, goal.z) : -1;
  if (c >= 0) { const [x, z] = cxz(c); return { ...goal, x, z, moving: false, left: false }; }
  return { ...goal, moving: false, left: false };
}

// o : { x, z (sa place au départ), y et on (s'il commence sur un meuble), hour() (l'heure, en décimales), rand(),
//       goal(hour, ctx) : un autre but que celui de sa journée (ou null), pace() : son allure (grow.js ; 1 : celle de toujours),
//       body(world) : son corps, s'il n'est pas le premier chat, other() : où est l'autre chat { x, y, z }, à contourner (ou null) }.
export function createCat(o = {}) {
  const rand = o.rand || Math.random, hourOf = o.hour || (() => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; });
  const goalOf = (h, ctx) => (o.goal && o.goal(h, ctx)) || goalAt(h, ctx);
  const bodyOf = o.body || ((W) => W.cat);
  const me = { x: o.x ?? -0.75, y: o.on ? o.y || 0 : 0, z: o.z ?? 2.4, pose: o.pose || 'sit', left: false, moving: false, on: o.on || null };
  let foot = null; // par où il redescend du meuble où il est (devant l'assise)
  let goal = null, mode = 'idle', path = [], jump = null, after = null, onRec = null, think = 0, clock = 0, cool = 0, visit = null, pauseUntil = 0;
  let prog = { t: 0, d: Infinity, x: 0, z: 0 }, stuck = 0, hop = 0, hopV = 0, gridCache = null, rise = null; // rise : il se réveille là où il dormait
  // jump : où il en est de son saut (s : 0 à 1 ; low : il se ramasse) et comment il arrive (land : assis, couché, debout)
  const leap = () => (jump ? { s: Math.max(0, Math.min(1, jump.t / jump.T)), low: jump.t < 0, from: jump.from, to: jump.to, face: jump.on && goal && goal.on === jump.on ? goal.face : null, land: jump.on && goal && goal.seat && goal.on === jump.on ? (goal.pose === 'sleep' ? 'lie' : 'sit') : 'up' } : null);
  const there = () => mode === 'idle' && !!goal && me.on === (goal.on || null) && !me.moving;
  const out = () => ({ x: me.x, y: me.y + hop, z: me.z, pose: me.pose, left: me.left, moving: me.moving, on: me.on, air: mode === 'jump', jump: leap(), face: rise ? rise.face : there() ? (goal.act && goal.watch ? Math.atan2(goal.watch[0] - me.x, me.z - goal.watch[2]) : goal.face) : undefined, seat: rise ? rise.seat : there() && me.on ? goal.seat || null : null, watch: !rise && there() ? goal.watch || null : null, act: !rise && there() ? goal.act || null : null, waking: !!rise, ...(rise ? { do: 'wake' } : goal ? { do: me.moving || mode === 'jump' ? 'walk' : goal.do, cup: !me.moving && goal.cup && mode === 'idle', wave: !me.moving && goal.wave, work: mode === 'idle' && atGoal() ? goal.work : null, behind: goal.behind, desk: goal.desk, item: goal.item } : {}) });

  const ctxOf = (E) => { const at = E.world.poses(), h = E.world.held(); if (h) delete at[h]; return { at, rug: E.restRug(), win: E.win() }; };
  // L'autre chat, par terre : il le contourne (la place où il se tient lui-même reste libre, sinon il ne saurait plus d'où partir).
  function besides(g) {
    const p = o.other && o.other(); if (!p || p.y > 0.3) return g; const r = p.r || 1.12;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const d = Math.hypot(cellX(i) - p.x, cellZ(j) - p.z); if (d < r && Math.hypot(cellX(i) - me.x, cellZ(j) - me.z) > 0.3) g[i + j * NX] = 1; }
    return g;
  }
  // La grille, refaite au plus deux fois par seconde (ou tout de suite si on le demande).
  function grid(E, fresh) {
    if (!fresh && gridCache && clock - gridCache.t < 0.5) return gridCache.g;
    const g = besides(gridOf(E.world.poses(), E.world.held()));
    gridCache = { g, t: clock };
    return g;
  }
  const atGoal = () => goal && Math.hypot(me.x - goal.tx, me.z - goal.tz) < 0.2 && Math.abs(me.y - (goal.ty ?? 0)) < 0.15 && me.on === (goal.on || null);

  function startJump(E, to, on, then) {
    const dx = to[0] - me.x, dz = to[2] - me.z, dy = to[1] - me.y;
    const T = Math.max(0.32, Math.min(0.7, 0.3 + 0.09 * Math.hypot(dx, dz) + 0.05 * Math.abs(dy)));
    // il se ramasse d'abord ; pour s'asseoir, il prend le temps de pivoter en l'air
    const sits = on && goal && goal.seat && goal.on === on;
    jump = { from: [me.x, me.y, me.z], to, on, t: -0.09, T: sits ? Math.max(T, 0.54) : T, H: Math.max(0.45, 0.35 * Math.abs(dy) + (sits ? 0.62 : 0.5)) };
    after = then || null;
    mode = 'jump'; me.moving = true; me.pose = 'walk';
    if (Math.abs(dx) > 0.05) me.left = dx < 0;
    me.on = null;
    bodyOf(E.world).air(true); bodyOf(E.world).on(null);
  }
  function land(E) {
    const j = jump; jump = null;
    let y = 0, on = j.on;
    if (on && E.world.has(on)) {
      // le dessus qu'il visait (pas le dossier derrière) ; et dans ce qui a une place creuse (son panier, le coussin,
      // le haut de l'arbre), à la hauteur de cette place : la même que celle de son but, sinon il ressauterait sans fin
      const P = E.world.prisms(on), t = topUnder(P, j.to[0], j.to[2], j.to[1] + 0.3) || topUnder(P, j.to[0], j.to[2]), seat = shapeOf(on).seat;
      if (t) y = goal && goal.seat && goal.on === on ? goal.seat.y : seat != null ? (E.world.pose(on).y || 0) + seat : t.y; else on = null;
    } else on = null;
    me.x = j.to[0]; me.z = j.to[2]; me.y = y; me.on = on;
    onRec = on ? { ...E.world.pose(on) } : null;
    foot = on && goal && goal.on === on ? goal.foot || null : null;
    bodyOf(E.world).air(false); bodyOf(E.world).on(on); bodyOf(E.world).set(me.x, me.z); bodyOf(E.world).lift(y);
    me.moving = false; mode = 'idle';
    hopV = 1.2; // il se reçoit
    if (after) { const f = after; after = null; f(); }
  }
  // Au moment de sauter sur un meuble : sa place a pu bouger un peu (il l'a poussé en arrivant) ; il vise la vraie.
  function aim(E) {
    const gl = goal && goal.on ? goalOf(hourOf(), ctxOf(E)) : null;
    if (gl && gl.on === goal.on && gl.do === goal.do) Object.assign(goal, gl, { tx: gl.x, tz: gl.z, ty: gl.y || 0 });
    return [goal.tx, goal.ty, goal.tz];
  }
  // Par où descendre : devant l'assise si c'est libre, sinon au plus près.
  const wayDown = (g, pref) => { const c = foot ? nearestFree(g, foot[0], foot[1]) : -1; if (c >= 0) { const [x, z] = cxz(c); if (Math.hypot(x - foot[0], z - foot[1]) < 1) return c; } return nearestFree(g, me.x, me.z, pref); };
  // Aller vers le but : à pied jusqu'au pied du meuble, puis un saut ; ou d'abord redescendre.
  function plan(E) {
    path = []; stuck = 0;
    if (!goal) return;
    if (atGoal()) { mode = 'idle'; after = null; return; }
    if (me.y > 0.05 && me.on !== (goal.on || null)) { // d'abord descendre
      const g = grid(E, true), c = wayDown(g, 0.6);
      if (c >= 0) { const [x, z] = cxz(c); startJump(E, [x, 0, z], null, () => plan(E)); }
      return;
    }
    if (me.y > 0.05) { // déjà sur le bon meuble : quelques pas dessus
      startJump(E, aim(E), goal.on, null);
      return;
    }
    // (ce vers quoi il va, il le contourne : il ne pousse pas sa gamelle devant lui)
    const to = goal.on || goal.item || null, g = to ? besides(gridOf(E.world.poses(), E.world.held(), goal.on ? R : 0.52, to)) : grid(E, true);
    let s = toCell(me.x, me.z);
    if (g[s]) { const c = nearestFree(g, me.x, me.z); if (c < 0) return; s = c; }
    const F = fieldOf(g, s);
    if (goal.on) {
      // le pied du meuble : une case qu'il peut atteindre, près du but, plutôt de notre côté
      // (une vraie place assise : il vient se mettre devant, s'il y a de quoi passer)
      let best = -1, bc = Infinity;
      if (goal.foot) for (let c = 0; c < g.length; c++) if (Number.isFinite(F.d[c])) { const [x, z] = cxz(c), d = Math.hypot(x - goal.foot[0], z - goal.foot[1]); if (d < 0.9 && d < bc) { bc = d; best = c; } }
      if (best < 0) for (let c = 0; c < g.length; c++) {
        if (!Number.isFinite(F.d[c])) continue;
        const [x, z] = cxz(c), d = Math.hypot(x - goal.tx, z - goal.tz), cost = d + 0.12 * F.d[c] + 0.25 * Math.max(0, z - goal.tz) + (d > 2.4 ? 3 : 0);
        if (cost < bc) { bc = cost; best = c; }
      }
      if (best < 0) { startJump(E, aim(E), goal.on, null); return; }
      path = pathTo(g, F, s, best, [me.x, me.z]);
      after = () => startJump(E, aim(E), goal.on, null);
    } else {
      let t = toCell(goal.tx, goal.tz);
      if (goal.leap && !g[t] && !Number.isFinite(F.d[t])) { // (à pied, non ; d'un bond, oui)
        const j = gapTo(F.d, fieldOf(g, t).d, blockers(E.world.poses(), E.world.held()));
        if (j) { const [x, z] = cxz(j[1]); path = pathTo(g, F, s, j[0], [me.x, me.z]); after = () => startJump(E, [x, 0, z], null, () => plan(E)); mode = 'walk'; prog = { t: clock, d: Infinity, x: me.x, z: me.z }; if (!path.length) { const f = after; after = null; f(); } return; }
      }
      if (g[t] || !Number.isFinite(F.d[t])) {
        let best = -1, bd = Infinity;
        for (let c = 0; c < g.length; c++) if (Number.isFinite(F.d[c])) { const [x, z] = cxz(c), d = Math.hypot(x - goal.tx, z - goal.tz); if (d < bd) { bd = d; best = c; } }
        t = best;
        if (t >= 0) { const [x, z] = cxz(t); goal.tx = x; goal.tz = z; }
      }
      if (t < 0) return;
      path = pathTo(g, F, s, t, [me.x, me.z]);
      if (!path.length || Math.hypot(path[path.length - 1][0] - goal.tx, path[path.length - 1][1] - goal.tz) > 0.01) path.push([goal.tx, goal.tz]);
      after = null;
    }
    mode = path.length ? 'walk' : 'idle';
    prog = { t: clock, d: Infinity, x: me.x, z: me.z };
    if (!path.length && after) { const f = after; after = null; f(); }
  }
  function setGoal(E, gl) {
    if (gl === goal) return false;
    const tx = gl.x, tz = gl.z, ty = gl.y || 0;
    const same = goal && goal.do === gl.do && (goal.on || null) === (gl.on || null) && Math.hypot(goal.x - tx, goal.z - tz) < 0.35 && !gl.wander;
    if (same) { Object.assign(goal, { ...gl, tx: goal.tx, tz: goal.tz, ty: goal.ty }); return false; }
    goal = { ...gl, tx, tz, ty };
    return true;
  }
  // Il dormait et s'en va ailleurs : il se redresse d'abord, bâille, puis se lève. (Surpris, il bondit tout de suite.)
  function wakeUp(was) { rise = { until: clock + 1.9, face: was.face, seat: was.on ? was.seat || null : null }; me.pose = 'sit'; }
  // La journée : sa promenade (quelques pas, une pause), une visite, ou son but de l'heure.
  function wantNow(E) {
    const ctx = ctxOf(E);
    if (clock < cool) return { do: 'alert', pose: 'front', x: me.x, y: me.y, z: me.z, on: me.on || null };
    if (visit && clock < visit.until && E.world.has(visit.id)) {
      if (!visit.spot) {
        const g = grid(E, true), P = E.world.prisms(visit.id);
        let best = -1, bd = Infinity;
        for (let c = 0; c < g.length; c++) {
          if (g[c]) continue;
          const [x, z] = cxz(c), d = Math.min(...P.map((p) => distPoly(p.poly, x, z)));
          const cost = Math.abs(d - 0.75) + 0.08 * z;
          if (cost < bd) { bd = cost; best = c; }
        }
        if (best < 0) { visit = null; return goalOf(hourOf(), ctx); }
        const [x, z] = cxz(best), P0 = E.world.pose(visit.id); visit.spot = { do: 'visit', pose: 'sit', x, y: 0, z, on: null, face: Math.max(-1.35, Math.min(1.35, Math.atan2(P0.x - x, z - P0.z))), watch: [P0.x, (P0.y || 0) + 0.7, P0.z] };
      }
      return visit.spot;
    }
    visit = null;
    const gl = goalOf(hourOf(), ctx);
    if (gl.wander) {
      if (goal && goal.wander && (mode !== 'idle' || clock < pauseUntil)) return goal;
      const g = grid(E), free = [];
      for (let c = 0; c < g.length; c++) if (!g[c]) { const [x, z] = cxz(c), d = Math.hypot(x - me.x, z - me.z); if (d > 1.5 && d < 4.5) free.push([x, z]); }
      if (!free.length) return { ...gl, x: me.x, z: me.z };
      const [x, z] = free[Math.floor(rand() * free.length)];
      pauseUntil = clock + 2.5 + rand() * 3;
      return { ...gl, x, z, y: 0 };
    }
    return gl;
  }

  function step(dt, E) {
    clock += dt;
    const W = E.world, body = bodyOf(W);
    if (clock === dt) { body.lift(me.y); if (me.on) onRec = W.has(me.on) ? { ...W.pose(me.on) } : null; if (me.on && !onRec) { me.on = null; me.y = 0; body.lift(0); } body.on(me.on); }
    // il se reçoit, il sursaute : un petit bond à l'image
    if (hopV || hop) { hopV -= 30 * dt; hop += hopV * dt; if (hop <= 0) { hop = 0; hopV = 0; } }
    if (mode === 'jump') {
      const j = jump;
      j.t += dt;
      const s = Math.max(0, Math.min(1, j.t / j.T));
      me.x = j.from[0] + (j.to[0] - j.from[0]) * s; me.z = j.from[2] + (j.to[2] - j.from[2]) * s;
      me.y = j.from[1] + (j.to[1] - j.from[1]) * s + j.H * 4 * s * (1 - s);
      body.set(me.x, me.z); body.lift(me.y);
      if (s >= 1) land(E);
      return out();
    }
    // Le meuble sous lui bouge, ou on le prend : il sursaute et s'en va.
    if (me.on) {
      const P = W.pose(me.on), moved = !P || W.held() === me.on || !onRec || Math.abs(P.x - onRec.x) + Math.abs(P.z - onRec.z) > 0.04 || Math.abs(P.a - onRec.a) > 0.04 || Math.abs((P.y || 0) - (onRec.y || 0)) > 0.04;
      if (moved) {
        hopV = 4.5; cool = clock + 6; goal = null; rise = null;
        const g = grid(E, true), c = P ? wayDown(g, 0.5) : nearestFree(g, me.x, me.z, 0.5);
        if (c >= 0) { const [x, z] = cxz(c); startJump(E, [x, 0, z], null, null); }
        else { me.on = null; me.y = 0; body.lift(0); body.on(null); }
        return out();
      }
      body.set(me.x, me.z);
    } else if (me.y < 0.05) {
      // Un meuble arrive sur lui (on le glisse, on le pose) : il saute de côté.
      const held = W.held();
      for (const id of W.ids()) {
        const sh = shapeOf(id);
        if (sh.mass <= PUSHABLE && !sh.tall && id !== held) continue;
        if (W.prisms(id).some((p) => p.y0 < 1.5 && distPoly(p.poly, me.x, me.z) < 0.28)) {
          hopV = 4; cool = clock + 4; goal = null; rise = null;
          const g = grid(E, true), c = nearestFree(g, me.x, me.z, 0.3);
          if (c >= 0) { const [x, z] = cxz(c); startJump(E, [x, 0, z], null, null); return out(); }
        }
      }
    }
    // Ce qu'il veut, revu de temps en temps.
    if (rise) { if (clock < rise.until) return out(); rise = null; plan(E); }
    think -= dt;
    if (think <= 0 || !goal) {
      think = 1.1; const was = mode === 'idle' && goal && goal.pose === 'sleep' && atGoal() ? goal : null;
      if (setGoal(E, wantNow(E))) { if (was && goal.do !== 'alert' && !(goal.pose === 'sleep' && goal.on === was.on)) { wakeUp(was); return out(); } plan(E); }
      else if (mode === 'idle' && !atGoal() && goal && !goal.wander) plan(E);
    }
    if (mode === 'walk') {
      const tgt = path[0];
      if (!tgt) { mode = 'idle'; body.drive(0, 0); }
      else {
        const p = body.get(); me.x = p.x; me.z = p.z;
        const dx = tgt[0] - me.x, dz = tgt[1] - me.z, d = Math.hypot(dx, dz), last = path.length === 1;
        if (d < (last ? 0.08 : 0.25)) {
          path.shift();
          if (!path.length) {
            body.drive(0, 0); me.moving = false; mode = 'idle';
            if (after) { const f = after; after = null; f(); }
          }
        } else {
          const top = SPEED * (o.pace ? o.pace() : 1), v = Math.min(top, last ? Math.max(0.6, d * 3) : top);
          body.drive((dx / d) * v, (dz / d) * v);
          me.moving = true; me.pose = 'walk';
          if (Math.abs(dx) > 0.15 * d) me.left = dx < 0;
          // il n'avance plus : un autre chemin ; toujours rien : il saute
          if (clock - prog.t > 0.7) {
            const gone = Math.hypot(me.x - prog.x, me.z - prog.z);
            if (gone < 0.12) {
              stuck++;
              if (stuck >= 2) { body.drive(0, 0); const to = path[path.length - 1], then = after; path = []; startJump(E, [to[0], 0, to[1]], null, then); stuck = 0; return out(); }
              // (un autre chemin, en gardant le compte : plan() le remet à zéro, et il recalculerait sans fin le même chemin)
              const keep = after, k = stuck; plan(E); stuck = k; if (!after) after = keep;
            }
            prog = { t: clock, d, x: me.x, z: me.z };
          }
        }
      }
    }
    if (mode === 'idle') {
      if (me.y < 0.05) { const p = body.get(); if (Math.hypot(p.x - me.x, p.z - me.z) < 0.3) { me.x = p.x; me.z = p.z; } body.drive(0, 0); }
      me.moving = false;
      if (goal) me.pose = atGoal() || goal.do === 'alert' ? goal.pose : me.y > 0.05 ? 'sit' : 'front';
    }
    return out();
  }
  return {
    x: me.x, z: me.z, step, state: out,
    visit(id) { if (goal && goal.do === 'sleep') return; visit = { id, until: clock + 9 }; think = 0; },
    rethink: () => { think = 0; }, // son but vient de changer : il y va tout de suite
    at: () => ({ x: me.x, y: me.y, z: me.z, on: me.on, moving: me.moving, air: mode === 'jump', there: mode === 'idle' && !rise && !!goal && atGoal(), do: goal ? goal.do : null }),
    busy: () => mode !== 'idle' || hop > 0 || hopV !== 0 || !!rise,
  };
}
