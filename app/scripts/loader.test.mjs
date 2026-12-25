// L'écran de chargement de la pièce : quand il s'en va, de quoi son logo est fait, et le code qu'on redemande sans internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { insist } from '../src/cat/lazy3d.js';
import { GLOW, HALO, KEYFRAMES, leaveIn, LINE, lit, TUBE } from '../src/cat/loader.js';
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

test('rien ne bouge que par transform et opacity : le reste se fige pendant que la 3D se prépare', () => {
  const props = [...KEYFRAMES.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]); assert.ok(props.length >= 3);
  assert.deepEqual([...new Set(props)].filter((x) => x !== 'transform' && x !== 'opacity'), []);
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
