// Les visites du chat à son tableau de tâches (src/cat/boardVisit.js, boardTalk.js, r3d/looks.js) : quand il y va, où il se met, de quelle
// tâche il parle, ce qu'il en dit, et tout ce qui l'arrête.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, notesOf, openTasks, slotsOf } from '../src/cat/board.js';
import { allTalk, brief, dueOf, nextTalk, pickTask, TALK, TALK_AGED } from '../src/cat/boardTalk.js';
import { boardSpot, createVisits, EVERY, FIRST, LOOKS, targetsOf } from '../src/cat/boardVisit.js';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { createCat, stillPose } from '../src/cat/catSim.js';
import { createEngine } from '../src/cat/engine.js';
import { hangBoard, layoutOf } from '../src/cat/free.js';
import { growOf } from '../src/cat/grow.js';
import { cited, DAILY, GAP, leftToday, readMemory, remember, visited, waitFor } from '../src/cat/memory.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { LOOKING } from '../src/cat/r3d/looks.js';
import { anchorsOf, hiddenAt } from '../src/cat/routine.js';
import { inPoly, shapeOf } from '../src/cat/shapes.js';
import { AGES } from '../src/cat/stages.js';
import { pr } from '../src/cat/view.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const T = '2027-01-10', rnd = (s) => { s = (s * 7919) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const at = (d, h = 9) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime(), plus = (n) => new Date(Date.parse(T) + n * 864e5).toISOString().slice(0, 10);
const task = (id, more) => ({ id, t: 'SECRET ' + id, x: false, d: '2027-01-02', ...more }), make = (...t) => ({ t, h: [], d: {}, m: {} });
const again = (m) => readMemory(JSON.stringify(m)); // l'app fermée, puis rouverte

// ---- De quelle tâche il parle ----
// n visites de suite, quatre par jour ; l'app est fermée entre deux
function days(S, n, { rand = rnd(5), speech = 3, age = 'jeune', hour = 14 } = {}) {
  let m = readMemory(null); const out = [];
  for (let i = 0; i < n; i++) { const day = plus(Math.floor(i / DAILY)), p = nextTalk(S, day, { speech, age, hour, mem: m, rand }); out.push({ ...p, day }); m = again(cited(remember(m, p.text), day, p.task)); }
  return out;
}
test('à tour de rôle, même après avoir fermé l’app : jamais deux fois de suite la même, ni deux fois le même jour', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const S = make(...'abcdefg'.split('').map((id) => task(id))), L = days(S, 60, { rand: rnd(seed) }), said = L.filter((p) => p.task); let was = null;
    for (const p of L) { if (p.task) assert.notEqual(p.task, was); was = p.task; }
    for (const d of new Set(L.map((p) => p.day))) { const q = said.filter((p) => p.day === d).map((p) => p.task); assert.equal(new Set(q).size, q.length, d); }
    for (let i = 0; i + 7 <= said.length; i += 7) assert.equal(new Set(said.slice(i, i + 7).map((p) => p.task)).size, 7, 'toutes y passent avant de recommencer');
    L.forEach((p, i) => { if (i) assert.notEqual(p.text, L[i - 1].text); });
  }
});
test('environ une fois sur trois, il parle du tableau en général', () => { const L = days(make(...Array.from({ length: 9 }, (_, i) => task('t' + i))), 400), n = L.filter((p) => !p.task).length / 400; assert.ok(n > 0.25 && n < 0.42, n); });
test('d’abord un rappel d’aujourd’hui, puis une tâche récente, puis les autres', () => {
  const S = make(task('vieux'), task('neuf', { d: T }), task('rappel', { r: { at: at(T, 17) } }), task('autre')); let m = readMemory(null); const out = [];
  for (let i = 0; i < 4; i++) { const tk = pickTask(S, T, m, () => 0.9); out.push(tk.id); m = again(cited(m, T, tk.id)); } assert.deepEqual(out, ['rappel', 'neuf', 'vieux', 'autre']);
  assert.ok(TALK.due[3].includes(nextTalk(make(S.t[2]), T, { speech: 3, age: 'x', hour: 20, mem: readMemory(null), rand: rnd(2) }).text), 'le soir, il ne dit pas qu’elle peut attendre demain');
});
test('ni « Pas aujourd’hui », ni un rappel d’un autre jour, ni une tâche cochée', () => {
  const S = make(task('z', { z: T }), task('demain', { r: { at: at(plus(1)) } }), task('faite', { x: true }), task('vide', { t: '  ' })); for (let i = 0; i < 30; i++) assert.equal(pickTask(S, T, readMemory(null), rnd(i + 1)), null);
  assert.equal(pickTask(S, plus(1), readMemory(null), () => 0.9).id, 'demain'); assert.equal(pickTask(make(task('z', { z: T })), plus(1), readMemory(null), () => 0.9).id, 'z', 'le lendemain, elle revient');
});
test('le prochain rappel : aujourd’hui, un autre jour, ou plus aucun', () => {
  const due = (r) => dueOf({ r }, T); assert.equal(due(null), null); assert.equal(due({ at: at(T, 8) }), 'today'); assert.equal(due({ at: at(plus(-2)), ev: 120 }), 'today', 'il se répète'); assert.equal(due({ at: at(plus(-1)), ev: 1440 }), 'today');
  assert.equal(due({ at: at(plus(-3)) }), null); assert.equal(due({ at: at(plus(2)), ev: 120 }), 'later'); assert.equal(due({ at: 'x' }), null);
});
test('une seule tâche : jamais deux fois de suite non plus', () => { const L = days(make(task('a')), 40); L.forEach((p, i) => { if (i && p.task) assert.equal(L[i - 1].task, null); }); assert.ok(L.some((p) => p.task)); });

