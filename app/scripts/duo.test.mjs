// Les visites (src/cat/duo.js, r3d/duets.js, amis/phrases.js) : le tirage des scènes, leurs places, leurs contacts, et leur fin, toujours.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AFTER, pickSay, SAYS, SCENE } from '../src/amis/phrases.js';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { createDuo, draw, EVERY, isNight, playable, SCENES, sizesOf } from '../src/cat/duo.js';
import { hatRoom } from '../src/cat/duoBrims.js';
import { createEngine } from '../src/cat/engine.js';
import { layoutOf, serialize } from '../src/cat/free.js';
import { growOf } from '../src/cat/grow.js';
import { catById, wearOf } from '../src/cat/home.js';
import { CLOTHES } from '../src/cat/outfit.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { DUETS, NOSE } from '../src/cat/r3d/duets.js';
import { bareOf, clothes, outfit } from '../src/cat/r3d/wear.js';
import { inPoly, prismsAt, shapeOf } from '../src/cat/shapes.js';
import EN from '../src/lang/en.js';
import RU from '../src/lang/ru.js';

const LOOK = lookOf(BASE_LOOK), NAMES = Object.keys(SCENES), rnd = (s) => { s = (s * 7919) % 2147483647; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const room = (at) => layoutOf({ lib: { own: Object.fromEntries(Object.keys(at).map((k) => [k, 1])), set: {}, tint: {}, free: { v: 1, at, wall: {}, win: [0, 2.75] } } });
const FREE = room({ 'sofa:velours': [-2.6, 5.4, 0, 0], 'floor:lampadaire': [4.4, 5.6, 0, 0], 'floor:plante': [-4.8, 2.4, 0, 0] });
const FULL = room({ 'bed:bois': [-4.2, 5.6, 0, 0], 'sofa:velours': [0.2, 5.2, 0, 0], 'floor:lampadaire': [3.0, 5.2, 0, 0], 'floor:plante': [-4.8, 1.8, 0, 0], 'floor:arbre': [4.9, 3.0, 0, 0], 'floor:panier': [-1.7, 2.2, 0, 0], 'table:basse': [0.2, 3.0, 0, 0] });
const worn = (o) => wearOf({ ...Object.fromEntries(CLOTHES.map((c) => [c, 'none'])), ...o });
// Une visite, image par image. o : { st (leurs étapes), L, seed, hour, wear, calm, flat, on, seen, onSave }.
function visit(o = {}) {
  const st = o.st || [3, 3], r = rnd(o.seed || 1), L = o.L || FREE, duo = createDuo({ cats: st.map((s, i) => ({ look: LOOK, stage: s, wear: (o.wear || [])[i] || null, host: o.host == null ? i === st.length - 1 : i === o.host })), hour: () => o.hour ?? 10, rand: r, calm: o.calm, flat: o.flat, on: o.on || {}, seen: o.seen || [] });
  const two = duo.open(L), E = createEngine(L, { cat: two.cat, pal: two.pal, visit: true, onSave: o.onSave }); let t = 0;
  const step = () => { E.step(1 / 60); t += 1 / 60; const env = [duo.env(0), duo.env(1)]; const cues = duo.cues(), pops = duo.pops(); return { env, cues, pops }; };
  const until = (f, s = 40) => { for (let n = 0; n < s * 60; n++) { step(); if (f()) return true; } return false; };
  return { duo, E, L, step, until, now: () => t, idle: () => (duo.start(), until(() => duo.phase() === 'idle' && !duo.scene() && duo.sims.every((x) => !x.busy()), 30)) };
}

test('le tirage : jamais deux fois la même de suite, et tout passe avant de recommencer', () => {
  const r = rnd(3); let seen = [], last = null; const all = ['a', 'b', 'c', 'd', 'e'];
  for (let round = 0; round < 40; round++) { const got = new Set(); for (let i = 0; i < 4; i++) { const d = draw(all, seen, r); assert.notEqual(d.name, last); got.add(d.name); last = d.name; seen = d.seen; } assert.ok(got.size >= 3, [...got].join()); assert.ok(seen.length <= all.length + 1); }
  assert.equal(draw(['a'], ['a'], r).name, null); assert.equal(draw([], [], r).name, null);
  assert.notEqual(draw(all, ['b', 'c'], () => 0).name, 'b', 'la visite suivante commence autrement');
  const count = {}; seen = []; for (let i = 0; i < 1000; i++) { const d = draw(all, seen, r); count[d.name] = (count[d.name] || 0) + 1; seen = d.seen; } for (const k of all) assert.ok(count[k] > 150 && count[k] < 250, k + ' ' + count[k]);
});
test('une scène ne sort que si elle est possible : l’heure, l’âge', () => {
  const at = (hour, st, flat) => playable({ hour, flat, rand: Math.random, cats: st.map((s, i) => sizesOf({ look: LOOK, stage: s, wear: null }, i)) });
  assert.ok(NAMES.length >= 10); assert.ok(isNight(23) && isNight(3) && !isNight(12)); assert.deepEqual(EVERY, [12, 25]);
  for (const n of at(23, [3, 3])) assert.ok(SCENES[n].calm, n + ' la nuit'); assert.ok(at(23, [3, 3]).includes('sieste') && !at(10, [3, 3]).includes('sieste'));
  assert.ok(at(9, [3, 3]).includes('cafe') && !at(15, [3, 3]).includes('cafe')); assert.ok(at(9, [6, 6]).includes('poignee') && !at(9, [6, 5]).includes('poignee')); assert.ok(at(9, [0, 6]).includes('bouh') && !at(9, [4, 6]).includes('bouh'));
  for (const h of [0, 7, 12, 15, 19, 22]) for (const st of [[0, 6], [3, 3], [6, 6]]) assert.ok(at(h, st).length >= 4, h + ' ' + st); assert.ok(at(12, [3, 3], true).every((n) => DUETS[n]) && at(12, [3, 3], true).length >= 3);
});
// Chaque âge avec chaque âge, dans une pièce simple et dans une pièce pleine : elle se termine toujours, et personne n'est dans un meuble.
for (const [what, L] of [['simple', FREE], ['pleine', FULL]]) for (const st of [[3, 3], [0, 6], [6, 0], [0, 0], [6, 6]]) test(`chaque scène se termine : pièce ${what}, âges ${st.join(' et ')}`, () => {
  let played = 0; for (const name of NAMES) for (const seed of [4, 9]) {
    const V = visit({ st, L, seed }); assert.ok(V.idle(), name + ' : l’arrivée ne finit pas'); if (!V.duo.begin(name)) continue; const s = V.duo.scene(), dur = s.plan.dur; let last = -1;
    assert.ok(V.until(() => { const q = V.duo.scene(); if (q && q.name === name) last = q.t; return !q || q.name !== name; }, 45), name + ' ne finit pas'); if (last >= dur - 0.2) played++; assert.equal(V.duo.phase(), 'idle');
    const walls = Object.entries(V.E.world.poses()).filter(([id]) => shapeOf(id) && shapeOf(id).mass > 6).flatMap(([id, p]) => prismsAt(shapeOf(id), p)); for (const p of s.P) assert.ok(!walls.some((w) => w.y0 < 1 && inPoly(w.poly, p.x, p.z)), name + ' : dans un meuble');
  }
  assert.ok(played >= (L === FREE ? 22 : 17), played + ' scènes jouées en entier');
});
test('une caresse en pleine scène : elle s’arrête en douceur, et l’autre ne reste pas à attendre', () => {
  for (const name of NAMES) for (const when of [-1, 0.3, 2]) { const V = visit({ st: [3, 6], seed: 6 }); V.idle(); if (!V.duo.begin(name)) { assert.fail(name + ' : pas de place'); } assert.ok(when < 0 || V.until(() => V.duo.scene() && V.duo.scene().t >= when, 12), name); V.duo.pet(0); let w = 1, jump = 0; const t0 = V.now(); assert.ok(V.until(() => { const s = V.duo.scene(); if (s) { jump = Math.max(jump, w - s.w); w = s.w; } return !s; }, 5), name); assert.ok(V.now() - t0 < 1, name + ' : ' + (V.now() - t0)); if (when > 1) assert.ok(jump < 0.1, name + ' : le geste s’efface d’un coup'); assert.ok(V.until(() => V.duo.sims.every((x) => { const a = x.at(); return !String(a.do).startsWith('duo'); }), 2), name); }
});
test('une longue visite : des scènes toutes les 12 à 25 secondes, jamais la même de suite, et une fin surprise rarement', () => {
  const told = [], ends = [], bags = []; let V; V = visit({ seed: 11, on: { scene: (n) => told.push([V.now(), n]), end: () => ends.push(V.now()), seen: (l) => bags.push(l) } });
  V.duo.start(); V.until(() => false, 300); assert.ok(told.length >= 9 && told.length < 24, told.length + ' scènes en cinq minutes'); for (let i = 1; i < told.length; i++) { assert.notEqual(told[i][1], told[i - 1][1]); assert.ok(told[i][0] - ends[i - 1] >= 11.9, 'trop vite'); assert.ok(told[i][0] - ends[i - 1] < 45, 'trop long'); } assert.ok(new Set(told.map((x) => x[1])).size >= 8); assert.equal(bags.length, told.length);
  assert.match(fs.readFileSync(new URL('../src/cat/duo.js', import.meta.url), 'utf8'), /const RARE = 0\.1;/);
});
test('les museaux et les pattes se rejoignent, à tous les âges, dans les deux sens', () => {
  const U = 0.02, world = (a, st, p) => { const u = U * growOf(st).size, c = Math.cos(a.o.yaw), s = Math.sin(a.o.yaw); return [a.o.x + (p[0] * c + p[2] * s) * u, a.o.y + p[1] * u, a.o.z + (p[0] * s - p[2] * c) * u]; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const [name, bone, far] of [['nez', 'head', 0.13], ['tape', 'hand', 0.24], ['poignee', 'hand', 0.24]]) for (const st of name === 'poignee' ? [[6, 6]] : [[3, 3], [0, 3], [3, 0], [0, 0], [0, 6], [6, 0], [6, 6]]) {
    const V = visit({ st, seed: 5, L: FREE }), as = st.map((s) => ({ A: createActor(LOOK, { rand: rnd(2), grow: growOf(s) }), o: null })); V.idle(); assert.ok(V.duo.begin(name)); let best = Infinity;
    for (let n = 0; n < 60 * 20 && V.duo.scene(); n++) { V.E.step(1 / 60); const c = [V.E.cat(), V.E.pal()]; as.forEach((a, i) => { const m = as[1 - i]; a.o = a.A.update(1 / 60, c[i], V.duo.env(i, m.o ? (v) => world(m, st[1 - i], m.A.rig.on('head', v)) : null)); }); V.duo.cues(); V.duo.pops();
      const s = V.duo.scene(); if (!s || s.t < 0.5) continue; const at = (i) => (bone === 'head' ? [world(as[i], st[i], as[i].A.rig.on('head', NOSE))] : ['handL', 'handR'].map((k) => world(as[i], st[i], as[i].A.rig.at[k]))); best = Math.min(best, Math.max(...[0, 1].map((i) => Math.min(...at(i).map((p) => dist(p, s.M)))))); }
    assert.ok(best < far, `${name} ${st.join('-')} : ${best.toFixed(2)}`);
  }
});
test('chapeaux larges : les mesures sont celles des vraies formes, et les têtes s’écartent', () => {
  for (const [k, it] of Object.entries(catById('hat').items)) { if (!it.wear) continue; const o = outfit(worn({ hat: k })), body = buildCat(LOOK, { weight: 0, bare: bareOf(o) }), g = clothes(body, LOOK, o, 0).geo, h = hatRoom(worn({ hat: k })); let side = 0, front = 0; for (let i = 0; i < g.pos.length; i += 3) { side = Math.max(side, Math.abs(g.pos[i])); front = Math.max(front, g.pos[i + 2]); } assert.ok(h.on, k); assert.ok(h.side >= side - 4, `${k} : ${side.toFixed(1)} de large, prévu ${h.side}`); assert.ok(h.brim >= front - 37 - 4, `${k} : ${front.toFixed(1)} devant, prévu ${h.brim}`); }
  const gap = (wear) => { const V = visit({ seed: 5, wear }); V.idle(); V.duo.begin('photo'); const P = V.duo.scene().P; return Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z); }, big = worn({ hat: 'capeline' }); assert.ok(gap([big, big]) > gap([]) + 0.3); assert.deepEqual(hatRoom(null), { on: false, side: 0, brim: 0 });
});
test('« Réduire les animations » : assis ensemble, sans course ni scène', () => {
  const told = [], V = visit({ calm: true, on: { scene: (n) => told.push(n) } }); V.duo.start(); V.step(); const a = V.duo.at(); V.until(() => false, 60); const b = V.duo.at(); assert.equal(told.length, 0); for (const i of [0, 1]) { assert.equal(b[i].pose, 'sit'); assert.ok(Math.hypot(a[i].x - b[i].x, a[i].z - b[i].z) < 0.3); } assert.ok(Math.hypot(b[0].x - b[1].x, b[0].z - b[1].z) < 2.4);
});
test('un seul chat, ou aucun : la visite marche, et les scènes à deux attendent', () => {
  for (const host of [0, 1]) { const told = [], V = visit({ st: [3], host, on: { scene: (n) => told.push(n) } }); V.duo.start(); V.until(() => false, 60); assert.equal(told.length, 0); assert.equal(V.E.pal(), null); assert.ok(V.E.cat()); V.duo.pet(0); assert.ok(!V.duo.scene()); assert.ok(V.duo.at()[0].x > -7 && V.duo.at()[0].x < 7); }
  const V = visit({ st: [] }); V.duo.start(); V.until(() => false, 5); assert.equal(V.E.cat(), null); assert.ok(!V.duo.busy());
});
test('la visite n’enregistre jamais rien chez moi, même si un chat pousse un objet', () => {
  let saved = 0; const L = room({ 'floor:laine': [0, 2.4, 0, 0], 'floor:gamelle': [1.4, 2.2, 0, 0], 'sofa:velours': [-2.6, 5.4, 0, 0] }), V = visit({ L, seed: 2, onSave: () => { saved++; } }), before = JSON.stringify(serialize(L)); V.duo.start();
  V.E.world.cat.set(0.2, 2.4); V.until(() => false, 90); V.E.flush(); assert.equal(saved, 0); assert.equal(JSON.stringify(serialize(L)), before);
  const hook = fs.readFileSync(new URL('../src/cat/useRoom.js', import.meta.url), 'utf8'), part = hook.slice(hook.indexOf('if (live && !eng.current && P.visit)')), mine = part.slice(0, part.indexOf('if (live && !eng.current) {')); assert.ok(mine.includes('visit: true') && !/onSave|onChange/.test(mine));
  const screen = fs.readFileSync(new URL('../src/amis/Visite.js', import.meta.url), 'utf8'); assert.ok(!/update\(|saveLayout|onSave|onChange|phraseOf|setAccount/.test(screen), 'l’écran d’une visite ne touche pas à mes données');
});
test('chez un ami, on ne touche que les chats', () => {
  const V = visit({ seed: 3 }); V.idle(); let furniture = 0, cats = new Set(); for (let x = 0; x < 560; x += 6) for (let y = 150; y < 420; y += 6) { const h = V.E.hitAt(x, y); if (h) { if (h.kind !== 'cat') furniture++; else cats.add(!!h.pal); } } assert.equal(furniture, 0); assert.equal(cats.size, 2);
});
test('les phrases : traduites, sans rien de mes habitudes, et une annonce pour chaque scène', () => {
  assert.deepEqual(Object.keys(SCENE).sort(), [...NAMES].sort()); for (const k of Object.keys(AFTER)) assert.ok(SCENES[k], k);
  for (const x of [...Object.values(SAYS).flat(), ...Object.values(AFTER).map((a) => a[1]), ...Object.values(SCENE)]) { assert.ok(EN[x], 'anglais : ' + x); assert.ok(RU[x], 'russe : ' + x); for (const L of [EN, RU]) for (const v of x.match(/\{[ab]\}/g) || []) assert.ok(L[x].includes(v), x); }
  for (let i = 0; i < 50; i++) assert.notEqual(pickSay(SAYS.pet, SAYS.pet[1], Math.random), SAYS.pet[1]); assert.ok(pickSay(SAYS.pet, '', () => 0.999));
});
test('le soir : le chat de la maison dort, se lève pour accueillir, et la suite est calme', () => {
  for (const hour of [22.5, 2]) { const told = [], V = visit({ L: FULL, hour, st: [3, 4], seed: 8, on: { scene: (n) => told.push(n) } }); V.step(); assert.equal(V.duo.at()[1].pose, 'sleep'); assert.ok(V.idle(), 'il ne se lève pas'); V.until(() => false, 150); assert.ok(told.length >= 2, told.join()); for (const n of told) assert.ok(SCENES[n].calm, n); }
});
test('un téléphone qui rame : ils marchent au ralenti, mais la scène a lieu', () => {
  for (const st of [[3, 3], [6, 6], [0, 0]]) for (const seed of [3, 7]) { const V = visit({ st, seed }); assert.ok(V.idle()); assert.ok(V.duo.begin('fenetre')); let far = -1; for (let k = 0; k < 12 * 40 && V.duo.scene(); k++) { far = V.duo.scene().t; V.E.step(1 / 12); V.duo.cues(); V.duo.pops(); } assert.ok(far > 8, st + ' : ' + far); assert.equal(V.duo.phase(), 'idle'); }
});
