// La collection Boss : ce qu'on y trouve, ce que ça coûte, et la tenue offerte au Mini-boss, jamais vendue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, hasItem, homeOf, install, itemOf, wearOf } from '../src/cat/home.js';
import { dueOf, finestOf, giveDue } from '../src/cat/boss.js';
import { COLL_TAB, GROUPS, wearing } from '../src/cat/collections.js';
import { STAGES } from '../src/cat/stages.js';
import { cardState, tagOf } from '../src/bonsai/shopState.js';
import { buyable } from '../src/cat/cart.js';
import { cartOf, changed, giveBack, keptOf, lockedOf, outfitOf, pay, touch, wornOf } from '../src/cat/outfit.js';

const T = '2026-12-24', LAST = STAGES.length - 1, GIFTS = ['suit:miniboss', 'suit:minirobe'];
const all = AISLES[1].cats.flatMap((c) => Object.keys(c.items).filter((k) => k !== 'none').map((k) => itemOf(c.id + ':' + k)));
const boss = all.filter((it) => it.coll === 'boss'), PARTS = GROUPS.find((g) => g.id === 'boss').parts, price = (...ids) => ids.reduce((n, id) => n + itemOf(id).price, 0);
const purse = (s) => s.coins.past - s.coins.spent, copy = (o) => JSON.parse(JSON.stringify(o));
const player = (own = {}, set = {}) => ({ h: [{ id: 'h1', n: 'Lire' }], d: { '2026-12-21': ['h1'] }, u: 7, cat: { name: 'Mochi', since: '2026-11-02', look: { fur: 'roux' }, feted: 3 }, coins: { past: 900, spent: 100, thru: '2026-12-23' }, lib: { own: { 'top:rouge': 'a', ...own }, set: { top: 'rouge', ...set } } });

// ---------- Ses six parties ----------
test('le groupe « Boss » réunit chaque article une seule fois, rangé par partie', () => {
  assert.deepEqual(PARTS.map((c) => c.id), ['conseil', 'soir', 'manoir', 'riviera', 'costumes', 'miniboss']);
  const ids = PARTS.flatMap((c) => c.items.map((it) => it.id));
  assert.equal(new Set(ids).size, ids.length); assert.deepEqual([...ids].sort(), boss.map((it) => it.id).sort());
  for (const c of PARTS) { assert.ok(c.label && c.desc, c.id); for (const it of c.items) assert.equal(it.part, c.id, it.id); }
  assert.deepEqual(PARTS.map((c) => c.items.length), [11, 10, 9, 9, 4, 2]);
});
test('en vitrine, chaque partie montre deux tenues, une en costume et une en robe, faites de ses propres articles', () => {
  for (const c of PARTS) {
    assert.equal(c.looks.length, 2, c.id); for (const ids of c.looks) { for (const id of ids) assert.equal((itemOf(id) || {}).part, c.id, c.id + ' : ' + id); const parts = ids.map((id) => id.split(':')[0]); assert.equal(new Set(parts).size, parts.length, c.id); assert.ok(ids.filter((id) => itemOf(id).skirt).length < 2, c.id + ' : deux jupes'); assert.ok(Object.keys(wearing(ids)).length, c.id); }
    assert.ok(!c.looks[0].some((id) => itemOf(id).skirt), c.id + ' : la première, en costume'); assert.ok(c.looks[1].some((id) => itemOf(id).skirt), c.id + ' : la seconde, en robe ou en jupe');
  }
  assert.equal(wearing(['suit:opera']).suit, 'opera'); assert.equal(wearing(['top:pois', 'hat:capeline']).hat, 'capeline');
});
test('l’onglet, le groupe et ses parties sont traduits', async () => {
  for (const l of ['ru', 'en']) { const dict = Object.values(await import('../src/lang/' + l + '.js'))[0]; assert.deepEqual([COLL_TAB.label, 'Boss', ...PARTS.flatMap((c) => [c.label, c.desc])].filter((k) => dict[k] == null), [], l); }
});
test('chaque article a un nom à lui, une phrase courte, et rien ne double un vêtement déjà en vente', () => {
  assert.equal(new Set(all.map((it) => it.label)).size, all.length, 'deux articles du même nom');
  for (const it of boss) { assert.ok(it.desc && it.desc.length <= 52 && /[.!?]$/.test(it.desc), it.id + ' : ' + it.desc); assert.equal(boss.filter((x) => x.desc === it.desc).length, 1, it.id); }
  const seen = new Map(); for (const it of all) { const k = JSON.stringify(it.wear); assert.ok(!seen.has(k), it.id + ' est le même que ' + seen.get(k)); seen.set(k, it.id); }
});
test('les prix : 150 à 600 pièces l’article, 700 à 1 400 pour les rares et les costumes entiers', () => {
  for (const it of boss) { if (GIFTS.includes(it.id)) { assert.ok(!it.price && !it.ch, it.id); continue; } const big = it.rare || it.cat.id === 'suit'; assert.ok(big ? it.price >= 700 && it.price <= 1400 : it.price >= 150 && it.price <= 600, it.id + ' : ' + it.price); assert.equal(/^Rare/.test(it.desc), !!it.rare, it.id); }
});
test('une belle tenue complète coûte entre 1 500 et 2 500 pièces, en veste comme en robe', () => {
  const LOOKS = {
    conseil: ['hat:homburg', 'top:croisee', 'legs:raye', 'feet:boucles', 'neck:cravate', 'glasses:ecaille', 'bag:mallette'], 'conseil en robe': ['top:tailleur', 'feet:babies', 'neck:perles', 'glasses:ecaille', 'bag:mallette'],
    soir: ['hat:fedora', 'top:velours', 'legs:galon', 'feet:escarpins', 'neck:soie', 'glasses:monocle'], 'soir en robe': ['top:bal', 'hat:bibi', 'neck:riviere', 'bag:minaudiere', 'feet:escarpins'],
    manoir: ['hat:detective', 'top:tweed', 'legs:knickers', 'feet:brogues', 'neck:lavalliere', 'bag:docteur'], 'manoir en jupe': ['hat:cloche', 'top:tweed', 'legs:plissee', 'feet:bottines', 'neck:lavalliere'],
    riviera: ['hat:canotier', 'top:blazer', 'legs:blanc', 'feet:bicolores', 'glasses:aviateur'], 'riviera en robe': ['top:pois', 'hat:capeline', 'glasses:papillon', 'bag:panier', 'feet:bicolores'],
  };
  for (const [k, ids] of Object.entries(LOOKS)) { const n = price(...ids); assert.ok(n >= 1500 && n <= 2500, k + ' : ' + n); assert.equal(new Set(ids.map((id) => id.split(':')[0])).size, ids.length, k + ' : deux articles au même endroit'); }
});
test('tout s’achète dès le début, même pour un chaton ; les articles se marient avec ceux d’avant', () => {
  const s = { cat: { look: {} }, coins: { past: 9999, spent: 0 }, lib: {} }, d = ['top:croisee', 'legs:jean', 'hat:bonnet', 'neck:cravate'].reduce(touch, outfitOf(homeOf(s)));
  assert.equal(cartOf(s, d).length, 4); assert.equal(pay(s, T, d, purse), price('top:croisee', 'legs:jean', 'hat:bonnet', 'neck:cravate')); assert.equal(wearOf(homeOf(s)).top, 'croisee');
});

