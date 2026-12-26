// Il grandit, en volume : à chaque étape le même squelette, étiré ; ses pieds au sol, ses pattes en vue, son visage au
// repos tel que le joueur l'a choisi, ses gestes à son rythme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { growOf, riseOf } from '../src/cat/grow.js';
import { clonePose, createRig, PF, V } from '../src/cat/r3d/rig.js';
import { POSES } from '../src/cat/r3d/poses.js';

const LOOK = lookOf(BASE_LOOK), ST = [0, 1, 2, 3, 4, 5, 6], gap = (a, b) => V.len(V.sub(a, b));

// ---------- Le squelette ----------
test('à chaque étape, un point de sa peau et ses vêtements suivent le même os, étiré', () => {
  for (const st of ST) { const G = growOf(st), rig = createRig(LOOK, G), P = clonePose(POSES[G.stand]); rig.solve(P);
    for (const [bone, v] of [['chest', [0, 64, 20]], ['head', [15, 79, 29]], ['head', [0, 165, 0]]]) {
      const i = rig.id[bone] * 12, m = rig.skin, q = [0, 1, 2].map((r) => m[i + r * 4] * v[0] + m[i + r * 4 + 1] * v[1] + m[i + r * 4 + 2] * v[2] + m[i + r * 4 + 3]);
      assert.ok(gap(rig.on(bone, v), q) < 0.9, `${st} ${bone} : sur sa peau`); assert.ok(gap(rig.where(P, bone, v), rig.on(bone, v)) < 0.01, `${st} ${bone} : là où la pose le dit`); // (0,9 : sa respiration)
    } }
});
test('le squelette du « Bon compagnon » est au millième près celui d’avant', () => {
  const a = createRig(LOOK), b = createRig(LOOK, growOf(3)); for (const k of ['stand', 'sit', 'sleep', 'desk']) { a.solve(POSES[k]); b.solve(POSES[k]); assert.deepEqual([...b.skin], [...a.skin], k); }
});
test('ses membres gardent leur longueur quel que soit le geste, et s’allongent avec l’âge ; petit, ses bras s’étirent un peu quand il attrape', () => {
  let leg = 0; for (const st of ST) { const G = growOf(st), rig = createRig(LOOK, G), L = []; for (const k of [G.stand, G.sit, 'leap', 'desk']) { rig.solve(POSES[k]); L.push([gap(rig.at.armR, rig.at.foreR), gap(rig.at.thighR, rig.at.shinR)]); }
    for (const [a, t] of L) { assert.ok(Math.abs(t - L[0][1]) < 0.1, st + ' : des jambes rigides'); assert.ok(st > 2 ? Math.abs(a - L[0][0]) < 0.1 : a / L[0][0] < G.soft + 0.01, `${st} : son bras (${(a / L[0][0]).toFixed(3)})`); }
    assert.ok(L[0][0] / Math.min(...L.map((l) => l[0])) < 1.04, st + ' : debout au repos, ses bras ne s’étirent pas');
    if (st < 3) { const X = clonePose(POSES[G.sit]), far = V.add(rig.at.armR, [0, 0, 60]); far.forEach((v, i) => { X.n[PF.hR + i] = v; }); rig.solve(X); const a = gap(rig.at.armR, rig.at.foreR) / L[0][0]; assert.ok(a > G.soft - 0.04 && a < G.soft + 0.02, `${st} : il s’étire de ${a.toFixed(3)}, pas plus de ${G.soft}`); } if (st < 6) { assert.ok(L[0][1] * G.size > leg, st + ' : ses jambes'); leg = L[0][1] * G.size; } }
});

