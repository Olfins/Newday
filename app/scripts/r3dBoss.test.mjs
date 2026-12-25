// Les collections Boss en volume (r3d/bossWear.js, bossBits.js, bossHats.js) : ce qu'elles ajoutent à la garde-robe. Le reste (chaque
// vêtement existe, tient à ses os, tient dans sa vignette) est vérifié avec tous les autres : r3dWear, r3dGrow, r3dPortrait.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { growOf } from '../src/cat/grow.js';
import { HATS, itemOf, SUITS } from '../src/cat/home.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { seatsOf } from '../src/cat/r3d/seats.js';
import { clothes, outfit } from '../src/cat/r3d/wear.js';

const LOOK = lookOf(BASE_LOOK), sew = (id, st = 3) => clothes(buildCat(LOOK, { h: 3.2 }), LOOK, outfit(itemOf(id).wear), 0, growOf(st));
const seat = seatsOf('sofa:velours', { x: 0, z: 4, a: 0, y: 0 }).sit[0], AT = { x: 0, y: 0, z: 3, moving: false, air: false, pose: 'stand', on: null, face: 0 };
// La taille d'un os qui porte une pièce (1 : portée ; 0 : rangée), après trois secondes dans cette situation.
const worn = (C, k, c, st = 3) => { const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress(C); for (let i = 0; i < 180; i++) A.update(1 / 60, { ...AT, ...c }, {}); const i = A.rig.id[k] * 12; return Math.hypot(A.rig.skin[i], A.rig.skin[i + 4], A.rig.skin[i + 8]); };

test('la cape et le grand manteau s’enlèvent dès qu’il s’assoit, même par terre ou à sa table, et reviennent debout', () => {
  for (const id of ['suit:opera', 'suit:miniboss', 'suit:minirobe']) {
    const C = sew(id); assert.ok(worn(C, 'x1', {}) > 0.9, id + ' : debout, elle est là');
    for (const [name, c] of Object.entries({ 'par terre': { pose: 'sit' }, 'à sa table': { pose: 'sit', work: 'ecrire' }, 'au salon': { pose: 'sit', on: 'sofa:velours', x: seat.x, y: seat.y, z: seat.z, face: seat.face, seat }, 'penché sur son bol': { act: 'eat', watch: [0, 0, 2.2] }, couché: { pose: 'sleep' } })) assert.ok(worn(C, 'x1', c) < 0.02, id + ' : encore sur ses épaules, ' + name);
  }
  assert.ok(worn(sew('suit:miniboss'), 'x0', { pose: 'sit' }) > 0.9, 'sa chaîne, elle, reste');
});

test('à sa table, il pose son sac Boss (il s’enfoncerait dans le plateau) et le garde partout ailleurs', () => {
  for (const id of ['bag:mallette', 'bag:minaudiere', 'bag:docteur', 'bag:panier']) { const C = sew(id); for (const [name, c, on] of [['debout', {}, 1], ['assis', { pose: 'sit' }, 1], ['à sa table', { pose: 'sit', work: 'ecrire' }, 0]]) { const v = worn(C, 'x1', c); assert.ok(on ? v > 0.9 : v < 0.02, id + ', ' + name + ' : ' + v.toFixed(2)); } }
});

test('debout, sa queue sort par la fente de la cape : elle ne traverse jamais le tissu, à aucun âge', () => {
  for (const id of ['suit:opera', 'suit:miniboss']) for (const st of [0, 3, 6]) {
    const C = sew(id, st), g = C.geo; let seed = 7; const A = createActor(LOOK, { rand: () => (seed = (seed * 16807) % 2147483647) / 2147483647, grow: growOf(st) }), b = A.rig.id.x1, T = [];
    for (let i = 0; i < g.idx.length; i += 3) { const p = [0, 1, 2].map((k) => g.idx[i + k]).filter((v) => g.skI[v * 4] === b).map((v) => [...g.pos.slice(v * 3, v * 3 + 3)]); if (p.length === 3 && Math.max(...p.map((q) => q[1])) < 80) T.push(p); }
    assert.ok(T.length > 100, id + ' : une cape');
    // l'épaisseur du tissu à cet endroit de la cape : son milieu (null : à côté, ou dans la fente)
    const cape = (x, y) => { let z = null; for (const [p, q, r] of T) { const d = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]), u = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / d, v = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / d; if (!(u >= 0 && v >= 0 && u + v <= 1)) continue; const w = p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]); z = z == null ? w : (z + w) / 2; } return z; };
    A.dress(C); for (let f = 0; f < 240; f++) {
      A.update(1 / 30, AT, {}); if (f < 20 || f % 6) continue; const m = A.rig.skin.slice(b * 12, b * 12 + 12), s2 = m[0] ** 2 + m[4] ** 2 + m[8] ** 2; let was = 0;
      const J = Array.from({ length: 12 }, (_, i) => A.rig.at['tail' + i]).filter(Boolean).map((p) => { const d = [0, 1, 2].map((r) => p[r] - m[r * 4 + 3]); return [0, 1, 2].map((k) => (m[k] * d[0] + m[4 + k] * d[1] + m[8 + k] * d[2]) / s2); });
      assert.ok(J.length > 4); for (let i = 0; i + 1 < J.length; i++) for (let k = 0; k < 4; k++) { const p = J[i].map((v, e) => v + (J[i + 1][e] - v) * (k / 4)), z = cape(p[0], p[1]), side = z == null ? 0 : Math.sign(p[2] - z); assert.ok(!(side && was && side !== was), `${id}, étape ${st} : sa queue traverse la cape`); if (side) was = side; }
    }
  }
});

