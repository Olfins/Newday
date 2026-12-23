// Ce qui bouge derrière la vitre (src/bonsai/frames.js) : les images clés suivent le même trajet que la formule.
// node scripts/window.test.mjs
import assert from 'node:assert/strict'; import test from 'node:test';
import { crossing, EASE, keysOf, valueAt } from '../src/bonsai/frames.js';

const num = (s, k) => { const m = new RegExp(k + '\\((-?[\\d.e-]+)').exec(s); return m ? +m[1] : null; };
// Ce que le navigateur montre à la fraction p du passage : entre deux images clés, à allure égale.
const shown = (keys, p) => { let i = 1; while (i < keys.length - 1 && p > keys[i].offset) i++; const a = keys[i - 1], b = keys[i], q = b.offset === a.offset ? 1 : (p - a.offset) / (b.offset - a.offset), mix = (x, y) => x + (y - x) * q; return { x: mix(num(a.transform, 'translateX'), num(b.transform, 'translateX')), y: mix(num(a.transform, 'translateY'), num(b.transform, 'translateY')), o: a.opacity == null ? null : mix(a.opacity, b.opacity) }; };

test('un oiseau : attente, puis traversée en ondulant', () => {
  const move = { x: [[0, 1], [-22, 212]], y: [[0, 0.25, 0.5, 0.75, 1], [0, -6, 0, 6, 0]] }, dur = 21000, delay = 2000, keys = keysOf(move, { dur, delay });
  assert.equal(keys[0].offset, 0); assert.equal(keys.at(-1).offset, 1); for (let i = 1; i < keys.length; i++) assert.ok(keys[i].offset >= keys[i - 1].offset);
  for (let ms = 0; ms <= delay + dur; ms += 137) { const v = Math.max(0, (ms - delay) / dur), s = shown(keys, ms / (delay + dur)); assert.ok(Math.abs(s.x - valueAt(move.x, v)) < 0.05, `x à ${ms}`); assert.ok(Math.abs(s.y - valueAt(move.y, v)) < 0.05, `y à ${ms}`); }
});

test('une étoile filante, une lanterne, un bateau : la même allure', () => {
  const move = { x: [[0, 0.5, 1], [0, 20, -30]], y: [[0, 1], [0, -240]], opacity: [[0, 0.1, 0.75, 1], [0, 0.8, 0.8, 0]] };
  for (const ease of ['out', 'inout']) for (const delay of [0, 2200]) { const dur = 13500, keys = keysOf(move, { dur, delay, ease }); for (let t = 0; t <= 1; t += 0.0137) { const v = EASE[ease](t), s = shown(keys, (delay + t * dur) / (delay + dur)); assert.ok(Math.abs(s.y - valueAt(move.y, v)) < 0.35, `${ease} y à ${t}`); assert.ok(Math.abs(s.x - valueAt(move.x, v)) < 1.2, `${ease} x à ${t}`); assert.ok(Math.abs(s.o - valueAt(move.opacity, v)) < 0.06, `${ease} opacité à ${t}`); } }
  for (const [n, f] of Object.entries(EASE)) { assert.ok(Math.abs(f(0)) < 1e-9, n); assert.ok(Math.abs(f(1) - 1) < 1e-9, n); } for (let t = 0; t <= 1; t += 0.1) assert.ok(Math.abs(EASE.inout(1 - t) - (1 - EASE.inout(t))) < 1e-9); // (l'aller et le retour se ressemblent)
});

test('les réglages fixes : un angle, une seule part', () => {
  const k = keysOf({ rotate: -24, opacity: [[0, 1], [0, 1]] }, { dur: 100 }); assert.equal(k[0].transform, 'rotate(-24deg)'); assert.equal(k.at(-1).opacity, 1);
  assert.equal(keysOf({ opacity: [[0, 0.15, 0.3, 1], [1, 1, 0, 0]] }, { dur: 100 })[1].transform, 'none'); assert.equal(keysOf({ rotate: [[0, 1], [0, 360]] }, { dur: 100 }).at(-1).transform, 'rotate(360deg)');
});

test('un oiseau, un avion : il attend et finit hors de vue, même quand le paysage a glissé, et vole toujours à la même allure', () => {
  const base = crossing(7, 86);
  for (const pad of [0, 6, 19]) for (const size of [5.6, 7, 14, 30]) for (const dx of [0, -14]) {
    const { from, to, slow } = crossing(size, 86, pad, dx); for (const slid of [-pad, 0, pad]) assert.ok(from + size + slid <= 0 && to + slid >= 86, [pad, size, dx, slid, from, to].join(' '));
    const plain = crossing(size, 86, 0, dx); assert.ok(Math.abs((to - from) / slow - (plain.to - plain.from)) < 1e-9);
  }
  assert.deepEqual([base.from, base.to, base.slow], [-11, 106, 1], 'sans profondeur : comme avant');
});
