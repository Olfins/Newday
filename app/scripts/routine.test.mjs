// La journée du chat : une activité à toute heure, jamais dans un meuble, et ses meubles changent ses habitudes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { activityOf, DAY, routineAt, stillAt } from '../src/cat/routine.js';
import { anchors, inFront } from '../src/cat/roomArt.js';
import { homeOf } from '../src/cat/home.js';

const hours = Array.from({ length: 96 }, (_, i) => i / 4);
const H = (at, o = {}) => ({ win: 'c', at, on: {}, tint: {}, ...o });
const FULL = H({ 'mur-g': 'bed:bois', 'fond-d': 'sofa:velours', centre: 'table:basse', 'mur-d': 'store:classique', 'fond-g': 'floor:arbre', 'coin-g': 'floor:panier', 'coin-d': 'floor:gamelle' });
const ROOMS = [homeOf({}), FULL, H({}), H({ 'fond-c': 'bed:futon', 'mur-g': 'table:bureau', 'fond-g': 'sofa:angle' }, { win: 'd' }), H({ centre: 'sofa:chesterfield', 'mur-d': 'bed:baldaquin', 'fond-d': 'table:ronde' }, { win: 'g' })];
// Dedans : au sol, dans l'emprise d'un meuble (hors meubles où il monte).
const inside = (home, a) => Object.entries(anchors(home)).find(([z, m]) => z !== a.behind && m.cat !== 'floor' && a.x > m.foot[0] && a.x < m.foot[1] && a.z > m.foot[2] && a.z < m.foot[3]);

test('une activité à toute heure, et la nuit il dort', () => {
  assert.equal(DAY[0][0], 0);
  for (const home of ROOMS) for (const h of hours) { const a = routineAt(h, home); assert.ok(a && Number.isFinite(a.x + a.y + a.z), h); }
  assert.equal(activityOf(3), 'sleep');
  assert.equal(activityOf(23), 'sleep');
  assert.equal(activityOf(8), 'coffee');
});

test('au sol, il n’est jamais dans un meuble, et la marche passe par un chemin libre', () => {
  for (const home of ROOMS) for (const h of hours) {
    const a = routineAt(h, home);
    if (a.y === 0) assert.equal(inside(home, a), undefined, h + ' ' + a.do);
    if (a.to != null) assert.equal(inside(home, { ...a, x: a.to }), undefined, 'chemin');
  }
});

test('il suit ses meubles, où qu’ils soient', () => {
  assert.equal(routineAt(2, FULL).item, 'floor:panier');
  const bed = routineAt(2, homeOf({}));
  assert.equal(bed.pose, 'sleep'); assert.ok(bed.y > 1.5 && bed.x < -4, 'sur le lit, contre le mur de gauche');
  assert.equal(routineAt(2, H({})).y, 0); // sans lit : sur le tapis
  assert.equal(routineAt(19, FULL).y, 1.15); // le soir, sur le canapé
  const moved = routineAt(19, H({ 'mur-g': 'sofa:velours' }));
  assert.ok(moved.x < -4, 'le canapé déplacé, il le suit');
  const w = routineAt(14, FULL);
  assert.deepEqual([w.do, w.behind, w.work], ['write', 'centre', 'ecrire']); // à sa table, derrière elle
  assert.equal(routineAt(15, FULL).do, 'item');
  assert.equal(routineAt(15, H({ 'fond-g': 'floor:arbre' })).y, 3.2);
  assert.equal(routineAt(15, H({ 'fond-c': 'sofa:pouf' })).pose, 'sleep');
  // sous la fenêtre : sur le futon qui s'y trouve
  const win = routineAt(12.5, H({ 'fond-d': 'bed:futon' }, { win: 'd' }));
  assert.ok(win.y > 0.5 && Math.abs(win.x - 4.6) < 0.3, JSON.stringify(win));
  // un meuble plus près de nous que le chat repasse devant lui
  assert.deepEqual(inFront(FULL, routineAt(12.5, FULL)), ['centre']);
  assert.deepEqual(inFront(FULL, routineAt(8, FULL)), []);
  assert.equal(stillAt(FULL, 'dusk').do, 'sofa');
  assert.equal(stillAt(FULL, 'night').pose, 'sleep');
});

test('il vient voir le meuble posé : à côté, dans la pièce, sans être dessus', async () => {
  const { visitAt } = await import('../src/cat/routine.js'), { anchors } = await import('../src/cat/roomArt.js');
  for (const at of [{ 'free:3:2': 'table:basse' }, { 'free:-3:4': 'sofa:velours' }, { 'left:3:0': 'bed:bois' }, { 'back:0:0': 'store:classique' }, { 'right:5:0': 'floor:plante' }]) {
    const home = { at, on: {}, win: 'c', tint: {} }, spot = Object.keys(at)[0], v = visitAt(home, spot), [x0, x1, z0, z1] = anchors(home)[spot].foot;
    assert.ok(v && v.x >= -5.7 && v.x <= 5.7 && v.z >= 0.5 && v.z <= 6.9, spot);
    assert.ok(!(v.x > x0 - 0.3 && v.x < x1 + 0.3 && v.z > z0 - 0.3 && v.z < z1 + 0.3), spot + ' : assis sur le meuble');
  }
});
