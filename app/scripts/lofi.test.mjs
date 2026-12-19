import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng, painted, blob, taper, dry, grain, mute, INK, LAMP, PAPER } from '../src/bonsai/lofi.js';

// Relit les points (x, y) d'un chemin SVG (commandes M, L, Q).
const pointsOf = (d) => [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])]);

test('rng : même graine, même suite ; graines différentes, suites différentes', () => {
  const a = rng(7), b = rng(7), c = rng(8);
  const A = [a(), a(), a(), a(), a()], B = [b(), b(), b(), b(), b()], C = [c(), c(), c(), c(), c()];
  assert.deepEqual(A, B);
  assert.notDeepEqual(A, C);
  A.forEach((v) => assert.ok(v >= 0 && v < 1));
  assert.deepEqual([rng('pot')(), rng('pot')()], [rng('pot')(), rng('pot')()]);
});

test('painted : déterministe, commence au premier point, finit par Z si fermé, sans NaN', () => {
  const pts = [[0, 0], [40, 0], [40, 20], [0, 20]];
  const d = painted(pts, { seed: 1 });
  assert.equal(d, painted(pts, { seed: 1 }));
  assert.notEqual(d, painted(pts, { seed: 2 }));
  assert.ok(d.startsWith('M0 0'));
  assert.ok(d.endsWith('Z'));
  assert.doesNotMatch(d, /NaN/);
  assert.ok(!painted([[0, 0], [30, 5]], { seed: 1, closed: false }).endsWith('Z'));
});

test('blob : n\'est pas une ellipse, et le dessous plat reste plat', () => {
  const cx = 50, cy = 40, rx = 20, ry = 10;
  const p = pointsOf(blob(cx, cy, rx, ry, { seed: 4 }));
  const r = p.map(([x, y]) => Math.hypot((x - cx) / rx, (y - cy) / ry));
  const mean = r.reduce((s, v) => s + v, 0) / r.length;
  const sd = Math.sqrt(r.reduce((s, v) => s + (v - mean) ** 2, 0) / r.length);
  assert.ok(sd > 0.03, 'écart-type ' + sd);
  const flat = pointsOf(blob(cx, cy, rx, ry, { seed: 4, flatBottom: 0.45 }));
  flat.forEach(([, y]) => assert.ok(y <= cy + ry * 0.6, 'y = ' + y));
});

test('taper : plus large en bas qu\'en haut', () => {
  const out = taper([[0, 0], [0, -50], [0, -100]], (t) => 16 - 12 * t);
  const n = out.length / 2;
  const wBottom = Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]);
  const wTop = Math.hypot(out[n - 1][0] - out[n][0], out[n - 1][1] - out[n][1]);
  assert.ok(Math.abs(wBottom - 16) < 0.5, 'bas ' + wBottom);
  assert.ok(Math.abs(wTop - 4) < 0.5, 'haut ' + wTop);
});

test('dry : un seul chemin de traits, dans la zone', () => {
  const d = dry(10, 20, 100, 40, { n: 8, seed: 2 });
  assert.equal((d.match(/M/g) || []).length, 8);
  pointsOf(d).forEach(([x, y]) => assert.ok(x >= 0 && x <= 115 && y >= 10 && y <= 70, `${x} ${y}`));
});

test('grain : reste dans le cadre, deux chemins', () => {
  const g = grain(100, 50, { n: 200, seed: 3 });
  assert.ok(g.light.length > 0 && g.dark.length > 0);
  [...pointsOf(g.light), ...pointsOf(g.dark)].forEach(([x, y]) => assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 50, `${x} ${y}`));
  assert.equal(JSON.stringify(g), JSON.stringify(grain(100, 50, { n: 200, seed: 3 })));
});

test('mute : désature en gardant la luminance à 2 % près', () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const m = mute('#41703F');
  assert.match(m, /^#[0-9a-f]{6}$/);
  assert.notEqual(m, '#41703f');
  assert.ok(Math.abs(lum(m) - lum('#41703F')) / lum('#41703F') < 0.02);
});

test('constantes de la palette', () => {
  assert.deepEqual(INK, { color: '#0A100E', dx: 1.3, dy: -0.9 });
  assert.equal(LAMP, '#C9974C');
  assert.equal(PAPER, '#F6EEDC');
});
