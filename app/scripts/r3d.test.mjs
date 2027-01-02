// La pièce en volume : ce qui se vérifie sans carte graphique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '../src/cat/r3d/pace.js';

// Un appareil imaginaire : ms(finesse, image) donne la durée d'une image.
function live(ms, frames, level = 0) {
  const log = []; let l = level; const p = createPace({ levels: 4, level, set: (n) => { l = n; log.push(n); } });
  for (let i = 0; i < frames; i++) p.tick(ms(l, i));
  return { level: l, log };
}
test('finesse : un appareil à l’aise garde la plus belle', () => assert.deepEqual(live(() => 16.7, 6000).log, []));
test('finesse : quelques à-coups ne la font pas baisser', () => assert.deepEqual(live((l, i) => (i % 40 < 2 ? 120 : 16.7), 6000).log, []));
test('finesse : un appareil qui peine descend juste ce qu’il faut, vite, puis se stabilise', () => {
  const need = [30, 24, 16.7, 16.7], r = live((l) => need[l], 300); assert.equal(r.level, 2); assert.deepEqual(r.log, [1, 2]);
  const long = live((l) => need[l], 40000); assert.ok(long.log.length < 12, 'ne fait pas le yoyo : ' + long.log.join(' ')); assert.ok([1, 2].includes(long.level));
});
test('finesse : très lent, il saute un cran', () => assert.deepEqual(live((l) => [60, 50, 16.7, 16.7][l], 200).log, [2]));
test('finesse : bridé à 30 images par seconde, il garde la plus belle', () => { const r = live(() => 33.3, 4500); assert.equal(r.level, 0); assert.deepEqual(r.log, [1, 2, 3, 0]); assert.ok(live(() => 33.3, 40000).log.length <= 12); });
test('finesse : quand c’est le processeur qui peine, l’image reste nette', () => {
  const run = (share) => { let l = 0; const p = createPace({ levels: 4, set: (n) => { l = n; } }); for (let i = 0; i < 3000; i++) p.tick(22, 22 * share); return l; };
  assert.equal(run(0.65), 1); assert.equal(run(0.2), 0); // (au bout du compte : baisser ne servait à rien, il est revenu à la plus belle)
  let l = 0; const p = createPace({ levels: 4, set: (n) => { l = n; } }); for (let i = 0; i < 1200; i++) p.tick([40, 30, 22, 16.7][l], 5); assert.equal(l, 3); // (la carte graphique peine : il descend)
});
test('finesse : après un mauvais moment, il remonte', () => { const r = live((l, i) => (i < 400 ? 40 : 16.7), 4000); assert.equal(r.level, 0); });

// ---------- Le chat, quand les images arrivent lentement ou par à-coups ----------
import { createActor } from '../src/cat/r3d/actor.js';
import { seatsOf } from '../src/cat/r3d/seats.js';
import { createCat } from '../src/cat/catSim.js';
import { createEngine } from '../src/cat/engine.js';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';

const rnd = (s = 3) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const PACES = { '60 par seconde': () => 1 / 60, '30 par seconde': () => 1 / 30, '12 par seconde': () => 1 / 12, '10 par seconde': () => 0.1, 'par à-coups': (i) => [0.016, 0.1, 0.03, 0.25, 0.008][i % 5] };
// Le chat arrive en marchant, saute sur le canapé et s'y assoit ; on suit son corps image par image.
function sitting(step, seconds = 16, a = 0) {
  const id = 'sofa:velours', goal = (h, ctx) => { const p = seatsOf(id, ctx.at[id]).sit[0]; return { do: 'sofa', pose: 'sit', x: p.x, y: p.y, z: p.z, on: id, face: p.face, foot: p.foot, seat: p }; };
  const sim = createCat({ x: 1.4, z: 2.2, rand: rnd(), hour: () => 13, goal }), E = createEngine({ at: { [id]: { x: -0.7, z: 4.5, a, y: 0 } }, wall: {}, win: { u: 0, v: 2.75 } }, { cat: sim }), actor = createActor(lookOf(BASE_LOOK), { rand: rnd(9) });
  let t = 0, i = 0, out = null, low = 9, high = -9, sq = 0; while (t < seconds) { const dt = step(i++); t += dt; E.step(dt); const c = E.cat(); out = actor.update(dt, c, { eye: [0, 4.4, -6] }); assert.ok([out.x, out.y, out.z, out.yaw, out.squash, ...actor.rig.skin].every(Number.isFinite), 'des nombres'); if (c.on && !c.air) { low = Math.min(low, out.y - c.y); high = Math.max(high, out.y - c.y); } sq = Math.max(sq, Math.abs(actor.state.sq)); }
  return { out, c: E.cat(), low, high, sq, seat: seatsOf(id, E.world.pose(id)).sit[0] };
}
for (const [name, step] of Object.entries(PACES)) test('assis sur le canapé, images ' + name + ' : il se pose et ne rebondit pas hors de l’assise', () => {
  const r = sitting(step), S = r.seat; assert.equal(r.c.on, 'sofa:velours'); assert.ok(Math.abs(r.out.x - S.x) < 0.02 && Math.abs(r.out.z - S.z) < 0.02, 'à sa place');
  assert.ok(Math.abs(r.out.y - (S.y - S.sink)) < 0.02, 'enfoncé dans le coussin : ' + r.out.y.toFixed(3)); assert.ok(r.low > -S.sink * 2.2 && r.high < 0.06, `sans rebond fou : ${r.low.toFixed(2)} à ${r.high.toFixed(2)}`); assert.ok(r.sq < 0.2, 'écrasement ' + r.sq.toFixed(2));
});

