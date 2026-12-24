// L'essayage d'une tenue complète : ce que le chat porte à l'écran, le panier, et le paiement en une fois.
import test from 'node:test';
import assert from 'node:assert/strict';
import { billOf, cartOf, changed, giveBack, isOn, keptOf, lockedOf, outfitOf, pay, touch, wornOf } from '../src/cat/outfit.js';
import { homeOf, install, itemOf, wearOf } from '../src/cat/home.js';

const T = '2026-12-24';
const purse = (s) => (s.coins ? s.coins.past - (s.coins.spent || 0) : 0);
const copy = (o) => JSON.parse(JSON.stringify(o));
const price = (...ids) => ids.reduce((n, id) => n + itemOf(id).price, 0);
// Un joueur : un pull rouge et un jean portés, des baskets et un costume d'abeille rangés ; il a déjà dépensé 40 pièces.
const player = (coins = 2000, set = { top: 'rouge', legs: 'jean' }) => ({
  h: [{ id: 'h1', n: 'Lire', c: 'tete' }], d: { '2026-12-21': ['h1'] }, u: 7,
  cat: { name: 'Mochi', since: '2026-11-02', look: { fur: 'roux' } }, coins: { past: coins + 40, spent: 40, thru: '2026-12-23' },
  lib: { own: { 'top:rouge': 'a', 'legs:jean': 'a', 'feet:baskets': 'a', 'suit:abeille': 'a', 'sofa:club': 'a' }, set: { wall: 'base', ...set }, tint: { 'sofa:velours': 'ocre' }, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} }, free: { v: 1, at: { 'bed:bois': [0, 5, 0, 0] }, wall: {}, win: [0, 2.75], mute: false } },
});
const start = (s) => outfitOf(homeOf(s));
// Toucher plusieurs articles à la suite, en partant de ce qu'il porte.
const tap = (s, ...ids) => ids.reduce(touch, start(s));
const ids = (l) => l.map((x) => x.id);

test('on part de ce que le chat porte, et le panier est vide', () => {
  const s = player(), d = start(s);
  assert.deepEqual(wornOf(d), ['top:rouge', 'legs:jean']);
  assert.deepEqual(wearOf(d), wearOf(homeOf(s)));
  assert.deepEqual(cartOf(s, d), []);
  assert.equal(changed(s, d), false);
});

test('toucher un article l’essaie, un autre du même rayon le remplace, le même l’enlève ; les autres parties restent', () => {
  const s = player(), d = tap(s, 'top:costume');
  assert.deepEqual(wornOf(d), ['top:costume', 'legs:jean']);
  assert.ok(isOn(d, 'top:costume') && !isOn(d, 'top:rouge'));
  const e = touch(d, 'top:veste'); assert.deepEqual(wornOf(e), ['top:veste', 'legs:jean']);
  assert.deepEqual(wornOf(touch(e, 'top:veste')), ['legs:jean']);
  assert.deepEqual(wornOf(d), ['top:costume', 'legs:jean'], 'la tenue d’avant n’est pas modifiée sur place');
});

test('le haut, le pantalon et les chaussures s’essaient ensemble : on ne paie que ce qui n’est pas à soi', () => {
  const s = player(1000), d = tap(s, 'top:costume', 'legs:pantalon', 'feet:bottes', 'feet:baskets', 'hat:melon');
  assert.deepEqual(wornOf(d), ['hat:melon', 'top:costume', 'legs:pantalon', 'feet:baskets']);
  const b = billOf(s, d, purse), total = price('hat:melon', 'top:costume', 'legs:pantalon');
  assert.deepEqual(ids(b.lines), ['hat:melon', 'top:costume', 'legs:pantalon']);
  assert.deepEqual([b.total, b.coins, b.left], [total, 1000, 1000 - total]);
});

test('marier des vêtements déjà à soi est gratuit, et s’enregistre', () => {
  const s = player(0), d = tap(s, 'feet:baskets', 'top:rouge');
  assert.deepEqual(cartOf(s, d), []); assert.equal(changed(s, d), true);
  assert.equal(pay(s, T, d, purse), 0);
  assert.deepEqual(wornOf(start(s)), ['legs:jean', 'feet:baskets']);
  assert.equal(s.coins.spent, 40);
});

