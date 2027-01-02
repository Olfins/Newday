// L'état du chat : progressif, réversible, bienveillant ; et ce qu'il dit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plusDays as addDays } from '../src/recap.js';
import { CARE, careLevel, catState, drawState, ENERGY, SPEECH, statusLines, TIPS, WEIGHT } from '../src/cat/state.js';
import { phraseOf, PHRASES, topicsOf } from '../src/cat/speech.js';
import { catSvg } from '../src/cat/draw.js';
import { BASE_LOOK } from '../src/cat/catalog.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const T = '2026-12-21';
// done : { id: [jours en arrière] }
const make = (h, done = {}, since = '2026-10-01') => {
  const S = { h, d: {}, off: {}, m: {}, t: [], ev: {}, x: [], cat: { since } };
  for (const [id, days] of Object.entries(done)) days.forEach((i) => (S.d[addDays(T, -i)] ||= []).push(id));
  return S;
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SPORT = [{ id: 'g', n: 'Salle', c: 'sport', w: 3 }];
const ALL = [{ id: 'g', c: 'sport' }, { id: 's', c: 'soin' }, { id: 'r', c: 'repas' }, { id: 't1', c: 'tete' }, { id: 't2', c: 'tete' }, { id: 't3', c: 'tete' }];

test('sport : un stade de poids par semaine sans, trois au plus', () => {
  assert.equal(catState(make(SPORT, { g: range(1, 60) }), T).weight, 0);
  assert.equal(catState(make(SPORT, { g: range(8, 60) }), T).weight, 1);
  assert.equal(catState(make(SPORT, { g: range(15, 60) }), T).weight, 2);
  assert.equal(catState(make(SPORT, { g: range(22, 60) }), T).weight, 3);
  assert.equal(catState(make(SPORT, {}), T).weight, 3);
});

test('sport : il s’affine d’un stade par semaine de reprise', () => {
  assert.equal(catState(make(SPORT, { g: [1, 3, 5] }), T).weight, 2);
  assert.equal(catState(make(SPORT, { g: [1, 3, 5, 8, 10, 12] }), T).weight, 1);
  assert.equal(catState(make(SPORT, { g: [1, 3, 5, 8, 10, 12, 15, 17, 19] }), T).weight, 0);
});

test('cocher une habitude ne dégrade jamais le chat', () => {
  for (let seed = 1; seed < 150; seed++) {
    let q = seed * 7919; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const done = Object.fromEntries(ALL.map((h) => { const p = rnd(); return [h.id, range(0, 25).filter(() => rnd() < p)]; }));
    const S = make(ALL, done), a = catState(S, T), id = ALL[seed % ALL.length].id;
    const day = addDays(T, -(seed % 7));
    if (!(S.d[day] || []).includes(id)) (S.d[day] ||= []).push(id);
    const b = catState(S, T);
    assert.ok(b.weight <= a.weight && b.care >= a.care && b.energy >= a.energy && b.speech >= a.speech, 'graine ' + seed);
  }
});

test('la première semaine, rien ne se dégrade ; un bon passé compte tout de suite', () => {
  const st = catState(make(ALL, { t1: range(0, 10) }, addDays(T, -3)), T);
  assert.deepEqual([st.weight, st.care, st.energy, st.speech, st.settling], [0, 1, 2, 1, true]);
});

test('le poids ne bondit pas après la première semaine, même sans aucun sport avant', () => {
  assert.equal(catState(make(SPORT, {}, addDays(T, -7)), T).weight, 1);
  assert.equal(catState(make(SPORT, {}, addDays(T, -14)), T).weight, 2);
});

test('soin : brillant, terne, à brosser, de façon continue', () => {
  const H = [{ id: 's', c: 'soin' }], at = (n) => catState(make(H, { s: range(1, n) }), T);
  assert.deepEqual([7, 5, 4, 3, 2, 0].map((n) => careLevel(at(n))), [0, 0, 1, 1, 2, 2]);
  const v = range(0, 7).map((n) => at(n).care);
  assert.deepEqual(v, [...v].sort((a, b) => a - b));
});

test('alimentation : trois niveaux d’énergie', () => {
  const H = [{ id: 'r', c: 'repas' }], at = (n) => catState(make(H, { r: range(1, n) }), T).energy;
  assert.deepEqual([at(7), at(3), at(1)], [2, 1, 0]);
});

test('parole : un niveau par habitude intellectuelle tenue', () => {
  const g = range(1, 7);
  assert.equal(catState(make(ALL), T).speech, 0);
  assert.equal(catState(make(ALL, { t1: g }), T).speech, 1);
  assert.equal(catState(make(ALL, { t1: g, t2: g }), T).speech, 2);
  assert.equal(catState(make(ALL, { t1: g, t2: g, t3: g }), T).speech, 3);
});

test('sans habitude dans une catégorie, le chat reste en forme', () => {
  const st = catState(make([{ id: 'a', c: 'autre' }]), T);
  assert.deepEqual([st.weight, st.care, st.energy], [0, 1, 2]);
  assert.equal(statusLines(st).filter((l) => l.tip === TIPS[0]).length, 4);
});

test('jours off et vacances ne comptent pas contre lui', () => {
  const S = make(ALL, Object.fromEntries(ALL.map((h) => [h.id, range(15, 60)])));
  range(0, 14).forEach((i) => (S.off[addDays(T, -i)] = 1));
  assert.deepEqual([catState(S, T).weight, catState(S, T).care], [0, 1]);
  const V = make(ALL.map((h) => ({ ...h, p: [[addDays(T, -40), null]] })));
  assert.deepEqual([catState(V, T).weight, catState(V, T).care, catState(V, T).energy], [0, 1, 2]);
});

test('une habitude toute neuve ne pèse pas contre lui', () => {
  const id = 'h' + new Date(addDays(T, -2) + 'T10:00:00').getTime();
  const st = catState(make([{ id, c: 'soin' }]), T);
  assert.equal(st.care, 1);
});

test('il parle selon son niveau et le moment, et cite la bonne donnée', () => {
  const S = make(ALL, { g: [0] });
  S.t = [{ t: 'Courses', x: false }]; S.x = [{ n: 'Droit civil', d: addDays(T, 3) }]; S.m[T] = 1;
  const st = { speech: 3, energy: 0, care: 0.2, weight: 3, has: {} };
  assert.deepEqual(topicsOf(S, T, st, 23).ids, ['hard', 'some', 'exam', 'hungry', 'rough', 'round', 'night', 'any']);
  assert.equal(phraseOf(S, T, st, 23, PHRASES[3].hard.length + 1).vars.x, 'Droit civil');
  for (const speech of [0, 1, 2, 3]) for (let h = 0; h < 24; h++) for (let n = 0; n < 20; n++) assert.ok(phraseOf(S, T, { ...st, speech }, h, n).text);
  assert.ok(Object.values(PHRASES[0]).flat().includes(phraseOf(S, T, { ...st, speech: 0 }, 12, 1).text));
});

test('chaque état se dessine', () => {
  const st = catState(make(ALL), T);
  assert.ok(!/NaN|undefined/.test(catSvg(BASE_LOOK, drawState(st))));
});

test('tout est traduit, et aucun mot de reproche', () => {
  const all = [...WEIGHT, ...CARE, ...SPEECH, ...ENERGY, ...TIPS, ...Object.values(PHRASES).flatMap((p) => Object.values(p).flat())];
  for (const x of all) {
    assert.ok(ru[x], 'ru : ' + x); assert.ok(en[x], 'en : ' + x);
    assert.equal(/\{x\}/.test(ru[x]), /\{x\}/.test(x), x); assert.equal(/\{n\}/.test(en[x]), /\{n\}/.test(x), x);
    assert.ok(!/ta faute|à cause de toi|oublié|négligé|paresse|tu devrais|il faut/i.test(x), x);
  }
});
