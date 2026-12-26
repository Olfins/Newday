// Les pièces du pomodoro : elles suivent la durée du temps de travail (15 min : 10, 25 min : 20, 50 min : 40).
// Le nombre de pomodoros du jour, lui, ne change pas de sens : il sert au score, aux défis et au bilan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const AWAY = {
  'react-native': 'export const Platform = { OS: "test" }, AppState = {};',
  '@react-native-async-storage/async-storage': 'export default {};',
};
registerHooks({
  resolve(name, ctx, next) {
    if (AWAY[name]) return { url: 'data:text/javascript,' + encodeURIComponent(AWAY[name]), shortCircuit: true };
    return next(/^\.\.?\//.test(name) && !/\.m?js$/.test(name) ? name + '.js' : name, ctx);
  },
});
const { addPomo, bank, dayParts, earnedCoins, wallet } = await import('../src/bonsai/coins.js');

const T = '2027-01-10', NEXT = '2027-01-11';
const make = (pomo) => ({ h: [], d: {}, m: {}, t: [], ev: {}, off: {}, x: [], gym: {}, ws: [], tree: { since: T }, coins: { past: 100, spent: 0, thru: '2027-01-09' }, ...(pomo ? { pomo } : {}) });
const today = (s) => dayParts(s, T, T, '12:00').p;

for (const [min, coins] of [[15, 10], [25, 20], [50, 40]]) {
  test(min + ' minutes de travail rapportent ' + coins + ' pièces, et comptent pour un pomodoro', () => {
    const s = make();
    addPomo(s, T, min);
    assert.equal(today(s), coins);
    assert.equal(earnedCoins(s, T).total, 100 + coins);
    assert.equal(s.pomo.days[T], 1);
  });
}

test('plusieurs durées le même jour s’additionnent, et la mise à la banque les garde', () => {
  const s = make();
  [15, 25, 50, 25].forEach((m) => addPomo(s, T, m));
  assert.equal(today(s), 90);
  assert.equal(s.pomo.days[T], 4);
  bank(s, NEXT);
  assert.equal(s.coins.past, 190);
  assert.equal(wallet(s, NEXT), 190);
});

test('les pomodoros d’avant gardent leurs 10 pièces, et les nouveaux s’ajoutent', () => {
  const s = make({ days: { [T]: 3 } });
  assert.equal(today(s), 30);
  addPomo(s, T, 50);
  assert.equal(today(s), 70);
});

test('un pomodoro compté par un appareil resté sur l’ancienne version rapporte 10 pièces, sans toucher aux autres', () => {
  const s = make();
  addPomo(s, T, 50);
  s.pomo.days[T] += 1; // ce que fait l'ancienne version
  assert.equal(today(s), 50);
});

test('le minuteur paie selon la durée choisie, et les durées proposées ont toutes leur prix', () => {
  const src = fs.readFileSync(new URL('../src/bonsai/Pomodoro.js', import.meta.url), 'utf8');
  assert.match(src, /addPomo\(s, T, p\.w\)/);
  assert.deepEqual([...src.matchAll(/\{ w: (\d+), b: \d+, label/g)].map((m) => +m[1]).sort(), [15, 25, 50]);
});