test('un costume entier remplace tout ; enlevé, la tenue par morceaux revient ; un morceau choisi l’ôte', () => {
  const s = player(), d = tap(s, 'hat:melon', 'suit:dinosaure');
  assert.deepEqual(wornOf(d), ['suit:dinosaure']);
  assert.deepEqual(ids(cartOf(s, d)), ['suit:dinosaure'], 'ce que le costume cache ne se paie pas');
  const back = touch(d, 'suit:dinosaure');
  assert.deepEqual(wornOf(back), ['hat:melon', 'top:rouge', 'legs:jean']); assert.deepEqual(ids(cartOf(s, back)), ['hat:melon']);
  assert.deepEqual(wornOf(touch(d, 'feet:bottes')), ['hat:melon', 'top:rouge', 'legs:jean', 'feet:bottes']);
});

test('sous un costume, toucher le vêtement caché le fait voir : il ne s’enlève pas sans qu’on l’ait vu', () => {
  const s = player(), d = tap(s, 'suit:abeille');
  assert.equal(isOn(d, 'top:rouge'), false);
  assert.deepEqual(wornOf(touch(d, 'top:rouge')), ['top:rouge', 'legs:jean']);
});

test('un vêtement de défi pas encore gagné s’essaie, mais ne se paie pas et ne se garde pas', () => {
  const s = player(1000, { top: 'rouge', legs: 'jean', hat: 'bonnet' }); s.lib.own['hat:bonnet'] = 'a';
  const d = tap(s, 'hat:couronne', 'top:zen', 'feet:bottes');
  assert.deepEqual(wornOf(d), ['hat:couronne', 'top:zen', 'legs:jean', 'feet:bottes']);
  assert.deepEqual(lockedOf(s, d), ['hat:couronne', 'top:zen']);
  assert.deepEqual(ids(cartOf(s, d)), ['feet:bottes']);
  assert.equal(pay(s, T, d, purse), price('feet:bottes'));
  assert.ok(!s.lib.own['hat:couronne'] && !s.lib.own['top:zen']);
  assert.deepEqual(wornOf(start(s)), ['hat:bonnet', 'top:rouge', 'legs:jean', 'feet:bottes'], 'ce qu’il portait là revient');
});

test('seulement un vêtement de défi à l’essai : rien à enregistrer, rien à perdre ; une fois gagné, il se porte', () => {
  const s = player(), d = tap(s, 'hat:couronne');
  assert.equal(changed(s, d), false);
  s.lib.own['hat:couronne'] = 'a';
  assert.deepEqual(lockedOf(s, d), []); assert.equal(changed(s, d), true);
  assert.equal(pay(s, T, d, purse), 0); assert.equal(homeOf(s).hat, 'couronne');
});

test('payer : tout est acheté, le chat est habillé comme à l’écran, et rien d’autre ne change', () => {
  const s = player(1500), was = copy(s), d = tap(s, 'top:costume', 'legs:pantalon', 'feet:bottescuir', 'glasses:laiton');
  const total = price('top:costume', 'legs:pantalon', 'feet:bottescuir', 'glasses:laiton');
  assert.equal(pay(s, T, d, purse), total);
  assert.deepEqual(wearOf(homeOf(s)), wearOf(d));
  const own = { ...was.lib.own, 'top:costume': T, 'legs:pantalon': T, 'feet:bottescuir': T, 'glasses:laiton': T };
  assert.deepEqual(s, { ...was, coins: { ...was.coins, spent: 40 + total }, lib: { ...was.lib, own, set: { wall: 'base', top: 'costume', legs: 'pantalon', feet: 'bottescuir', glasses: 'laiton' } } });
});

test('payer un costume : la tenue par morceaux reste dessous, sans ce qui n’a pas été payé', () => {
  const s = player(), d = tap(s, 'top:smoking', 'feet:baskets', 'suit:licorne');
  assert.equal(pay(s, T, d, purse), price('suit:licorne'));
  assert.deepEqual(wearOf(homeOf(s)), { suit: 'licorne' });
  assert.ok(!s.lib.own['top:smoking']);
  install(s, 'suit:none');
  assert.deepEqual(wornOf(start(s)), ['top:rouge', 'legs:jean', 'feet:baskets']);
});

