import test from 'node:test';
import assert from 'node:assert/strict';
import { insights, LIMITS } from '../src/insights.js';
import { plusDays } from '../src/recap.js';

const END = '2026-12-13';
const gym = (S, k) => !!S.gym[k];
const empty = () => ({ h: [{ id: 'a' }, { id: 'b' }], d: {}, m: {}, sl: {}, gym: {}, off: {} });
const last = (n) => Array.from({ length: n }, (_, i) => plusDays(END, -i));

// Salle un jour sur deux ; la nuit suivante (notée le lendemain) dure 8 h, sinon 6,5 h.
function gymSleep(gymDays) {
  const S = empty();
  last(28).forEach((k, i) => {
    const g = i % 2 === 1 && gymDays-- > 0;
    if (g) S.gym[k] = { i: '18:00' };
    S.sl[plusDays(k, 1)] = g ? 8 : 6.5;
  });
  return S;
}

test('la salle fait mieux dormir : lien trouvé, dans le bon sens', () => {
  const r = insights(gymSleep(14), END, { gym });
  const x = r.find((o) => o.id === 'gymSleep');
  assert.ok(x);
  assert.equal(x.dir, 1);
  assert.equal(Math.round((x.a - x.b) * 10) / 10, 1.5);
});

test('avec seulement 2 jours de salle, pas de lien', () => {
  const r = insights(gymSleep(2), END, { gym });
  assert.equal(r.find((o) => o.id === 'gymSleep'), undefined);
});

test('un écart trop petit ne fait pas de lien', () => {
  const S = gymSleep(14);
  Object.keys(S.sl).forEach((k) => { if (S.sl[k] === 8) S.sl[k] = 6.8; });
  assert.equal(insights(S, END, { gym }).find((o) => o.id === 'gymSleep'), undefined);
});

test('humeur meilleure les jours d habitudes ; au plus 3 liens, triés par force', () => {
  const S = gymSleep(14);
  last(28).forEach((k, i) => {
    const good = i % 2 === 1;
    S.d[k] = good ? ['a', 'b'] : [];
    S.m[k] = good ? 5 : 2;
  });
  const r = insights(S, END, { gym });
  assert.ok(r.length <= 3);
  const hm = r.find((o) => o.id === 'habitsMood');
  assert.ok(hm && hm.dir === 1);
  const strength = r.map((o) => o.gap / LIMITS[o.unit]);
  assert.deepEqual(strength, strength.slice().sort((a, b) => b - a));
});

test('les jours off ne comptent pas', () => {
  const S = gymSleep(14);
  last(28).forEach((k) => { S.off[k] = true; });
  assert.deepEqual(insights(S, END, { gym }), []);
});

test('un jour de salle sans nuit notée le lendemain est ignoré', () => {
  const S = empty();
  last(28).forEach((k, i) => { if (i % 2) S.gym[k] = { i: '18:00' }; });
  assert.deepEqual(insights(S, END, { gym }), []);
});
