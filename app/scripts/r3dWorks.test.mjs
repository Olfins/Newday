// Ses six activités du pomodoro, en volume : ce qui se vérifie sans carte graphique. Chacune tourne une minute entière, mince
// ou tout rond : ses pattes atteignent ce qu'il tient, rien ne saute d'une image à l'autre, rien ne traverse ni sa table ni
// lui, et tout tient dans l'image.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { benchOf, mat, table, TOOLS } from '../src/cat/r3d/bench.js';
import { edgeOf, paintAt, PICTURES, roleAt, TOP } from '../src/cat/r3d/crafts.js';
import { forgeCat } from '../src/cat/r3d/forge.js';
import { Q, V } from '../src/cat/r3d/rig.js';
import { itemOf } from '../src/cat/home.js';
import { backOf, placeOf, SHOTS } from '../src/cat/shots.js';
import { WORK_IDS } from '../src/cat/work.js';

const U = 0.02, LOOK = lookOf(BASE_LOOK), rnd = (s = 5) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, gap = (a, b) => V.len(V.sub(a, b));
const points = (g) => { const out = []; for (let i = 0; i < g.pos.length; i += 3) out.push([g.pos[i] / U, g.pos[i + 1] / U, g.pos[i + 2] / U]); return out; }, SHAPE = {}, shape = (k) => SHAPE[k] || (SHAPE[k] = points(TOOLS[k] ? TOOLS[k]() : null));
const scale = (h) => (h.s || [1, 1, 1]).map((v) => v * h.k), put = (h, v) => { const s = scale(h); return V.add(h.p, Q.rot(h.q, [v[0] * s[0], v[1] * s[1], v[2] * s[2]])); };
// Il travaille : each(t, ce que rend le comédien, le comédien), image par image, une fois installé.
function work(id, { weight = 0, seconds = 60, fps = 30, each }) {
  const A = createActor(LOOK, { rand: rnd() }), c = roleAt(id, weight), env = { eye: [0, 4, -12] }; A.dress({ weight }); for (let i = 0; i < 60; i++) A.update(1 / 30, c, env);
  for (let i = 0; i < seconds * fps; i++) { const o = A.update(1 / fps, c, env); each(i / fps, o, A); }
}
// De combien un point est dans sa tête (moins de 0 : dehors) : on le ramène dans le repère de la tête au repos, et on compare à sa
// vraie surface, relevée sur le modèle : à chaque hauteur, dans chaque direction, jusqu'où elle va.
const BASE = forgeCat(LOOK, 0).skin, HEAD = new Map(), bin = (y, x, z) => Math.floor(y / 3) * 100 + Math.floor((Math.atan2(x, z) + Math.PI) / 0.2618), HID = createActor(LOOK).rig.id.head;
for (let i = 0; i < BASE.pos.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (BASE.skI[i * 4 + j] === HID) w += BASE.skW[i * 4 + j]; const [x, y, z] = [BASE.pos[i * 3], BASE.pos[i * 3 + 1], BASE.pos[i * 3 + 2]]; if (w > 200 && y > 88) { const k = bin(y, x, z); HEAD.set(k, Math.max(HEAD.get(k) || 0, Math.hypot(x, z))); } }
const inHead = (A, p) => { const m = A.rig.skin, o = HID * 12, d = [p[0] - m[o + 3], p[1] - m[o + 7], p[2] - m[o + 11]], q = [0, 1, 2].map((c) => m[o + c] * d[0] + m[o + 4 + c] * d[1] + m[o + 8 + c] * d[2]); return q[1] < 90 ? q[1] - 90 : Math.min(q[1] - 89, (HEAD.get(bin(q[1], q[0], q[2])) || 0) - Math.hypot(q[0], q[2])); };
// Ce que chaque patte tient, ou touche, la plupart du temps.
const HANDS = { ecrire: [['handR', 'pen']], pc: [['handL', 'laptop'], ['handR', 'laptop']], lire: [['handL', 'book'], ['handR', 'book']], peindre: [['handR', 'brush'], ['handL', 'palette']], jardiner: [['handR', 'can']], coudre: [['handR', 'needle'], ['handL', 'heart']] };

