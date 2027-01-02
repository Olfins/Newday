// La visite du chat au tableau de tâches : de temps en temps, il y va à pied, lève la tête vers les post-it, les regarde vraiment, se tourne
// vers nous, dit une phrase (boardTalk.js), puis retourne à sa journée. Ce module décide quand, où et combien de temps ; il marche avec
// catSim.js, et ses mimiques devant le tableau sont dans r3d/looks.js. Module pur, testé dans scripts/visits.test.mjs ; l'heure et le
// hasard viennent de l'extérieur.
import { boardIn } from './free.js';
import { isBoard, MODELS, spotOf } from './board.js';
import { fieldOf, gridOf, nearestFree } from './catSim.js';
import { activityOf, anchorsOf, crowded, hiddenAt } from './routine.js';
import { topUnder } from './shapes.js';
import { CX, D, EYE, F, HY, k as kz, wallPt } from './view.js';

const { abs, atan2, hypot, max, min, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const FIRST = [25, 45], EVERY = [240, 360]; // (s) la première fois après l'affichage de la pièce, puis entre deux visites
const LATER = [60, 90], GO = 20, TURN = 0.9, SAY = 7.2, HUSH = 9; // (s) une visite manquée ; le temps d'y aller ; de se tourner ; sa phrase ; une autre phrase à laisser finir
// Ses façons de regarder : combien de temps, et combien de post-it.
export const LOOKS = { lecture: { dur: 5.4, n: 5 }, reflexion: { dur: 5, n: 2 }, inspection: { dur: 5.6, n: 3 }, surprise: { dur: 4.6, n: 2 } };
export const CALM = 2.4; // « réduire les animations » : il lève la tête, sans mimique

// ---- Où il se met ----
const G = 0.25, X0 = -6.25, Z0 = 0.6, NX = 51, NZ = 28; // la grille du sol (catSim.js)
const cellOf = (x, z) => clamp(Math.round((x - X0) / G), 0, NX - 1) + NX * clamp(Math.round((z - Z0) / G), 0, NZ - 1), cxz = (c) => [X0 + (c % NX) * G, Z0 + ((c / NX) | 0) * G];
const NEAR = 1.15, FAR = 4.4, BEST = 2, BACK = 2.35; // sa distance au mur ; l'angle où on le voit de trois quarts dos (0 : face à nous ; PI : de dos)
// La place du tableau sur l'image, et de combien lui, debout en (x, z), le cache (0 à 1).
const screen = (q, M) => { const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => wallPt(q.w, q.u + (a * M.w) / 2, q.v + (b * M.h) / 2)).map(([x, y, z]) => [CX + x * kz(z), HY + (EYE - y) * kz(z)]), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [min(...xs), max(...xs), min(...ys), max(...ys)]; };
function masks([x0, x1, y0, y1], x, y, z, tall = 2.9) { const s = kz(z), cx = CX + x * s, top = HY + (EYE - y - tall) * s, w = max(0, min(x1, cx + 0.8 * s) - max(x0, cx - 0.8 * s)), h = max(0, y1 - max(y0, top)); return (w * h) / ((x1 - x0) * (y1 - y0)); }
// De trois quarts dos : il tourne assez le dos pour regarder le mur, pas au point qu'on ne voie plus sa joue.
const turned = (dx, dz, x) => { const a = atan2(dx, -dz), side = abs(a) > 3 ? (x > 0 ? -1 : 1) : Math.sign(a) || 1; return side * clamp(abs(a), 1.95, 2.62); };