// ---------- Les gestes, les humeurs, ce qu'il tient ----------
import { ACTS } from '../src/cat/r3d/gestures.js';
const all = (...v) => v.flat(9).every(Number.isFinite), gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const still3 = (o) => ({ x: 0, y: 0, z: 2, pose: 'front', left: false, moving: false, on: null, air: false, face: 0, ...o });
// Le chat vit quelques secondes devant nous ; chaque image donne des nombres, et son corps ne saute jamais d'une image à l'autre.
function live3(c, seconds, env = {}, each = null, A = createActor(lookOf(BASE_LOOK), { rand: rnd(5) })) {
  let o = null, was = null, most = 0; for (let t = 0; t < seconds; t += 1 / 60) {
    o = A.update(1 / 60, typeof c === 'function' ? c(t) : c, { eye: [0, 4.4, -6], ...env }); assert.ok(all(o.x, o.y, o.z, o.yaw, o.lid, o.mouth, o.glad, o.gaze, [...A.rig.skin]), 'des nombres');
    const now = [...A.rig.at.handL, ...A.rig.at.handR, ...A.rig.at.head]; if (was && t > 0.1) for (let i = 0; i < now.length; i++) most = Math.max(most, Math.abs(now[i] - was[i])); was = now; if (each) each(t, o, A);
  }
  return { o, A, most };
}
test('il prend sa tasse à deux pattes, sans à-coup, puis la repose en partant', () => {
  let near = 0; const r = live3(still3({ cup: true }), 11, {}, (t, o, A) => { if (t > 2) { const m = o.held.mug; assert.ok(m && m.k > 0.99, 'il la tient'); for (const h of ['handL', 'handR']) near = Math.max(near, gap(A.rig.at[h], m.p)); } });
  assert.ok(near < 23, 'les pattes sur la tasse : ' + near.toFixed(1)); assert.ok(r.most < 9, 'sans à-coup : ' + r.most.toFixed(1));
  const l = live3((t) => still3({ moving: true, z: 2 + t }), 1.5, {}, null, r.A); assert.ok(!l.o.held.mug || l.o.held.mug.k < 0.02, 'il ne marche pas avec');
});
test('il écrit sur sa table : la page dessus, le crayon qui avance, ligne après ligne', () => {
  const S = seatsOf('table:bureau', { x: 0, z: 4, a: 0, y: 0 }).sit[0], c = still3({ x: S.x, y: S.y, z: S.z, pose: 'sit', on: 'table:bureau', seat: S, work: 'ecrire', desk: [0, 1.75, 4], face: S.face }), rows = [];
  live3(c, 14, {}, (t, o) => { if (t < 2) return; const h = o.held; assert.ok(h.page && h.pen && h.ink, 'il tient tout'); assert.ok(all(h.pen.p, h.pen.q, h.page.z)); rows.push(h.ink.rows); });
  assert.ok(Math.max(...rows) >= 5.5 && Math.min(...rows) < 1, 'une page se remplit, puis une autre'); let back = 0; for (let i = 1; i < rows.length; i++) if (rows[i] < rows[i - 1] - 0.01) back++; assert.ok(back <= 2, 'l’encre ne s’efface pas en route : ' + back);
});
test('il gratte son poteau et mange dans sa gamelle, face à l’objet, seulement s’il est à sa portée', () => {
  for (const act of ['scratch', 'eat']) { const near = live3(still3({ act, pose: act === 'eat' ? 'sit' : 'front', watch: [0, 0.6, 1.02] }), 5), far = live3(still3({ act, watch: [0, 0.6, -0.8] }), 5); assert.ok(near.A.state.hold[act].w > 0.98, act); assert.ok(!far.A.state.hold[act] || far.A.state.hold[act].w < 0.02, act + ' : trop loin'); assert.ok(near.most < 11, act + ' : sans à-coup, ' + near.most.toFixed(1)); }
});
test('chaque geste part du repos et y revient', () => {
  for (const name of Object.keys(ACTS)) for (const pose of ['front', 'sit', 'sleep']) {
    const base = live3(still3({ pose }), 3), A = base.A; A.state.idle = 1e9; const h0 = [...A.rig.at.handR]; A.play(name, 1); const r = live3(still3({ pose }), ACTS[name].dur + 1.6, {}, null, A);
    assert.ok(r.most < 14, name + ' ' + pose + ' : ' + r.most.toFixed(1)); assert.ok(gap(h0, A.rig.at.handR) < 3, name + ' ' + pose + ' : ses pattes retombent, ' + gap(h0, A.rig.at.handR).toFixed(1)); assert.ok(Math.abs(r.o.y) < 0.05, name + ' : il retombe au sol');
  }
});
test('avec un petit creux, il a les yeux lourds et la tête basse ; repu, il redresse la tête', () => {
  // (le même chat, les mêmes coups d'œil autour de lui : seule l'humeur change)
  const mean = (env) => { const A = createActor(lookOf(BASE_LOOK), { rand: rnd(5) }); A.state.idle = 1e9; let n = 0, head = 0; const { o } = live3(still3({}), 8, env, (t) => { if (t > 2) { n++; head += A.rig.turn.head[5]; } }, A); return { head: head / n, lid: A.state.lid, mouth: o.mouth }; };
  const low = mean({ low: 1 }), fine = mean({ happy: 1 }); assert.ok(fine.head > low.head + 0.06, 'la tête : ' + low.head.toFixed(2) + ' et ' + fine.head.toFixed(2)); assert.ok(low.lid > 0.4 && low.mouth < 0 && fine.lid < 0.1 && fine.mouth > 0.3, 'son visage');
});

