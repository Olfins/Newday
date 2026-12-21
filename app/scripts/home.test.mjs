// Le logement du chat : reprise des achats du bonsaï, emplacements, dessin de la pièce.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, homeOf, install, itemOf, moveHome, REFUND, SPOTS, SWAP, tryHome, wearOf } from '../src/cat/home.js';
import { CAT_AT, FEET, itemSvg, roomSvg } from '../src/cat/roomArt.js';
import { CATS } from '../src/bonsai/items.js';
import { STAGES } from '../src/cat/stages.js';
import { readFileSync } from 'node:fs';

const old = () => ({ coins: { past: 2000, spent: 1070, thru: '2026-12-20' }, lib: { own: { 'pot:celadon': 'a', 'stand:marbre': 'b', 'wall:raye': 'c', 'obj:globe': 'd', 'land:mer': 'e', 'leaf:or': 'f' }, set: { pot: 'celadon', stand: 'marbre', wall: 'raye', obj: 'globe', land: 'mer', leaf: 'or' } } });

test('reprise : remboursé au prix payé, une seule fois ; murs, objets et paysages gardés', () => {
  const s = moveHome(old());
  assert.equal(s.coins.spent, 1070 - 220 - 450);
  assert.equal(s.lib.back.n, 670);
  assert.deepEqual(Object.keys(s.lib.own).sort(), ['hat:couronne', 'land:mer', 'obj:globe', 'wall:raye']);
  const h = homeOf(s);
  assert.deepEqual([h.wall, h.land, h.put.table], ['raye', 'mer', 'obj:globe']);
  const again = JSON.stringify(s);
  assert.equal(JSON.stringify(moveHome(s)), again);
});

test('chaque ancien article est repris : prix exact, ou échange contre un vêtement du même défi', () => {
  for (const c of CATS) {
    if (['wall', 'land', 'obj'].includes(c.id)) continue;
    for (const [k, it] of Object.entries(c.items)) {
      const id = c.id + ':' + k;
      if (it.price) assert.equal(REFUND[id], it.price, id);
      if (it.ch) assert.equal(itemOf(SWAP[id]).ch, it.ch, id);
    }
  }
});

test('aucun meuble ni emplacement ne se chevauche, et le chat a sa place', () => {
  const all = Object.entries(FEET);
  for (const [k, p] of Object.entries(SPOTS)) if (p.cat === 'floor') all.push([k, [p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2]]);
  const c = CAT_AT.day; all.push(['chat', [c.x - 0.9, c.x + 0.9, c.z - 0.4, c.z + 0.4]]);
  all.forEach(([a, p], i) => all.slice(i + 1).forEach(([b, q]) => assert.ok(!(p[0] < q[1] && q[0] < p[1] && p[2] < q[3] && q[2] < p[3]), a + ' / ' + b)));
});

test('un objet n’occupe qu’une place, et rien ne s’installe sans être possédé', () => {
  const s = { lib: { own: { 'obj:globe': 'd' } } };
  assert.equal(install(s, 'obj:radio', 'table'), false);
  assert.ok(install(s, 'obj:globe', 'table') && install(s, 'obj:globe', 'commode'));
  assert.deepEqual(homeOf(s).put, { commode: 'obj:globe' });
  assert.equal(install(s, 'obj:globe', 'gauche'), false);
  assert.deepEqual(wearOf(tryHome(homeOf(s), 'hat:paille')), { hat: 'paille' });
});

test('la pièce et chaque article se dessinent', () => {
  const sound = (x, why) => assert.ok(!/NaN|undefined|null|Infinity/.test(x), why);
  for (const ph of ['day', 'dusk', 'night']) sound(roomSvg(homeOf({}), ph), ph);
  for (const c of AISLES[0].cats) if (c.id !== 'land') for (const k of Object.keys(c.items)) sound(itemSvg(c.id + ':' + k), c.id + k);
});

test('tout est traduit en russe et en anglais', async () => {
  const keys = new Set([...STAGES, ...Object.values(SPOTS).map((p) => p.label)]);
  for (const a of AISLES) { keys.add(a.label); for (const c of a.cats) { keys.add(c.label); for (const it of Object.values(c.items)) { keys.add(it.label); if (it.desc) keys.add(it.desc); } } }
  for (const f of ['cat/Room', 'cat/HomeCard', 'cat/Shop', 'cat/Guide', 'cat/Life', 'screens/Bonsai', 'screens/Today', 'components/discipline', 'components/WeekRecap', 'components/YearRecap', 'components/Intro']) {
    const src = readFileSync(new URL('../src/' + f + '.js', import.meta.url), 'utf8');
    for (const m of src.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    for (const m of src.matchAll(/\btn\([^']*'[^']*', '([^']*)'/g)) keys.add(m[1]);
    // Les textes rangés dans des tableaux : diapositives, besoins, profils de l'année.
    for (const m of src.matchAll(/(?:title|body|tip): '((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    for (const m of src.matchAll(/\[(?:'\w+', )?'([^']+)', '([^']+)'(?:, '([^']+)')?\]/g)) if (/[a-zé]{3}/i.test(m[1]) && !/^#/.test(m[1])) m.slice(f === 'cat/Guide' ? 1 : 1).forEach((x) => x && !/^\w+$/.test(x) && keys.add(x));
  }
  for (const l of ['ru', 'en']) {
    const dict = Object.values(await import('../src/lang/' + l + '.js'))[0];
    assert.deepEqual([...keys].filter((k) => dict[k] == null), [], l);
  }
});

test('la récompense de chaque défi existe et porte le nom du défi', () => {
  const src = readFileSync(new URL('../src/challenges.js', import.meta.url), 'utf8');
  const all = [...src.matchAll(/id: '(\w+)'.*reward: '([^']+)'/g)];
  assert.equal(all.length, 16);
  for (const [, id, reward] of all) assert.equal(itemOf(reward).ch, id);
});