test('enlever à l’écran un costume qu’il portait, puis enregistrer', () => {
  const s = player(0, { top: 'rouge', suit: 'abeille' }), d = tap(s, 'suit:abeille');
  assert.deepEqual(wornOf(d), ['top:rouge']);
  assert.equal(pay(s, T, d, purse), 0); assert.deepEqual(wornOf(start(s)), ['top:rouge']);
});

test('retrouver la même tenue à l’écran : il n’y a plus rien à enregistrer', () => {
  const s = player(0, { top: 'rouge', suit: 'abeille' });
  assert.equal(changed(s, tap(s, 'feet:baskets')), true);
  assert.equal(changed(s, tap(s, 'feet:baskets', 'suit:abeille')), false, 'le costume est revenu : on voit la même chose');
});

test('retirer un article du panier rend ce qu’il portait là', () => {
  const s = player(), d0 = start(s), d = tap(s, 'top:smoking', 'hat:melon');
  assert.deepEqual(wornOf(giveBack(d, d0, 'top:smoking')), ['hat:melon', 'top:rouge', 'legs:jean']);
  assert.deepEqual(wornOf(giveBack(d, d0, 'hat:melon')), ['top:smoking', 'legs:jean']);
  const bee = player(0, { top: 'rouge', suit: 'abeille' }), b0 = start(bee);
  assert.deepEqual(wornOf(giveBack(touch(b0, 'suit:dinosaure'), b0, 'suit:dinosaure')), ['suit:abeille']);
});

test('juste assez : le solde tombe à zéro ; une pièce de moins : rien ne change', () => {
  const total = price('top:costume', 'legs:pantalon');
  const rich = player(total); assert.equal(pay(rich, T, tap(rich, 'top:costume', 'legs:pantalon'), purse), total); assert.equal(purse(rich), 0);
  const poor = player(total - 1), was = copy(poor), d = tap(poor, 'top:costume', 'legs:pantalon', 'feet:baskets');
  assert.equal(billOf(poor, d, purse).left, -1);
  assert.equal(pay(poor, T, d, purse), -1); assert.deepEqual(poor, was);
});

test('un double appui ne paie jamais deux fois', () => {
  const s = player(), d = tap(s, 'top:costume', 'hat:melon');
  assert.equal(pay(s, T, d, purse), price('top:costume', 'hat:melon'));
  const once = copy(s);
  assert.equal(pay(s, T, d, purse), 0); assert.deepEqual(s, once);
});

test('un article inconnu, ou un meuble, ne s’essaie pas sur le chat et ne se paie pas', () => {
  const s = player(), d = start(s);
  for (const id of ['hat:licorne', 'sofa:velours', 'n’importe quoi', null]) assert.deepEqual(touch(d, id), d);
  const odd = { ...d, hat: 'licorne', suit: 'inconnu' };
  assert.deepEqual(cartOf(s, odd), []); assert.equal(pay(s, T, odd, purse), 0);
  assert.deepEqual(wornOf(start(s)), ['top:rouge', 'legs:jean']);
});

test('la tenue payée se lit aussi sur un appareil resté à la version d’avant : aucun champ nouveau, jamais de « none » enregistré', () => {
  const s = player(), was = copy(s); pay(s, T, tap(s, 'legs:jean', 'hat:melon'), purse);
  assert.deepEqual(Object.keys(s), Object.keys(was)); assert.deepEqual(Object.keys(s.lib), Object.keys(was.lib));
  assert.deepEqual(s.lib.set, { wall: 'base', top: 'rouge', hat: 'melon' });
});

test('un joueur sans aucun achat peut s’acheter sa première tenue', () => {
  const s = { cat: { name: 'Pixel', look: {} }, coins: { past: 400, spent: 0, thru: null }, lib: { room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } } };
  assert.equal(pay(s, T, touch(start(s), 'top:tshirt'), purse), price('top:tshirt'));
  assert.equal(homeOf(s).top, 'tshirt'); assert.deepEqual(homeOf(s).at, { 'mur-g': 'bed:bois' });
});
