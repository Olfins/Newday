// La journée du chat : une activité à toute heure, des buts réels (jamais dans un meuble), et ses meubles,
// où qu'ils soient et quel que soit leur sens, changent ses habitudes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { activityOf, anchorsOf, DAY, goalAt, hiddenAt, stillGoal } from '../src/cat/routine.js';
import { gridOf, stillPose } from '../src/cat/catSim.js';
import { layoutOf } from '../src/cat/free.js';
import { inPoly, prismsAt, shapeOf } from '../src/cat/shapes.js';

const hours = Array.from({ length: 96 }, (_, i) => i / 4);
const P = (x, z, a = 0) => ({ x, z, a, y: 0 });
const FULL = { 'bed:bois': P(-4.4, 5, -Math.PI / 2), 'sofa:velours': P(3, 6.4), 'table:basse': P(0.5, 3), 'store:classique': P(5.6, 3.5, -Math.PI / 2), 'floor:arbre': P(-2.8, 7), 'floor:panier': P(-5.2, 1.6), 'floor:gamelle': P(4.8, 1.4) };
const ROOMS = [layoutOf({}).at, FULL, {}, { 'bed:futon': P(0, 6.6), 'table:bureau': P(-4.5, 3.5, Math.PI / 2), 'sofa:angle': P(3.5, 5.5, 0.6) }, { 'sofa:chesterfield': P(0, 3), 'bed:baldaquin': P(4.2, 5.2, -Math.PI / 2), 'table:ronde': P(-3.5, 5.8) }];
const ctx = (at, win = { u: 0, v: 2.75 }) => ({ at, rug: at.rug || null, win });
// au sol, dans l'emprise d'un meuble où il ne monte pas
const inside = (at, a) => Object.entries(at).find(([id, p]) => id !== 'rug' && id !== a.on && id !== a.behind && shapeOf(id) && shapeOf(id).mass > 2.6 && prismsAt(shapeOf(id), p).some((q) => inPoly(q.poly, a.x, a.z)));

test('une activité à toute heure, et la nuit il dort', () => {
  assert.equal(DAY[0][0], 0);
  for (const at of ROOMS) for (const h of hours) { const a = goalAt(h, ctx(at)); assert.ok(a && Number.isFinite(a.x + a.y + a.z), h); }
  assert.equal(activityOf(3), 'sleep');
  assert.equal(activityOf(23), 'sleep');
  assert.equal(activityOf(8), 'coffee');
});

test('là où il se tient sans bouger, il n’est jamais dans un meuble', () => {
  for (const at of ROOMS) for (const h of hours) {
    const a = stillPose({ at, wall: {}, win: { u: 0, v: 2.75 } }, 'day', h);
    if (a.y === 0) assert.equal(inside(at, a), undefined, h + ' ' + a.do);
    else assert.ok(a.on && prismsAt(shapeOf(a.on), at[a.on]).some((q) => inPoly(q.poly, a.x, a.z)), 'sur son meuble : ' + h + ' ' + a.do);
  }
});

test('devant la fenêtre, on le voit : à côté du canapé qui la cache, sinon dessus', () => {
  const seen = (at, win) => { const a = goalAt(13, ctx(at, win)); return { ...a, cut: a.y === 0 ? hiddenAt(anchorsOf(at), a.x, a.z) : 0 }; };
  const bare = seen({}); assert.equal(bare.x, 0); assert.equal(bare.y, 0); assert.ok(Math.cos(bare.face) < -0.5, 'tourné vers la fenêtre');
  // un canapé au milieu, entre la fenêtre et nous : il se met à côté, toujours tourné vers elle
  for (const id of ['sofa:velours', 'sofa:chesterfield', 'bed:bois', 'store:haute']) for (const x of [-1, 0, 1]) { const g = seen({ [id]: P(x, 4.6) }); assert.ok(g.cut <= 1, id + ' ' + x + ' le cache'); if (g.y === 0) assert.ok(Math.cos(g.face) < -0.4 && Math.sin(g.face) * (0 - g.x) >= -1e-9, 'vers la fenêtre'); assert.equal(inside({ [id]: P(x, 4.6) }, g), undefined); }
  // pas de place à côté non plus : il s'installe sur le canapé
  const full = { 'bed:baldaquin': P(-3.6, 5.6), 'sofa:chesterfield': P(0.6, 4.8), 'store:haute': P(4.4, 6.9) }, on = seen(full);
  assert.ok(on.cut <= 1 && (on.y > 0 ? on.on === 'sofa:chesterfield' : true), JSON.stringify([on.on, on.x]));
});

test('il suit ses meubles, où qu’ils soient', () => {
  assert.equal(goalAt(2, ctx(FULL)).item, 'floor:panier');
  const bed = goalAt(2, ctx(layoutOf({}).at));
  assert.equal(bed.pose, 'sleep'); assert.equal(bed.on, 'bed:bois'); assert.ok(bed.y > 1.5 && bed.x < -3.5, 'sur le lit, contre le mur de gauche');
  assert.equal(goalAt(2, ctx({})).y, 0); // sans lit : sur le tapis
  const sofa = goalAt(19, ctx(FULL));
  assert.equal(sofa.on, 'sofa:velours'); assert.ok(sofa.y > 1);
  const moved = goalAt(19, ctx({ 'sofa:velours': P(-4.5, 4, Math.PI / 2) }));
  assert.ok(moved.x < -3.5, 'le canapé déplacé et tourné, il le suit');
  assert.ok(Math.abs(goalAt(15, ctx({ 'floor:arbre': P(-2, 6) })).y - 3.2) < 0.05);
  assert.equal(goalAt(15, ctx({ 'sofa:pouf': P(0, 5) })).pose, 'sleep');
  // sous la fenêtre : sur le futon qui s'y trouve
  const win = goalAt(12.5, ctx({ 'bed:futon': P(4.5, 6.6) }, { u: 4.6, v: 2.75 }));
  assert.ok(win.y > 0.5 && win.on === 'bed:futon', JSON.stringify(win));
  assert.equal(stillGoal(ctx(FULL), 'dusk').do, 'sofa');
  assert.equal(stillGoal(ctx(FULL), 'night').pose, 'sleep');
  assert.ok(gridOf(FULL).some((c) => c === 0));
});
