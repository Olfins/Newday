// La pluie de pièces : combien de pièces, à quel rythme, et toujours la même pour un même gain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rainPlan } from '../src/components/rainPlan.js';

test('rainPlan : 4 à 10 pièces, round(amount / 6)', () => {
  assert.equal(rainPlan(1, 400).length, 4);
  assert.equal(rainPlan(42, 400).length, 7);
  assert.equal(rainPlan(500, 400).length, 10);
});

test('rainPlan : chutes lentes, 1 800 à 2 600 ms, balancement de ±12° au plus', () => {
  for (const c of rainPlan(60, 400)) {
    assert.ok(c.dur >= 1800 && c.dur <= 2600, 'durée ' + c.dur);
    assert.ok(Math.abs(c.sway) <= 12, 'balancement ' + c.sway);
    assert.ok(c.x >= 0 && c.x <= 400 - 30, 'x ' + c.x);
  }
});

test('rainPlan : même gain, même pluie (pas de Math.random)', () => {
  assert.deepEqual(rainPlan(30, 390), rainPlan(30, 390));
  assert.notDeepEqual(rainPlan(30, 390), rainPlan(36, 390));
});

test('rainPlan : deux pluies de suite pour un même gain ne se ressemblent pas', () => {
  assert.notDeepEqual(rainPlan(30, 390, 0), rainPlan(30, 390, 1));
  assert.deepEqual(rainPlan(30, 390, 1), rainPlan(30, 390, 1));
});
