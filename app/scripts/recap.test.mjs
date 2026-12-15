import test from 'node:test';
import assert from 'node:assert/strict';
import { weekRecap, plusDays } from '../src/recap.js';

const STAGES = [{ n: 'Graine', at: 0 }, { n: 'Pousse', at: 10 }, { n: 'Jeune plant', at: 35 }];
const gym = (S, k) => !!S.gym[k];
const opts = { gym, stages: STAGES };
const base = () => ({ h: [{ id: 'a', n: 'Lire' }, { id: 'b', n: 'Courir', w: 3 }], d: {}, m: {}, sl: {}, gym: {}, off: {} });
const MON = '2026-12-07', SUN = '2026-12-13';

test('plusDays avance et recule dans le calendrier', () => {
  assert.equal(plusDays('2026-12-31', 1), '2027-01-01');
  assert.equal(plusDays('2026-03-01', -1), '2026-02-28');
});

test('sans aucune donnée, pas de bilan', () => {
  assert.equal(weekRecap(base(), MON, SUN, opts), null);
});

test('une habitude à 3 fois par semaine vise 3 livres, chaque jour en vise 7', () => {
  const S = base();
  S.d[MON] = ['a', 'b'];
  const r = weekRecap(S, MON, SUN, opts);
  assert.deepEqual(r.shelves.map((x) => [x.id, x.done, x.want]), [['a', 1, 7], ['b', 1, 3]]);
});

test('une habitude supprimée ne compte ni en livre ni en brique', () => {
  const S = base();
  S.d[MON] = ['a', 'zzz'];
  const r = weekRecap(S, MON, SUN, opts);
  assert.equal(r.bricks, 1);
  assert.equal(r.shelves.length, 2);
});

test('la semaine en cours ne compte que les jours passés, et pas les jours off', () => {
  const S = base();
  S.d[MON] = ['a'];
  S.off['2026-12-08'] = true;
  const r = weekRecap(S, MON, '2026-12-10', opts);
  assert.deepEqual(r.days, ['2026-12-07', '2026-12-09', '2026-12-10']);
  assert.equal(r.shelves[0].want, 3); // 7 * 3 / 7
});

test('humeur : 7 cases, 0 sans humeur ; sommeil et salle', () => {
  const S = base();
  S.m[MON] = 4; S.m[SUN] = 2;
  S.sl[MON] = 8; S.sl['2026-12-08'] = 6;
  S.gym[MON] = { i: '18:00' }; S.gym['2026-12-10'] = { i: '18:00' };
  const r = weekRecap(S, MON, SUN, opts);
  assert.deepEqual(r.moods, [4, 0, 0, 0, 0, 0, 2]);
  assert.equal(r.sleepAvg, 7);
  assert.equal(r.nights, 2);
  assert.equal(r.gym, 2);
});

test('le bonsaï change d étape pendant la semaine', () => {
  const S = base();
  for (let i = 1; i <= 8; i++) S.d[plusDays(MON, -i)] = ['a'];
  S.d[MON] = ['a', 'b']; S.d['2026-12-08'] = ['a'];
  const r = weekRecap(S, MON, SUN, opts);
  assert.equal(r.before, 0);
  assert.equal(r.after, 1);
  assert.equal(r.total, 11);
});

test('une habitude en vacances vise seulement ses jours actifs, et ne fait pas baisser la santé', () => {
  const S = base();
  S.h[0].p = [['2026-12-07', '2026-12-11']]; // « Lire » en vacances du lundi au jeudi
  ['2026-12-11', '2026-12-12', '2026-12-13'].forEach((k) => (S.d[k] = ['a']));
  S.h[1].p = [['2026-12-01', null]]; // « Courir » en vacances toute la semaine
  const r = weekRecap(S, MON, SUN, opts);
  assert.deepEqual(r.shelves.map((x) => [x.id, x.done, x.want]), [['a', 3, 3]]);
  assert.equal(r.health, 1); // les jours où tout est en vacances ne comptent pas
});
