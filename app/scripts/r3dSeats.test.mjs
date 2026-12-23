// Les places du chat sur chaque meuble, dans les quatre sens et de travers : il s’y installe, s’y tient, et en redescend proprement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createActor } from '../src/cat/r3d/actor.js';
import { seatsOf } from '../src/cat/r3d/seats.js';
import { createCat } from '../src/cat/catSim.js';
import { createEngine } from '../src/cat/engine.js';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';

const rnd = (s = 3) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// ---------- Les places de chaque meuble ----------
import { SEATS } from '../src/cat/r3d/seats.js';
import { POSES } from '../src/cat/r3d/poses.js';
import { itemOf } from '../src/cat/home.js';
import { inPoly, prismsAt, shapeOf, topUnder } from '../src/cat/shapes.js';
import { anchorsOf, goalAt } from '../src/cat/routine.js';

// les quatre quarts de tour ; et de travers, comme on les laisse quand on tourne librement (d'autres angles pour chaque meuble : FREE)
const TURNS = [0, 1, 2, 3].map((q) => (q * Math.PI) / 2), FREE = (n) => [((0.35 + n * 0.37) % 3.1), -((0.5 + n * 0.53) % 3.1)], near2 = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
test('chaque canapé, chaque fauteuil, chaque lit a ses places, dans tous les sens', () => {
  for (const c of ['sofa', 'bed']) for (const it of ['velours', 'pouf', 'banane', 'angle', 'griffe', 'club', 'chesterfield', 'bois', 'futon', 'barreaux', 'cabane', 'baldaquin', 'nuage']) { const id = c + ':' + it; if (itemOf(id)) assert.ok(SEATS[id] && SEATS[id].sit.length && SEATS[id].lie.length, id); }
  for (const [n, id] of Object.keys(SEATS).entries()) for (const a of [...TURNS, ...FREE(n), 0.6, -0.72, 0.85, 2.5]) {
    const pose = { x: 1, z: 4, a, y: 0 }, S = seatsOf(id, pose), P = prismsAt(shapeOf(id), pose);
    for (const p of [...S.sit, ...S.lie]) {
      assert.ok(POSES[p.pose || 'seat'], p.pose); assert.ok(P.some((q) => inPoly(q.poly, p.x, p.z)), id + ' : sur le meuble');
      const top = topUnder(P, p.x, p.z, p.y + 0.35), h = shapeOf(id).seat ?? (top && top.y); assert.ok(h && Math.abs(h - p.y) < 0.13, id + ' : à la hauteur du coussin, ' + p.y + ' et ' + h);
      // tourné comme le meuble ; dans un lit vu de côté : le dos à la tête de lit, face aux pieds
      if (!SEATS[id].round) assert.ok(near2(p.face, SEATS[id].long && Math.abs(Math.sin(a)) > 0.7 ? a + Math.PI / 2 : a) < 1e-6, id + ' : tourné comme le meuble');
      assert.ok(!P.some((q) => q.y0 < 1 && inPoly(q.poly, ...p.foot)), id + ' : il monte depuis le sol, pas depuis le meuble');
    }
  }
});
// Il y va, s'y installe, s'y tient ; puis on bouge, on tourne ou on retire le meuble : il s'en va proprement.
function visit(id, kind, a, then) {
  const goal = (h, ctx) => { const S = ctx.at[id] && seatsOf(id, ctx.at[id]); if (!S) return { do: 'day', pose: 'sit', x: 0, y: 0, z: 1.4, on: null, face: 0 }; const p = S[kind][0]; return { do: 'sofa', pose: kind === 'lie' ? 'sleep' : 'sit', x: p.x, y: p.y, z: p.z, on: id, face: p.face, foot: p.foot, seat: p }; };
  const sim = createCat({ x: -2, z: 1.4, rand: rnd(), hour: () => 13, goal }), E = createEngine({ at: { [id]: { x: 0.2, z: 4.3, a, y: 0 } }, wall: {}, win: { u: 0, v: 2.75 } }, { cat: sim }), actor = createActor(lookOf(BASE_LOOK), { rand: rnd(9) });
  let out = null, jumps = 0, air = false; const run = (s) => { for (let t = 0; t < s; t += 1 / 30) { E.step(1 / 30); const c = E.cat(); if (c.air && !air) jumps++; air = c.air; out = actor.update(1 / 30, c, { eye: [0, 4.4, -6] }); assert.ok([out.x, out.y, out.z, out.yaw, ...actor.rig.skin].every(Number.isFinite)); } };
  run(11); const S = seatsOf(id, E.world.pose(id))[kind][0], at = E.cat(); assert.equal(at.on, id, id + ' ' + kind + ' ' + (a * 2 / Math.PI) + ' : il y est'); assert.ok(Math.hypot(out.x - S.x, out.z - S.z) < 0.03 && Math.abs(out.y - (S.y - S.sink)) < 0.03, id + ' : à sa place, enfoncé dans le coussin'); assert.ok(near2(out.yaw, S.face) < 0.05, id + ' : tourné comme il faut'); assert.equal(jumps, 1, id + ' : un seul saut');
  jumps = 0; run(4); assert.equal(jumps, 0, id + ' : il s’y tient tranquille');
  if (then) { then(E); run(1.2); assert.ok(!E.cat().on, id + ' : il est descendu'); run(2); assert.ok(out.y < 0.02 && out.y > -0.02, id + ' : par terre, ' + out.y); const c = E.cat(); for (const o of E.world.ids()) assert.ok(!E.world.prisms(o).some((q) => q.y0 < 1 && inPoly(q.poly, c.x, c.z)), id + ' : pas dans le meuble'); }
}
for (const [n, id] of Object.keys(SEATS).entries()) test('il s’installe sur ' + id + ', dans les quatre sens et de travers', () => { for (const a of [...TURNS, ...FREE(n)]) for (const kind of ['sit', 'lie']) if (SEATS[id][kind].length) visit(id, kind, a); });
test('on glisse, on tourne ou on retire le meuble sous lui : il descend sans rester en l’air', () => {
  for (const id of ['sofa:velours', 'sofa:club', 'bed:bois', 'floor:coussin', 'floor:arbre']) {
    visit(id, 'sit', 0, (E) => E.turn(id)); visit(id, 'sit', Math.PI / 2, (E) => E.putAway(id));
    visit(id, SEATS[id].lie.length ? 'lie' : 'sit', 0, (E) => { const p = E.world.pose(id); E.world.set ? E.world.set(id, { ...p, x: p.x + 1.2 }) : E.turn(id); });
  }
});
test('sa journée le mène à ces places : le canapé le soir, le lit la nuit, la chaise pour écrire', () => {
  const P = (x, z, a = 0) => ({ x, z, a, y: 0 }), at = { 'sofa:club': P(-3, 5, 1), 'bed:nuage': P(3, 5.5, Math.PI), 'table:ronde': P(0, 4) }, ctx = { at, rug: null, win: { u: 0, v: 2.75 } }, A = anchorsOf(at);
  const s = goalAt(19, ctx), n = goalAt(23, ctx), w = goalAt(14.5, ctx);
  assert.deepEqual([s.on, s.seat.pose, s.face], ['sofa:club', 'nest', 1]); assert.deepEqual([n.on, n.pose, n.seat.y], ['bed:nuage', 'sleep', 1.53]); assert.deepEqual([w.on, w.seat.pose, w.behind], ['table:ronde', 'perch', 'table:ronde']);
  // un objet posé sur la place : il en prend une autre, ou il va ailleurs
  const v = { 'sofa:velours': P(0, 5) }, p = seatsOf('sofa:velours', v['sofa:velours']).sit[0], v2 = { ...v, 'obj:radio': { x: p.x, z: p.z, a: 0, y: 1.15 } };
  assert.ok(goalAt(19, { ...ctx, at: v2 }).x > 0 && goalAt(19, { ...ctx, at: v }).x < 0); assert.ok(A['sofa:club'].lie);
});
