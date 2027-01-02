// Ce que dit le chat, et quand : plus jamais une tâche, rien pendant qu'il dort, et pas deux fois de suite la même phrase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AGED, doingOf, nextPhrase, PHRASES, sayings, SLEEPY, topicsOf } from '../src/cat/speech.js';
import { createAir, SAY_MS } from '../src/cat/bubble.js';
import { readMemory, remember, SAID } from '../src/cat/memory.js';
import { AGES } from '../src/cat/stages.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const T = '2026-12-21', ST = { speech: 3, energy: 2, care: 1, weight: 0 };
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const make = (more) => ({ h: [{ id: 'a', n: 'Lire' }], d: {}, off: {}, m: {}, t: [{ id: 't1', t: 'Néerlandais', x: false }, { id: 't2', t: 'Courses', x: false }], ev: {}, x: [], ...more });
// n ouvertures de suite, en gardant ce qu'il a dit d'une fois à l'autre, comme sur l'appareil (par du texte)
function openings(n, { S = make(), st = ST, hour = 13, age = 'jeune', doing = 'window', rand = seeded(7), why = 'open' } = {}) {
  let mem = readMemory(null); const out = [];
  for (let i = 0; i < n; i++) { const p = nextPhrase(S, T, st, hour, { age, doing, why, recent: mem.dit, rand }); out.push(p); mem = readMemory(JSON.stringify(remember(mem, p.text))); }
  return out;
}

