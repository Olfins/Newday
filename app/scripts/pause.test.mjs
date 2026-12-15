import test from 'node:test';
import assert from 'node:assert/strict';
import { isPaused, pausedNow, counts, liveHabits, togglePause, weekWant, dayPc, avgPc, shelfOf, perfectDay, moodSplit, weekDue } from '../src/pause.js';

const base = () => ({ h: [{ id: 'a', n: 'Lire' }, { id: 'b', n: 'Courir', w: 3 }], d: {}, off: {} });

test('une habitude sans pause n’est jamais en vacances (anciennes sauvegardes)', () => {
  assert.equal(isPaused({ id: 'a' }, '2026-12-10'), false);
});

test('la fin d’une pause est exclue : le jour de la reprise est un jour normal', () => {
  const h = { id: 'a', p: [['2026-12-10', '2026-12-14']] };
  assert.equal(isPaused(h, '2026-12-09'), false);
  assert.equal(isPaused(h, '2026-12-10'), true);
  assert.equal(isPaused(h, '2026-12-13'), true);
  assert.equal(isPaused(h, '2026-12-14'), false);
});

test('une pause en cours n’a pas de fin', () => {
  const h = { id: 'a', p: [['2026-12-10', null]] };
  assert.equal(isPaused(h, '2026-12-31'), true);
  assert.equal(pausedNow(h, '2026-12-31'), true);
  assert.equal(pausedNow({ id: 'a', p: [['2026-12-10', '2026-12-14']] }, '2026-12-20'), false);
});

test('le parasol met en pause, reprend, puis remet en pause', () => {
  const s = base();
  togglePause(s, 'a', '2026-12-10');
  assert.deepEqual(s.h[0].p, [['2026-12-10', null]]);
  togglePause(s, 'a', '2026-12-14');
  assert.deepEqual(s.h[0].p, [['2026-12-10', '2026-12-14']]);
  togglePause(s, 'a', '2026-12-20');
  assert.deepEqual(s.h[0].p, [['2026-12-10', '2026-12-14'], ['2026-12-20', null]]);
});

test('pause et reprise le même jour ne laissent aucune trace', () => {
  const s = base();
  togglePause(s, 'a', '2026-12-10');
  togglePause(s, 'a', '2026-12-10');
  assert.equal((s.h[0].p || []).length, 0);
  assert.equal(isPaused(s.h[0], '2026-12-10'), false);
});

test('une habitude en pause mais cochée ce jour-là compte quand même', () => {
  const S = base();
  S.h[0].p = [['2026-12-10', null]];
  S.d['2026-12-10'] = ['a'];
  assert.equal(counts(S, S.h[0], '2026-12-10'), true);
  assert.equal(counts(S, S.h[0], '2026-12-11'), false);
  assert.deepEqual(liveHabits(S, '2026-12-11').map((h) => h.id), ['b']);
});

test('toutes les habitudes en pause : aucune habitude ne compte', () => {
  const S = base();
  S.h.forEach((h) => (h.p = [['2026-12-01', null]]));
  assert.deepEqual(liveHabits(S, '2026-12-10'), []);
});

test('l’objectif d’une habitude suit les jours où elle n’est pas en pause', () => {
  const S = base();
  const week = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
  assert.equal(weekWant(S, S.h[1], week), 3);
  S.h[1].p = [['2026-12-07', '2026-12-11']]; // 4 jours sur 7 en pause
  assert.equal(weekWant(S, S.h[1], week), 1);
  S.h[1].p = [['2026-12-01', null]];
  assert.equal(weekWant(S, S.h[1], week), 0);
  assert.equal(weekWant(S, S.h[0], week), 7);
});

test('la part du jour ne compte que les habitudes actives, et vaut null quand tout est en vacances', () => {
  const S = base();
  S.d['2026-12-10'] = ['a'];
  assert.equal(dayPc(S, '2026-12-10'), 0.5);
  S.h[1].p = [['2026-12-01', null]];
  assert.equal(dayPc(S, '2026-12-10'), 1);
  S.h[0].p = [['2026-12-01', null]];
  assert.equal(dayPc(S, '2026-12-11'), null);
  assert.equal(dayPc({ h: [], d: {} }, '2026-12-11'), null);
});

test('la santé du bonsaï ignore les jours où tout est en vacances', () => {
  const S = base();
  S.d['2026-12-10'] = ['a', 'b'];
  S.h.forEach((h) => (h.p = [['2026-12-11', null]]));
  assert.equal(avgPc(S, ['2026-12-10', '2026-12-11', '2026-12-12']), 1);
  assert.equal(avgPc(S, ['2026-12-11', '2026-12-12']), null);
});

test('une étagère de la bibliothèque vise seulement les jours hors vacances', () => {
  const S = base();
  const ks = Array.from({ length: 14 }, (_, i) => '2026-12-' + String(i + 1).padStart(2, '0'));
  S.h[0].p = [['2026-12-01', '2026-12-11']]; // 10 jours de vacances sur 14
  ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'].forEach((k) => (S.d[k] = ['a']));
  assert.deepEqual(shelfOf(S, S.h[0], ks), { done: 4, want: 4, fill: 1, rest: false });
  S.h[1].p = [['2026-11-01', null]]; // en vacances toute la période
  assert.deepEqual(shelfOf(S, S.h[1], ks), { done: 0, want: 0, fill: 0, rest: true });
});

test('journée parfaite : toutes les habitudes actives faites', () => {
  const S = base();
  S.d['2026-12-10'] = ['a', 'b'];
  assert.equal(perfectDay(S, '2026-12-10'), true);
  S.d['2026-12-11'] = ['a'];
  assert.equal(perfectDay(S, '2026-12-11'), false);
  S.h[1].p = [['2026-12-01', null]]; // en vacances depuis avant : ne compte pas
  assert.equal(perfectDay(S, '2026-12-11'), true);
});

test('pas de journée parfaite en mettant en vacances le jour même ce qui n’est pas fait', () => {
  const S = base();
  S.d['2026-12-10'] = ['a'];
  S.h[1].p = [['2026-12-10', '2026-12-11']]; // mise en vacances le soir, reprise le lendemain
  assert.equal(perfectDay(S, '2026-12-10'), false);
  S.h.forEach((h) => (h.p = [['2026-12-12', null]]));
  assert.equal(perfectDay(S, '2026-12-13'), false); // rien à faire : pas de bonus
});

test('liens humeur : les jours de vacances d’une habitude ne comptent ni comme faits ni comme ratés', () => {
  const S = base();
  S.m = { '2026-12-01': 4, '2026-12-02': 2, '2026-12-03': 5, '2026-12-04': 5 };
  S.d['2026-12-01'] = ['a'];
  S.h[0].p = [['2026-12-03', null]];
  assert.deepEqual(moodSplit(S, S.h[0], Object.keys(S.m)), [[4], [2]]);
});

test('rappel d’une habitude 3×/sem. : plus dû une fois l’objectif réduit par les vacances atteint', () => {
  const S = base();
  const week = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
  assert.equal(weekDue(S, S.h[1], week), true);
  S.h[1].p = [['2026-12-07', '2026-12-11']]; // objectif ramené à 1
  S.d['2026-12-11'] = ['b'];
  assert.equal(weekDue(S, S.h[1], week), false);
  S.h[1].p = [];
  assert.equal(weekDue(S, S.h[1], week), true); // sans vacances, 1 sur 3 : encore dû
});