// ---- Ce qu'il dit ----
test('ses phrases : au moins quarante, traduites, courtes, sans reproche, et le nom de la tâche y est', () => {
  const all = allTalk(); assert.ok(all.length >= 40, all.length); assert.equal(new Set(all).size, all.length);
  for (const x of all) { assert.ok(x.length <= 96, x); assert.ok(!/ta faute|à cause de toi|oublié|négligé|paresse|tu devrais|il faut|tu dois|en retard|déçu|toujours pas|encore pas/i.test(x), x); for (const d of [en, ru]) { assert.ok(d[x], x); assert.ok(d[x].length <= 105, d[x]); for (const v of ['{x}', '{n}']) assert.equal(d[x].includes(v), x.includes(v), d[x]); } }
  for (const k of ['task', 'due', 'fresh', 'old', 'evening']) for (const x of Object.values(TALK[k]).flat()) assert.ok(x.includes('{x}'), x);
  for (const k of ['many', 'few', 'one', 'empty']) for (const x of Object.values(TALK[k]).flat()) assert.ok(!x.includes('{x}'), x); for (const a of AGES) for (const x of Object.values(TALK_AGED[a].task).flat()) assert.ok(x.includes('{x}'), x);
});
test('0, 1, 12 et 30 tâches, à tout âge et à tout niveau : toujours quelque chose à dire, et le bon nombre', () => {
  for (const n of [0, 1, 2, 12, 30]) for (const age of AGES) for (const speech of [0, 1, 2, 3]) for (const hour of [8, 20]) for (const p of days(make(...Array.from({ length: n }, (_, i) => task('t' + i))), 16, { speech, age, hour, rand: rnd(n + speech + 3) })) {
    assert.ok(p.text && p.id === 'tableau'); if (p.task) assert.ok(p.vars.x.startsWith('SECRET')); else { assert.equal(p.vars.n, n); assert.ok(!p.text.includes('{x}')); if (n < 2) assert.ok(!p.text.includes('{n}')); if (!n) assert.ok([...Object.values(TALK.empty), ...Object.values(TALK_AGED.boss.empty)].flat().includes(p.text)); }
  }
});
test('un long nom est coupé entre deux mots', () => { assert.equal(brief('Dentiste'), 'Dentiste'); const s = brief('Payer le loyer avant la fin de la semaine, et prévenir le propriétaire'); assert.ok(s.length <= 44 && s.endsWith('…') && !/[\s,]…$/.test(s), s); assert.ok([...brief('🐟'.repeat(90))].length <= 44); assert.equal(brief('a\n  b'), 'a b'); });