// ---------- Ses postures ----------
import { buildCat } from '../src/cat/r3d/catBody.js';
import { fatten } from '../src/cat/r3d/poses.js';
const skins = new Map(), bodyOf = (W) => { if (!skins.has(W)) skins.set(W, buildCat(LOOK, { weight: W, h: 3.2 })); return skins.get(W); };
// sa peau (ou un habit, dont les poids font 255, 128 ou 64 : catWear.js) dans cette pose : ses points
function posed(rig, B) {
  const n = B.pos.length / 3, out = new Float32Array(n * 3), m = rig.skin;
  for (let i = 0; i < n; i++) { const sum = B.skW[i * 4] + B.skW[i * 4 + 1] + B.skW[i * 4 + 2] + B.skW[i * 4 + 3]; for (let j = 0; j < 4; j++) { const w = B.skW[i * 4 + j] / sum; if (!w) continue; const b = B.skI[i * 4 + j] * 12; for (let r = 0; r < 3; r++) out[i * 3 + r] += w * (m[b + r * 4] * B.pos[i * 3] + m[b + r * 4 + 1] * B.pos[i * 3 + 1] + m[b + r * 4 + 2] * B.pos[i * 3 + 2] + m[b + r * 4 + 3]); } }
  return out;
}
const boneOf = (B, i) => B.bones[B.skI[i * 4]][0], TORSO = new Set(['hips', 'spine', 'chest', 'neck']);
// la part d'une patte qu'on voit de face : les points de la main devant le ventre
function shown(B, p, side) {
  const cell = new Map(), k = (x, y) => Math.round(x / 3) + ':' + Math.round(y / 3); let all = 0, seen = 0;
  for (let i = 0; i < p.length / 3; i++) if (TORSO.has(boneOf(B, i))) { const q = k(p[i * 3], p[i * 3 + 1]); cell.set(q, Math.max(cell.get(q) ?? -99, p[i * 3 + 2])); }
  for (let i = 0; i < p.length / 3; i++) if (boneOf(B, i) === 'hand' + side) { all++; if (p[i * 3 + 2] > (cell.get(k(p[i * 3], p[i * 3 + 1])) ?? -99) - 0.5) seen++; }
  return seen / all;
}
const low = (p) => { let y = 99; for (let i = 1; i < p.length; i += 3) y = Math.min(y, p[i]); return y; };
test('debout et assis, à chaque étape et à chaque poids : posé au sol, sans s’y enfoncer, les deux pattes en vue', () => {
  const bad = []; for (const st of ST) for (const W of [0, 1, 2, 3]) for (const kind of ['stand', 'sit']) {
    const G = growOf(st), rig = createRig(LOOK, G), name = G[kind], P = fatten(clonePose(POSES[name]), name, W), B = bodyOf(W); rig.solve(P, { minY: 0 }); const p = posed(rig, B), y = low(p), at = `étape ${st}, ${kind}, poids ${W}`;
    if (y < -1.8 || y > 1.2) bad.push(`${at} : le plus bas à ${y.toFixed(1)}`);
    for (const s of ['L', 'R']) { const v = shown(B, p, s); if (v < 0.45) bad.push(`${at} : patte ${s} visible à ${Math.round(v * 100)} %`); }
  }
  assert.deepEqual(bad, []);
});
test('chaque étape a sa posture à elle, debout et assis', () => { const seen = new Set(ST.flatMap((st) => [growOf(st).stand, growOf(st).sit])); assert.equal(seen.size, 14); for (const k of seen) assert.ok(POSES[k], k); });

// ---------- Il bouge ----------
import { createActor } from '../src/cat/r3d/actor.js';
import { ACTS } from '../src/cat/r3d/gestures.js';
const rnd = (s = 3) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, eye = [0, 4.4, -6];
const here = (o) => ({ x: 0, y: 0, z: 2, pose: 'front', moving: false, on: null, air: false, face: 0, ...o }), SITS = here({ pose: 'sit' });
const actorOf = (st, s = 5) => createActor(LOOK, { rand: rnd(s), grow: growOf(st) });
const live = (A, c, sec, env = {}, each = null) => { let o = null; for (let t = 0, i = 0; t < sec; t += 1 / 60, i++) { o = A.update(1 / 60, typeof c === 'function' ? c(t) : c, { eye, ...env }); if (each) each(t, o, i); } return o; };
const feet = (A, B) => { const p = posed(A.rig, B); let y = 99; for (let i = 0; i < p.length / 3; i++) if (boneOf(B, i).startsWith('foot')) y = Math.min(y, p[i * 3 + 1]); return y; };

