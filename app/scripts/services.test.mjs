// Les deux services payants du chat : changer son apparence, changer son prénom. On ne paie que ce qui a vraiment changé,
// une seule fois, et rien d'autre ne bouge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, catOf, NAME_MAX, saveCat } from '../src/cat/catalog.js';
import { changeLook, changeName, lookDue, LOOK_PRICE, nameDue, NAME_PRICE, SERVICES } from '../src/cat/services.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const purse = (s) => (s.coins ? s.coins.past - (s.coins.spent || 0) : 0);
const copy = (o) => JSON.parse(JSON.stringify(o));
// Un joueur : son chat roux, habillé, chez lui, avec des habitudes et des pièces.
const player = (coins = 600) => ({
  h: [{ id: 'h1', n: 'Lire', c: 'tete' }], d: { '2026-12-21': ['h1'] }, u: 7,
  cat: { name: 'Mochi', since: '2026-11-02', guided: 1, look: { ...BASE_LOOK } },
  coins: { past: coins + 40, spent: 40, thru: '2026-12-23' },
  lib: { own: { 'hat:bonnet': 'a', 'top:rouge': 'b' }, set: { hat: 'bonnet', top: 'rouge' }, tint: {}, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } },
});

test('changer d’apparence : payé et appliqué d’un coup ; le prénom, l’arrivée, la tenue et la maison ne bougent pas', () => {
  const s = player(), was = copy(s), look = { ...s.cat.look, fur: 'noir', spots: ['nez'] };
  assert.equal(lookDue(s, look), LOOK_PRICE);
  assert.equal(changeLook(s, look, purse), LOOK_PRICE);
  assert.deepEqual(s, { ...was, cat: { ...was.cat, look }, coins: { ...was.coins, spent: was.coins.spent + LOOK_PRICE } });
});

test('changer de prénom : payé et appliqué d’un coup ; rien d’autre ne bouge', () => {
  const s = player(), was = copy(s);
  assert.equal(nameDue(s, '  Miso   le brave '), NAME_PRICE);
  assert.equal(changeName(s, '  Miso   le brave ', purse), NAME_PRICE);
  assert.deepEqual(s, { ...was, cat: { ...was.cat, name: 'Miso le brave' }, coins: { ...was.coins, spent: was.coins.spent + NAME_PRICE } });
});

test('rien n’a changé : rien à payer, et rien ne bouge', () => {
  const s = player(), was = copy(s);
  for (const look of [s.cat.look, { ...s.cat.look, fur: 'licorne' }, { ...s.cat.look, spots: ['inconnue'] }]) {
    assert.equal(lookDue(s, look), 0); assert.equal(changeLook(s, look, purse), 0);
  }
  for (const name of ['Mochi', ' Mochi  ', '', '   ', null]) { assert.equal(nameDue(s, name), 0, String(name)); assert.equal(changeName(s, name, purse), 0); }
  assert.deepEqual(s, was);
});

test('deux façons de choisir la même apparence ne se paient pas : on ne verrait aucune différence', () => {
  const s = player(); // roux : sa truffe « assortie » est rose, et son deuxième œil est « pareil »
  assert.equal(lookDue(s, { ...s.cat.look, nose: 'rose' }), 0);
  assert.equal(lookDue(s, { ...s.cat.look, eyeR: s.cat.look.eyeL }), 0);
  assert.equal(lookDue(s, { ...s.cat.look, nose: 'ardoise' }), LOOK_PRICE);
  assert.equal(lookDue(s, { ...s.cat.look, eyeR: 'bleu' }), LOOK_PRICE);
  assert.equal(lookDue(s, { ...s.cat.look, mark: 'gris' }), LOOK_PRICE);
});

test('le solde juste suffisant passe et tombe à zéro ; une pièce de moins, rien ne change', () => {
  const buy = [[LOOK_PRICE, (s) => changeLook(s, { ...s.cat.look, tail: 'touffue' }, purse)], [NAME_PRICE, (s) => changeName(s, 'Miso', purse)]];
  for (const [price, go] of buy) {
    const rich = player(price); assert.equal(go(rich), price); assert.equal(purse(rich), 0);
    const poor = player(price - 1), was = copy(poor); assert.equal(go(poor), -1); assert.deepEqual(poor, was);
  }
});

test('un double appui ne paie qu’une fois ; le même service se rachète à chaque nouveau changement', () => {
  const s = player(), black = { ...s.cat.look, fur: 'noir' };
  assert.equal(changeLook(s, black, purse), LOOK_PRICE); assert.equal(changeLook(s, black, purse), 0);
  assert.equal(changeName(s, 'Miso', purse), NAME_PRICE); assert.equal(changeName(s, 'Miso', purse), 0);
  assert.equal(purse(s), 600 - LOOK_PRICE - NAME_PRICE);
  assert.equal(changeLook(s, { ...black, fur: 'gris' }, purse), LOOK_PRICE);
  assert.equal(changeName(s, 'Mochi', purse), NAME_PRICE, 'reprendre son ancien prénom est un nouveau changement');
  assert.deepEqual(Object.keys(s.lib.own), ['hat:bonnet', 'top:rouge'], 'un service ne devient pas un achat gardé');
});

test('un prénom trop long est coupé comme à la création', () => {
  const s = player(); changeName(s, 'a'.repeat(50), purse);
  assert.equal(s.cat.name.length, NAME_MAX);
});

test('sans chat, il n’y a rien à changer', () => {
  for (const s of [{}, { cat: {} }, { coins: { past: 900 } }]) {
    const was = copy(s);
    assert.equal(changeLook(s, { fur: 'noir' }, purse), 0); assert.equal(changeName(s, 'Miso', purse), 0);
    assert.deepEqual(s, was);
  }
});

test('créer son chat est offert, une seule fois : aucun autre chemin ne change son apparence ou son prénom', () => {
  const s = { coins: { past: 500, spent: 0 } };
  assert.equal(saveCat(s, '  Mochi   le chat ', { ...BASE_LOOK, fur: 'noir' }, '2026-12-21'), true);
  assert.equal(s.coins.spent, 0);
  const was = copy(s);
  assert.equal(saveCat(s, 'Miso', { ...BASE_LOOK, fur: 'gris' }, '2027-01-05'), false);
  assert.deepEqual(s, was);
  assert.equal(catOf(s).name, 'Mochi le chat');
});

test('les deux services sont en vitrine, avec leur prix et leurs traductions', () => {
  assert.deepEqual(SERVICES.map((x) => [x.id, x.price]), [['look', LOOK_PRICE], ['name', NAME_PRICE]]);
  for (const x of SERVICES) for (const k of [x.label, x.desc]) { assert.ok(en[k], 'en : ' + k); assert.ok(ru[k], 'ru : ' + k); }
});