// ---------- Une seule jupe à la fois ----------
const GOWNS = ['top:tailleur', 'top:bal', 'top:pois'], KILT = 'legs:plissee';
test('une robe et la jupe plissée ne se portent pas ensemble : la dernière choisie reste, l’autre s’enlève', () => {
  const s = player(), d0 = outfitOf(homeOf(s)); for (const g of GOWNS) { assert.deepEqual(wornOf([KILT, g].reduce(touch, d0)), [g], g); assert.deepEqual(wornOf([g, KILT].reduce(touch, d0)), [KILT], g); }
  assert.deepEqual(wornOf([KILT, 'top:tweed'].reduce(touch, d0)), ['top:tweed', KILT], 'une veste reste sur la jupe'); assert.deepEqual(wornOf(['legs:jean', 'top:bal'].reduce(touch, d0)), ['top:bal', 'legs:jean'], 'un pantalon reste sous une robe');
  assert.deepEqual(wornOf(touch(touch(d0, 'top:bal'), 'top:bal')), [], 'la robe retirée, rien ne revient tout seul');
});
test('retirée du panier, la robe rend la jupe qu’elle avait remplacée, et l’inverse ; jamais les deux', () => {
  const s = player({ [KILT]: 'a', 'top:bal': 'a' }, { legs: 'plissee' }), d0 = outfitOf(homeOf(s)); assert.deepEqual(wornOf(d0), ['top:rouge', KILT]);
  assert.deepEqual(wornOf(giveBack(touch(d0, 'top:pois'), d0, 'top:pois')), ['top:rouge', KILT]);
  const g = player({ 'top:bal': 'a' }, { top: 'bal' }), e0 = outfitOf(homeOf(g)); assert.deepEqual(wornOf(giveBack(touch(e0, KILT), e0, KILT)), ['top:bal']);
  assert.deepEqual(wornOf(giveBack([KILT, 'top:tweed'].reduce(touch, e0), e0, 'top:tweed')), [KILT], 'sa robe de départ ne revient pas par-dessus la jupe essayée');
});
test('au moment de payer ou de s’habiller dans ses affaires, la même règle : rien ne se perd, une seule jupe reste', () => {
  const s = player({ [KILT]: 'a' }, { legs: 'plissee' }), d = touch(outfitOf(homeOf(s)), 'top:pois'); assert.equal(pay(s, T, d, purse), price('top:pois')); assert.deepEqual([homeOf(s).top, homeOf(s).legs], ['pois', 'none']); assert.ok(hasItem(s, KILT));
  assert.ok(install(s, KILT)); assert.deepEqual([homeOf(s).top, homeOf(s).legs], ['none', 'plissee']); assert.ok(install(s, 'top:pois')); assert.deepEqual([homeOf(s).top, homeOf(s).legs], ['pois', 'none']); assert.ok(install(s, 'top:rouge') && install(s, KILT)); assert.deepEqual([homeOf(s).top, homeOf(s).legs], ['rouge', 'plissee']);
  // une robe essayée puis cachée sous un costume ne se paie pas : sa jupe de départ revient dessous
  const p = player({ [KILT]: 'a', 'suit:abeille': 'a' }, { legs: 'plissee' }), h = ['top:pois', 'suit:abeille'].reduce(touch, outfitOf(homeOf(p))); assert.deepEqual([keptOf(p, h).top, keptOf(p, h).legs], ['rouge', 'plissee']);
});

