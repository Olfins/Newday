// Les jupes et les robes, en volume (r3d/skirt.js) : douze panneaux autour de la taille, qui tombent, s'étalent, et se posent sur
// ses jambes. À chaque âge, chaque poids et chaque pose : aucune patte ne traverse le tissu, et rien ne passe sous le sol.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { BASE, growOf } from '../src/cat/grow.js';
import { itemOf } from '../src/cat/home.js';
import { createActor, U } from '../src/cat/r3d/actor.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { fatten, POSES, raised, walkInto } from '../src/cat/r3d/poses.js';
import { clonePose, createRig, PF, V } from '../src/cat/r3d/rig.js';
import { floorOf, PANELS } from '../src/cat/r3d/skirt.js';
import { clothes, outfit } from '../src/cat/r3d/wear.js';

const ST = [0, 1, 2, 3, 4, 5, 6], LOOK = lookOf(BASE_LOOK), wearOf = (...ids) => Object.assign({}, ...ids.map((id) => itemOf(id).wear));
const SKIRTS = { tailleur: ['top:tailleur'], bal: ['top:bal'], pois: ['top:pois'], plissee: ['legs:plissee', 'top:tweed'], folles: ['suit:folles'], palace: ['suit:palace'], minirobe: ['suit:minirobe'] };
const made = new Map(), bodyOf = (W) => { if (!made.has(W)) made.set(W, buildCat(LOOK, { weight: W, h: 3.2 })); return made.get(W); };
const cut = new Map(), sewn = (ids, W, st) => { const k = [ids, W, growOf(st).size].join(); if (!cut.has(k)) cut.set(k, clothes(bodyOf(W), LOOK, outfit(wearOf(...ids)), W, growOf(st))); return cut.get(k); };
// Tous les points d'une forme cousue sur ses os (les poids font 255, ou moins), dans cette pose.
function posed(m, B) {
  const n = B.pos.length / 3, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const sum = B.skW[i * 4] + B.skW[i * 4 + 1] + B.skW[i * 4 + 2] + B.skW[i * 4 + 3]; for (let j = 0; j < 4; j++) { const w = B.skW[i * 4 + j] / sum; if (!w) continue; const b = B.skI[i * 4 + j] * 12; for (let r = 0; r < 3; r++) out[i * 3 + r] += w * (m[b + r * 4] * B.pos[i * 3] + m[b + r * 4 + 1] * B.pos[i * 3 + 1] + m[b + r * 4 + 2] * B.pos[i * 3 + 2] + m[b + r * 4 + 3]); } }
  return out;
}
// Le tissu seul : ses points, ses triangles, et lesquels sont dehors (out), loin des bords.
const cloth = new Map(), clothOf = (C, bones) => {
  if (cloth.has(C)) return cloth.get(C); const g = C.geo, first = bones.findIndex((b) => b[0] === 'k0'), n = g.pos.length / 3, to = new Int32Array(n).fill(-1), keep = [], idx = [], y0 = C.skirt.ring[0][1];
  for (let i = 0; i < n; i++) if (g.skI[i * 4] >= first && g.skW[i * 4]) { to[i] = keep.length; keep.push(i); }
  for (let i = 0; i < g.idx.length; i += 3) { const t = [to[g.idx[i]], to[g.idx[i + 1]], to[g.idx[i + 2]]]; if (t.every((v) => v >= 0)) idx.push(...t); }
  const pick = (a, k) => { const o = new a.constructor(keep.length * k); keep.forEach((i, j) => { for (let e = 0; e < k; e++) o[j * k + e] = a[i * k + e]; }); return o; }, pos = pick(g.pos, 3), nor = pick(g.nor, 3), low = keep.reduce((y, i) => Math.min(y, g.pos[i * 3 + 1]), 99);
  const out = keep.map((_, j) => pos[j * 3] * nor[j * 3] + pos[j * 3 + 2] * nor[j * 3 + 2] > 0 && pos[j * 3 + 1] < y0 - 1 && pos[j * 3 + 1] > low + 2.6);
  const hem = []; keep.forEach((_, j) => { if (pos[j * 3 + 1] <= low + 2.6) hem.push(j); });
  const r = { pos, nor, skI: pick(g.skI, 4), skW: pick(g.skW, 4), idx, out, hem }; cloth.set(C, r); return r;
};
const legs = (B) => { const L = []; for (let i = 0; i < B.pos.length / 3; i++) if (/^(thigh|shin)/.test(B.bones[B.skI[i * 4]][0]) && B.skW[i * 4] > 150 && B.pos[i * 3 + 1] < 34 && B.pos[i * 3 + 1] > 12) L.push(i); return L; }; // (sans les pieds, qui sortent dessous)
// De combien ses jambes dépassent du tissu : pour chaque point de peau, le point du tissu le plus proche, et de quel côté on en est.
function through(B, p, C, q) {
  const N = new Float32Array(q.length); for (let i = 0; i < C.idx.length; i += 3) { const [a, b, c] = [C.idx[i] * 3, C.idx[i + 1] * 3, C.idx[i + 2] * 3], u = [q[b] - q[a], q[b + 1] - q[a + 1], q[b + 2] - q[a + 2]], v = [q[c] - q[a], q[c + 1] - q[a + 1], q[c + 2] - q[a + 2]], m = V.cross(u, v); for (const k of [a, b, c]) for (let e = 0; e < 3; e++) N[k + e] += m[e]; }
  let worst = 0; for (const i of legs(B)) { let best = 1e9, at = -1; for (let j = 0; j < C.out.length; j++) { const d = (q[j * 3] - p[i * 3]) ** 2 + (q[j * 3 + 1] - p[i * 3 + 1]) ** 2 + (q[j * 3 + 2] - p[i * 3 + 2]) ** 2; if (d < best) { best = d; at = j; } } if (at < 0 || !C.out[at] || best > 64) continue;
    if (C.hem.some((j) => Math.hypot(q[j * 3] - p[i * 3], q[j * 3 + 1] - p[i * 3 + 1], q[j * 3 + 2] - p[i * 3 + 2]) < Math.sqrt(best) + 1.8)) continue; // (une cheville qui sort sous l'ourlet)
    const n = V.unit([N[at * 3], N[at * 3 + 1], N[at * 3 + 2]]), d = (p[i * 3] - q[at * 3]) * n[0] + (p[i * 3 + 1] - q[at * 3 + 1]) * n[1] + (p[i * 3 + 2] - q[at * 3 + 2]) * n[2]; worst = Math.max(worst, d); }
  return worst;
}
const LYING = new Set(['sleep', 'loaf', 'rest', 'curl', 'peek', 'eat']); // couché, elle l'enveloppe comme une couverture : ses pattes repliées sont devant elle
const POSE = (G) => [[G.stand, {}], [G.sit, {}], ['desk', {}], ['seat', { seat: true }], ['nest', { seat: true }], ['doze', { seat: true }], ['perch', { seat: true }], ['sleep', {}], ['loaf', { seat: true }], ['rest', { seat: true }], ['curl', { seat: true }], ['peek', { seat: true }], ['eat', {}], ['crouch', {}], ['leap', { air: true }], ['tuck', { air: true }]];

