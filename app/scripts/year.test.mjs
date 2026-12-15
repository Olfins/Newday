import test from 'node:test';
import assert from 'node:assert/strict';
import { yearOf, yearInvite, closeYear, yearRecap } from '../src/year.js';
import { insights } from '../src/insights.js';
import { plusDays } from '../src/recap.js';

const STAGES = [{ n: 'Graine', at: 0 }, { n: 'Pousse', at: 10 }, { n: 'Jeune plant', at: 35 }, { n: 'Arbuste', at: 80 }];
const gym = (S, k) => !!S.gym[k];
const opts = { gym, stages: STAGES };
const base = () => ({ h: [{ id: 'a', n: 'Lire' }, { id: 'b', n: 'Courir' }], d: {}, m: {}, sl: {}, gym: {}, off: {} });
const range = (from, n) => Array.from({ length: n }, (_, i) => plusDays(from, i));

test('le récap ne se montre qu’autour du Nouvel An', () => {
  assert.equal(yearOf('2026-12-25'), null);
  assert.equal(yearOf('2026-12-26'), 2026);
  assert.equal(yearOf('2026-12-31'), 2026);
  assert.equal(yearOf('2027-01-15'), 2026);
  assert.equal(yearOf('2027-01-16'), null);
  assert.equal(yearOf('2026-06-10'), null);
});

test('la carte d’invitation disparaît une fois fermée, et revient l’année suivante', () => {
  const S = base();
  S.d['2026-03-02'] = ['a'];
  assert.equal(yearInvite(S, '2026-12-28', opts), 2026);
  closeYear(S, 2026);
  assert.equal(yearInvite(S, '2026-12-28', opts), null);
  assert.equal(yearInvite(S, '2027-01-05', opts), null);
  S.d['2027-05-02'] = ['a'];
  assert.equal(yearInvite(S, '2027-12-27', opts), 2027);
});

test('pas d’invitation sans aucune donnée dans l’année', () => {
  assert.equal(yearInvite(base(), '2026-12-28', opts), null);
  assert.equal(yearRecap(base(), 2026, '2026-12-28', opts), null);
});

test('les briques, l’habitude préférée et les étapes franchies pendant l’année', () => {
  const S = base();
  S.d['2025-12-30'] = ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b']; // 8 briques avant l’année
  range('2026-01-01', 20).forEach((k) => (S.d[k] = ['a']));
  range('2026-03-01', 10).forEach((k) => (S.d[k] = ['a', 'b']));
  const r = yearRecap(S, 2026, '2026-12-31', opts);
  assert.equal(r.bricks, 40);
  assert.equal(r.top[0].n, 'Lire');
  assert.equal(r.top[0].count, 30);
  assert.equal(r.top[1].count, 10);
  assert.equal(r.from, 0); // Graine au 1er janvier (8 briques)
  assert.equal(r.to, 2); // Jeune plant à la fin (48 briques)
  // Pousse au 10e : 8 + 2 = 10 le 2 janvier ; Jeune plant à 35 : 8 + 20 + 7 = 35 au 4e jour de mars (2 par jour).
  assert.deepEqual(r.steps, [{ st: 1, k: '2026-01-02' }, { st: 2, k: '2026-03-04' }]);
});

test('la plus longue série d’une habitude ; un jour off ne la casse pas', () => {
  const S = base();
  range('2026-04-01', 5).forEach((k) => (S.d[k] = ['b']));
  S.off['2026-04-06'] = true;
  range('2026-04-07', 3).forEach((k) => (S.d[k] = ['b']));
  range('2026-05-01', 4).forEach((k) => (S.d[k] = ['a']));
  const r = yearRecap(S, 2026, '2026-12-31', opts);
  assert.deepEqual(r.streak, { n: 'Courir', len: 8 });
});