// ---- Sa mémoire ----
test('sa mémoire : quatre visites par jour, quatre minutes entre deux, et aucun nom de tâche', () => {
  let m = readMemory(null), now = at(T); for (let i = 0; i < DAILY; i++) { assert.equal(leftToday(m, T), DAILY - i); m = again(visited(m, T, now, 'lecture')); assert.equal(waitFor(m, now + 1000), GAP - 1000); now += GAP; assert.equal(waitFor(m, now), 0); }
  assert.equal(leftToday(m, T), 0); assert.equal(leftToday(m, plus(1)), DAILY); assert.equal(waitFor(m, at(T) - 9e9), 0, 'une horloge qui recule ne le bloque pas'); assert.equal(m.tab.fin, 'lecture');
  const S = make(task('a'), task('b')); for (let i = 0; i < 9; i++) { const p = nextTalk(S, T, { speech: 3, age: 'boss', mem: m, rand: rnd(i + 1) }); m = cited(remember(m, p.text), T, p.task); } assert.ok(!JSON.stringify(m).includes('SECRET'));
  for (const bad of ['', '{"tab":4}', '{"tab":{"n":-3,"cit":"x","tour":[1,null,"a"],"at":"z","der":{}}}', '{"dit":["a"]}']) { const r = readMemory(bad); assert.equal(leftToday(r, T), DAILY, bad); assert.ok(nextTalk(S, T, { speech: 2, mem: r, rand: rnd(3) }).text); }
});

// ---- Où il se met, et comment il y va ----
const ROOMS = {
  vide: {}, lit: { 'bed:bois': [-3.6, 5.6, 0, 0], 'sofa:velours': [1.3, 4.7, 0, 0], 'floor:lampadaire': [4, 5.6, 0, 0], 'table:basse': [1.2, 2.2, 0, 0], 'store:classique': [4.6, 3.2, -Math.PI / 2, 0], 'floor:plante': [-5.4, 2.6, 0, 0], 'floor:gamelle': [-2.2, 1.2, 0, 0] },
  serre: { 'bed:bois': [-4.2, 5.6, 0, 0], 'sofa:velours': [0.2, 5.2, 0, 0], 'floor:lampadaire': [3, 5.2, 0, 0], 'floor:plante': [-4.8, 1.8, 0, 0], 'floor:arbre': [4.9, 3, 0, 0], 'floor:panier': [-1.7, 2.2, 0, 0], 'table:basse': [0.2, 3, 0, 0] },
  bas: { 'store:classique': [-4.6, 7, 0, 0] },
};
const WALLS = { fond: ['b', -4.72, 5.4], droite: ['b', 4.72, 5.4], gauche: ['l', 4, 5.4], cote: ['r', 4.2, 5.4] };
const room = (name, wall = 'fond', k = 'liege') => hangBoard(layoutOf({ lib: { own: Object.fromEntries(Object.keys(ROOMS[name]).map((x) => [x, 1])), set: {}, tint: {}, free: { v: 1, at: ROOMS[name], wall: {}, win: [0, 2.75] } } }), 'board:' + k, WALLS[wall]);
const todo = (n) => { const L = Array.from({ length: n }, (_, i) => 't' + i); return notesOf(L, slotsOf(L)); };
// Une pièce qui vit. o : { name, wall, hour, seed, calm, on, left, wait, busy, no (rien à dire) }
function live(o = {}) {
  const L = room(o.name || 'lit', o.wall, o.k); if (o.at) L.at = o.at; const q = L.wall['board:' + (o.k || 'liege')], r = rnd(o.seed || 1), hour = () => (typeof o.hour === 'function' ? o.hour() : o.hour ?? 13), log = { came: [], said: [], hush: 0 }; let t = 0, talk = false;
  const ask = { on: true, left: () => (o.left ? o.left(log) : 9), wait: () => (o.wait ? o.wait(t, log) : 0), last: () => (log.came.at(-1) || {}).k || null, busy: () => talk || (o.busy ? o.busy(t) : false), came: (k) => log.came.push({ k, t }), say: () => { if (o.no) return false; log.said.push(t); talk = true; return true; }, hush: () => { log.hush++; talk = false; }, notes: todo(6) };
  const V = createVisits({ hour, rand: r, calm: () => !!o.calm, ask: () => (o.hidden && o.hidden(t) ? null : ask) }), s = stillPose(L, null, hour()), cat = V.around(createCat({ x: s.x, y: s.y, z: s.z, on: s.on, pose: s.pose, hour, rand: r, goal: V.goal })), E = createEngine(L, { cat });
  const step = (dt = 1 / 30) => { E.step(dt); t += dt; return E.cat(); }, until = (f, sec, dt) => { const end = t + sec; while (t < end) { const c = step(dt); if (f(c)) return true; } return false; };
  return { V, E, L, q, log, ask, step, until, now: () => t, A: anchorsOf(L.at) };
}
const inside = (E, c) => c.y < 0.05 && !c.air && E.world.ids().find((id) => { const sh = shapeOf(id); return (sh.mass > 2.6 || sh.tall) && E.world.prisms(id).some((p) => p.y0 < 1 && inPoly(p.poly, c.x, c.z)); });
const toBoard = (c, q) => { const x = q.w === 'b' ? q.u : q.w === 'l' ? -6.6 : 6.6, z = q.w === 'b' ? 8 : q.u; return [x - c.x, z - c.z]; };