test('debout, surpris, en marche : ses pieds touchent le sol à chaque étape, sans y entrer ni glisser', () => {
  const B = bodyOf(0), bad = []; for (const st of ST) {
    const A = actorOf(st), G = growOf(st), k = 0.02 * G.size, say = (what, y, a, b) => { if (y < a || y > b) bad.push(`étape ${st}, ${what} : ${y.toFixed(1)}`); };
    live(A, here({}), 2, { still: true }); say('debout', feet(A, B), -1, 1); A.frighten(3); live(A, here({}), 1.2, { still: true }); say('surpris', feet(A, B), -1, 1.4);
    const W = actorOf(st), v = 1.6; live(W, (t) => here({ moving: true, z: 2 - v * t }), 1.5); let slip = 0, was = null, top = -99, low = 99;
    live(W, (t) => here({ moving: true, z: 2 - v * (1.5 + t) }), 1.6, {}, (t, o, i) => { if (i % 3 === 0) { const y = feet(W, B); top = Math.max(top, y); low = Math.min(low, y); } const f = ['L', 'R'].map((s) => W.rig.at['foot' + s]), down = f[0][1] < f[1][1] ? 0 : 1, at = o.z * 1 - Math.cos(o.yaw) * f[down][2] * k; if (was && was.down === down) slip = Math.max(slip, Math.abs(at - was.at)); was = { down, at }; });
    say('en marche, le plus haut', top, -3.6 * G.foot, 1.6); say('en marche, le plus bas', low, -3.6 * G.foot, 1.6); if (slip > 0.02) bad.push(`étape ${st} : le pied posé glisse de ${slip.toFixed(3)}`);
  }
  assert.deepEqual(bad, []);
});
test('au repos, son visage est celui que le joueur a choisi, à toutes les étapes : yeux ouverts, sourire droit', () => {
  for (const st of ST) for (const c of [here({}), SITS]) { const A = actorOf(st); A.state.idle = 1e9; A.state.own = 1e9; let shut = 0, n = 0; live(A, c, 12, { happy: 1 }, (t, o) => { if (t < 1) return; n++; if (o.lid > 0.02) shut++; assert.equal(o.smirk, 0, st + ' : sourire en coin'); assert.equal(o.cool, 0, st + ' : paupières plates'); }); assert.ok(shut / n < 0.12, `${st} : il cligne, rien de plus (${Math.round((100 * shut) / n)} %)`); }
});
test('le Mini-boss plisse les yeux et sourit un court moment, de temps en temps, puis son visage redevient le sien', () => {
  for (const c of [here({}), SITS]) {
    const A = actorOf(6), log = []; let on = 0; live(A, c, 75, { happy: 1 }, (t, o) => { const now = o.smirk > 0.5; if (now && !on) { on = t; log.push({ at: t, lid: 0, cool: 0, dur: 0 }); } const q = log.at(-1); if (now) { q.dur = t - on; q.lid = Math.max(q.lid, o.lid); q.cool = Math.max(q.cool, o.cool); } else on = 0; });
    assert.ok(log.length >= 2 && log.length <= 4, 'combien de fois en 75 s : ' + log.length); assert.ok(log[0].at < 6, 'bientôt après son arrivée : ' + log[0].at.toFixed(1)); for (const q of log) { assert.ok(q.dur > 1.2 && q.dur < 4, 'un court moment : ' + q.dur.toFixed(1)); assert.ok(q.lid > 0.4 && q.cool > 0.8, 'les yeux plissés : ' + q.lid.toFixed(2)); }
  }
  const calm = actorOf(6); live(calm, SITS, 30, { still: true }, (t, o) => assert.ok(o.smirk === 0 && o.cool === 0 && calm.state.lid < 0.02, 'image fixe : rien')); // (« Réduire les animations », les vignettes)
  for (const st of [0, 1, 2, 3, 4, 5]) live(actorOf(st), SITS, 40, {}, (t, o) => assert.equal(o.smirk, 0, 'étape ' + st));
});
test('après une caresse, ou dans un nouvel habit, le boss prend la pose', () => {
  for (const what of [(A) => A.pet(1), (A) => A.dress({})]) { const A = actorOf(6); live(A, SITS, 1); A.state.own = 1e9; what(A); let top = 0; live(A, SITS, 6.5, {}, (t, o) => { top = Math.max(top, o.smirk); }); assert.ok(top > 0.8, 'son sourire : ' + top.toFixed(2)); }
});
test('ses yeux plissés restent rares : ni tout le temps, ni à chaque vêtement qu’on lui essaie', () => {
  const part = (every, s) => { const A = actorOf(6); let shut = 0, n = 0, next = 0; live(A, SITS, s, { happy: 1 }, (t, o) => { if (every && t >= next) { next = t + every; A.dress({}); } n++; if (o.cool > 0.3) shut++; }); return shut / n; };
  const calm = part(0, 240), fitting = part(2.5, 60); assert.ok(calm < 0.14, `au repos, ${Math.round(100 * calm)} % du temps`); assert.ok(fitting < 0.18, `à l’essayage, ${Math.round(100 * fitting)} % du temps`);
});
test('le chaton est maladroit : il perd l’équilibre et se rattrape ; lui seul', () => {
  const n = (st) => { const A = actorOf(st); let k = 0, was = null; live(A, SITS, 70, {}, () => { const a = A.state.act && A.state.act.name; if (a === 'oops' && was !== 'oops') k++; was = a; }); return k; }; assert.ok(n(0) >= 2 && n(1) >= 1, 'les petits'); for (const st of [2, 3, 4, 5, 6]) assert.equal(n(st), 0, 'étape ' + st);
});
test('les gestes du chaton sont vifs, ceux du boss lents et sûrs', () => {
  const dur = (st) => { const A = actorOf(st); live(A, SITS, 1); A.state.idle = 1e9; A.state.own = 1e9; A.play('hello', 1); let t = 0; while (A.state.act && t < 9) { live(A, SITS, 1 / 60); t += 1 / 60; } return t; }, hop = (st) => { const A = actorOf(st); live(A, here({}), 1); A.play('cheer'); let y = 0; live(A, here({}), 3, {}, (t, o) => { y = Math.max(y, o.y / (0.02 * growOf(st).size)); }); return y; };
  const d = ST.map(dur), h = ST.map(hop); for (let i = 1; i < 7; i++) { assert.ok(d[i] > d[i - 1] + 0.05, `durée, étape ${i} : ${d.map((v) => v.toFixed(2))}`); assert.ok(h[i] < h[i - 1] - 0.3, `saut de joie, étape ${i} : ${h.map((v) => v.toFixed(1))}`); }
});
test('chaque geste part du repos et y revient, à chaque étape', () => {
  for (const st of [0, 1, 2, 4, 5, 6]) for (const name of Object.keys(ACTS)) for (const pose of ['front', 'sit', 'sleep']) {
    const A = actorOf(st), c = here({ pose }), at = `${st} ${name} ${pose}`; let most = 0, was = null; const step = () => { A.state.own = 1e9; const now = [...A.rig.at.handL, ...A.rig.at.handR, ...A.rig.at.head]; if (was) for (let i = 0; i < 9; i++) most = Math.max(most, Math.abs(now[i] - was[i])); was = now; }; live(A, c, 3); A.state.idle = 1e9; A.state.own = 1e9; const h0 = [...A.rig.at.handR]; A.play(name, 1);
    const o = live(A, c, ACTS[name].dur / growOf(st).tempo + 1.6, {}, step); assert.ok(most < 16, `${at} : ${most.toFixed(1)}`); assert.ok(gap(h0, A.rig.at.handR) < 3.2, `${at} : ses pattes retombent, ${gap(h0, A.rig.at.handR).toFixed(1)}`); assert.ok(Math.abs(o.y) < 0.05 && o.smirk < 0.01 && A.state.lid < (pose === 'sleep' ? 2 : 0.05), `${at} : tout est retombé (${o.y.toFixed(2)}, ${o.smirk.toFixed(2)}, ${A.state.lid.toFixed(2)})`);
  }
});