test('chaque activité du pomodoro a sa scène en volume, son décor et son cadrage', () => {
  for (const id of WORK_IDS) { assert.ok(SHOTS[id] && SHOTS[id].pose === 'sit', id + ' : son cadrage'); assert.ok(benchOf(id).pos.length > 300, id + ' : son décor'); assert.ok(HANDS[id]); const { w, h } = placeOf(id, 170); assert.ok(w > h && w <= 250, id + ' : elle tient sur un petit téléphone'); }
});
for (const id of WORK_IDS) {
  test(id + ' : ses pattes atteignent ce qu’il tient, et rien ne saute', () => {
    for (const weight of [0, 3]) {
      let far = 0, was = null, jump = 0, what = ''; const touch = HANDS[id].map(() => 0); let n = 0;
      work(id, { weight, fps: 60, seconds: 50, each: (t, o, A) => {
        const at = A.rig.at, held = o.held, now = { handL: at.handL, handR: at.handR, head: at.head }; far = Math.max(far, A.rig.missed()); n++;
        for (const [k, h] of Object.entries(held)) { if (!h.p) continue; assert.ok([...h.p, ...h.q, h.k, ...(h.s || [])].every(Number.isFinite), k + ' : des nombres'); assert.ok(TOOLS[k] || k === 'pen', id + ' : ' + k + ' a sa forme'); if (h.k > 0.5) now[k] = h.p; }
        HANDS[id].forEach(([hand, k], i) => { const h = held[k]; if (!h) return; const P = k === 'pen' ? [[0, 6, 0], [0, 10, 0]] : shape(k); let m = 99; for (let j = 0; j < P.length; j += k === 'pen' ? 1 : 3) m = Math.min(m, gap(put(h, P[j]), at[hand])); if (m < 11) touch[i]++; });
        if (was) for (const k of Object.keys(now)) if (was[k]) { const d = gap(was[k], now[k]); if (d > jump) { jump = d; what = k + ' à ' + t.toFixed(1); } } was = now;
      } });
      assert.ok(far < 1.5, `poids ${weight} : à portée de pattes, il manque ${far.toFixed(1)}`); assert.ok(jump < 3.2, `poids ${weight} : ${what} saute de ${jump.toFixed(1)}`); touch.forEach((k, i) => assert.ok(k > n * 0.6, `poids ${weight} : ${HANDS[id][i].join(' et ')} : ${Math.round((100 * k) / n)} %`));
    }
  });
  test(id + ' : rien ne traverse la table, ni lui', () => {
    const T = points(table()), top = Math.max(...T.map((p) => p[1])); assert.ok(Math.abs(top - TOP) < 0.3, 'le dessus de la table : ' + top); for (const [x, y] of points(benchOf(id))) assert.ok(y > TOP - 0.6 || Math.abs(x) > 64, 'le décor est posé dessus : ' + y.toFixed(1));
    const bad = {}, note = (weight, t, k, v) => { const b = (bad[k] ||= { v: 0 }); b.n = (b.n || 0) + 1; if (v > b.v) Object.assign(b, { v, at: `poids ${weight}, à ${t.toFixed(1)}` }); };
    for (const weight of [0, 2]) work(id, { weight, fps: 10, seconds: 45, each: (t, o, A) => {
      const z0 = edgeOf(weight), chest = A.rig.at.chest, over = (p) => p[2] > z0 && p[2] < z0 + 38 && Math.abs(p[0]) < 60;
      for (const [k, h] of Object.entries(o.held)) {
        if (!h.p || h.k < 0.9 || !TOOLS[k]) continue; const P = shape(k); let low = 99, deep = -99;
        for (let j = 0; j < P.length; j += 2) { const p = put(h, P[j]); if (over(p)) low = Math.min(low, p[1]); if (Math.hypot((p[0] - chest[0]) / 15, (p[1] - chest[1]) / 17, (p[2] - chest[2]) / 13) < 1) note(weight, t, k + ' dans son corps', 1); deep = Math.max(deep, inHead(A, p)); }
        if (low < TOP - 1.2) note(weight, t, k + ' sous le dessus de la table', TOP - low); if (deep > 1) note(weight, t, k + ' dans sa tête', deep);
      }
      for (const s of ['handL', 'handR']) { const p = A.rig.at[s]; if (inHead(A, p) > 0) note(weight, t, s + ' dans sa tête', inHead(A, p)); if (over(p) && p[1] < TOP + 3.4) note(weight, t, s + ' dans la table', TOP + 3.4 - p[1]); }
    } });
    assert.deepEqual(Object.entries(bad).map(([k, b]) => `${k} : ${b.n} fois, au pire ${b.v.toFixed(2)} (${b.at})`), []);
  });
}

