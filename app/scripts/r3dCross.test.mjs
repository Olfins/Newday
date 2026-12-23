// Rien ne traverse : sur chaque place de chaque meuble, de face et tourné, mince ou tout rond, éveillé ou endormi, ni sa
// queue, ni une patte, ni son dos ne passe à travers le bois, l'osier ou un accoudoir. Pareil quand il écrit, mange ou griffe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { createCat } from '../src/cat/catSim.js';
import { createEngine } from '../src/cat/engine.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { SHAPES } from '../src/cat/r3d/pieces.js';
import { SEATS, seatsOf } from '../src/cat/r3d/seats.js';

const U = 0.02, rnd = (s = 3) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, LOOK = lookOf(BASE_LOOK);
const LINES = { queue: Array.from({ length: 12 }, (_, i) => 'tail' + i), dos: ['hips', 'spine', 'chest', 'neck', 'head'], brasG: ['armL', 'foreL', 'handL'], brasD: ['armR', 'foreR', 'handR'], jambeG: ['thighL', 'shinL', 'footL'], jambeD: ['thighR', 'shinR', 'footR'] };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Là où le segment p→q perce un triangle : [hauteur, pente de la face (1 : à plat), moelleux].
function pierced(g, p, q) {
  const d = sub(q, p), out = [], lo = d.map((_, i) => Math.min(p[i], q[i])), hi = d.map((_, i) => Math.max(p[i], q[i])), P = g.pos;
  for (let t = 0; t < g.idx.length; t += 3) {
    const [A, B, C] = [g.idx[t] * 3, g.idx[t + 1] * 3, g.idx[t + 2] * 3]; let far = false; for (let i = 0; i < 3 && !far; i++) far = Math.max(P[A + i], P[B + i], P[C + i]) < lo[i] || Math.min(P[A + i], P[B + i], P[C + i]) > hi[i]; if (far) continue;
    const a = [P[A], P[A + 1], P[A + 2]], e1 = sub([P[B], P[B + 1], P[B + 2]], a), e2 = sub([P[C], P[C + 1], P[C + 2]], a), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-12) continue;
    const s = sub(p, a), u = dot(s, h) / k, w = cross(s, e1), v = dot(d, w) / k, f = dot(e2, w) / k; if (u < 0 || v < 0 || u + v > 1 || f < 0 || f > 1) continue;
    const n = cross(e1, e2); out.push([p[1] + d[1] * f, Math.abs(n[1]) / (Math.hypot(...n) || 1), (g.mat[(A / 3) * 4 + 3] + g.mat[(B / 3) * 4 + 3] + g.mat[(C / 3) * 4 + 3]) / 765]);
  }
  return out;
}
// Ce que le chat (tel que dessiné) perce du meuble g posé en pose. y0 : la hauteur du coussin où il s'enfonce, s'il y en a un.
function through(actor, out, g, pose, y0 = null) {
  const cy = Math.cos(out.yaw), sy = Math.sin(out.yaw), ca = Math.cos(pose.a), sa = Math.sin(pose.a), at = actor.rig.at, bad = [];
  const local = ([x, y, z]) => { const X = out.x + (x * cy + z * sy) * U - pose.x, Z = -out.z + (z * cy - x * sy) * U + pose.z; return [X * ca - Z * sa, out.y + y * U - (pose.y || 0), X * sa + Z * ca]; };
  for (const [part, names] of Object.entries(LINES)) { const pts = names.filter((k) => at[k]).map((k) => local(at[k])); for (let j = 1; j < pts.length; j++) for (const [y, flat, soft] of pierced(g, pts[j - 1], pts[j])) if (y0 == null || Math.abs(y - y0) > (soft > 0.25 ? 0.3 : flat > 0.45 ? 0.22 : 0)) bad.push(part + ' à ' + y.toFixed(2)); }
  return bad;
}

for (const [k, id] of Object.keys(SEATS).entries()) test('rien ne traverse : ' + id, () => {
  const g = SHAPES[id](), free = [(0.4 + k * 0.41) % 3.1, -((0.7 + k * 0.47) % 3.1)]; // (de travers aussi : d'autres angles pour chaque meuble)
  for (const a of [0, Math.PI / 2, -Math.PI / 2, Math.PI, ...free]) { const pose = { x: 0, z: 0, a, y: 0 }, S = seatsOf(id, pose); for (const kind of ['sit', 'lie']) S[kind].forEach((seat, n) => { for (const weight of free.includes(a) ? [3] : [0, 3]) for (const pz of kind === 'lie' ? ['sleep', 'sit'] : ['sit']) {
    const actor = createActor(LOOK, { rand: rnd(9) }), c = { x: seat.x, y: seat.y, z: seat.z, pose: pz, left: false, moving: false, on: id, air: false, jump: null, face: seat.face, seat }; actor.dress({ weight });
    for (let i = 0; i < 150; i++) { const out = actor.update(1 / 30, c, { eye: [0, 4.4, -6] }); if (i >= 90 && i % 12 === 0) assert.deepEqual(through(actor, out, g, pose, seat.y), [], [id, 'angle ' + Math.round((a * 180) / Math.PI), kind, n, pz, weight].join(' ')); }
  } }); }
});

// Sa journée : il va jusqu'au meuble, et s'en sert.
const LIFE = [['table:basse', 14], ['table:ronde', 14], ['table:bureau', 14], ['floor:gamelle', 15], ['floor:griffoir', 15], ['floor:plante', 15], ['floor:laine', 15]];
for (const [id, hour] of LIFE) if (SHAPES[id]) test('rien ne traverse quand il s’en sert : ' + id, () => {
  const g = SHAPES[id](), sim = createCat({ x: -3, z: 1.2, rand: rnd(), hour: () => hour + 0.3 }), E = createEngine({ at: { [id]: { x: 0.4, z: 3.6, a: 0, y: 0 } }, wall: {}, win: { u: 0, v: 2.75 } }, { cat: sim }), actor = createActor(LOOK, { rand: rnd(9) }), bad = new Map();
  for (let i = 0; i < 24 * 30; i++) { E.step(1 / 30); const c = E.cat(), out = actor.update(1 / 30, c, { eye: [0, 4.4, -6] }); if (i > 12 * 30 && i % 7 === 0 && !c.moving && !c.air) for (const b of through(actor, out, g, E.world.pose(id), c.on === id ? c.y : null)) bad.set(b.split(' ')[0], (bad.get(b.split(' ')[0]) || 0) + 1); }
  assert.deepEqual([...bad], [], id);
});
