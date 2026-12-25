// L'écran de chargement de la pièce : quand il s'en va, de quoi son logo est fait, et le code qu'on redemande sans internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { insist } from '../src/cat/lazy3d.js';
import { DRAW, FADE, framesOf, GLOW, HALO, HOLD, leaveIn, LINE, lit, LOOP, tourOf, TUBE } from '../src/cat/loader.js';
import { CAT_LOGO } from '../src/components/logo.js';

test('une pièce prête en moins de 200 ms se découvre aussitôt : le logo n’a pas eu le temps de paraître', () => {
  for (const t of [0, 90, 199]) { assert.equal(lit(t), false, t + ' ms'); assert.equal(leaveIn(t), 0, t + ' ms'); }
});

test('le logo apparu reste au moins 600 ms ; si la pièce a été plus longue à venir, on n’attend rien de plus', () => {
  assert.equal(lit(200), true); assert.equal(leaveIn(200), 600); assert.equal(leaveIn(350), 450); assert.equal(leaveIn(799), 1);
  for (const t of [800, 801, 9000]) assert.equal(leaveIn(t), 0, t + ' ms');
});

const svgOf = (mask) => decodeURIComponent(mask.match(/^url\("data:image\/svg\+xml,([^"]*)"\)/)[1]), viewOf = (mask) => svgOf(mask).match(/viewBox="([^"]*)"/)[1].split(' ').map(Number);
test('le logo LED est le tracé de l’icône : un tube et une ligne fins, une lueur plus large et floue', () => {
  for (const m of [TUBE, GLOW, LINE]) { const s = svgOf(m); assert.ok(s.includes(`d="${CAT_LOGO}"`)); assert.ok(s.includes('stroke-linecap="round"') && s.includes('stroke-linejoin="round"')); }
  const wide = (m) => +svgOf(m).match(/stroke-width="([^"]*)"/)[1]; assert.deepEqual([wide(TUBE), wide(GLOW), wide(LINE)], [0.8, 1.3, 0.8]);
  assert.match(svgOf(GLOW), /feGaussianBlur stdDeviation="0.9"/); for (const m of [TUBE, LINE]) assert.doesNotMatch(svgOf(m), /filter/);
});

test('la lueur déborde de 24 px autour du logo de 132 px, et reste exactement derrière la ligne', () => {
  const side = 132, pad = HALO * side, [x, , w] = viewOf(LINE), [X, , V] = viewOf(GLOW); assert.ok(Math.abs(pad - 24) < 0.01, pad + ' px');
  for (const p of [3, 12, 21]) assert.ok(Math.abs(((p - x) / w) * side - (((p - X) / V) * (side + 2 * pad) - pad)) < 0.01, 'au point ' + p);
});

// ---- Le contour qui se dessine ----
// Un contour d'essai, celui de sa tête en lignes droites, parcouru à vitesse égale depuis n'importe quel coin, dans un sens ou dans l'autre.
const HEAD = [[5, 11], [5.6, 4.2], [9.6, 7.6], [14.4, 7.6], [18.4, 4.2], [19, 11], [16.5, 17], [12, 19.4], [7.5, 17]];
const along = (P) => { const L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p, q, Math.hypot(q[0] - p[0], q[1] - p[1])]; }), n = L.reduce((s, l) => s + l[2], 0); return (k) => { let d = (((k % 1) + 1) % 1) * n; for (const [p, q, l] of L) { if (d <= l) return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]; d -= l; } return P[0]; }; };
const points = (P, n = 60) => { const at = along(P); return Array.from({ length: n }, (_, i) => at(i / n)); }, TOUR = tourOf(points(HEAD)), CSS = framesOf(TOUR);
// Ce que dit l'animation à l'instant k (0 à 1) : [{ rotate, x, y, opacity }], entre ses deux images les plus proches.
const played = (name, k) => { const body = CSS.match(new RegExp('@keyframes ' + name + '\\{((?:[^{}]*\\{[^{}]*\\})*)\\}'))[1], F = [...body.matchAll(/([\d.%,]+)\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((p) => [parseFloat(p) / 100, m[2]])).sort((a, b) => a[0] - b[0]);
  const num = (s, re) => { const m = s.match(re); return m ? +m[1] : undefined; }, read = (s) => [num(s, /rotate\((-?[\d.]+)deg/), num(s, /translate\((-?[\d.]+)%/), num(s, /translate\(-?[\d.]+%,(-?[\d.]+)%/), num(s, /opacity:([\d.]+)/)]; let i = F.findIndex((f) => f[0] >= k); if (i < 0) i = F.length - 1; const b = F[i], a = F[Math.max(0, i - 1)], t = b[0] > a[0] ? (k - a[0]) / (b[0] - a[0]) : 1, [A, B] = [read(a[1]), read(b[1])], [rotate, x, y, opacity] = A.map((v, j) => (v === undefined || B[j] === undefined ? B[j] : v + (B[j] - v) * Math.min(1, Math.max(0, t)))); return { rotate, x, y, opacity }; };
const angle = (x, y) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;

test('rien ne bouge que par transform et opacity : le reste se fige pendant que la 3D se prépare', () => {
  const props = [...CSS.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]); assert.ok(props.length >= 3);
  assert.deepEqual([...new Set(props)].filter((x) => x !== 'transform' && x !== 'opacity'), []);
});

test('le logo est fixe : rien ne le fait tourner sur lui-même, ni grandir', () => {
  assert.doesNotMatch(CSS, /rotate[XYZ3]|scale|skew|perspective|matrix/); assert.doesNotMatch(CSS, /newday-turn/);
});

test('l’étincelle part d’entre les oreilles et fait tout le tour, toujours à la même vitesse', () => {
  const a = TOUR[0], z = TOUR.at(-1); assert.ok(Math.abs(a.x - 12) < 0.05 && a.y < 12, 'elle part du haut'); assert.ok(Math.hypot(a.x - z.x, a.y - z.y) < 0.01, 'elle y revient');
  assert.equal(a.s, 0); assert.equal(z.s, 1); assert.equal(a.a, 0); assert.equal(z.a, 360); const step = TOUR.slice(1).map((p, i) => [p.a - TOUR[i].a, Math.hypot(p.x - TOUR[i].x, p.y - TOUR[i].y), p.s - TOUR[i].s]);
  for (const [turn] of step) assert.ok(turn > 0, 'elle ne revient jamais en arrière'); const v = step.map(([, d, s]) => d / s), max = Math.max(...v); assert.ok(v.filter((x) => x > 0.97 * max).length > 0.8 * v.length, 'même vitesse (sauf aux coins, coupés d’un rien)');
});

test('un contour qui commence ailleurs, ou qui tourne dans l’autre sens : même départ, même sens', () => {
  const ref = tourOf(points(HEAD, 240)), at = (s) => { const i = Math.max(1, ref.findIndex((p) => p.s >= s)), a = ref[i - 1], b = ref[i], k = (s - a.s) / (b.s - a.s); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k]; };
  for (const P of [[...HEAD.slice(4), ...HEAD.slice(0, 4)], [...HEAD].reverse()]) for (const p of tourOf(points(P, 240))) { const [x, y] = at(p.s); assert.ok(Math.hypot(p.x - x, p.y - y) < 0.12, 'à ' + p.s.toFixed(3)); }
});

test('chaque point du contour ne sert qu’une fois : le mesurer coûte cher', () => {
  const P = points(HEAD), T = tourOf(P); assert.equal(T.length, P.length + 2, 'les mêmes points, et le haut au début et à la fin'); for (const p of T.slice(1, -1)) assert.ok(P.some(([x, y]) => x === p.x && y === p.y));
});

test('derrière l’étincelle, tout le trait est allumé ; devant elle, rien', () => {
  for (let k = 0.01; k < DRAW / LOOP - 0.005; k += 0.007) {
    const { x, y } = played('newday-spark', k), here = angle(x, y), right = played('newday-right', k), left = played('newday-left', k), behind = (h, a) => a <= h.rotate && a > h.rotate - 180;
    for (let a = 1; a < 360; a += 7) { const on = a <= 180 ? behind(right, a) : left.opacity > 0.5 && behind(left, a); if (Math.abs(a - here) > 5) assert.equal(on, a < here, `à ${k.toFixed(3)}, l’étincelle est à ${here.toFixed(0)}°, le trait à ${a}°`); }
  }
});

test('même au plus court, on voit presque toute la tête se dessiner', () => { assert.ok((HOLD + FADE) / DRAW > 0.75); });

test('l’étincelle n’est jamais tout à fait pleine : s’éteindre ne demande rien de nouveau à la carte graphique', () => {
  for (const k of [0, 0.2, 0.5]) { const { opacity } = played('newday-spark', k); assert.ok(opacity < 1 && opacity > 0.95, opacity + ' à ' + k); }
});

test('le contour fini, la tête reste allumée un moment, puis s’éteint avant de recommencer', () => {
  const on = (k) => played('newday-out', k).opacity; for (const k of [0, 0.3, 0.6, 0.8]) assert.equal(on(k), 1, 'à ' + k); assert.equal(on(1), 0);
  for (const k of [0.8, 1]) { assert.equal(played('newday-right', k).rotate, 180); assert.equal(played('newday-left', k).rotate, 360); } assert.equal(played('newday-spark', 1).opacity, 0, 'plus d’étincelle');
});

test('le tracé du logo n’est écrit qu’à un seul endroit', () => {
  const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src'), head = CAT_LOGO.slice(0, 24), found = [];
  (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.js') && fs.readFileSync(p, 'utf8').includes(head)) found.push(f.name); } })(src);
  assert.deepEqual(found, ['logo.js']);
});

const tick = () => new Promise((ok) => setImmediate(ok));
function wire(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const page = new EventTarget(), net = { on: false, asked: 0 }, log = []; globalThis.window = page; t.after(() => { delete globalThis.window; });
  const stop = insist(async () => { net.asked++; if (!net.on) throw new Error('hors ligne'); return 'la pièce'; }, (m) => log.push(m), (x) => log.push(x ? 'il manque' : 'il est là'));
  return { net, log, stop, back: async () => { page.dispatchEvent(new Event('online')); await tick(); }, pass: async (ms) => { t.mock.timers.tick(ms); await tick(); } };
}
test('sans internet, le code de la pièce est redemandé toutes les cinq secondes, et dès que la connexion revient', async (t) => {
  const { net, log, back, pass } = wire(t); await tick(); assert.equal(net.asked, 1); assert.deepEqual(log, ['il manque']);
  await pass(4999); assert.equal(net.asked, 1); await pass(1); assert.equal(net.asked, 2, 'cinq secondes plus tard');
  net.on = true; await back(); assert.equal(net.asked, 3, 'la connexion revient'); assert.deepEqual(log.slice(-2), ['il est là', 'la pièce']);
  await pass(60000); await back(); assert.equal(net.asked, 3, 'une fois arrivé, on ne le redemande plus'); assert.equal(log.filter((x) => x === 'la pièce').length, 1);
});

test('on quitte la pièce avant qu’il arrive : plus rien n’est redemandé, ni donné', async (t) => {
  const { net, log, stop, back, pass } = wire(t); await tick(); stop(); net.on = true; await pass(60000); await back(); assert.equal(net.asked, 1); assert.deepEqual(log, ['il manque']);
});