test('sa place : devant ou juste à côté, de trois quarts dos, là où on le voit, sans cacher le tableau', () => {
  for (const name of Object.keys(ROOMS)) for (const wall of Object.keys(WALLS)) for (const k of ['liege', 'nuage']) {
    const L = room(name, wall, k), q = L.wall['board:' + k], p = boardSpot({ at: L.at, q, k, me: { x: 0, z: 1.4 } }), w = name + ' ' + wall; assert.ok(p, w); const [dx, dz] = toBoard(p, q), d = Math.hypot(dx, dz);
    assert.ok(d > 1 && d < 4.5, `${w} : à ${d.toFixed(1)}`); assert.ok(Math.abs(p.face) > 1.9 && Math.abs(p.face) < 2.7, w); assert.ok(hiddenAt(anchorsOf(L.at), p.x, p.z, p.y) <= 1, w); for (const h of [1.7, 2.6]) assert.equal(hiddenAt(anchorsOf(L.at), p.x, p.z, p.y, h, 0.75), 0, w + ' : son visage est caché'); const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, -dz) - p.face), Math.cos(Math.atan2(dx, -dz) - p.face))); assert.ok(off < 1.1, `${w} : il regarde à côté (${off.toFixed(2)})`);
  }
});
test('aucune place où on le voit : il n’y va pas', () => {
  // (des meubles en rang d'un mur à l'autre : il est devant, le tableau est derrière)
  const L = room('vide'), at = {}; let x = -6.5; for (const id of ['sofa:griffe', 'store:classique', 'sofa:velours', 'store:haute', 'floor:arbre']) { const w = shapeOf(id).w; at[id] = { x: x + w / 2, z: 2.9, a: 0, y: 0 }; x += w; } assert.ok(x > 6, x);
  assert.equal(boardSpot({ at, q: L.wall['board:liege'], k: 'liege', me: { x: 0, z: 1.2 } }), null);
  const R = live({ seed: 3, at, hour: 8 }); R.until(() => false, 200, 1 / 20); assert.equal(R.log.came.length + R.log.said.length, 0); assert.ok(R.E.cat().do !== 'board');
});
test('la visite : il finit, il marche, il regarde, il se tourne, il parle une fois, il repart', () => {
  for (const [name, wall, seed] of [['lit', 'fond', 1], ['lit', 'gauche', 2], ['serre', 'droite', 3], ['serre', 'cote', 4], ['vide', 'fond', 5]]) {
    const R = live({ name, wall, seed }), w = name + ' ' + wall, seen = []; let bad = null, pts = new Set(), face = null;
    while (R.now() < 110 && !(R.log.said.length && !R.V.phase())) { const c = R.step(), ph = R.V.phase(); if (seen.at(-1) !== ph) seen.push(ph); bad = bad || inside(R.E, c); if (ph === 'look' && c.board) pts.add(c.watch.join()); if (ph === 'say') { face = c.face; assert.ok(!c.moving && !c.board, w); } if (ph === 'say' && R.log.said.length === 1 && R.log.said[0] === R.now()) assert.fail(); }
    assert.deepEqual(seen, [null, 'go', 'look', 'turn', 'say', null], w); assert.ok(!bad, `${w} : il traverse ${bad}`); assert.ok(pts.size >= 2, w); assert.ok(Math.abs(face) < 1, w + ' : tourné vers nous'); assert.equal(R.log.said.length, 1); assert.equal(R.log.hush, 1);
    assert.ok(R.log.came[0].t > FIRST[0] && R.log.came[0].t < FIRST[1] + 20, `${w} : ${R.log.came[0].t.toFixed(0)} s`); assert.ok(R.until((c) => c.do !== 'board' && !c.moving && !c.air, 25), w + ' : il retourne à sa journée');
  }
});
test('jamais à l’ouverture, puis toutes les quatre à six minutes, et jamais deux fois de suite la même façon', () => {
  const R = live({ seed: 8 }); R.until(() => R.log.said.length >= 5, 2400, 1 / 20); const C = R.log.came; assert.equal(C.length, 5); assert.ok(C[0].t > FIRST[0]); C.slice(1).forEach((c, i) => { const d = c.t - C[i].t; assert.ok(d > EVERY[0] && d < EVERY[1] + 45, d); assert.notEqual(c.k, C[i].k); });
});
test('quatre par jour au plus, et pas trop tôt après la dernière (même si on vient de rouvrir l’app)', () => {
  const R = live({ seed: 3, left: (l) => Math.max(0, 1 - l.said.length) }); R.until(() => false, 900, 1 / 20); assert.equal(R.log.came.length, 1);
  const Q = live({ seed: 3, wait: (t) => Math.max(0, 150 - t) }); Q.until(() => Q.log.came.length, 300, 1 / 20); assert.ok(Q.log.came[0].t > 150);
});
test('endormi, il n’y va pas : ni la nuit, ni juste avant', () => {
  for (const hour of [22, 3, 6.4, 21.49]) { const R = live({ hour, seed: 4 }); R.until(() => false, 240, 1 / 20); assert.equal(R.log.came.length, 0, 'à ' + hour); assert.equal(R.V.phase(), null); }
  const nap = live({ at: { 'sofa:velours': { x: 1.3, z: 4.7, a: 0, y: 0 } }, hour: 14.5, seed: 2 }); let slept = false; nap.until((c) => { slept = slept || c.pose === 'sleep'; if (c.pose === 'sleep') assert.equal(nap.V.phase(), null); return false; }, 200, 1 / 20); assert.ok(slept); assert.equal(nap.log.came.length, 0);
});
test('on touche à la pièce : il s’arrête, sa bulle s’efface, et il ne parle pas', () => {
  const acts = { choisir: (R) => R.E.select('bed:bois'), deplacer: (R) => { R.E.wall()['board:liege'] = { ...R.q, u: R.q.u + 0.6 }; }, ranger: (R) => { delete R.E.wall()['board:liege']; }, fermer: (R) => { R.ask.on = false; }, arret: (R) => R.V.stop() };
  for (const [n, act] of Object.entries(acts)) for (const phase of ['go', 'look', 'say']) {
    const R = live({ seed: 6 }); assert.ok(R.until(() => R.V.phase() === phase, 90)); const said = R.log.said.length; act(R); const c = R.step(); assert.equal(R.V.phase(), null, n + ' ' + phase); assert.ok(!c.board); assert.equal(R.log.hush, phase === 'say' ? 1 : 0); R.until(() => false, 8); assert.equal(R.log.said.length, said); assert.ok(R.E.cat().do !== 'board', n + ' ' + phase + ' : il repart');
  }
});
test('un meuble qu’on glisse pendant la scène : il s’arrête là', () => { const R = live({ seed: 6 }); assert.ok(R.until(() => R.V.phase() === 'look', 90)); const p = R.E.world.pose('sofa:velours'), [x, y] = pr(p.x, 0.5, p.z); assert.ok(R.E.down(x, y)); R.E.move(x + 30, y); assert.ok(R.E.dragging()); R.step(); assert.equal(R.V.phase(), null); assert.equal(R.log.said.length, 0); });
test('sa bulle dit déjà autre chose : il attend, il ne se coupe pas la parole', () => { let on = false; const R = live({ seed: 2, busy: () => on }); assert.ok(R.until(() => R.V.phase() === 'look', 90)); on = true; assert.ok(R.until(() => R.V.phase() === 'turn', 9)); R.until(() => false, 3); assert.equal(R.log.said.length, 0); on = false; R.until(() => false, 1); assert.equal(R.log.said.length, 1); });
test('rien ne se passe sans tableau, ni pièce cachée', () => { for (const o of [{ hidden: () => true }, {}]) { const R = live(o); if (!o.hidden) R.ask.on = false; R.until(() => false, 120, 1 / 20); assert.equal(R.log.came.length, 0); } });
test('« réduire les animations » : il y va, sans mimique, et il parle quand même', () => { const R = live({ seed: 5, calm: true }); assert.ok(R.until(() => R.V.phase() === 'look', 90)); assert.ok(!R.E.cat().moving); assert.ok(R.until(() => R.log.said.length, 6)); });
test('les post-it qu’il regarde sont sur le tableau, des deux côtés', () => {
  for (const [w, u, v] of Object.values(WALLS)) for (const n of [0, 1, 6, 12]) for (const k of Object.keys(MODELS)) { const P = targetsOf({ w, u, v }, k, todo(n), 5); assert.ok(P.length >= 1 && P.length <= 5); for (const [x, y, z] of P) { assert.ok(Math.abs(y - v) < MODELS[k].h / 2); assert.ok(Math.abs((w === 'b' ? x : z) - u) < MODELS[k].w / 2); } }
  const L = targetsOf({ w: 'l', u: 4, v: 5 }, 'liege', todo(12), 5), B = targetsOf({ w: 'r', u: 4, v: 5 }, 'liege', todo(12), 5); assert.ok(Math.abs(L[0][2] - 4 + (B[0][2] - 4)) < 1e-6, 'les deux murs sont en miroir');
});

