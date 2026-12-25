// La vitrine de la boutique : l'objet essayé dans la pièce et l'état de chaque carte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aroundOf, cardLabel, cardState, lookOf, openAt, stripOf, tagOf } from '../src/bonsai/shopState.js';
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

test('l’essayage s’ouvre sur le bon article : une bande sur un téléphone, une grille sur un grand écran, avec les titres des collections', () => {
  const o = { gap: 10, card: [100, 150], head: [80, 30] }, plain = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  assert.deepEqual(stripOf(plain, o).d, { x: 330, y: 0 }); // (sans titre : comme avant)
  const g = stripOf(plain, { ...o, wide: true, inner: 320 }); assert.deepEqual([g.a, g.c, g.d, g.e], [{ x: 0, y: 0 }, { x: 220, y: 0 }, { x: 0, y: 160 }, { x: 110, y: 160 }]);
  const cells = [{ id: 'A', head: true }, { id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'B', head: true }, { id: 'e' }], row = stripOf(cells, o), wide = stripOf(cells, { ...o, wide: true, inner: 320 });
  assert.deepEqual([row.A, row.a, row.d, row.B, row.e], [0, 90, 420, 530, 620].map((x) => ({ x, y: 0 })));
  assert.deepEqual([wide.A, wide.a, wide.c, wide.d, wide.B, wide.e], [{ x: 0, y: 0 }, { x: 0, y: 40 }, { x: 220, y: 40 }, { x: 0, y: 200 }, { x: 0, y: 360 }, { x: 0, y: 400 }]);
  // où défiler : un bout de ce qui précède l'article ; s'il suit un titre, le titre en entier
  const at = (id, w) => openAt(cells, id, { ...o, ...(w ? { wide: true, inner: 320 } : {}) });
  assert.deepEqual([at('a'), at('b'), at('e'), at(null)], [{ x: 0 }, { x: 164 }, { x: 530 }, { x: 0 }]); assert.deepEqual([at('a', 1), at('d', 1), at('e', 1), at(null, 1)], [{ y: 0 }, { y: 160 }, { y: 360 }, { y: 0 }]);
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

test('un rayon long s’ouvre sur l’article voulu et ses voisins ; les autres cases viennent après', () => {
  const cells = [...'abcdefghij'].map((id) => ({ id })), at = (id, n) => [...aroundOf(cells, id, n)].join('');
  assert.equal(at('e', 2), 'cdefg'); assert.equal(at(null, 2), 'abcde', 'rien de porté : le début de la bande'); assert.equal(at('zz', 2), 'abcde'); assert.equal(at('a', 2), 'abcde', 'au bord, on en montre autant'); assert.equal(at('j', 2), 'fghij'); assert.equal(at('i', 2), 'fghij');
  assert.equal(at('c', 20), 'abcdefghij', 'un rayon court est là en entier'); assert.equal(aroundOf([], 'a', 3).size, 0);
});