// ---------- Son visage, ses vêtements ----------
import { itemOf } from '../src/cat/home.js';
import { forgeCat } from '../src/cat/r3d/forge.js';
const FAST = { h: 3.2, g: 4 }, forge = (st, look = LOOK, wear = null, W = 0) => forgeCat(look, W, wear, FAST, st);
// le contour d'une pastille du visage (kind : 0 et 1, les yeux ; 2, la bouche)
const boxOf = (f, kind) => { const b = [999, -999, 999, -999]; for (let i = 0; i < f.kind.length; i++) if (f.kind[i] === kind) { b[0] = Math.min(b[0], f.pos[i * 3]); b[1] = Math.max(b[1], f.pos[i * 3]); b[2] = Math.min(b[2], f.pos[i * 3 + 1]); b[3] = Math.max(b[3], f.pos[i * 3 + 1]); } return b; };
test('à chaque étape ses yeux gardent la forme choisie ; ils sont seulement plus grands petit, et ses moustaches poussent', () => {
  for (const eyes of ['ronds', 'amande', 'endormis']) { const look = lookOf({ ...BASE_LOOK, eye: eyes }), at = (st) => boxOf(forge(st, look).face, 1), form = ([a, b, c, d]) => (b - a) / (d - c), was = form(at(3)); let big = 99;
    for (const st of ST) { const b = at(st), w = (b[1] - b[0]) * growOf(st).head[0] * growOf(st).size; assert.ok(Math.abs(form(b) / was - 1) < 0.02, `${eyes} ${st} : la même forme`); assert.ok(b[1] - b[0] < big + 0.01, `${eyes} ${st} : pas plus grands qu’avant`); big = b[1] - b[0]; assert.ok(w > 14 && w < 24, `${eyes} ${st} : ${w.toFixed(1)}`); } }
  let long = 0; for (const st of [0, 1, 2, 3, 4, 5, 6]) { const w = forge(st).whiskers.pos; let x = 0; for (let i = 0; i < w.length; i += 3) x = Math.max(x, w[i]); assert.ok(x > long + 0.4, 'ses moustaches, étape ' + st); long = x; }
});
test('sans étape, ou au « Bon compagnon », la forge rend le chat de toujours', () => {
  const flat = (o, at = '', out = {}) => { for (const [k, v] of Object.entries(o || {})) if (ArrayBuffer.isView(v)) out[at + k] = v; else if (v && typeof v === 'object') flat(v, at + k + '.', out); return out; };
  const w = { ...itemOf('hat:bonnet').wear, ...itemOf('glasses:laiton').wear }, a = flat(forgeCat(LOOK, 1, w, FAST)), b = flat(forgeCat(LOOK, 1, w, FAST, 3)); assert.deepEqual(Object.keys(a), Object.keys(b)); for (const k of Object.keys(a)) assert.deepEqual(a[k], b[k], k);
});
test('les verres des lunettes entourent ses yeux à chaque étape, sans se toucher', () => {
  for (const k of ['glasses:laiton', 'glasses:noires']) for (const eyes of ['ronds', 'amande']) for (const st of ST) {
    const F = forge(st, lookOf({ ...BASE_LOOK, eye: eyes }), itemOf(k).wear), g = F.worn.geo.glass.pos, at = `${k} ${eyes} ${st}`; for (const [kind, s] of [[0, -1], [1, 1]]) { const e = boxOf(F.face, kind); let a = 999, b = -999, c = 999, d = -999; for (let i = 0; i < g.length; i += 3) if (g[i] * s > 0) { a = Math.min(a, g[i]); b = Math.max(b, g[i]); c = Math.min(c, g[i + 1]); d = Math.max(d, g[i + 1]); } assert.ok(a < e[0] && b > e[1] && c < e[2] && d > e[3], `${at} : l’œil dépasse`); assert.ok(Math.min(Math.abs(a), Math.abs(b)) > 2.4, at + ' : les verres se touchent'); }
  }
});
test('chaque vêtement tient à chaque étape : les mêmes attaches, rien au loin', () => {
  for (const k of ['suit:astronaute', 'top:costume', 'hat:hautforme', 'legs:jean', 'feet:bottescuir', 'neck:rouge']) { const it = itemOf(k); assert.ok(it && it.wear, k); for (const st of [0, 6]) { const F = forge(st, LOOK, it.wear), rig = createRig(LOOK, growOf(st)); rig.mount(F.worn.mount, F.worn); rig.solve(POSES[growOf(st).stand], { minY: 0 }); const g = F.worn.geo, p = posed(rig, g), n = p.length / 3; assert.ok(n > 20, k); for (let i = 0; i < n; i++) { const y = p[i * 3 + 1]; assert.ok(Math.hypot(p[i * 3], p[i * 3 + 2]) < 130 && y > -4 && y < 270, `${k} ${st} : un point à ${[...p.slice(i * 3, i * 3 + 3)].map((v) => v.toFixed(0))}`); } } }
});

