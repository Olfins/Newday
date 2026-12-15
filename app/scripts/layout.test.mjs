import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY_CARDS, dayOrder, moveCard, toggleCard, rows } from '../src/layout.js';

const ids = DAY_CARDS.map((c) => c.id);

test('sans réglage : ordre par défaut, tout visible', () => {
  assert.deepEqual(dayOrder(null).map((o) => o.id), ids);
  assert.ok(dayOrder(undefined).every((o) => !o.hide));
});
test('ordre enregistré respecté, cartes inconnues ignorées, nouvelles cartes ajoutées', () => {
  const o = dayOrder({ order: ['quote', 'zzz', 'habits'], hide: [] }).map((x) => x.id);
  assert.equal(o[0], 'quote');
  assert.equal(o[1], 'habits');
  assert.ok(!o.includes('zzz'));
  assert.equal(o.length, ids.length);
});
test('carte masquée marquée hide', () => {
  const o = dayOrder({ order: [], hide: ['gym'] });
  assert.equal(o.find((x) => x.id === 'gym').hide, true);
  assert.equal(o.find((x) => x.id === 'mood').hide, false);
});
test('moveCard monte et descend, bloque aux bords', () => {
  const up = moveCard(null, 'todo', -1);
  assert.deepEqual(up.order.slice(0, 2), ['todo', 'habits']);
  assert.deepEqual(moveCard(null, 'habits', -1).order, ids);
  assert.equal(moveCard(null, ids[ids.length - 1], 1).order.at(-1), ids.at(-1));
});
test('toggleCard masque puis réaffiche', () => {
  const a = toggleCard(null, 'quote');
  assert.deepEqual(a.hide, ['quote']);
  assert.deepEqual(toggleCard(a, 'quote').hide, []);
});
test('rows : deux petites cartes voisines côte à côte, une petite seule prend toute la ligne', () => {
  const r = rows([{ id: 'habits' }, { id: 'gym' }, { id: 'mood' }, { id: 'sleep' }, { id: 'quote' }]);
  assert.deepEqual(r.map((x) => x.map((c) => c.id)), [['habits'], ['gym', 'mood'], ['sleep'], ['quote']]);
});