// ctx : { at (les meubles), q (où est le tableau : { w, u, v }), k (son modèle), me : { x, z } (d'où il part), held }.
// Rend son but (comme routine.js) : par terre, devant ou juste à côté ; sinon sur le meuble bas qui est dessous ; null : on ne le verrait pas bien.
const faceAt = (A, x, z, y = 0) => hiddenAt(A, x, z, y, 1.7, 0.75) + hiddenAt(A, x, z, y, 2.6, 0.75); // (il nous parle : son visage se voit en entier, pas derrière un abat-jour)
export function boardSpot({ at, q, k, me, held = null }) {
  const M = MODELS[k], A = anchorsOf(at), [bx, , bz] = wallPt(q.w, q.u, q.v), S = screen(q, M), g = gridOf(at, held), list = [];
  let s = cellOf(me.x, me.z); if (g[s]) s = nearestFree(g, me.x, me.z); const walk = s >= 0 ? fieldOf(g, s).d : [];
  const look = (x, z) => { const dx = bx - x, dz = bz - z, d = hypot(dx, dz), a = abs(atan2(dx, -dz)); return d < NEAR || d > FAR || a < 1.5 ? null : { dx, dz, cost: abs(d - BEST) + 0.9 * abs(a - BACK) }; };
  for (let c = 0; c < g.length; c++) { if (!Number.isFinite(walk[c])) continue; const [x, z] = cxz(c), o = look(x, z); if (!o) continue; const m = masks(S, x, 0, z); if (m < 0.2) list.push({ x, z, ...o, cost: o.cost + 5 * m + 0.03 * walk[c] + max(0, abs(x) - 4.6) }); }
  list.sort((a, b) => a.cost - b.cost); let half = null;
  const goal = (p, o) => ({ do: 'board', x: p.x, y: 0, z: p.z, on: null, pose: 'front', face: turned(p.dx, p.dz, p.x), watch: [bx, q.v, bz], ...o });
  for (const p of list.slice(0, 240)) { if (faceAt(A, p.x, p.z)) continue; const n = hiddenAt(A, p.x, p.z); if (!n) return goal(p); if (n === 1 && !half) half = p; }
  if (half) return goal(half);
  // dessus : un meuble bas et plat (comme sous la fenêtre), ou un lit ; de la place pour lui, rien de posé là
  let best = null;
  for (const a of Object.values(A)) {
    if (!['store', 'table', 'bed'].includes(a.cat) || a.pose.y > 0.01 || a.id === held) continue;
    for (let c = 0; c < NX * NZ; c++) {
      const [x, z] = cxz(c), o = look(x, z), low = q.v - M.h / 2 + 0.3, t = o && topUnder(a.prisms, x, z, low); if (!t || t.y < 0.3 || (best && o.cost >= best.cost)) continue;
      if ([[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([u, v]) => { const e = topUnder(a.prisms, x + u, z + v); return !e || abs(e.y - t.y) > 0.12; })) continue;
      if (crowded(at, x, z, t.y, a.id) || masks(S, x, t.y, z, 2.3) > 0.2 || hiddenAt(A, x, z, t.y) || faceAt(A, x, z, t.y)) continue;
      best = { x, y: t.y, z, id: a.id, ...o };
    }
  }
  return best && goal(best, { y: best.y, on: best.id, pose: 'sit' });
}
// Les post-it qu'il regarde l'un après l'autre, dans la pièce, de gauche à droite et de haut en bas (rien au tableau : la petite patte).
export function targetsOf(q, k, notes, n) {
  const at = ([x, y]) => (q.w === 'b' ? wallPt('b', q.u + x, q.v + y) : wallPt(q.w, q.u + (q.w === 'l' ? x : -x), q.v + y));
  const P = (notes || []).map((o) => spotOf(k, o)).sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (!P.length) { const c = MODELS[k].paw || [0, 0]; return [at([c[0], c[1] + 0.2]), at([c[0] + 0.5, c[1] - 0.3])]; }
  const m = min(n, P.length); return Array.from({ length: m }, (_, i) => at(P[Math.round((i * (P.length - 1)) / max(1, m - 1))]));
}

// ---- Le déroulé ----
// o : { hour(), rand, calm(), ask() : ce que la carte en dit (useVoice.js) : { on (un tableau au mur, et le moment s'y prête), left() (les visites
// qu'il lui reste aujourd'hui), wait() (les secondes à attendre encore), last() (sa dernière façon de regarder), busy() (sa bulle dit autre
// chose), came(façon), say() (il parle ; faux : rien à dire), hush() (sa bulle s'efface), notes } ; ou null : la pièce est cachée }.
// Rend { goal (à donner à catSim.js), around(sim) : le même chat, avec ses visites, stop(), go() (tout de suite, pour les essais), phase() }.
export function createVisits(o) {
  const rand = o.rand || Math.random, pick = ([a, b]) => a + rand() * (b - a), calm = () => !!(o.calm && o.calm());
  let sim = null, next = pick(FIRST), V = null; // V : la visite en cours { phase : go, look, turn, say ; t (depuis quand), goal, id, key, name, dur, pts, side }
  const wallOf = (E) => { const id = boardIn({ wall: E.wall() }), q = id && isBoard(id) ? E.wall()[id] : null; return q ? { id, q, key: [id, q.w, q.u, q.v].join() } : null; };
  const calmRoom = (E) => !E.dragging() && !E.selected();
  function end(wait) { if (!V) return; if (V.phase === 'say') { const A = o.ask(); if (A) A.hush(); } V = null; next = pick(wait); if (sim) sim.rethink(); }
  const to = (phase) => { V.phase = phase; V.t = 0; };

  function begin(c, E, A) {
    const B = wallOf(E), h = o.hour(); next = 4; // (pas maintenant : on revoit dans un instant)
    if (!B || !calmRoom(E) || A.busy() || c.moving || c.air || c.waking || c.pose === 'sleep' || c.do === 'sleep' || c.do === 'alert' || c.do === 'visit' || !sim.at().there) return;
    if (activityOf(h) === 'sleep' || activityOf(h + 1 / 60) === 'sleep') { next = 60; return; } if (A.left() <= 0) { next = 300; return; } const w = A.wait(); if (w > 0) { next = w + 1; return; }
    const goal = boardSpot({ at: E.world.poses(), q: B.q, k: B.id.slice(6), me: c, held: E.world.held() }); if (!goal) { next = pick(LATER); return; } // (on le verrait mal : il n'y va pas)
    V = { phase: 'go', t: 0, goal, id: B.id, key: B.key }; sim.rethink();
  }
  function run(dt, c, E) {
    const A = o.ask(), B = wallOf(E); if (!A || !A.on || !B || B.key !== V.key || !calmRoom(E) || c.do === 'alert' || c.do === 'visit') { end(LATER); return c; } // (on touche à la pièce : il s'arrête là)
    V.t += dt; const s = sim.at(), here = s.there && s.do === 'board', g = V.goal;
    if (V.phase === 'go') {
      if (V.t > GO) { end(LATER); return c; } if (!here) return c; if (hypot(s.x - g.x, s.z - g.z) > 0.7) { end(LATER); return c; } // (un meuble l'a arrêté plus loin : il ne parle pas de loin)
      const all = Object.keys(LOOKS).filter((k) => k !== A.last()), name = all[min(all.length - 1, Math.floor(rand() * all.length))]; A.came(name); Object.assign(V, { name, dur: calm() ? CALM : LOOKS[name].dur, pts: targetsOf(B.q, B.id.slice(6), A.notes, LOOKS[name].n), side: g.face > 0 ? -1 : 1 }); V.at = V.pts[0]; to('look');
    }
    if (!here) { end(LATER); return c; }
    if (V.phase === 'look') {
      if (V.t < V.dur) { const u = V.t / V.dur, i = min(V.pts.length - 1, Math.floor(clamp((u - 0.12) / 0.8, 0, 0.999) * V.pts.length)), w = 1 - Math.exp(-9 * dt); V.at = V.at.map((v, j) => v + (V.pts[i][j] - v) * w); return { ...c, left: g.watch[0] < c.x, face: g.face, watch: V.at, board: { k: V.name, u, t: V.t, side: V.side, at: V.at, mid: g.watch } }; }
      to('turn');
    }
    const us = { ...c, face: atan2(-c.x, D + c.z) * 0.8, watch: [0, EYE - 1.2, -6], board: null };
    if (V.phase === 'turn') { if (V.t < TURN || (A.busy() && V.t < HUSH)) return us; if (A.busy() || !A.say()) { end(EVERY); return c; } to('say'); }
    if (V.t > SAY) { end(EVERY); return c; } return us;
  }
  const step = (dt, c, E) => {
    if (V) return run(dt, c, E); const A = o.ask(); if (!A || !A.on) return c;
    next -= dt; if (next <= 0) begin(c, E, A); return c;
  };
  return {
    goal: () => (V ? V.goal : null), phase: () => (V ? V.phase : null), stop: () => end(LATER), go: () => { next = 0; }, now: () => V,
    around(cat) { sim = cat; return { ...cat, step: (dt, E) => step(dt, cat.step(dt, E), E), busy: () => cat.busy() || (!!V && V.phase !== 'say' && !calm()) }; },
  };
}
