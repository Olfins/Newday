// L'essayage de la boutique : le panier (seuls les nouveaux articles comptent), et le paiement en une fois.
import test from 'node:test';
import assert from 'node:assert/strict';
import { billOf, cartOf, changed, draftOf, pay, totalOf } from '../src/cat/cart.js';
import { findSpot, layoutOf, ownedPieces, serialize, storedOf } from '../src/cat/free.js';
import { homeOf, itemOf } from '../src/cat/home.js';

const T = '2026-12-22';
const purse = (s) => (s.coins ? s.coins.past - (s.coins.spent || 0) : 0);
// Un joueur : un canapé, une table basse, un globe ; 600 pièces ; un chat, des habitudes, une ancienne pièce gardée.
function player(past = 600) {
  const s = {
    cat: { name: 'Mochi', look: { fur: 'roux' } }, h: [{ id: 'h1', name: 'Lire' }], d: { '2026-12-21': ['h1'] },
    coins: { past, spent: 0, thru: '2026-12-21' },
    lib: { own: { 'sofa:velours': 'a', 'table:basse': 'b', 'obj:globe': 'c' }, set: {}, tint: { 'sofa:velours': 'marine' }, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } },
  };
  // sa pièce enregistrée : le lit, le tapis, puis le canapé, la table et le globe à leur place
  const L = layoutOf(s);
  put(L, 'sofa:velours', { x: 2, z: 2 }); put(L, 'table:basse', { x: 1, z: 4.5 }); put(L, 'obj:globe', { x: -1, z: 6 });
  s.lib.free = serialize(L);
  return s;
}
// La pièce essayée : la pièce enregistrée, puis ce qu'on y fait (fn reçoit L et le décor).
function trial(s, fn) {
  const L = layoutOf(s), d = draftOf(homeOf(s), L);
  const d2 = JSON.parse(JSON.stringify(d));
  if (fn) fn(d2.L, d2);
  return { d0: d, d: d2 };
}
const put = (L, id, near) => { const p = findSpot(L.at, id, near || { x: 0, z: 3 }); assert.ok(p, 'une place pour ' + id); L.at[id] = p; };

test('le panier : seuls les nouveaux articles comptent, déplacer ou ranger ce qu’on a est gratuit', () => {
  const s = player();
  const { d } = trial(s, (L, dd) => {
    L.at['sofa:velours'] = { ...L.at['sofa:velours'], x: L.at['sofa:velours'].x + 0.5 }; // déplacé
    delete L.at['table:basse']; // rangé
    put(L, 'floor:arbre'); put(L, 'obj:cactus', { x: -3, z: 5 }); put(L, 'store:buffet', { x: 3, z: 6 }); // à l'essai
    dd.set.wall = 'briques'; // un mur à l'essai
    dd.set.rug = 'damier'; // le tapis de base : offert
  });
  const lines = cartOf(s, d);
  assert.deepEqual(lines.map((l) => l.id).sort(), ['floor:arbre', 'obj:cactus', 'store:buffet', 'wall:briques']);
  assert.equal(totalOf(lines), 420 + 70 + 180 + 320);
  for (const l of lines) assert.equal(l.price, itemOf(l.id).price);
  const b = billOf(s, d, purse);
  assert.equal(b.coins, 600);
  assert.equal(b.left, 600 - 990, 'ce qui manque');
});

test('rien d’essayé : le panier est vide, et rien n’a changé', () => {
  const s = player(), { d0, d } = trial(s);
  assert.deepEqual(cartOf(s, d), []);
  assert.equal(changed(d0, d), false);
  const m = trial(s, (L) => { L.at['table:basse'] = { ...L.at['table:basse'], z: L.at['table:basse'].z + 0.3 }; });
  assert.equal(changed(m.d0, m.d), true, 'un meuble déplacé est un changement (gratuit)');
  assert.deepEqual(cartOf(s, m.d), []);
});

test('un défi à gagner ou un article inconnu ne se paient pas et n’entrent pas dans la pièce', () => {
  const s = player(), { d } = trial(s, (L, dd) => { dd.set.wall = 'nimporte'; L.at['floor:licorne'] = { x: 0, z: 3, a: 0, y: 0 }; });
  assert.deepEqual(cartOf(s, d), []);
  const before = JSON.parse(JSON.stringify(s));
  assert.equal(pay(s, T, d, purse), 0);
  assert.equal(s.coins.spent, 0);
  assert.ok(!s.lib.own['floor:licorne'] && !layoutOf(s).at['floor:licorne']);
  assert.equal(s.lib.set.wall, undefined);
  assert.deepEqual(s.lib.room, before.lib.room, 'l’ancienne pièce est gardée telle quelle');
});

