// L'onglet « Collections » : Boss et ses six parties, puis les autres collections, chacune en une seule liste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, homeOf, itemOf, wearOf } from '../src/cat/home.js';
import { COLL_TAB, COLLECTIONS, groupOf, GROUPS, shelfOf, wearing } from '../src/cat/collections.js';
import { outfitOf, pay, touch, wornOf } from '../src/cat/outfit.js';

const T = '2026-12-25', all = AISLES[1].cats.flatMap((c) => Object.keys(c.items).filter((k) => k !== 'none').map((k) => itemOf(c.id + ':' + k)));
const purse = (s) => s.coins.past - s.coins.spent, copy = (o) => JSON.parse(JSON.stringify(o)), WHOLE = GROUPS.filter((g) => g.id !== 'boss');

test('les collections sont rangées : chaque article une seule fois, dans son groupe et, chez Boss, sa partie', () => {
  assert.deepEqual(COLLECTIONS.map((g) => g.id), ['boss', 'skater']); assert.deepEqual(GROUPS.map((g) => g.id), COLLECTIONS.map((g) => g.id));
  for (const g of GROUPS) for (const p of g.parts) for (const it of p.items) assert.deepEqual([it.coll, it.part], [g.id, g.id === 'boss' ? p.id : undefined], it.id);
  const ids = GROUPS.flatMap((g) => g.parts.flatMap((p) => p.items.map((it) => it.id))); assert.equal(new Set(ids).size, ids.length); assert.deepEqual([...ids].sort(), all.filter((it) => it.coll || it.part).map((it) => it.id).sort());
});
test('Boss garde ses six parties, dans le même ordre, avec les mêmes articles', () => {
  const [boss] = GROUPS; assert.equal(boss.label, 'Boss'); assert.deepEqual(boss.parts.map((p) => [p.id, p.items.length]), [['conseil', 11], ['soir', 10], ['manoir', 9], ['riviera', 9], ['costumes', 4], ['miniboss', 2]]);
});
test('les autres tiennent en une seule liste, dans l’ordre des rayons ; ni « Masculin », ni « Féminin », ni « Mixte »', async () => {
  const order = AISLES[1].cats.map((c) => c.id); assert.ok(WHOLE.length);
  for (const g of WHOLE) { assert.equal(g.parts.length, 1, g.id); const [p] = g.parts, at = p.items.map((it) => order.indexOf(it.cat.id)); assert.deepEqual([p.id, p.label, p.desc, p.looks], [g.id, g.label, g.desc, g.looks]); assert.deepEqual(at, [...at].sort((a, b) => a - b), g.id); }
  for (const l of ['ru', 'en']) { const dict = Object.values(await import('../src/lang/' + l + '.js'))[0]; assert.deepEqual(['Masculin', 'Féminin', 'Mixte'].filter((k) => k in dict), [], l); }
});
test('un rayon de l’essayage : un titre avant les articles de chaque partie de Boss, jamais un titre seul ; ailleurs, aucun titre', () => {
  for (const g of GROUPS) { const S = shelfOf(g.id), heads = S.filter((x) => x.head), many = g.id === 'boss'; assert.deepEqual(heads.map((h) => h.c.id), many ? g.parts.filter((p) => p.items.length).map((p) => p.id) : []); S.forEach((x, i) => assert.ok(!x.head || (S[i + 1] && S[i + 1].part === x.c.id), g.id + ', ' + x.id)); assert.deepEqual(S.filter((x) => !x.head).map((x) => x.id), g.parts.flatMap((p) => p.items.map((it) => it.id))); assert.equal(new Set(S.map((x) => x.id)).size, S.length); assert.equal(!!S[0].head, many, g.id); }
});
// Chaque collection, article par article, avec son prix.
const LISTS = {
  skater: { 'hat:casque': 80, 'neck:audio': 80, 'top:xxl': 110, 'top:bowling': 120, 'top:mini': 90, 'top:capuche': 140, 'legs:baggy': 140, 'legs:travail': 120, 'legs:parachute': 150, 'legs:shortlong': 120, 'feet:skate': 140, 'feet:plateforme': 150, 'bag:sardines': 120, 'bag:planche': 180 },
};
test('quatorze articles par collection, à leur prix', () => {
  for (const [id, list] of Object.entries(LISTS)) { const g = groupOf(id); assert.equal(g.id, id); assert.deepEqual(Object.fromEntries(g.parts.flatMap((p) => p.items.map((it) => [it.id, it.price]))), list, id); assert.equal(Object.keys(list).length, 14); assert.equal(Object.values(list).reduce((a, b) => a + b), 1740, id); }
});
test('les deux tenues exposées sont complètes, pour un petit budget : 450 à 750 pièces, presque autant l’une que l’autre', () => {
  for (const id of Object.keys(LISTS)) { const { looks } = groupOf(id), sums = []; assert.equal(looks.length, 2, id); for (const ids of looks) { const cats = ids.map((x) => x.split(':')[0]), sum = ids.reduce((n, x) => n + itemOf(x).price, 0); assert.ok(ids.length > 4 && ids.length < 7 && ['top', 'feet'].every((c) => cats.includes(c)), id + ' : ' + ids); assert.ok(sum >= 450 && sum <= 750, id + ' : ' + sum); sums.push(sum); } assert.ok(Math.abs(sums[0] - sums[1]) <= 100, id + ' : ' + sums); }
});
test('tout chat porte tout : tout se marie, et rien de plus n’est retenu', () => {
  const s = { cat: { name: 'Mochi', look: {} }, coins: { past: 9999, spent: 0 }, lib: {} }, was = copy(s), base = ['hat:bonnet', 'neck:cravate'], worn = (ids) => ids.reduce(touch, outfitOf(homeOf(s))), plain = copy(s); pay(plain, T, worn(base), purse);
  for (const g of WHOLE) for (const p of g.parts) for (const it of p.items) { const d = worn([...base, it.id]); assert.ok(wornOf(d).includes(it.id), it.id); const n = copy(s); assert.ok(pay(n, T, d, purse) > 0, it.id); assert.deepEqual(n.cat, was.cat, it.id + ' : le chat, lui, ne change pas'); assert.deepEqual(Object.keys(n.lib).sort(), Object.keys(plain.lib).sort(), it.id + ' : rien de plus que pour un vêtement d’avant'); assert.ok(Object.keys(wearOf(homeOf(n))).length > 2, it.id); }
});
test('les prix, petits, et une phrase courte pour chaque article', () => {
  for (const g of WHOLE) for (const p of g.parts) for (const it of p.items) { assert.ok(it.price >= 60 && it.price <= 180, it.id + ' : ' + it.price); assert.ok(!it.rare && !it.ch && !it.stage, it.id); assert.ok(it.desc && it.desc.length <= 52 && /[.!?]$/.test(it.desc), it.id + ' : ' + it.desc); }
});
test('en vitrine, deux tenues faites de ses propres articles', () => {
  for (const g of WHOLE) { assert.ok(g.desc); for (const ids of g.looks) { const cats = ids.map((id) => id.split(':')[0]); assert.equal(new Set(cats).size, cats.length, g.id); for (const id of ids) assert.equal((itemOf(id) || {}).coll, g.id, id); assert.ok(Object.keys(wearing(ids)).length, g.id); } }
});
test('l’onglet, les groupes et leurs parties sont traduits', async () => {
  const words = [COLL_TAB.label, ...COLLECTIONS.flatMap((g) => [g.label, g.desc, ...(g.parts || []).flatMap((p) => [p.label, p.desc])])].filter(Boolean);
  for (const l of ['ru', 'en']) { const dict = Object.values(await import('../src/lang/' + l + '.js'))[0]; assert.deepEqual(words.filter((k) => dict[k] == null), [], l); }
});