// ---------- Au repos ----------
test('debout au repos, la jupe est exactement celle qui a été cousue, à la hauteur de son âge', () => {
  for (const [name, ids] of Object.entries(SKIRTS)) for (const st of ST) {
    const G = growOf(st), rig = createRig(LOOK, G), C = sewn(ids, 0, st), K = clothOf(C, rig.bones); assert.equal(C.skirt.ring.length, PANELS, name); rig.mount(C.mount, C, C.skirt);
    rig.solve(clonePose(POSES[G.stand]), { minY: 0, skirt: floorOf(G.stand, {}) }); const q = posed(rig.skin, K); let low = 99, wide = 0, low0 = 99, wide0 = 0;
    for (let i = 0; i < q.length; i += 3) { low = Math.min(low, q[i + 1]); wide = Math.max(wide, Math.abs(q[i])); low0 = Math.min(low0, K.pos[i + 1]); wide0 = Math.max(wide0, Math.abs(K.pos[i])); }
    assert.ok(low > 0.6 && Math.abs(low - (low0 * G.hip) / 40) < 3.2, `${name}, étape ${st} : l’ourlet à ${low.toFixed(1)}, attendu vers ${((low0 * G.hip) / 40).toFixed(1)}`); assert.ok(Math.abs(wide / wide0 - 1) < 0.16, `${name}, étape ${st} : large de ${wide.toFixed(1)} pour ${wide0.toFixed(1)}`);
  }
});

