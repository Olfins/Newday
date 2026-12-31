// Les calculs des animations de l'interface (src/anim.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SQUASH, arc, genie, perimeter, riseDelay, rollPlan } from '../src/anim.js';

test('arc : part du doigt, arrive à la pastille, et passe à côté de la ligne droite', () => {
  const a = arc({ x: 300, y: 600 }, { x: 200, y: 90 }, 1);
  assert.deepEqual([a.x[0], a.y[0]], [300, 600]);
  assert.deepEqual([a.x.at(-1), a.y.at(-1)], [200, 90]);
  assert.ok(a.x[6] > 250 + 30);
  assert.equal(a.at.length, a.x.length);
});

test('rollPlan : seuls les chiffres qui changent défilent, dans le bon sens', () => {
  assert.deepEqual(rollPlan(128, 131), [{ c: '1' }, { c: '3', reel: ['2', '3'], up: true }, { c: '1', reel: ['8', '9', '0', '1'], up: true }]);
  assert.deepEqual(rollPlan(12, 11), [{ c: '1' }, { c: '1', reel: ['2', '1'], up: false }]);
  assert.deepEqual(rollPlan('2 / 6', '3 / 6').filter((x) => x.reel).length, 1);
});

test('rollPlan : un chiffre de plus ou de moins', () => {
  assert.deepEqual(rollPlan(9, 10), [{ c: '1', reel: ['', '1'], up: true }, { c: '0', reel: ['9', '0'], up: true }]);
  assert.deepEqual(rollPlan(100, 99).map((x) => x.c).join(''), '99');
});

test('rollPlan : rien à faire défiler si les mots changent ou si rien ne change', () => {
  assert.equal(rollPlan('1 restante', '2 restantes'), null);
  assert.equal(rollPlan(5, 5), null);
  assert.equal(rollPlan('—', '40'), null);
});

test('genie : part du point touché, finit à sa place et à sa taille', () => {
  const g = genie({ x: 360, y: 40 }, { x: 0, y: 400, width: 390, height: 444 });
  assert.deepEqual([g.x[0], g.y[0]], [165, -582]);
  assert.deepEqual([g.x.at(-1), g.y.at(-1), g.sx.at(-1), g.sy.at(-1)], [0, 0, 1, 1]);
  assert.ok(g.sx[1] < g.sy[1]);
});

test('écrasement, attente et tour de carte', () => {
  for (const k of ['x', 'y']) assert.deepEqual([SQUASH[k][0], SQUASH[k].at(-1)], [1, 1]);
  SQUASH.x.forEach((x, i) => assert.ok(Math.abs(x * SQUASH.y[i] - 1) < 0.03));
  assert.equal(riseDelay(0), 0);
  assert.equal(riseDelay(50), riseDelay(7));
  assert.equal(Math.round(perimeter(100, 100, 50)), Math.round(Math.PI * 100));
});
