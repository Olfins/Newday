// Il grandit : ses étapes, ses quatre âges, ses proportions, ce que chaque âge change (et ce qu'aucun ne change).
import test from 'node:test';
import assert from 'node:assert/strict';
import { AGES, ageOf, STAGES } from '../src/cat/stages.js';

// ---------- Étapes et âges ----------
test('sept étapes, la dernière est le Mini-boss, et quatre âges les regroupent', () => {
  assert.equal(STAGES.length, 7); assert.equal(STAGES[6], 'Mini-boss'); assert.ok(!STAGES.includes('Vieux sage'));
  assert.deepEqual(STAGES.map((_, st) => ageOf(st)), ['chaton', 'chaton', 'jeune', 'jeune', 'adulte', 'adulte', 'boss']); assert.deepEqual(AGES, ['chaton', 'jeune', 'adulte', 'boss']);
});
test('sans étape connue, c’est le chat de toujours', () => { for (const st of [undefined, null, -1, 9, 'x']) assert.equal(ageOf(st), 'jeune'); });

// ---------- Ses proportions ----------
import { BASE, growOf, riseOf } from '../src/cat/grow.js';
const ALL = STAGES.map((_, st) => growOf(st));
test('le « Bon compagnon » est le chat de toujours : rien ne change pour lui, ni sans étape connue', () => {
  assert.equal(growOf(3), BASE); for (const st of [undefined, null, 'x', 9]) assert.equal(growOf(st), BASE);
  for (const [k, v] of Object.entries(BASE)) if (Array.isArray(v) && k !== 'gaze') assert.ok(v.every((x) => x === 1 || x === 0), k); assert.equal(BASE.size, 1); assert.equal(BASE.tempo, 1); assert.deepEqual([BASE.stand, BASE.sit], ['stand', 'sit']);
  for (const y of [0, 40, 93, 165]) assert.ok(Math.abs(riseOf(BASE, y) - y) < 1.2, 'hauteur ' + y);
});
test('il grandit d’un cran à chaque étape : plus grand, la tête moins grosse, les jambes plus longues, les gestes plus lents', () => {
  const big = (G) => (92 * G.size * G.head[0]) / riseOf(G, 93), tall = (G) => riseOf(G, 165); // sa tête, pour la hauteur de son corps ; sa hauteur, oreilles comprises
  for (let st = 1; st < 7; st++) {
    const [a, b] = [ALL[st - 1], ALL[st]]; assert.ok(b.size >= a.size, st + ' : sa taille'); assert.ok(b.tempo < a.tempo, st + ' : son rythme'); if (st < 6) assert.ok(big(b) < big(a) - 0.05, `${st} : sa tête (${big(a).toFixed(2)} puis ${big(b).toFixed(2)})`); if (st < 6) assert.ok(b.leg[0] * b.size > a.leg[0] * a.size + 0.03, st + ' : ses jambes');
    assert.notEqual(a.stand, b.stand, st + ' : sa posture debout'); assert.notEqual(a.sit, b.sit, st + ' : sa posture assise');
  }
  assert.ok(tall(ALL[0]) < 0.85 * tall(BASE), 'le chaton est petit'); assert.ok(tall(ALL[5]) > 1.02 * tall(BASE) && riseOf(ALL[5], 93) > 1.09 * riseOf(BASE, 93), 'le grand chat est élancé'); assert.ok(big(ALL[0]) > 1.4 && big(ALL[6]) < 0.92, 'une grosse tête, puis une petite'); assert.ok(ALL[6].chest[0] > 1.2 && ALL[6].chest[0] > 1.25 * ALL[6].hips[0], 'le boss a les épaules larges');
});
test('grandir ne touche pas à ce que le joueur a choisi : ni paupières, ni forme des yeux, ni sourire', () => {
  const known = new Set(Object.keys(BASE)); for (const w of ['lid', 'lids', 'droop', 'skew', 'smirk', 'cool', 'squint', 'mouth']) assert.ok(!known.has(w), w);
  for (const G of ALL) { assert.deepEqual(Object.keys(G).sort(), [...known].sort()); assert.equal(typeof G.eye, 'number'); assert.ok(G.eye >= 0.9 && G.eye <= 1.25); } // (une seule mesure : ses yeux gardent leur forme)
});