test('payer : tout est acheté, les pièces dépensées, et la pièce est exactement celle qu’on a disposée', () => {
  const s = player(2000), keep = JSON.parse(JSON.stringify(s));
  const { d } = trial(s, (L, dd) => {
    L.at['sofa:velours'] = { ...L.at['sofa:velours'], x: L.at['sofa:velours'].x - 0.7, a: -1.571 };
    delete L.at['obj:globe']; // retiré : il va dans les affaires
    put(L, 'floor:arbre', { x: 4, z: 5 }); put(L, 'sofa:pouf', { x: -2, z: 6 });
    dd.set.wall = 'briques'; dd.set.duvet = 'etoiles';
    dd.tint['sofa:pouf'] = 'moutarde'; dd.tint['sofa:velours'] = 'ocre';
  });
  const total = 420 + 120 + 320 + 340;
  assert.equal(pay(s, T, d, purse), total);
  assert.equal(s.coins.spent, total);
  for (const id of ['floor:arbre', 'sofa:pouf', 'wall:briques', 'duvet:etoiles']) assert.equal(s.lib.own[id], T, id);
  assert.equal(s.lib.set.wall, 'briques');
  assert.equal(s.lib.set.duvet, 'etoiles');
  assert.deepEqual(s.lib.tint, { 'sofa:velours': 'ocre', 'sofa:pouf': 'moutarde' });
  // la pièce relue est celle de l'essai, au millième près
  assert.deepEqual(serialize(layoutOf(s)), serialize(d.L));
  // le globe retiré est rangé dans tes affaires : il reste à toi
  assert.ok(s.lib.own['obj:globe']);
  assert.ok(storedOf(s, layoutOf(s)).includes('obj:globe'));
  assert.ok(ownedPieces(s).includes('floor:arbre'));
  // tout le reste est intact : le chat, les habitudes, les pièces gagnées, l'ancienne pièce
  for (const k of ['cat', 'h', 'd']) assert.deepEqual(s[k], keep[k], k);
  assert.equal(s.coins.past, keep.coins.past);
  assert.deepEqual(s.lib.room, keep.lib.room);
});

test('une photo à l’essai, accrochée au mur, se paie comme le reste ; elle reste où on l’a mise', () => {
  const s = player(200), { d0, d } = trial(s, (L) => { L.wall['obj:cadre'] = { w: 'r', u: 5, v: 4 }; });
  assert.equal(changed(d0, d), true);
  assert.deepEqual(cartOf(s, d), [{ id: 'obj:cadre', price: 110 }]);
  // les cadres offerts, eux, ne coûtent rien, même déplacés
  assert.deepEqual(cartOf(s, trial(s, (L) => { L.wall['pic:1'] = { w: 'r', u: 5, v: 4 }; delete L.wall['pic:2']; }).d), []);
  // sans assez de pièces : rien ne change, et elle n'est pas au mur
  const poor = player(100), keep = JSON.parse(JSON.stringify(poor));
  assert.equal(pay(poor, T, trial(poor, (L) => { L.wall['obj:cadre'] = { w: 'r', u: 5, v: 4 }; }).d, purse), -1); assert.deepEqual(poor, keep);
  assert.equal(pay(s, T, d, purse), 110);
  assert.equal(s.lib.own['obj:cadre'], T); assert.equal(purse(s), 90);
  assert.deepEqual(layoutOf(s).wall['obj:cadre'], { w: 'r', u: 5, v: 4 });
  assert.equal(pay(s, T, d, purse), 0, 'payée une seule fois'); assert.equal(purse(s), 90);
});

test('pas assez de pièces : rien ne change, pas même la pièce', () => {
  const s = player(300), keep = JSON.parse(JSON.stringify(s));
  const { d } = trial(s, (L) => { put(L, 'floor:arbre'); delete L.at['table:basse']; });
  assert.equal(billOf(s, d, purse).left, -120);
  assert.equal(pay(s, T, d, purse), -1);
  assert.deepEqual(s, keep);
});

test('un double appui ne fait jamais payer deux fois', () => {
  const s = player(1000);
  const { d } = trial(s, (L) => { put(L, 'floor:arbre'); put(L, 'floor:laine', { x: -3, z: 6 }); });
  assert.equal(pay(s, T, d, purse), 480);
  const once = JSON.parse(JSON.stringify(s));
  assert.equal(pay(s, T, d, purse), 0, 'le second passage ne trouve plus rien à payer');
  assert.deepEqual(s, once);
  assert.equal(s.coins.spent, 480);
});

test('juste assez : le solde tombe à zéro, pas en dessous', () => {
  const s = player(420), { d } = trial(s, (L) => put(L, 'floor:arbre'));
  assert.equal(billOf(s, d, purse).left, 0);
  assert.equal(pay(s, T, d, purse), 420);
  assert.equal(purse(s), 0);
});

test('un nouveau joueur (aucune pièce enregistrée, pas de pièces) : réaménager sans rien acheter s’enregistre', () => {
  const s = { cat: { name: 'Pixel', look: {} } }, { d } = trial(s, (L) => { L.at['bed:bois'] = { ...L.at['bed:bois'], x: L.at['bed:bois'].x + 0.4 }; });
  assert.equal(pay(s, T, d, purse), 0);
  assert.deepEqual(serialize(layoutOf(s)), serialize(d.L));
  assert.equal(s.coins, undefined, 'pas de porte-monnaie créé pour rien');
});
