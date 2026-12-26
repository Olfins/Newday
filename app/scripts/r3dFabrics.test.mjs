// Les tissus du chat, rangés par familles (fabrics.js) : la carte graphique ne prépare que les programmes de ce qu'il porte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { GROUPS, wearing } from '../src/cat/collections.js';
import { AISLES, itemOf } from '../src/cat/home.js';
import { fabricGLSL, FAMILIES, splitFabrics } from '../src/cat/r3d/fabrics.js';
import { forgeCat } from '../src/cat/r3d/forge.js';

const LOOK = lookOf(BASE_LOOK), sewn = (wear) => forgeCat(LOOK, 0, wear).worn.geo, of = (...ids) => sewn(Object.assign({}, ...ids.map((id) => itemOf(id).wear)));
const flat = (k) => (k > 68 && k < 89 ? k - 20 : k), drawn = (f) => new Set([...fabricGLSL(f).matchAll(/\bk == (\d+)/g)].map((m) => +m[1])); // (les tissus posés à plat, sur une pièce : le même dessin)
const CLOTHES = AISLES[1].cats.flatMap((c) => Object.keys(c.items).filter((k) => k !== 'none').map((k) => c.id + ':' + k));

test('un programme ne sait dessiner que les tissus de sa famille, et tous', () => {
  FAMILIES.forEach((ids, f) => assert.deepEqual([...drawn(f)].sort((a, b) => a - b), [...ids].sort((a, b) => a - b), 'famille ' + f));
  assert.equal(FAMILIES[0].length, 0, 'la première : l’uni, le plus court'); assert.ok(fabricGLSL(0).length < 0.6 * fabricGLSL(1).length);
});
test('chaque vêtement est rangé par famille : aucun triangle perdu, chacun avec un programme qui sait le dessiner', () => {
  for (const id of CLOTHES) {
    const g = of(id), { idx, groups } = splitFabrics(g.idx, g.pat), tri = (I) => { const l = []; for (let i = 0; i < I.length; i += 3) l.push(I[i] + ',' + I[i + 1] + ',' + I[i + 2]); return l.sort().join(' '); };
    assert.equal(idx.constructor, g.idx.constructor, id); assert.equal(tri(idx), tri(g.idx), id + ' : les mêmes triangles'); let at = 0;
    for (const { start, count, f } of groups) { assert.equal(start, at, id); at += count; const can = new Set(FAMILIES[f]); for (let i = start; i < start + count; i++) { const k = flat(g.pat[idx[i] * 4 + 3]); assert.ok(k === 0 || k === 20 || k === 21 || can.has(k), `${id} : le tissu ${k} n’est pas dans la famille ${f}`); } }
    assert.equal(at, idx.length, id); assert.equal(new Set(groups.map((x) => x.f)).size, groups.length, id);
  }
});
test('la collection Skater ne ralentit personne : un seul programme par article et par tenue exposée, guère plus long que les autres', () => {
  const n = (g) => splitFabrics(g.idx, g.pat).groups, long = (f) => fabricGLSL(f).length, most = 1.06 * Math.max(...FAMILIES.map((ids, f) => (ids.some((k) => k > 88) ? 0 : long(f)))), skater = CLOTHES.filter((id) => itemOf(id).coll === 'skater'); assert.equal(skater.length, 14);
  for (const ids of [...skater.map((id) => [id]), ...GROUPS.find((g) => g.id === 'skater').looks]) { const G = n(sewn(wearing(ids))); assert.equal(G.length, 1, ids.join(', ')); assert.ok(long(G[0].f) < most, `${ids.join(', ')} : ${long(G[0].f)} signes, contre ${most.toFixed(0)}`); }
});
test('une tenue de tous les jours demande un seul programme ; une tenue de collection, deux au plus', () => {
  const n = (g) => splitFabrics(g.idx, g.pat).groups.length; assert.equal(n(of('top:rouge', 'legs:jean')), 1); assert.equal(n(of('hat:melon', 'bag:tote')), 1, 'tout uni');
  for (const c of GROUPS.flatMap((g) => (g.looks ? [g] : g.parts))) for (const ids of c.looks) assert.ok(n(sewn(wearing(ids))) <= 2, c.id + ' : ' + ids.join(', ')); for (const id of CLOTHES) assert.ok(n(of(id)) <= 2, id);
  for (const id of ['suit:miniboss', 'suit:minirobe']) assert.equal(n(of(id)), 1, id);
});