// ---------- Le chat entier (cat3d.js) ----------
import { createCat3D } from '../src/cat/r3d/cat3d.js';
import * as THREE from 'three';
const v3 = () => ({ value: new THREE.Vector3() }), stageOf = () => ({ shared: { uEye: v3(), uPic: { value: null } }, add(p) { p.node = new THREE.Group(); }, remove(p) { p.node = null; }, show(p, on) { if (p.node) p.node.visible = on; } });
const whole = (st, o = {}) => { const K = createCat3D(stageOf(), { rand: rnd(4) }); K.set({ look: LOOK, weight: 0, wear: null, stage: st, ...o }, forge(st, LOOK, o.wear || null)); return K; };
test('dans la pièce, il a la taille de son étape, et ses points sont là où on les voit', () => {
  for (const st of ST) {
    const K = whole(st), G = growOf(st), c = here({}); K.settle(c, { eye }); K.step(1 / 60, c, { eye, still: true }); K.finish(1 / 60, c, { still: true }); const n = K.node(); n.updateMatrixWorld();
    assert.ok(Math.abs(n.scale.x - 0.02 * G.size) < 0.002, 'étape ' + st); const nose = K.actor().rig.on('head', [0, 101, 36]), p = new THREE.Vector3(...nose).applyMatrix4(n.matrixWorld), q = K.atHead([0, 101, 36]); assert.ok(gap([p.x, p.y, -p.z], q) < 0.001, st + ' : son nez');
  }
});
test('il change de corps quand il change d’étape, et seulement alors', () => {
  const K = whole(1), who = { look: LOOK, weight: 0, wear: null }; assert.equal(K.set({ ...who, stage: 1 }), false); assert.ok(K.wears({ ...who, stage: 1 }) && !K.wears({ ...who, stage: 2 })); assert.equal(K.set({ ...who, stage: 2 }, forge(2)), true); assert.equal(K.actor().rig.G, growOf(2));
  const A = K.actor(), back = K.understudy(rnd(2)); assert.notEqual(K.actor(), A); assert.equal(K.actor().rig.G, growOf(2), 'son double a son âge'); back(); assert.equal(K.actor(), A); assert.ok(K.wears({ ...who, stage: 2 }));
  assert.equal(whole(null).wears({ ...who, stage: 3 }), true, 'sans étape : le chat de toujours');
});
test('tout rond et habillé, il ouvre un peu les jambes quand il s’assoit ; nu, mince, moyen ou en jupe, il s’assoit comme toujours', () => {
  const foot = (weight, ...ids) => { const wear = ids.length ? Object.assign({}, ...ids.map((id) => itemOf(id).wear)) : null, K = createCat3D(stageOf(), { rand: rnd(4) }), c = here({ pose: 'sit' }); K.set({ look: LOOK, weight, wear, stage: 0 }, forge(0, LOOK, wear, weight)); K.settle(c, { eye }); K.step(1 / 60, c, { eye, still: true }); return [...K.actor().rig.at.footR, ...K.actor().rig.at.footL].map((v) => +v.toFixed(3)); };
  const bare = foot(3); for (const ids of [['top:tshirt'], ['top:blazer', 'legs:blanc'], ['feet:baskets'], ['suit:abeille']]) { const f = foot(3, ...ids); assert.ok(f[0] > bare[0] + 6 && f[3] < bare[3] - 6, ids.join(' ') + ' : ' + f); }
  for (const ids of [['hat:bonnet', 'neck:rouge'], ['top:chemise', 'legs:plissee'], ['top:pois']]) assert.deepEqual(foot(3, ...ids), bare, ids.join(' ')); for (const W of [0, 2]) assert.deepEqual(foot(W, 'top:blazer', 'legs:blanc'), foot(W), 'poids ' + W);
});
test('le sourire en coin et les yeux plissés arrivent jusqu’à son visage', () => {
  const K = whole(6), c = SITS; let top = 0; K.settle(c, { eye }); const u = K.node() && K.uniforms(); for (let i = 0; i < 60 * 8; i++) { K.step(1 / 60, c, { eye }); if (u.uSmirk.value > top) { top = u.uSmirk.value; assert.ok(u.uCool.value > 0); } } assert.ok(top > 0.9, 'sourire : ' + top); assert.equal(u.uSmirk.value < 1, true);
});