// ---------- Rien ne traverse ----------
for (const [name, ids] of Object.entries(SKIRTS)) test('jupe « ' + name + ' » : à chaque âge, chaque poids et chaque pose, aucune jambe ne la traverse, et rien ne passe sous le sol', () => {
  const bad = []; for (const st of ST) for (const W of [0, 3]) {
    const G = growOf(st), rig = createRig(LOOK, G), B = bodyOf(W), C = sewn(ids, W, st), K = clothOf(C, rig.bones); rig.mount(C.mount, C, C.skirt);
    const see = (at, P, o, tol = 1.6) => { rig.solve(P, { minY: 0, ...o }); const q = posed(rig.skin, K), p = posed(rig.skin, B); let low = 99, own = 99; for (let i = 0; i < q.length; i += 3) { assert.ok(Number.isFinite(q[i] + q[i + 1] + q[i + 2]), at); low = Math.min(low, q[i + 1]); } for (let i = 1; i < p.length; i += 3) own = Math.min(own, p[i]); const t = through(B, p, K, q); if (t > tol) bad.push(`${at}, étape ${st}, poids ${W} : une jambe dépasse de ${t.toFixed(1)}`); if (o.skirt.floor != null && at !== 'perch' && low < Math.min(-1.2, own - (LYING.has(at) ? 6 : 2.6))) bad.push(`${at}, étape ${st}, poids ${W} : ${low.toFixed(1)} sous le sol`); };
    for (const [k, c] of POSE(G)) see(k, fatten(clonePose(POSES[k]), k, W), { skirt: floorOf(k, c) }, LYING.has(k) ? 6 : 1.6);
    for (const ph of [0, 0.2, 0.4, 0.6, 0.8]) see('marche ' + ph, walkInto(raised(POSES.stand, G.hip - BASE.hip) === POSES.stand ? clonePose(POSES.stand) : raised(POSES.stand, G.hip - BASE.hip), ph, 1, (26 * G.hip) / BASE.hip, G.hip - BASE.hip), { skirt: floorOf(G.stand, {}) }, 2.2);
  }
  assert.deepEqual(bad.slice(0, 12), [], bad.length + ' défauts');
});
test('ses mains se posent sur la jupe, jamais dedans ; sans jupe, elles ne bougent pas', () => {
  const bad = []; for (const [name, ids] of Object.entries(SKIRTS)) for (const st of ST) for (const W of [0, 2]) { const G = growOf(st), rig = createRig(LOOK, G), C = sewn(ids, W, st), K = clothOf(C, rig.bones); rig.mount(C.mount, C, C.skirt);
    for (const k of [G.stand, G.sit, 'seat', 'nest']) { rig.solve(fatten(clonePose(POSES[k]), k, W), { minY: 0, skirt: floorOf(k, { seat: k === 'seat' || k === 'nest' }) }); const q = posed(rig.skin, K); for (const s of ['L', 'R']) { const h = rig.on('hand' + s, [s === 'L' ? -38 : 38, 52, 2.4]); let best = 99; for (let j = 0; j < K.out.length; j++) if (K.out[j]) best = Math.min(best, V.len(V.sub([q[j * 3], q[j * 3 + 1], q[j * 3 + 2]], h))); if (best < 4.6) bad.push(`${name}, ${k}, étape ${st}, poids ${W} : main ${s} à ${best.toFixed(1)} du tissu`); } } }
  assert.deepEqual(bad.slice(0, 12), [], bad.length + ' défauts');
  const a = createRig(LOOK), b = createRig(LOOK); b.mount({}, {}, null); for (const k of ['stand', 'sit', 'sleep']) { a.solve(POSES[k], { minY: 0 }); b.solve(POSES[k], { minY: 0, skirt: floorOf(k, {}) }); assert.deepEqual([...b.skin], [...a.skin], k); }
});