// ---------- L'image ----------
// Où tombe un point de la scène dans l'image de ce cadrage : de -1 à 1 si le cadre le montre.
const FAR = 650, seen = (s, [x, y, z], back = 1) => { const mid = s.mid + ((back - 1) * s.box[1]) / 2, a = ((s.cam || 0) * Math.PI) / 180, p = (s.pitch * Math.PI) / 180, X = x * Math.cos(a) - z * Math.sin(a) - (s.x || 0), Z = z * Math.cos(a) + x * Math.sin(a), Y = y - mid, k = FAR / (FAR - Z * Math.cos(p) - Y * Math.sin(p)); return [(X * k * 2) / (s.box[0] * back), ((Y * Math.cos(p) - Z * Math.sin(p)) * k * 2) / (s.box[1] * back)]; };
const skinned = (b, m) => { const out = []; for (let i = 0; i < b.pos.length / 3; i += 9) { const p = [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]], q = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = b.skW[i * 4 + j] / 255; if (!w) continue; const o = b.skI[i * 4 + j] * 12; for (let r = 0; r < 3; r++) q[r] += w * (m[o + r * 4] * p[0] + m[o + r * 4 + 1] * p[1] + m[o + r * 4 + 2] * p[2] + m[o + r * 4 + 3]); } out.push(q); } return out; };
test('chaque scène tient entière dans son image, et la remplit', () => {
  const body = [0, 3].map((w) => forgeCat(LOOK, w).skin);
  for (const id of WORK_IDS) {
    const s = SHOTS[id]; let lo = [9, 9], hi = [-9, -9], n = 0; const see = (p, k) => { const q = seen(s, p); for (const i of [0, 1]) { assert.ok(Math.abs(q[i]) < 1, `${id} : ${k} sort du cadre (${q.map((v) => v.toFixed(2))})`); lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i]); } };
    for (const weight of [0, 3]) { const dz = edgeOf(weight); points(mat()).forEach((p, i) => { if (i % 3 === 0) see(p, 'le tapis'); }); for (const g of [table(), benchOf(id)]) points(g).forEach((p, i) => { if (i % 3 === 0) see([p[0], p[1], p[2] + dz], 'le décor'); }); work(id, { weight, fps: 2, seconds: 40, each: (t, o, A) => { for (const [k, h] of Object.entries(o.held)) if (h.p && TOOLS[k] && h.k > 0.9) shape(k).forEach((p, i) => { if (i % 5 === 0) see(put(h, p), k); }); if (n++ % 9 === 0) skinned(body[weight ? 1 : 0], A.rig.skin).forEach((p) => see(p, 'lui')); } }); }
    assert.ok(hi[0] - lo[0] > 1.45 && hi[1] - lo[1] > 1.6, `${id} : elle remplit l’image (${(hi[0] - lo[0]).toFixed(2)} × ${(hi[1] - lo[1]).toFixed(2)})`);
  }
});

test('un grand chapeau ou un costume tient dans l’image de chaque scène : on recule juste assez', () => {
  for (const k of ['hat:bonnet', 'hat:hautforme', 'hat:couronne', 'suit:abeille', 'suit:chevalier', 'suit:licorne', 'suit:astronaute']) {
    const F = forgeCat(LOOK, 0, itemOf(k).wear), W = F.worn, on = { ...LOOK }, parts = [W.geo, W.geo.glass].filter(Boolean); for (const id of WORK_IDS) {
      const A = createActor(on, { rand: rnd() }), c = roleAt(id), env = { eye: [0, 4, -12] }, s = SHOTS[id], back = backOf(s, F.top); A.dress({ weight: 0, mount: W.mount, fold: W.fold, twist: W.twist }); let hi = -9, side = 0; for (let i = 0; i < 40; i++) A.update(1 / 30, c, env);
      for (let i = 0; i < 14; i++) { for (let j = 0; j < 14; j++) A.update(1 / 10, c, env); for (const g of parts) for (const p of skinned(g, A.rig.skin)) { const [x, y] = seen(s, p, back); hi = Math.max(hi, y); side = Math.max(side, Math.abs(x)); } }
      assert.ok(hi < 1 && side < 1, `${k}, ${id} : coupé (haut ${hi.toFixed(2)}, côté ${side.toFixed(2)})`); assert.ok(hi > 0.8, `${k}, ${id} : trop loin (${hi.toFixed(2)})`);
    }
  }
});

// ---------- Sa toile ----------
test('sa toile avance coup de pinceau après coup de pinceau, sous la pointe, puis il en commence une autre', () => {
  assert.ok(PICTURES.length >= 3); for (const P of PICTURES) for (const s of P) assert.ok(s.p.length >= 2 && s.p.flat().every((v) => v >= 0 && v <= 1), 'dans la toile');
  let was = null; const seenAll = new Set(); for (let t = 0; t < 240; t += 0.1) { const a = paintAt(t); seenAll.add(a.n); if (was && was.n === a.n) assert.ok(a.done + a.part >= was.done + was.part - 1e-6, 'rien ne s’efface'); if (a.tip) { const s = PICTURES[a.n][a.done], end = s.p; assert.ok(end && a.part >= 0 && a.part <= 1); } was = a; } assert.equal(seenAll.size, PICTURES.length);
});