// ---------- Les cadrages (shots.js) ----------
import { AISLES } from '../src/cat/home.js';
import { backOf, frameOf, shotOf, SHOTS } from '../src/cat/shots.js';
import { floorOf } from '../src/cat/r3d/skirt.js';
// Où tombe un point du chat dans l'image : de -1 à 1 si le cadre le montre. slim : la part de la largeur qu'on voit vraiment.
const FAR = 650, put = (s, [x, y, z], slim = 1) => { const a = (s.yaw * Math.PI) / 180, p = (s.pitch * Math.PI) / 180, X = x * Math.cos(a) + z * Math.sin(a) - (s.x || 0), Z = z * Math.cos(a) - x * Math.sin(a), Y = y - s.mid, k = FAR / (FAR - Z * Math.cos(p) - Y * Math.sin(p)); return [(X * k * 2) / (s.box[0] * slim), ((Y * Math.cos(p) - Z * Math.sin(p)) * k * 2) / s.box[1]]; };
const span = (s, p, slim, size) => { let lo = 9, hi = -9, side = 0; for (let i = 0; i < p.length; i += 3) { const [x, y] = put(s, [p[i] * size, p[i + 1] * size, p[i + 2] * size], slim); lo = Math.min(lo, y); hi = Math.max(hi, y); side = Math.max(side, Math.abs(x)); } return { lo, hi, side }; };
const poseIn = (st, name, F, W = 0) => { const G = growOf(st), rig = createRig(LOOK, G); if (F && F.worn) rig.mount(F.worn.mount, F.worn, F.worn.skirt); rig.solve(fatten(clonePose(POSES[name]), name, W), { minY: 0, skirt: floorOf(name, {}) }); return rig; };
test('un cadrage garde la forme de sa place dans la page, à chaque étape ; au « Bon compagnon », il ne bouge pas', () => {
  for (const k of Object.keys(SHOTS)) { assert.equal(frameOf(k, 3), SHOTS[k]); assert.equal(frameOf(k), SHOTS[k]); for (const st of ST) { const s = frameOf(k, st); assert.ok(Math.abs(s.box[0] / s.box[1] - SHOTS[k].box[0] / SHOTS[k].box[1]) < 1e-9, k + st); for (const q of ['yaw', 'pitch', 'pose', 'cam', 'fade']) assert.equal(s[q], SHOTS[k][q], k + st + q); } }
});
test('le chat entier tient dans son cadre à chaque étape, oreilles comprises, debout et couché ; petit, on voit qu’il est petit', () => {
  const bad = []; let was = 0; // (endormi, l'image dépasse de son cadre : over, Cat.web.js)
  for (const st of ST) for (const ears of ['pointues', 'grandes']) for (const W of [0, 3]) {
    const G = growOf(st), look = lookOf({ ...BASE_LOOK, ears }), B = buildCat(look, { weight: W, h: 3.2 }), at = `étape ${st}, ${ears}, poids ${W}`; for (const [shot, pose] of [['full', G.stand], ['full', G.sit], ['back', G.stand], ['sleep', 'sleep']]) { const r = span(frameOf(shot, st), posed(poseIn(st, pose, null, W), B), 1, G.size); const [dn, up, sd] = shot === 'sleep' ? [1.08, 1.25, 1.2] : [1, 1, 1.02]; if (r.lo < -dn || r.hi > up || r.side > sd) bad.push(`${at}, ${shot} ${pose} : ${r.lo.toFixed(2)} à ${r.hi.toFixed(2)}, côté ${r.side.toFixed(2)}`); if (pose === G.stand && shot === 'full' && !W && ears === 'pointues' && st < 6) { assert.ok(r.hi > was + (st < 5 ? 0.01 : -0.02), `${at} : pas plus grand dans l’image (${r.hi.toFixed(2)})`); was = r.hi; assert.ok(r.hi - r.lo > 1.25, at + ' : trop loin'); } }
  }
  assert.deepEqual(bad, []);
});
test('sa tête remplit son portrait de la même façon à chaque étape', () => {
  const B = bodyOf(0), of = (st) => { const p = posed(poseIn(st, growOf(st).stand), B), q = []; for (let i = 0; i < p.length / 3; i++) if (/^head|^ear/.test(boneOf(B, i))) q.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); return span(frameOf('head', st), q, 1, growOf(st).size); }, a = of(3);
  for (const st of ST) { const r = of(st); assert.ok(r.lo > -0.95 && r.hi < 0.98 && r.side < 0.98, `étape ${st} : ${JSON.stringify(r)}`); assert.ok(Math.abs(r.hi - a.hi) < 0.17 && Math.abs(r.side - a.side) < 0.14, `étape ${st} : ${JSON.stringify(r)} contre ${JSON.stringify(a)}`); }
});
test('dans sa vignette, chaque vêtement porté se voit en entier et de près, à chaque étape', () => {
  const bad = []; for (const c of AISLES[1].cats) for (const k of Object.keys(c.items)) { if (k === 'none' || !c.items[k].wear) continue; const id = c.id + ':' + k, name = shotOf(id);
    for (const st of ST) { if (st === 3) continue; const F = forge(st, LOOK, itemOf(id).wear), g = F.worn.geo; let p = posed(poseIn(st, growOf(st).stand, F), g); const r = span(frameOf(name, st), p, c.id === 'suit' ? 0.8 : 0.6, growOf(st).size), back = backOf(frameOf(name, st), 0); if (c.id === 'suit') continue; if (!(r.lo > -1 && r.hi < 1 && r.side < 1)) bad.push(`${id} ${st} coupé : ${r.lo.toFixed(2)} à ${r.hi.toFixed(2)}, côté ${r.side.toFixed(2)}`); if (Math.max((r.hi - r.lo) / 2, r.side) < 0.3 || back !== 1) bad.push(`${id} ${st} trop loin`); } }
  assert.deepEqual(bad, []);
});