// ---- Ses mimiques ----
test('ses quatre façons de regarder : à tout âge, le corps tient, il lève la tête, et il revient à sa pose', () => {
  assert.deepEqual(Object.keys(LOOKING), Object.keys(LOOKS));
  for (const st of [0, 1, 3, 5, 6]) for (const k of Object.keys(LOOKS)) for (const side of [1, -1]) {
    const A = createActor(lookOf(BASE_LOOK), { rand: rnd(3), grow: growOf(st) }), face = -side * 2.35, c = { x: -3.3, y: 0, z: 6.5, pose: 'front', face, moving: false, do: 'board', watch: [-4.7, 5.4, 8] }, mid = [-4.7, 5.4, 8], run = (sec, f) => { let o; for (let t = 0; t < sec; t += 1 / 60) o = A.update(1 / 60, f(t), { eye: [0, 4.4, -6] }); return o; };
    run(2, () => c); const paw = side > 0 ? 'handR' : 'handL', p0 = [...A.rig.at[paw]], dur = LOOKS[k].dur; let far = 0, up = 0;
    for (let t = 0; t < dur; t += 1 / 60) { const o = A.update(1 / 60, { ...c, board: { k, u: t / dur, t, side, at: c.watch, mid } }, { eye: [0, 4.4, -6] }); assert.ok([o.x, o.y, o.z, o.yaw, o.mouth, o.lid, ...A.rig.skin].every(Number.isFinite), `${st} ${k}`); assert.ok(Math.abs(o.y) < 0.5, `${st} ${k} : il s’envole`); far = Math.max(far, Math.hypot(...A.rig.at[paw].map((v, i) => v - p0[i]))); up = Math.min(up, A.rig.turn.head[7] > 0 ? -A.rig.turn.head[7] : 0); }
    if (k !== 'lecture') assert.ok(far > 12, `${st} ${k} : sa patte (${far.toFixed(0)})`); run(1.5, () => ({ ...c, face: 0, watch: null })); const q = A.rig.at[paw], e = Math.hypot(...q.map((v, i) => v - p0[i])); assert.ok(e < 9, `${st} ${k} : il garde la patte en l’air (${e.toFixed(0)})`);
  }
});
