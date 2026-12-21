// La journée du chat : une activité à toute heure, jamais dans un meuble, et ses meubles changent ses habitudes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { activityOf, DAY, routineAt } from '../src/cat/routine.js';
import { FEET } from '../src/cat/roomArt.js';
import { homeOf } from '../src/cat/home.js';

const hours = Array.from({ length: 96 }, (_, i) => i / 4);
const inside = (a) => Object.entries(FEET).find(([, [x0, x1, z0, z1]]) => a.x > x0 && a.x < x1 && a.z > z0 && a.z < z1);

test('une activité à toute heure, et la nuit il dort', () => {
  assert.equal(DAY[0][0], 0);
  for (const h of hours) assert.ok(routineAt(h, homeOf({})), h);
  assert.equal(activityOf(3), 'sleep');
  assert.equal(activityOf(23), 'sleep');
  assert.equal(activityOf(8), 'coffee');
});

test('au sol, il n’est jamais dans un meuble ; sinon il est posé dessus', () => {
  const full = { put: { fenetre: 'floor:arbre', gauche: 'floor:panier', droite: 'floor:gamelle' } };
  for (const home of [homeOf({}), full]) for (const h of hours) {
    const a = routineAt(h, home);
    if (a.y === 0) assert.equal(inside(a), undefined, h + ' ' + a.do);
    if (a.to != null) assert.equal(inside({ ...a, x: a.to }), undefined, 'chemin');
  }
});

test('ses meubles changent ses habitudes', () => {
  assert.equal(routineAt(2, { put: { gauche: 'floor:panier' } }).item, 'panier');
  assert.equal(routineAt(2, homeOf({})).x, -4.75); // sur le lit
  assert.equal(routineAt(15, { put: { fenetre: 'floor:arbre' } }).y, 3.2);
  assert.equal(routineAt(15, homeOf({})).do, 'sofa');
});
