// La vitrine de la boutique : l'objet essayé dans la pièce et l'état de chaque carte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardLabel, cardState, lookOf, tagOf } from '../src/bonsai/shopState.js';
import { setupOf } from '../src/bonsai/items.js';

const s = setupOf({});

test('sans essai, la pièce reste telle qu’elle est installée', () => {
  assert.equal(lookOf(s, null), s);
});

test('essayer un mur change seulement le mur', () => {
  const look = lookOf(s, { cat: 'wall', k: 'washi' });
  assert.equal(look.wall, 'washi');
  assert.deepEqual({ ...look, wall: s.wall }, s);
  assert.equal(s.wall, 'base'); // l'installation n'est pas touchée
});

test('pas assez de pièces : on dit combien il manque', () => {
  assert.deepEqual(cardState({ item: { price: 300 }, has: false, on: false, coins: 120 }), { kind: 'short', missing: 180 });
});

test('objet de défi pas encore gagné : verrouillé', () => {
  assert.equal(cardState({ item: { ch: 'medit' }, has: false, on: false, coins: 9999 }).kind, 'locked');
});

test('objet possédé : installer, puis installé', () => {
  assert.equal(cardState({ item: { price: 200 }, has: true, on: false, coins: 0 }).kind, 'install');
  assert.equal(cardState({ item: { price: 200 }, has: true, on: true, coins: 0 }).kind, 'installed');
});

test('prix couvert, à la pièce près : à acheter', () => {
  assert.equal(cardState({ item: { price: 200 }, has: false, on: false, coins: 200 }).kind, 'buy');
  assert.equal(cardState({ item: { price: 200 }, has: false, on: false, coins: 199 }).kind, 'short');
});

test('dans l’essayage : acheté ou gagné, c’est à toi ; sinon offert à tous, un prix, ou un défi à gagner', () => {
  assert.equal(tagOf({ price: 200 }, true), 'mine');
  assert.equal(tagOf({ ch: 'medit' }, true), 'mine', 'un article gagné avec un défi n’est pas « offert »');
  assert.equal(tagOf({}, true), 'gift');
  assert.equal(tagOf({ price: 200 }, false), 'price');
  assert.equal(tagOf({ ch: 'medit' }, false), 'locked');
});

test('le lecteur d’écran entend l’action, le nom, la phrase et l’état', () => {
  assert.equal(cardLabel({ action: 'Essayer Washi dans la pièce', desc: 'Papier de riz.', notes: ['Défi', ''] }), 'Essayer Washi dans la pièce. Papier de riz. Défi');
  assert.equal(cardLabel({ action: 'Washi', desc: null, notes: [] }), 'Washi');
});