// ---------- Offerte au Mini-boss ----------
test('la tenue du Mini-boss : ni à vendre, ni un défi, ni offerte à tous', () => {
  const s = player(); for (const id of GIFTS) {
    const it = itemOf(id); assert.equal(it.stage, LAST); assert.equal(hasItem(s, id), false, id); assert.equal(buyable(it), false); assert.equal(install(s, id), false, 'elle ne se porte pas sans l’avoir');
    assert.equal(cardState({ item: it, has: false, on: false, coins: 9999 }).kind, 'locked'); assert.equal(tagOf(it, false), 'boss'); assert.equal(tagOf(it, true), 'mine');
  }
  assert.ok(!homeOf(player({}, { suit: 'miniboss' })).suit || homeOf(player({}, { suit: 'miniboss' })).suit === 'none', 'rangée dans la tenue sans être à soi : ignorée');
});
test('avant, elle s’essaie, mais ne se paie pas et ne se garde pas ; une fois à soi, elle se porte', () => {
  const s = player(), was = copy(s), d = touch(outfitOf(homeOf(s)), GIFTS[0]);
  assert.deepEqual(wornOf(d), [GIFTS[0]]); assert.deepEqual(lockedOf(s, d), [GIFTS[0]]); assert.deepEqual(cartOf(s, d), []); assert.equal(changed(s, d), false); assert.equal(keptOf(s, d).top, 'rouge');
  assert.equal(pay(s, T, d, purse), 0); assert.equal(wearOf(homeOf(s)).suit, undefined); assert.deepEqual(s.lib.own, was.lib.own); assert.deepEqual(s.coins, was.coins);
  s.lib.own[GIFTS[0]] = T; assert.deepEqual(lockedOf(s, d), []); assert.equal(pay(s, T, d, purse), 0); assert.equal(wearOf(homeOf(s)).suit, 'miniboss');
});
test('elle est donnée à la dernière étape, une seule fois, aussi à un chat déjà Mini-boss ; elle reste si une habitude est décochée', () => {
  for (let st = 0; st < LAST; st++) assert.deepEqual(dueOf(player(), st), [], 'étape ' + st);
  const s = player(), was = copy(s); assert.deepEqual(dueOf(s, LAST), GIFTS); assert.deepEqual(giveDue(s, T, LAST), GIFTS);
  assert.deepEqual(s, { ...was, lib: { ...was.lib, gift: 1, own: { ...was.lib.own, [GIFTS[0]]: T, [GIFTS[1]]: T } } }, 'rien d’autre ne change : ni les pièces, ni ce qu’il porte');
  const f = player(); f.cat.feted = 2; giveDue(f, T, LAST); assert.equal(f.lib.gift, undefined, 'sa fête reste à voir : c’est elle qui l’annonce ; sinon (gift), un mot dans l’écran du chat');
  assert.deepEqual(dueOf(s, LAST), []); const once = copy(s); assert.deepEqual(giveDue(s, '2027-01-05', LAST), []); assert.deepEqual(s, once); assert.ok(hasItem(s, GIFTS[1])); assert.deepEqual(dueOf(s, LAST - 1), []); assert.ok(hasItem(s, GIFTS[0]));
});
test('à la fête, il porte sa tenue offerte : l’habit, ou la robe s’il est déjà en jupe ; la sienne ne change pas', () => {
  const own = { 'top:pois': 'a', 'legs:plissee': 'a', 'suit:folles': 'a', 'suit:opera': 'a' };
  for (const [set, want] of [[{}, 'suit:miniboss'], [{ top: 'pois' }, 'suit:minirobe'], [{ legs: 'plissee' }, 'suit:minirobe'], [{ suit: 'folles' }, 'suit:minirobe'], [{ suit: 'opera', top: 'pois' }, 'suit:miniboss']]) { const s = player(own, set), was = copy(s); assert.equal(finestOf(s), want, JSON.stringify(set)); assert.deepEqual(s, was); }
});
test('pas de cadeau sans chat ; un joueur sans aucun achat la reçoit aussi', () => {
  const s = player(); delete s.cat; assert.deepEqual(dueOf(s, LAST), []); assert.deepEqual(giveDue(s, T, LAST), []);
  const n = { cat: { look: {} } }; assert.deepEqual(giveDue(n, T, LAST), GIFTS); assert.ok(hasItem(n, GIFTS[0]));
});