// ---------- Dans sa pièce ----------
import { goalAt } from '../src/cat/routine.js';
import { catBalls } from '../src/cat/r3d/pick.js';
// Il est près de ce meuble, comme sa journée l'y met : ce que rend le comédien, une fois installé puis pendant un moment.
const beside = (id, st, each, W = 0, pose = { x: 1, z: 4, a: 0, y: 0 }) => { const g = goalAt(15.5, { at: { [id]: pose }, rug: null, win: null }), c = { ...g, moving: false, air: false, seat: null, face: g.act ? Math.atan2(g.watch[0] - g.x, g.z - g.watch[2]) : g.face }, A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }), u1 = 0.02 * growOf(st).size; A.dress({ weight: W }); for (let i = 0; i < 90; i++) A.update(1 / 30, c, {}); for (let i = 0; i < 200; i++) { const o = A.update(1 / 30, c, {}); each(o, A, (p) => { const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw); return [o.x + (p[0] * cy + p[2] * sy) * u1, o.y + p[1] * u1, o.z + (p[0] * sy - p[2] * cy) * u1]; }, g); } return g; };
test('petit, il s’approche de son poteau : ses pattes le touchent, comme le chat de toujours', () => {
  const near = (st, pose) => { let least = 9, miss = 0; beside('floor:griffoir', st, (o, A, at, g) => { miss = Math.max(miss, A.rig.missed()); for (const k of ['handL', 'handR']) { const p = at(A.rig.at[k]); least = Math.min(least, Math.hypot(p[0] - g.watch[0], p[2] - g.watch[2])); } }, 0, pose); return { least, miss }; };
  for (const pose of [undefined, { x: 1, z: 4, a: Math.PI / 2, y: 0 }]) { const now = near(3, pose); for (const st of ST) { const r = near(st, pose); assert.ok(Math.abs(r.least - now.least) < 0.04, `étape ${st} : ses pattes sont à ${r.least.toFixed(2)} du milieu du poteau, au lieu de ${now.least.toFixed(2)}`); assert.ok(r.miss < now.miss + 1.5, `étape ${st} : il manque ${r.miss.toFixed(1)} (${now.miss.toFixed(1)})`); } }
});
test('petit, il met le nez dans sa gamelle, pas à côté', () => {
  const nose = (st) => { let low = 9, d = 9; beside('floor:gamelle', st, (o, A, at, g) => { const p = at(A.rig.on('head', [0, 97, 42])); if (p[1] < low) { low = p[1]; d = Math.hypot(p[0] - g.watch[0], p[2] - g.watch[2]); } }); return { low, d }; }, now = nose(3);
  for (const st of ST) { const r = nose(st); assert.ok(r.d < now.d + 0.08 && Math.abs(r.low - now.low) < 0.12, `étape ${st} : le nez à ${r.d.toFixed(2)} du milieu, ${r.low.toFixed(2)} du sol (${now.d.toFixed(2)}, ${now.low.toFixed(2)})`); }
});
test('quand il s’approche, il fait de petits pas : ses pieds ne glissent pas', () => {
  const G = growOf(0), g = goalAt(15.5, { at: { 'floor:griffoir': { x: 1, z: 4, a: 0, y: 0 } }, rug: null, win: null }), c = { ...g, moving: false, air: false, seat: null, face: Math.atan2(g.watch[0] - g.x, g.z - g.watch[2]) }, A = createActor(LOOK, { rand: () => 0.4, grow: G }); A.dress({}); for (let i = 0; i < 30; i++) A.update(1 / 30, { ...c, act: null, watch: null }, {});
  let was = null, most = 0, moved = 0, walked = 0; for (let i = 0; i < 60; i++) { const o = A.update(1 / 30, c, {}); if (was) { const v = Math.hypot(o.x - was.x, o.z - was.z) * 30; most = Math.max(most, v); moved += v / 30; if (v > 0.35) walked = Math.max(walked, A.state.walk); } was = o; }
  assert.ok(moved > 0.15, 'il s’est approché de ' + moved.toFixed(2)); assert.ok(most < 1.6, 'trop vite : ' + most.toFixed(2)); assert.ok(walked > 0.3, 'il ne marche pas : ' + walked.toFixed(2));
});
test('on le touche là où il est, à sa taille', () => {
  for (const st of ST) { const G = growOf(st), rig = createRig(LOOK, G), B = bodyOf(0), u1 = 0.02 * G.size; rig.solve(POSES[G.stand], { minY: 0 }); const balls = catBalls(rig.at, rig.turn, { x: 0, y: 0, z: 0, yaw: 0 }, G), p = posed(rig, B); let out = 0, n = 0; for (let i = 0; i < p.length; i += 30) { if (/^tail|^ear/.test(boneOf(B, i / 3))) continue; n++; if (!balls.some(([x, y, z, r]) => Math.hypot(p[i] * u1 - x, p[i + 1] * u1 - y, p[i + 2] * u1 - z) < r * 1.35)) out++; } assert.ok(out / n < 0.05, `étape ${st} : ${Math.round((100 * out) / n)} % de lui hors de portée du doigt`); const top = Math.max(...balls.map((b) => b[1] + b[3])); assert.ok(top < (riseOf(G, 165) * 0.02) * 1.03, `étape ${st} : on le touche au-dessus de sa tête (${top.toFixed(2)})`); }
});