// ---------- Elle bouge ----------
test('elle suit ses gestes sans à-coup : il marche, s’assoit, se couche, saute ; rien ne saute d’une image à l’autre', () => {
  for (const [name, ids] of [['pois', SKIRTS.pois], ['bal', SKIRTS.bal]]) for (const st of [0, 3, 6]) {
    const G = growOf(st), C = sewn(ids, 0, st), a = createActor(LOOK, { rand: () => 0.37, grow: G }), K = clothOf(C, a.rig.bones), env = { eye: [0, 3, -9] }; a.dress({ mount: C.mount, skirt: C.skirt, fold: 0, twist: 0, weight: 0 });
    let c = { x: 0, y: 0, z: 0, pose: 'stand', moving: false, air: false, on: null, seat: null, face: 0 }, was = null, worst = 0; const dt = 1 / 30; // (vu de son bassin : se lever, c'est déjà un grand geste)
    const run = (n, step) => { for (let i = 0; i < n; i++) { c = { ...c, ...(step ? step(i / n) : null) }; a.update(dt, c, env); const q = posed(a.rig.skin, K), h = a.rig.turn.hips, p = a.rig.at.hips; for (let j = 0; j < q.length; j += 3) { const v = [q[j] - p[0], q[j + 1] - p[1], q[j + 2] - p[2]]; for (let e = 0; e < 3; e++) q[j + e] = h[e] * v[0] + h[3 + e] * v[1] + h[6 + e] * v[2]; } let m = 0; for (let j = 0; j < q.length; j += 3) { assert.ok(Number.isFinite(q[j] + q[j + 1] + q[j + 2])); if (was) m = Math.max(m, Math.hypot(q[j] - was[j], q[j + 1] - was[j + 1], q[j + 2] - was[j + 2])); } worst = Math.max(worst, m); was = q; } };
    run(20); run(60, (t) => ({ moving: true, x: 2 * t, face: null })); run(30, () => ({ moving: false })); run(50, () => ({ pose: 'sit' })); run(60, () => ({ pose: 'sleep' })); run(60, () => ({ pose: 'stand' }));
    assert.ok(worst < 14, `${name}, étape ${st} : un point bouge de ${worst.toFixed(1)} en une image`);
  }
});
test('elle tourne avec lui : quand il pivote vite, elle s’ouvre, puis retombe', () => {
  const C = sewn(SKIRTS.bal, 0, 3), a = createActor(LOOK, { rand: () => 0.37 }), K = clothOf(C, a.rig.bones), wide = () => { const q = posed(a.rig.skin, K); let m = 0; for (let j = 0; j < q.length; j += 3) m = Math.max(m, Math.hypot(q[j], q[j + 2])); return m; }; a.dress({ mount: C.mount, skirt: C.skirt });
  const c = { x: 0, y: 0, z: 0, pose: 'stand', moving: false, air: false, on: null, seat: null, face: 0 }; for (let i = 0; i < 30; i++) a.update(1 / 30, c, {}); const calm = wide(); let most = 0; for (let i = 0; i < 24; i++) { a.update(1 / 30, { ...c, face: 3 }, {}); most = Math.max(most, wide()); } for (let i = 0; i < 90; i++) a.update(1 / 30, { ...c, face: 3 }, {});
  assert.ok(most > calm + 1.5, `elle s’ouvre de ${(most - calm).toFixed(1)}`); assert.ok(Math.abs(wide() - calm) < 1.5, 'elle retombe');
});