// ---------- Il se réveille avant de partir ----------
test('au matin, il se redresse sur son lit, bâille, puis descend ; surpris, il ne traîne pas', () => {
  let h = 5; const at = { 'bed:bois': { x: 0.2, z: 4.6, a: 0, y: 0 } }, sim = createCat({ x: 0, z: 1.4, rand: rnd(), hour: () => h }), E = createEngine({ at, wall: {}, win: { u: 0, v: 2.75 } }, { cat: sim }), run = (s, f) => { for (let i = 0; i < s * 30; i++) { E.step(1 / 30); if (f && f(E.cat(), i / 30) === false) return; } };
  run(14); assert.equal(E.cat().pose, 'sleep'); assert.equal(E.cat().on, 'bed:bois'); const seat = E.cat().seat, y = E.cat().y; h = 8.2; let up = 0, gone = null;
  run(6, (c, t) => { if (c.waking) { up += 1 / 30; assert.equal(c.pose, 'sit'); assert.ok(c.seat && c.seat.x === seat.x && c.seat.z === seat.z && Math.abs(c.y - y) < 0.02, 'là où il dormait'); } if (gone == null && !c.on) gone = t; });
  assert.ok(up > 1.5 && up < 2.4, 'il prend son temps : ' + up.toFixed(2)); assert.ok(gone != null && gone < 5, 'puis il descend : ' + gone);
  h = 5; run(16); assert.equal(E.cat().pose, 'sleep'); E.turn('bed:bois'); let slow = 0; run(1.4, (c) => { if (c.waking) slow++; }); assert.equal(slow, 0, 'surpris, il bondit'); assert.ok(!E.cat().on || E.cat().air);
});

// ---------- Les cadres ----------
import { PICS } from '../src/cat/free.js';
import { PIC_ART } from '../src/cat/r3d/paper.js';
test('chaque cadre a sa peinture, chaque déco murale et chaque tableau de tâches a sa forme ; la photo encadrée ne se pose plus nulle part : elle n’a pas de forme qui tombe', () => {
  assert.deepEqual(Object.keys(PIC_ART).sort(), Object.keys(PICS).filter((id) => !/^(mur|board):/.test(id)).sort());
  for (const id of Object.keys(PICS).filter((x) => /^(mur|board):/.test(x))) assert.ok(SHAPES[id], id);
  assert.equal(shapeOf('obj:cadre'), null); assert.equal(SHAPES['obj:cadre'], undefined);
});

