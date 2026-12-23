// Les doigts posés sur ce qu'on tient : un seul le déplace, deux le déplacent (leur milieu) et le tournent (leur angle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../src/cat/fingers.js';

const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('un doigt : le point qui guide est le doigt, rien ne tourne', () => {
  const F = createFingers();
  assert.deepEqual(F.track([[7, 100, 50]]), { x: 100, y: 50, da: 0 });
  assert.deepEqual(F.track([[7, 130, 45]]), { x: 130, y: 45, da: 0 });
});

test('un deuxième doigt se pose, puis se lève, l’un ou l’autre : rien ne saute', () => {
  for (const left of [0, 1]) {
    const F = createFingers(), a = [1, 100, 100], b = [2, 180, 140];
    F.track([a]);
    let r = F.track([a, b]); assert.deepEqual(r, { x: 100, y: 100, da: 0 }, 'le deuxième se pose');
    r = F.track([[1, 110, 100], [2, 190, 140]]); assert.ok(near(r.x, 110) && near(r.y, 100) && near(r.da, 0), 'les deux glissent : ' + JSON.stringify(r));
    const last = [[1, 110, 100], [2, 190, 140]][left];
    r = F.track([last]); assert.ok(near(r.x, 110) && near(r.y, 100) && r.da === 0, 'l’un se lève : ' + JSON.stringify(r));
    r = F.track([[last[0], last[1] + 5, last[2] - 3]]); assert.ok(near(r.x, 115) && near(r.y, 97), 'l’autre continue');
  }
});

test('deux doigts qui tournent autour de leur milieu : le meuble tourne sur place, d’autant ; plusieurs tours d’affilée', () => {
  const F = createFingers(), at = (t) => [[4, 200 - 60 * Math.cos(t), 150 - 60 * Math.sin(t)], [9, 200 + 60 * Math.cos(t), 150 + 60 * Math.sin(t)]];
  F.track([at(0)[0]]); let r = F.track(at(0)), sum = 0; const from = [r.x, r.y];
  for (let i = 1; i <= 200; i++) { r = F.track(at((i / 200) * 4 * Math.PI)); sum += r.da; }
  assert.ok(near(sum, 4 * Math.PI, 1e-6), 'deux tours : ' + sum); assert.ok(near(r.x, from[0], 1e-6) && near(r.y, from[1], 1e-6), 'sur place');
});

test('deux doigts serrés ne font pas toupie ; un troisième ne change rien ; l’ordre des doigts non plus', () => {
  const F = createFingers(); F.track([[1, 100, 100], [2, 108, 100]]);
  assert.equal(F.track([[1, 100, 100], [2, 100, 108]]).da, 0, 'trop près pour savoir');
  const G = createFingers(); G.track([[1, 0, 0], [2, 100, 0]]);
  const r = G.track([[2, 0, 100], [1, 0, 0], [3, 400, 400]]); assert.ok(near(r.da, Math.PI / 2), 'un quart de tour : ' + r.da); assert.ok(near(r.x, 0) && near(r.y, 50));
  G.end(); assert.deepEqual(G.track([[5, 20, 30]]), { x: 20, y: 30, da: 0 }, 'un nouveau geste repart de zéro');
});

test('le geste peut partir d’un autre point que les doigts : ils sont de part et d’autre d’un petit objet', () => {
  const F = createFingers(); F.start(50, 60);
  assert.deepEqual(F.track([[1, 10, 60], [2, 90, 60]]), { x: 50, y: 60, da: 0 });
  const r = F.track([[1, 20, 60], [2, 100, 60]]); assert.deepEqual([r.x, r.y], [60, 60]);
});