// Ce qu'on voit de ses oreilles, de face, sous ce chapeau : la part qui dépasse du chapeau (1 : comme sans rien).
function earsSeen(id, { st = 3, weight = 0, ears = 'pointues' } = {}) {
  const look = lookOf({ ...BASE_LOOK, ears }), body = buildCat(look, { h: 3.2, weight }), C = clothes(body, look, outfit(itemOf(id).wear), weight, growOf(st)), A = createActor(look, { rand: () => 0.4, grow: growOf(st) });
  A.dress(C); A.weigh?.(weight); A.update(1 / 60, AT, {}); const M = A.rig.skin, ear = new Set(['earL', 'earR'].map((k) => A.rig.id[k])), hid = A.rig.id.head, head = new Set([hid, ...ear, A.rig.id.x2]);
  // un point de la sculpture, sur son os, vu de face (dans le repère de sa tête, au repos : il regarde droit devant)
  const seen = (P, I, W, i) => { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = [0, 0]; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255, b = I[i * 4 + k] * 12; if (w) for (let r = 0; r < 2; r++) q[r] += w * (M[b + r * 4] * p[0] + M[b + r * 4 + 1] * p[1] + M[b + r * 4 + 2] * p[2] + M[b + r * 4 + 3]); } return q; };
  const N = 240, at = ([x, y]) => [Math.round((x + 60) * 2), Math.round((y - 60) * 2)], fill = (grid, P, I, W, idx, ok) => { for (let t = 0; t < idx.length; t += 3) { if (!ok(I[idx[t] * 4])) continue; const [a, b, c] = [0, 1, 2].map((k) => at(seen(P, I, W, idx[t + k]))), d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!d) continue; for (let y = Math.max(0, Math.min(a[1], b[1], c[1])); y <= Math.min(N - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.min(a[0], b[0], c[0])); x <= Math.min(N - 1, Math.max(a[0], b[0], c[0])); x++) { const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / d, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / d; if (u >= 0 && v >= 0 && u + v <= 1) grid[y * N + x] = 1; } } return grid; };
  const E = fill(new Uint8Array(N * N), body.pos, body.skI, body.skW, body.idx, (b) => ear.has(b)), S = fill(new Uint8Array(N * N), body.pos, body.skI, body.skW, body.idx, (b) => b === hid), H = new Uint8Array(N * N);
  fill(H, C.geo.pos, C.geo.skI, C.geo.skW, C.geo.idx, (b) => head.has(b));
  let all = 0, out = 0; for (let i = 0; i < N * N; i++) if (E[i] && !S[i]) { all++; if (!H[i]) out++; } return out / all;
}
// Ce qui perce ce chapeau (négatif : rien) : ear, de combien une oreille sort par son dessus, trait de contour compris ; skull, de combien
// son crâne ressort, vu d'en haut (entre la calotte et le bord).
const NAKED = new Map();
function through(id, { st, weight, ears }) {
  const look = lookOf({ ...BASE_LOOK, ears }), key = ears + weight; if (!NAKED.has(key)) NAKED.set(key, buildCat(look, { h: 3.2, weight }));
  const body = NAKED.get(key), g = clothes(body, look, outfit(itemOf(id).wear), weight, growOf(st)), A = createActor(look, { rand: () => 0.4, grow: growOf(st) }); A.dress(g); A.update(1 / 60, AT, {});
  const M = A.rig.skin, hid = A.rig.id.head, H = [...M.slice(hid * 12, hid * 12 + 12)], s2 = [0, 1, 2].map((k) => H[k] ** 2 + H[4 + k] ** 2 + H[8 + k] ** 2);
  // un point de la sculpture, dans le repère de sa tête
  const inHead = (P, I, W, i) => { const q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255, b = I[i * 4 + k] * 12; if (w) for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * P[i * 3] + M[b + r * 4 + 1] * P[i * 3 + 1] + M[b + r * 4 + 2] * P[i * 3 + 2] + M[b + r * 4 + 3]); } const d = q.map((v, r) => v - H[r * 4 + 3]); return s2.map((s, k) => (H[k] * d[0] + H[4 + k] * d[1] + H[8 + k] * d[2]) / s); };
  // le chapeau vu d'en haut : sa hauteur en chaque point
  const N = 200, at = (v) => (v + 62) * 1.6, top = new Float32Array(N * N).fill(-99), { pos, idx, skI, skW } = g.geo;
  for (let t = 0; t < idx.length; t += 3) {
    if (skI[idx[t] * 4] !== hid) continue; const [a, b, c] = [0, 1, 2].map((k) => { const p = inHead(pos, skI, skW, idx[t + k]); return [at(p[0]), at(p[2]), p[1]]; }), d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!d) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(N - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(N - 1, Math.max(a[0], b[0], c[0])); x++) { const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / d, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) top[y * N + x] = Math.max(top[y * N + x], u * a[2] + v * b[2] + (1 - u - v) * c[2]); }
  }
  const near = (p, r, f, from) => { let v = from; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) v = f(v, top[(Math.round(at(p[2])) + i) * N + Math.round(at(p[0])) + j]); return v; }, peak = near([0, 0, 0], 20, Math.max, -99), E = [A.rig.id.earL, A.rig.id.earR]; let ear = -99, skull = -99;
  for (let i = 0; i < body.pos.length / 3; i++) {
    const b = body.skI[i * 4], w = body.skW[i * 4]; if (!(E.includes(b) && w > 127) && !(b === hid && w > 199)) continue; const p = inHead(body.pos, body.skI, body.skW, i);
    if (b !== hid) { if (near(p, 1, Math.min, 999) > peak - 7) ear = Math.max(ear, p[1] + 1 - near(p, 0, Math.max, -99)); } else if (p[1] > 119.5 && near(p, 2, Math.min, 999) > 100) skull = Math.max(skull, p[1] - near(p, 1, Math.max, -99));
  }
  return { ear, skull };
}
test('ses oreilles dépassent de chaque chapeau de collection, du chaton au Mini-boss, mince ou tout rond', () => {
  const hats = [...Object.keys(HATS).filter((k) => HATS[k].coll).map((k) => 'hat:' + k), ...Object.keys(SUITS).filter((k) => SUITS[k].coll && outfit(SUITS[k].wear).hat).map((k) => 'suit:' + k)]; assert.ok(hats.length >= 9, String(hats));
  for (const id of hats) for (const [st, weight] of [[0, 0], [0, 3], [3, 0], [6, 3]]) for (const [ears, least] of [['pointues', 0.24], ['rondes', 0.08], ['grandes', 0.3], ['lynx', 0.28]]) { const v = earsSeen(id, { st, weight, ears }); assert.ok(v > least, `${id}, étape ${st}, poids ${weight}, oreilles ${ears} : on n’en voit que ${Math.round(v * 100)} %`); }
});
test('aucune oreille ne perce le dessus d’un chapeau de collection, même penché', () => {
  const hats = [...Object.keys(HATS).filter((k) => HATS[k].coll && k !== 'bibi').map((k) => 'hat:' + k), 'suit:capitaine'];
  for (const id of hats) for (const [st, weight] of [[0, 0], [3, 0], [4, 1], [6, 3]]) for (const [ears, most] of [['pointues', 1], ['rondes', 1], ['grandes', 3]]) { const v = through(id, { st, weight, ears }).ear; assert.ok(v < most, `${id}, étape ${st}, poids ${weight}, oreilles ${ears} : l’oreille sort de ${v.toFixed(1)}`); }
});
test('son crâne ne ressort d’aucun chapeau de collection : pas de poil entre le ruban et le bord', () => {
  for (const id of [...Object.keys(HATS).filter((k) => HATS[k].coll).map((k) => 'hat:' + k), 'suit:capitaine', 'suit:opera']) for (const [st, weight] of [[0, 0], [0, 3], [3, 0], [4, 1], [6, 3]]) { const v = through(id, { st, weight, ears: 'pointues' }).skull; assert.ok(v < 0.3, `${id}, étape ${st}, poids ${weight} : le crâne sort de ${v.toFixed(1)}`); }
});
