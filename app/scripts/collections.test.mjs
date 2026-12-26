// L'onglet « Collections » : Boss et ses six parties, puis les collections rangées en « Masculin », « Féminin », « Mixte ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, homeOf, itemOf, wearOf } from '../src/cat/home.js';
import { COLL_TAB, COLLECTIONS, groupOf, GROUPS, shelfOf, wearing } from '../src/cat/collections.js';
import { outfitOf, pay, touch, wornOf } from '../src/cat/outfit.js';

const T = '2026-12-25', all = AISLES[1].cats.flatMap((c) => Object.keys(c.items).filter((k) => k !== 'none').map((k) => itemOf(c.id + ':' + k)));
const purse = (s) => s.coins.past - s.coins.spent, copy = (o) => JSON.parse(JSON.stringify(o)), SIDED = GROUPS.filter((g) => g.id !== 'boss');

test('les collections sont rangées : chaque article une seule fois, dans son groupe et sa partie', () => {
  assert.deepEqual(COLLECTIONS.map((g) => g.id), ['boss', 'skater']); assert.deepEqual(GROUPS.map((g) => g.id), COLLECTIONS.map((g) => g.id));
  for (const g of GROUPS) for (const p of g.parts) for (const it of p.items) assert.deepEqual([it.coll, it.part], [g.id, p.id], it.id);
  const ids = GROUPS.flatMap((g) => g.parts.flatMap((p) => p.items.map((it) => it.id))); assert.equal(new Set(ids).size, ids.length); assert.deepEqual([...ids].sort(), all.filter((it) => it.coll || it.part).map((it) => it.id).sort());
});
test('Boss garde ses six parties, dans le même ordre, avec les mêmes articles', () => {
  const [boss] = GROUPS; assert.equal(boss.label, 'Boss'); assert.deepEqual(boss.parts.map((p) => [p.id, p.items.length]), [['conseil', 11], ['soir', 10], ['manoir', 9], ['riviera', 9], ['costumes', 4], ['miniboss', 2]]);
});
test('les autres se rangent en « Masculin », « Féminin », « Mixte »', () => {
  assert.ok(SIDED.length); for (const g of SIDED) assert.deepEqual(g.parts.map((p) => [p.id, p.label]), [['m', 'Masculin'], ['f', 'Féminin'], ['x', 'Mixte']], g.id);
});
test('un rayon de l’essayage : un titre avant les articles de chaque partie, jamais un titre seul', () => {
  for (const g of GROUPS) { const S = shelfOf(g.id), heads = S.filter((x) => x.head); assert.deepEqual(heads.map((h) => h.c.id), g.parts.filter((p) => p.items.length).map((p) => p.id)); S.forEach((x, i) => assert.ok(!x.head || (S[i + 1] && S[i + 1].part === x.c.id), g.id + ', ' + x.id)); assert.deepEqual(S.filter((x) => !x.head).map((x) => x.id), g.parts.flatMap((p) => p.items.map((it) => it.id))); assert.equal(new Set(S.map((x) => x.id)).size, S.length); assert.ok(S[0].head); }
});
// Chaque collection, article par article : [son côté, son prix].
const LISTS = {
  skater: { 'top:xxl': ['m', 110], 'top:bowling': ['m', 120], 'legs:baggy': ['m', 140], 'legs:travail': ['m', 120], 'feet:skate': ['m', 140], 'top:mini': ['f', 90], 'legs:parachute': ['f', 150], 'legs:shortlong': ['f', 120], 'feet:plateforme': ['f', 150], 'bag:sardines': ['f', 120], 'top:capuche': ['x', 140], 'bag:planche': ['x', 180], 'neck:audio': ['x', 80], 'hat:casque': ['x', 80] },
};
test('quatorze articles par collection, à leur prix ; le masculin et le féminin coûtent autant', () => {
  for (const [id, list] of Object.entries(LISTS)) { const g = groupOf(id); assert.equal(g.id, id); assert.deepEqual(Object.fromEntries(g.parts.flatMap((p) => p.items.map((it) => [it.id, [it.part, it.price]]))), list, id); assert.equal(Object.keys(list).length, 14); assert.deepEqual(g.parts.map((p) => p.items.reduce((n, it) => n + it.price, 0)), [630, 630, 480], id); }
});
test('les deux tenues exposées sont complètes, pour un petit budget : 450 à 750 pièces', () => {
  for (const id of Object.keys(LISTS)) { const { looks } = groupOf(id); assert.equal(looks.length, 2, id); for (const ids of looks) { const cats = ids.map((x) => x.split(':')[0]), sum = ids.reduce((n, x) => n + itemOf(x).price, 0); assert.ok(ids.length > 4 && ids.length < 7 && ['top', 'feet'].every((c) => cats.includes(c)), id + ' : ' + ids); assert.ok(sum >= 450 && sum <= 750, id + ' : ' + sum); } }
});
test('masculin, féminin : une présentation, jamais une règle ; tout se marie, et rien de cela n’est retenu', () => {
  const s = { cat: { name: 'Mochi', look: {} }, coins: { past: 9999, spent: 0 }, lib: {} }, was = copy(s), base = ['hat:bonnet', 'neck:cravate'], worn = (ids) => ids.reduce(touch, outfitOf(homeOf(s))), plain = copy(s); pay(plain, T, worn(base), purse);
  for (const g of SIDED) for (const p of g.parts) for (const it of p.items) { const d = worn([...base, it.id]); assert.ok(wornOf(d).includes(it.id), it.id); const n = copy(s); assert.ok(pay(n, T, d, purse) > 0, it.id); assert.deepEqual(n.cat, was.cat, it.id + ' : le chat, lui, ne change pas'); assert.deepEqual(Object.keys(n.lib).sort(), Object.keys(plain.lib).sort(), it.id + ' : rien de plus que pour un vêtement d’avant'); assert.ok(Object.keys(wearOf(homeOf(n))).length > 2, it.id); }
});
test('les prix, petits, et une phrase courte pour chaque article', () => {
  for (const g of SIDED) for (const p of g.parts) for (const it of p.items) { assert.ok(it.price >= 60 && it.price <= 180, it.id + ' : ' + it.price); assert.ok(!it.rare && !it.ch && !it.stage, it.id); assert.ok(it.desc && it.desc.length <= 52 && /[.!?]$/.test(it.desc), it.id + ' : ' + it.desc); }
});
test('en vitrine, une tenue de chaque côté, faite de ses propres articles', () => {
  for (const g of SIDED) { assert.ok(g.desc); for (const [i, ids] of g.looks.entries()) { const cats = ids.map((id) => id.split(':')[0]); assert.equal(new Set(cats).size, cats.length, g.id); for (const id of ids) { const it = itemOf(id); assert.equal((it || {}).coll, g.id, id); assert.ok([i ? 'f' : 'm', 'x'].includes(it.part), id); } assert.ok(Object.keys(wearing(ids)).length, g.id); } }
});
test('l’onglet, les groupes et leurs parties sont traduits', async () => {
  const words = [COLL_TAB.label, ...COLLECTIONS.flatMap((g) => [g.label, g.desc, ...g.parts.flatMap((p) => [p.label, p.desc])])].filter(Boolean);
  for (const l of ['ru', 'en']) { const dict = Object.values(await import('../src/lang/' + l + '.js'))[0]; assert.deepEqual(words.filter((k) => dict[k] == null), [], l); }
});
