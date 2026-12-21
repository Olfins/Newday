// Le chat : catalogue, apparence enregistrée et dessin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, catOf, cleanName, eyesOf, GROUPS, lookOf, randomLook, saveCat } from '../src/cat/catalog.js';
import { catLayers, catSvg } from '../src/cat/draw.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const FIELDS = GROUPS.flatMap((g) => g.fields);
const sound = (svg, why) => {
  assert.ok(!/NaN|undefined|null|Infinity/.test(svg), why + ' : valeur manquante');
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, why + ' : identifiant en double');
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), why + ' : ' + id + ' absent');
};

test('sans chat enregistré, catOf rend null (il reste à créer)', () => {
  assert.equal(catOf({}), null);
  assert.equal(catOf({ cat: {} }), null);
});

test('une apparence vide ou inconnue redevient celle de base', () => {
  assert.deepEqual(lookOf(null), BASE_LOOK);
  assert.deepEqual(lookOf({ fur: 'licorne', ears: 'constructor', spots: 'x' }), BASE_LOOK);
  assert.deepEqual(lookOf({ spots: ['nez', 'truc', 'oeil'] }).spots, ['oeil', 'nez']);
});

test('modifier le chat garde sa date de création', () => {
  const s = {};
  saveCat(s, '  Mochi   le chat ', { ...BASE_LOOK, fur: 'noir' }, '2026-12-21');
  assert.deepEqual([s.cat.name, s.cat.look.fur, s.cat.since], ['Mochi le chat', 'noir', '2026-12-21']);
  saveCat(s, 'Miso', { ...s.cat.look, fur: 'gris' }, '2027-01-05');
  assert.deepEqual([s.cat.name, s.cat.look.fur, s.cat.since], ['Miso', 'gris', '2026-12-21']);
});

test('le nom est limité à 20 caractères', () => assert.equal(cleanName('a'.repeat(50)).length, 20));

test('yeux vairons : le deuxième œil suit le premier sauf s’il est choisi', () => {
  const [a, b] = eyesOf({ ...BASE_LOOK, eyeL: 'bleu' });
  assert.equal(a, b);
  const [c, d] = eyesOf({ ...BASE_LOOK, eyeL: 'bleu', eyeR: 'ambre' });
  assert.notEqual(c, d);
});

test('chaque option du catalogue se dessine, et change le dessin', () => {
  const norm = (x) => x.replace(/nd\d+/g, 'i');
  for (const f of FIELDS) {
    const seen = new Set();
    for (const k of Object.keys(f.items)) {
      // Des marques bien visibles, pour que chaque choix se voie.
      const look = lookOf({ ...BASE_LOOK, [f.key]: f.many ? [k] : k });
      const svg = catSvg(look);
      sound(svg, f.key + ':' + k);
      seen.add(norm(svg));
    }
    // « auto » peut donner la même couleur qu'un choix explicite.
    assert.ok(seen.size >= Object.keys(f.items).length - 1, f.key + ' : des options identiques');
  }
});

test('toutes les poses, humeurs, poids et vêtements se dessinent', () => {
  const states = [{}, { wave: true }, { cup: true, mood: 'closed' }, { pose: 'sit' }, { pose: 'walk' }, { pose: 'sleep' }, { weight: 3 }, { care: 0.1, mood: 'low' },
    { wear: { pull: '#3F5F7E', pull2: '#EADBC0', scarf: '#A8433A', scarf2: '#EADBC0', glasses: '#C9A66B', hat: 'bonnet' } }, { wear: { hat: 'paille' } }, { wear: { hat: 'beret' } }];
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) for (const st of states) sound(catSvg(randomLook(rnd), st), JSON.stringify(st));
});

test('le dessin reste léger : moins de 40 Ko à poil court', () => {
  assert.ok(catSvg(BASE_LOOK).length < 40000, String(catSvg(BASE_LOOK).length));
});

test('de face, le chat reste en calques pour être animé', () => {
  assert.deepEqual(catLayers(BASE_LOOK, { wave: true }).map((l) => l.id), ['tail', 'body', 'head', 'arm']);
});

test('tous les textes du catalogue existent en russe et en anglais', () => {
  const labels = GROUPS.flatMap((g) => [g.label, ...g.fields.flatMap((f) => [f.label, f.same, ...Object.values(f.items).map((x) => x.label)])]).filter(Boolean);
  for (const l of labels) { assert.ok(ru[l], 'ru : ' + l); assert.ok(en[l], 'en : ' + l); }
});

test('la marche : chaque instant du pas se dessine, change, et la boucle se referme', () => {
  const at = (step, extra) => catSvg(BASE_LOOK, { pose: 'walk', step, ...extra }).replace(/nd\d+/g, 'id');
  const all = Array.from({ length: 16 }, (_, i) => at(i / 16));
  assert.equal(new Set(all).size, 16);
  for (const s of [...all, at(0.3, { weight: 3, care: 0.1, wear: { pull: '#3F5F7E', scarf: '#A8433A', hat: 'bonnet' } })]) assert.ok(!/NaN|undefined|null|Infinity/.test(s));
  assert.equal(at(1), at(0));
});