// ---------- Ce qui est sous le doigt ----------
import { pickIn, touchable } from '../src/cat/r3d/pick.js';
import { SHAPES } from '../src/cat/r3d/pieces.js';
import { prismsAt, shapeOf } from '../src/cat/shapes.js';
import { pr } from '../src/cat/view.js';
const TURNS = [0, 1, 2, 3].map((q) => (q * Math.PI) / 2), touch = {}, thing = (id, x, z, a = 0, y = 0) => { touch[id] = touch[id] || SHAPES[id]().parts?.map?.((g) => touchable(g.pos, g.idx)) || [touchable(SHAPES[id]().pos, SHAPES[id]().idx)]; const pose = { x, z, a, y }; return { id, pose, shapes: touch[id], small: id.startsWith('obj:') || id.startsWith('floor:'), prisms: prismsAt(shapeOf(id), pose) }; };
test('le doigt prend ce qu’il voit : le canapé, la lampe posée sur la table, le chat devant', () => {
  const sofa = thing('sofa:velours', 0, 5), table = thing('table:basse', -3.2, 4.5), lamp = thing('obj:lampe', -3.2, 4.5, 0, 1.09), T = [sofa, table, lamp], at = (x, y, z, cat = null) => { const h = pickIn(T, cat, ...pr(x, y, z), 6); return h && h.id; };
  assert.equal(at(0, 0.9, 4.3), 'sofa:velours'); assert.equal(at(-3.2, 1.5, 4.4), 'obj:lampe'); assert.equal(at(-2.5, 1.0, 3.9), 'table:basse'); assert.equal(at(4.5, 3, 6), null);
  assert.equal(at(0, 1, 2, [[0, 1, -2, 0.6]]), 'cat', 'le chat est devant'); assert.equal(at(0, 0.6, 4.1, [[0, 1, -7, 0.5]]), 'sofa:velours', 'le canapé le cache');
});
test('un quart de tour de la chose : le doigt la suit', () => {
  for (const id of ['sofa:chesterfield', 'bed:bois', 'store:haute']) for (const a of TURNS) { const t = thing(id, 0.4, 4.6, a), P = t.prisms.flatMap((p) => p.poly), x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; assert.equal((pickIn([t], null, ...pr(x, 0.55, z), 6) || {}).id, id, id + ' ' + a); }
});
test('ce qui est sous un verre y reste : ni feuille ni flocon ne traverse la vitre', () => {
  // la vitre de chaque objet : la plus grande étendue de son verre, à chaque hauteur
  for (const [id, make] of Object.entries(SHAPES)) { const g = make(); if (!g.glass || id === 'table:verre') continue; const box = [0, 1, 2].map((k) => { let a = 9, b = -9; for (let i = k; i < g.glass.pos.length; i += 3) { a = Math.min(a, g.glass.pos[i]); b = Math.max(b, g.glass.pos[i]); } return [a, b]; });
    // (les montants et le socle entourent la vitre : on ne regarde que ce qui n'a pas leur couleur, entre le bas et le haut)
    const out = new Set(); for (let i = 0; i < g.pos.length; i += 3) { const [x, y, z] = [g.pos[i], g.pos[i + 1], g.pos[i + 2]]; if (y < box[1][0] + 0.1 || y > box[1][1] - 0.06) continue; const over = Math.max(box[0][0] - x, x - box[0][1], box[2][0] - z, z - box[2][1]); if (over > 0.003) out.add([x, y, z].map((q) => q.toFixed(2)).join(' ')); }
    assert.deepEqual([...out].slice(0, 6), [], id + ' : ' + out.size + ' points hors du verre'); }
});

// ---------- Sculpter vite (sdf.js) ----------
import { shapesOf } from '../src/cat/r3d/catBody.js';
import { field, skin } from '../src/cat/r3d/sdf.js';
test('sculpter : près d’un point de sa peau, peu de formes à calculer, et la même distance qu’avec toutes', () => {
  for (const [hair, few] of [['court', 8], ['long', 20]]) for (const W of [0, 3]) {
    const f = field(shapesOf(lookOf({ ...BASE_LOOK, hair }), W), { floor: 0 }), K = skin(f, [-64, -5, -110, 64, 168, 62], 2), n = K.pos.length / 3; let sum = 0;
    for (let i = 0; i < n; i++) { const p = [K.pos[i * 3], K.pos[i * 3 + 1], K.pos[i * 3 + 2]], L = K.list(...p); sum += L.length; assert.equal(f(...p, L), f(...p), `${hair}, poids ${W} : une forme manque en ${p.map(Math.round)}`); }
    assert.ok(sum / n < few, `${hair}, poids ${W} : ${(sum / n).toFixed(1)} formes par point`);
  }
});