test('trente ouvertures de suite : jamais une tâche, jamais deux fois de suite la même phrase', () => {
  for (const speech of [0, 1, 2, 3]) for (const age of AGES) for (const [hour, doing] of [[7, 'stretch'], [8, 'coffee'], [10, 'walk'], [13, 'window'], [14, 'write'], [15, 'item'], [15, 'scratch'], [15, 'eat'], [19, 'sofa'], [19, 'rest']]) {
    const said = openings(30, { st: { ...ST, speech }, age, hour, doing, rand: seeded(hour + speech * 31) });
    said.forEach((p, i) => { assert.ok(p.text); assert.ok(!/Néerlandais|Courses/.test(JSON.stringify(p)), 'une tâche'); if (i) assert.notEqual(p.text, said[i - 1].text, `${age} ${speech} ${doing}`); });
    assert.ok(new Set(said.map((p) => p.text)).size >= (speech ? 4 : 3), `${age} ${speech} ${doing}, assez de phrases différentes`);
  }
});
test('à l’ouverture, sa phrase va le plus souvent avec ce qu’il fait, et jamais avec autre chose', () => {
  const acts = Object.keys(PHRASES[3]).filter((k) => doingOf({ do: k }) || ['eat', 'scratch', 'rest'].includes(k));
  for (const speech of [1, 2, 3]) for (const doing of ['stretch', 'coffee', 'walk', 'window', 'write', 'item', 'eat', 'scratch', 'sofa', 'rest', 'visit']) {
    const said = openings(60, { st: { ...ST, speech }, doing, hour: 11 }), mine = said.filter((p) => p.id === doing);
    assert.ok(PHRASES[speech][doing].length >= 2, `${speech} ${doing}`); assert.ok(mine.length >= 24, `${speech} ${doing} : ${mine.length} sur 60`);
    for (const p of said) assert.ok(p.id === doing || !acts.includes(p.id), `${doing}, et il parle de ${p.id}`);
  }
});
test('ses habitudes et un examen viennent parfois, pas à chaque fois', () => {
  const S = make({ d: { [T]: [] }, h: [{ id: 'a' }, { id: 'b' }], x: [{ n: 'Droit civil', d: '2026-12-24' }] }); S.d[T] = ['a'];
  const said = openings(80, { S }), some = said.filter((p) => p.id === 'some').length, exam = said.filter((p) => p.id === 'exam').length;
  for (const n of [some, exam]) assert.ok(n >= 1 && n <= 20, `${some} et ${exam} sur 80`);
});
test('une habitude cochée : il en parle', () => { const S = make(); S.d[T] = ['a']; const p = nextPhrase(S, T, ST, 13, { age: 'jeune', doing: 'window', why: 'cheer', recent: [], rand: seeded(1) }); assert.equal(p.id, 'done'); });
test('une journée difficile passe avant tout : il reste doux, et il varie', () => {
  for (const speech of [0, 1, 2, 3]) { const said = openings(30, { S: make({ m: { [T]: 1 }, d: { [T]: ['a'] } }), st: { ...ST, speech }, age: 'boss' }); said.forEach((p, i) => { assert.equal(p.id, 'hard'); if (i) assert.notEqual(p.text, said[i - 1].text); }); }
  const pets = openings(40, { S: make({ m: { [T]: 2 } }), age: 'boss', why: 'pet' }); assert.ok(pets.every((p) => p.id === 'hard' || p.id === 'any'), 'pas de plaisanterie de patron ce jour-là');
});
test('ses tâches ne sont plus un sujet', () => { for (let h = 0; h < 24; h++) assert.ok(!topicsOf(make(), T, ST, h).ids.includes('todo')); assert.ok(!sayings(make(), T, ST, 13, {}).some((p) => /Néerlandais/.test(JSON.stringify(p)))); });
test('l’événement du jour est lu sous son vrai nom, tant qu’il n’est pas passé', () => {
  const S = make({ ev: { [T]: [{ t: 'Dentiste', s: '15:00', e: '15:30' }, { t: 'Cours', s: '09:00', e: '11:00' }] } }), at = (h) => topicsOf(S, T, ST, h).vars.event;
  assert.equal(at(8).x, 'Cours'); assert.equal(at(13).x, 'Dentiste'); assert.equal(at(18), undefined); assert.equal(topicsOf(make({ ev: { [T]: [{ t: 'Fête' }] } }), T, ST, 20).vars.event.x, 'Fête');
});
test('quand il dort, il ne parle pas : une caresse lui tire au plus un « Mrrr… »', () => {
  for (const c of [{ do: 'sleep', pose: 'sleep' }, { do: 'sofa', pose: 'sleep' }, { do: 'item', pose: 'sleep' }, { do: 'sleep', pose: 'sit' }]) {
    assert.equal(doingOf(c), 'sleep'); for (const speech of [0, 1, 2, 3]) { for (const why of ['open', 'cheer']) assert.equal(nextPhrase(make(), T, { ...ST, speech }, 23, { doing: 'sleep', why, recent: [], rand: seeded(3) }), null); assert.equal(nextPhrase(make(), T, { ...ST, speech }, 23, { doing: 'sleep', why: 'pet', recent: [], rand: seeded(3) }).text, SLEEPY); }
  }
  assert.ok(/^M+r+…$/.test(SLEEPY));
});
test('ce qu’il fait, lu sur le chat de la pièce', () => {
  const on = (o) => doingOf({ pose: 'sit', ...o });
  assert.deepEqual([on({ do: 'coffee' }), on({ do: 'sofa', on: 'sofa:club' }), on({ do: 'sofa', on: 'bed:bois' }), on({ do: 'sofa' }), on({ do: 'item', act: 'eat' }), on({ do: 'item', act: 'scratch' }), on({ do: 'item' }), on({ do: 'write' }), on({ do: 'alert' }), on({ do: 'wake' })], ['coffee', 'sofa', 'rest', 'rest', 'eat', 'scratch', 'item', 'write', null, null]);
});
test('la mémoire de ses phrases : courte, sans aucun nom, et une mémoire abîmée ne gêne pas', () => {
  let m = readMemory(null); for (let i = 0; i < SAID + 20; i++) m = remember(m, 'p' + i); assert.equal(m.dit.length, SAID); assert.equal(m.dit.at(-1), 'p' + (SAID + 19)); assert.deepEqual(remember(m, 'p50').dit.filter((x) => x === 'p50'), ['p50']);
  for (const bad of ['', '{', '[]', '3', '{"dit":4}', '{"dit":[1,null,"a"]}']) assert.ok(readMemory(bad).dit.every((x) => typeof x === 'string'), bad);
  const S = make({ x: [{ n: 'Droit civil', d: '2026-12-24' }] }); let mem = readMemory(null); for (let i = 0; i < 60; i++) mem = remember(mem, nextPhrase(S, T, ST, 13, { age: 'boss', doing: 'window', why: 'open', recent: mem.dit, rand: seeded(i) }).text); assert.ok(!/Droit civil|Néerlandais/.test(JSON.stringify(mem)));
});
test('sa bulle dure huit secondes à l’écran, sans compter quand on ne la voit pas', () => {
  const a = createAir(); let now = 1000, n = 0; const run = (id, on, ms, step = 30) => { let r; for (let t = 0; t < ms; t += step) { now += step; r = a.tick(id, on, now); if (r.over) n++; } return r; };
  assert.ok(run(1, true, 5000).on); assert.ok(!run(1, false, 60000).on); assert.equal(n, 0); assert.ok(run(1, true, 2500).on); assert.ok(!run(1, true, 1000).on); assert.equal(n, 1, 'on ne le dit qu’une fois');
  assert.ok(run(2, true, 100).on, 'une nouvelle phrase repart de zéro'); now += 1e6; assert.ok(a.tick(2, true, now).on, 'un long sommeil de la page ne la mange pas'); assert.ok(SAY_MS >= 7000 && SAY_MS <= 9000);
});
test('toutes ses phrases sont traduites, courtes, et sans reproche', () => {
  const all = Object.values(PHRASES).flatMap((p) => Object.values(p).flat()); assert.ok(!all.some((x) => x.startsWith('Sur ta liste')));
  for (const x of all) { for (const d of [en, ru]) { assert.ok(d[x], x); assert.ok(d[x].length <= 105, d[x]); } assert.ok(x.length <= 96, x); assert.ok(!/ta faute|à cause de toi|oublié|négligé|paresse|tu devrais|il faut|tu dois|en retard|déçu/i.test(x), x); }
});