test('le plus beau mois demande au moins 7 jours suivis', () => {
  const S = base();
  range('2026-02-01', 28).forEach((k, i) => (S.d[k] = i % 2 ? ['a'] : ['a', 'b'])); // 75 %
  range('2026-06-01', 3).forEach((k) => (S.d[k] = ['a', 'b'])); // 3 jours parfaits, puis plus rien en juin
  const r = yearRecap(S, 2026, '2026-12-31', opts);
  assert.equal(r.bestMonth.m, 1);
  assert.equal(Math.round(r.bestMonth.pct * 100), 75);
});

test('l’année ne compte que depuis le premier jour suivi, et jusqu’à aujourd’hui', () => {
  const S = base();
  S.d['2026-11-01'] = ['a'];
  S.m['2027-01-02'] = 5; // l’année suivante ne compte pas
  const r = yearRecap(S, 2026, '2026-12-28', opts);
  assert.equal(r.start, '2026-11-01');
  assert.equal(r.days, 58);
});

test('humeur par mois, sommeil, salle, pomodoros et défis', () => {
  const S = base();
  S.d['2026-01-05'] = ['a'];
  S.m['2026-01-05'] = 2; S.m['2026-01-06'] = 4; S.m['2026-07-01'] = 5;
  S.sl['2026-01-06'] = 7; S.sl['2026-01-07'] = 8;
  S.gym['2026-01-05'] = {}; S.gym['2026-02-05'] = {}; S.gym['2025-12-05'] = {};
  S.pomo = { days: { '2026-01-05': 3, '2026-03-01': 2, '2025-12-01': 9 } };
  S.ch = { won: { grat: ['2026-02-01', '2025-11-01'], kind: ['2026-08-01'] } };
  const r = yearRecap(S, 2026, '2026-12-31', opts);
  assert.equal(r.moods[0], 3);
  assert.equal(r.moods[6], 5);
  assert.equal(r.moods[3], 0);
  assert.equal(r.moodDays, 3);
  assert.equal(r.brightMonth, 6);
  assert.equal(r.sleepAvg, 7.5);
  assert.equal(r.nights, 2);
  assert.equal(r.gym, 2);
  assert.equal(r.pomos, 5);
  assert.equal(r.wins, 2);
});

test('le profil de jardinier suit ce qui ressort le plus', () => {
  const S = base();
  range('2026-01-01', 200).forEach((k) => (S.d[k] = ['a', 'b']));
  assert.equal(yearRecap(S, 2026, '2026-12-31', opts).profile, 'patient');
  const G = base();
  range('2026-01-01', 200).forEach((k, i) => { G.d[k] = i % 3 ? [] : ['a']; if (i % 3) G.gym[k] = {}; });
  assert.equal(yearRecap(G, 2026, '2026-12-31', opts).profile, 'athlete');
  const N = base();
  range('2026-11-20', 20).forEach((k) => (N.d[k] = ['a']));
  assert.equal(yearRecap(N, 2026, '2026-12-31', opts).profile, 'seed');
});

test('les liens peuvent porter sur une fenêtre plus longue que 4 semaines', () => {
  const S = base();
  // Salle les 10 premiers jours de mars (humeur 5), puis 10 jours sans salle (humeur 3) : hors des 28 derniers jours.
  range('2026-03-01', 10).forEach((k) => { S.gym[k] = {}; S.m[k] = 5; });
  range('2026-03-11', 10).forEach((k) => { S.m[k] = 3; });
  assert.equal(insights(S, '2026-12-31', { gym }).length, 0);
  const links = insights(S, '2026-12-31', { gym, window: 365 });
  assert.equal(links[0].id, 'gymMood');
});

test('une pause ne casse pas la série de l’année', () => {
  const S = base();
  range('2026-03-01', 10).forEach((k) => (S.d[k] = ['a']));
  S.h[0].p = [['2026-03-11', '2026-03-16']];
  range('2026-03-16', 3).forEach((k) => (S.d[k] = ['a']));
  const r = yearRecap(S, 2026, '2026-12-31', opts);
  assert.equal(r.streak.len, 13);
});
