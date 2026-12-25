// Ses activités du pomodoro, en volume : ce qui se vérifie sans carte graphique. Chacune tourne une minute entière, mince
// ou tout rond : ses pattes atteignent ce qu'il tient, rien ne saute d'une image à l'autre, rien ne traverse ni sa table ni
// lui, et tout tient dans l'image. À chaque étape (grow.js) : un chaton a les pattes courtes, sa table est à leur mesure.
// Elles sont nombreuses : ici, celles du jeune chat ; chaque autre âge a son petit fichier (r3dWorksChaton.test.mjs…), qui relance celui-ci avec les
// siennes. Tous ces fichiers tournent en même temps.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { benchOf, mat, table, TOOLS } from '../src/cat/r3d/bench.js';
import { ARMY, CHESS, edgeOf, paintAt, PICTURES, roleAt, TOP } from '../src/cat/r3d/crafts.js';
import { forgeCat } from '../src/cat/r3d/forge.js';
import { REST } from '../src/cat/r3d/glsl.js';
import { createPuffs } from '../src/cat/r3d/puffs.js';
import { Q, V } from '../src/cat/r3d/rig.js';
import { growOf } from '../src/cat/grow.js';
import { FEET, itemOf, SUITS } from '../src/cat/home.js';
import { backOf, frameOf, placeOf, SHOTS, topOf } from '../src/cat/shots.js';
import { cover, COVER, LEAF, leaf, SOFT, WIRE, wire } from '../src/cat/r3d/soft.js';
import { AGES } from '../src/cat/stages.js';
import { WORK_IDS, WORKS_AT } from '../src/cat/work.js';

const AGE = globalThis.WORKS_OF || 'jeune', MINE = WORK_IDS.filter((id) => AGES.find((a) => WORKS_AT[a].includes(id)) === AGE), once = AGE === 'jeune' ? test : () => {}; // (once : ce qui ne dépend pas de l'activité)

const U = 0.02, LOOK = lookOf(BASE_LOOK), rnd = (s = 5) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, gap = (a, b) => V.len(V.sub(a, b));
const points = (g) => { const out = []; for (let i = 0; i < g.pos.length; i += 3) out.push([g.pos[i] / U, g.pos[i + 1] / U, g.pos[i + 2] / U]); return out; }, SHAPE = {}, shape = (k) => SHAPE[k] || (SHAPE[k] = points(TOOLS[k] ? TOOLS[k]() : null));
const scale = (h) => (h.s || [1, 1, 1]).map((v) => v * h.k), put = (h, v) => { const s = scale(h); return V.add(h.p, Q.rot(h.q, [v[0] * s[0], v[1] * s[1], v[2] * s[2]])); };
// Une chose souple n'est pas à plat comme son patron : ses points (un sur n), là où l'étoffe est maintenant.
const now = (k, h, n = 1) => (h.form ? shape(k).filter((_, i) => i % n === 0).map((p) => SOFT[k](p, [0, 1, 0], h.form.f)[0]) : shape(k));
// Il travaille : each(t, ce que rend le comédien, le comédien), image par image, une fois installé.
const STAGES = [0, 1, 2, 3, 4, 5, 6];
function work(id, { weight = 0, seconds = 60, fps = 30, stage = 3, each }) {
  const G = growOf(stage), A = createActor(LOOK, { rand: rnd(), grow: G }), c = roleAt(id, weight, G), env = { eye: [0, 4, -12] }; A.dress({ weight }); for (let i = 0; i < 60; i++) A.update(1 / 30, c, env);
  for (let i = 0; i < seconds * fps; i++) { const o = A.update(1 / fps, c, env); each(i / fps, o, A); }
}
// De combien un point est dans sa tête (moins de 0 : dehors) : on le ramène dans le repère de la tête au repos, et on compare à sa
// vraie surface, relevée sur le modèle : à chaque hauteur, dans chaque direction, jusqu'où elle va.
const BASE = forgeCat(LOOK, 0).skin, HEAD = new Map(), bin = (y, x, z) => Math.floor(y / 3) * 100 + Math.floor((Math.atan2(x, z) + Math.PI) / 0.2618), HID = createActor(LOOK).rig.id.head;
for (let i = 0; i < BASE.pos.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (BASE.skI[i * 4 + j] === HID) w += BASE.skW[i * 4 + j]; const [x, y, z] = [BASE.pos[i * 3], BASE.pos[i * 3 + 1], BASE.pos[i * 3 + 2]]; if (w > 200 && y > 88) { const k = bin(y, x, z); HEAD.set(k, Math.max(HEAD.get(k) || 0, Math.hypot(x, z))); } }
const NECK = createActor(LOOK).rig.bones[HID][2]; // (son articulation, au repos ; à une autre étape, sa tête est étirée depuis là)
const inHead = (A, p) => { const m = A.rig.turn.head, K = A.rig.G.head, d = V.sub(p, A.rig.at.head), q = [0, 1, 2].map((c) => (m[c] * d[0] + m[3 + c] * d[1] + m[6 + c] * d[2]) / K[c] + NECK[c]); return q[1] < 90 ? q[1] - 90 : Math.min(q[1] - 89, (HEAD.get(bin(q[1], q[0], q[2])) || 0) - Math.hypot(q[0], q[2])); };
// Ce que chaque patte tient, ou touche, la plupart du temps.
const HANDS = { ecrire: [['handR', 'pen']], pc: [['handL', 'laptop'], ['handR', 'laptop']], lire: [['handL', 'book'], ['handR', 'book']], peindre: [['handR', 'brush'], ['handL', 'palette']], jardiner: [['handR', 'can']], coudre: [['handR', 'needle'], ['handL', 'heart']],
  ranger: [['handL', 'doudou']], cubes: [['handL', 'cube3']], plier: [['handL', 'couverture'], ['handR', 'couverture']],
  maquette: [['handR', 'coque']],
  agenda: [['handR', 'stylo']], appel: [['handR', 'combine']], comptes: [['handL', 'bourse']],
  signer: [['handL', 'contrat']], visio: [['handL', 'tasse']], echecs: [['handL', 'echiquier']] };

once('chaque activité est vérifiée par un de ces fichiers : aucun âge n’est oublié', () => {
  for (const age of AGES) { const own = WORK_IDS.filter((id) => AGES.find((a) => WORKS_AT[a].includes(id)) === age), name = `r3dWorks${age[0].toUpperCase()}${age.slice(1)}.test.mjs`, file = new URL(name, import.meta.url); if (age === AGE || !own.length) continue; assert.ok(fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(`WORKS_OF = '${age}'`), `${name} manque : personne ne vérifie ${own.join(', ')}`); }
  for (const id of WORK_IDS) assert.ok(AGES.some((a) => WORKS_AT[a].includes(id)), id + ' : aucun âge ne la fait');
});
once('chaque activité du pomodoro a sa scène en volume, son décor et son cadrage', () => {
  for (const id of WORK_IDS) { assert.ok(SHOTS[id] && SHOTS[id].pose === 'sit', id + ' : son cadrage'); assert.ok(benchOf(id).pos.length > 300, id + ' : son décor'); assert.ok(HANDS[id]); const { w, h } = placeOf(id, 170); assert.ok(w > h && w <= 250, id + ' : elle tient sur un petit téléphone'); }
});
for (const id of MINE) {
  for (const stage of STAGES) test(`${id}, étape ${stage} : ses pattes atteignent ce qu’il tient, et rien ne saute`, () => {
    for (const weight of [0, 3]) {
      let far = 0, was = null, jump = 0, what = ''; const touch = HANDS[id].map(() => 0); let n = 0;
      work(id, { weight, stage, fps: 60, seconds: stage === 3 ? 50 : 30, each: (t, o, A) => {
        const at = A.rig.at, held = o.held, here = { handL: at.handL, handR: at.handR, head: at.head }; far = Math.max(far, A.rig.missed()); n++;
        for (const [k, h] of Object.entries(held)) { if (!h.p) continue; assert.ok([...h.p, ...h.q, h.k, ...(h.s || [])].every(Number.isFinite), k + ' : des nombres'); assert.ok(TOOLS[k] || k === 'pen', id + ' : ' + k + ' a sa forme'); if (h.k > 0.5) here[k] = h.p; if (h.form && h.k > 0.5) now(k, h, 97).forEach((p, i) => { here[k + ' ' + i] = put(h, p); }); }
        HANDS[id].forEach(([hand, k], i) => { const h = held[k]; if (!h) return; const P = k === 'pen' ? [[0, 6, 0], [0, 10, 0]] : now(k, h, 7); let m = 99; for (let j = 0; j < P.length; j += k === 'pen' ? 1 : 3) m = Math.min(m, gap(put(h, P[j]), at[hand])); if (m < 11) touch[i]++; });
        if (was) for (const k of Object.keys(here)) if (was[k]) { const d = gap(was[k], here[k]); if (d > jump) { jump = d; what = k + ' à ' + t.toFixed(1); } } was = here;
      } });
      assert.ok(far < 1.5, `poids ${weight} : à portée de pattes, il manque ${far.toFixed(1)}`); assert.ok(jump < 3.2, `poids ${weight} : ${what} saute de ${jump.toFixed(1)}`); touch.forEach((k, i) => assert.ok(k > n * 0.6, `poids ${weight} : ${HANDS[id][i].join(' et ')} : ${Math.round((100 * k) / n)} %`));
    }
  });
  for (const stage of STAGES) test(`${id}, étape ${stage} : rien ne traverse la table, ni lui`, () => {
    const G = growOf(stage), k0 = G.desk.k, T = points(table()), top = Math.max(...T.map((p) => p[1])); assert.ok(Math.abs(top - TOP) < 0.3, 'le dessus de la table : ' + top); for (const [x, y] of points(benchOf(id))) assert.ok(y > TOP - 0.6 || Math.abs(x) > 64, 'le décor est posé dessus : ' + y.toFixed(1));
    const bad = {}, note = (weight, t, k, v) => { const b = (bad[k] ||= { v: 0 }); b.n = (b.n || 0) + 1; if (v > b.v) Object.assign(b, { v, at: `poids ${weight}, à ${t.toFixed(1)}` }); };
    for (const weight of [0, 2]) work(id, { weight, stage, fps: 10, seconds: 45, each: (t, o, A) => {
      const z0 = edgeOf(weight), chest = A.rig.at.chest, wide = G.chest, high = TOP * k0, over = (p) => p[2] > z0 && p[2] < z0 + 38 * k0 && Math.abs(p[0]) < 60 * k0;
      for (const [k, h] of Object.entries(o.held)) {
        if (!h.p || h.k < 0.9 || !TOOLS[k]) continue; const P = now(k, h); let low = 99, deep = -99;
        for (let j = 0; j < P.length; j += 2) { const p = put(h, P[j]); if (over(p)) low = Math.min(low, p[1]); if (Math.hypot((p[0] - chest[0]) / 15 / wide[0], (p[1] - chest[1]) / 17 / wide[1], (p[2] - chest[2]) / 13 / wide[2]) < 1) note(weight, t, k + ' dans son corps', 1); deep = Math.max(deep, inHead(A, p)); }
        if (low < high - 1.2) note(weight, t, k + ' sous le dessus de la table', high - low); if (deep > 1) note(weight, t, k + ' dans sa tête', deep);
      }
      for (const s of ['handL', 'handR']) { const p = A.rig.at[s]; if (inHead(A, p) > 0) note(weight, t, s + ' dans sa tête', inHead(A, p)); if (over(p) && p[1] < high + 3.4) note(weight, t, s + ' dans la table', high + 3.4 - p[1]); }
    } });
    assert.deepEqual(Object.entries(bad).map(([k, b]) => `${k} : ${b.n} fois, au pire ${b.v.toFixed(2)} (${b.at})`), []);
  });
}

// ---------- L'image ----------
// Où tombe un point de la scène dans l'image de ce cadrage : de -1 à 1 si le cadre le montre.
const FAR = 650, seen = (s, [x, y, z], back = 1) => { const mid = s.mid + ((back - 1) * s.box[1]) / 2, a = ((s.cam || 0) * Math.PI) / 180, p = (s.pitch * Math.PI) / 180, X = x * Math.cos(a) - z * Math.sin(a) - (s.x || 0), Z = z * Math.cos(a) + x * Math.sin(a), Y = y - mid, k = FAR / (FAR - Z * Math.cos(p) - Y * Math.sin(p)); return [(X * k * 2) / (s.box[0] * back), ((Y * Math.cos(p) - Z * Math.sin(p)) * k * 2) / (s.box[1] * back)]; };
const skinned = (b, m) => { const out = []; for (let i = 0; i < b.pos.length / 3; i += 9) { const p = [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]], q = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = b.skW[i * 4 + j] / 255; if (!w) continue; const o = b.skI[i * 4 + j] * 12; for (let r = 0; r < 3; r++) q[r] += w * (m[o + r * 4] * p[0] + m[o + r * 4 + 1] * p[1] + m[o + r * 4 + 2] * p[2] + m[o + r * 4 + 3]); } out.push(q); } return out; };
for (const stage of STAGES) test(`étape ${stage} : chaque scène tient entière dans son image, et la remplit`, () => {
  const G = growOf(stage), k0 = G.desk.k, body = [0, 3].map((w) => forgeCat(LOOK, w, null, {}, stage).skin);
  for (const id of MINE) {
    const s = frameOf(id, stage); let lo = [9, 9], hi = [-9, -9], n = 0; const see = (p, k) => { const q = seen(s, V.mul(p, G.size)); for (const i of [0, 1]) { assert.ok(Math.abs(q[i]) < 1, `${id} : ${k} sort du cadre (${q.map((v) => v.toFixed(2))})`); lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i]); } };
    for (const weight of [0, 3]) { const dz = edgeOf(weight); points(mat()).forEach((p, i) => { if (i % 3 === 0) see(V.mul(p, 1 + 0.06 * G.desk.big), 'le tapis'); }); for (const g of [table(), benchOf(id)]) points(g).forEach((p, i) => { if (i % 3 === 0) see([p[0] * k0, p[1] * k0, p[2] * k0 + dz], 'le décor'); }); work(id, { weight, stage, fps: 2, seconds: 40, each: (t, o, A) => { for (const [k, h] of Object.entries(o.held)) if (h.p && TOOLS[k] && h.k > 0.9) now(k, h).forEach((p, i) => { if (i % 5 === 0) see(put(h, p), k); }); if (n++ % 9 === 0) skinned(body[weight ? 1 : 0], A.rig.skin).forEach((p) => see(p, 'lui')); } }); }
    assert.ok(hi[0] - lo[0] > 1.45 && hi[1] - lo[1] > 1.6, `${id} : elle remplit l’image (${(hi[0] - lo[0]).toFixed(2)} × ${(hi[1] - lo[1]).toFixed(2)})`);
  }
});

for (const stage of [3, 0, 6]) test(`étape ${stage} : un grand chapeau ou un costume tient dans l’image de chaque scène : on recule juste assez`, () => {
  const G = growOf(stage);
  for (const k of ['hat:bonnet', 'hat:hautforme', 'hat:couronne', 'suit:abeille', 'suit:chevalier', 'suit:licorne', 'suit:astronaute']) {
    const F = forgeCat(LOOK, 0, itemOf(k).wear, {}, stage), W = F.worn, on = { ...LOOK }, parts = [W.geo, W.geo.glass].filter(Boolean); for (const id of MINE) {
      const A = createActor(on, { rand: rnd(), grow: G }), c = roleAt(id, 0, G), env = { eye: [0, 4, -12] }, s = frameOf(id, stage), back = backOf(s, topOf(G, F.top, s)); A.dress({ weight: 0, mount: W.mount, fold: W.fold, twist: W.twist }); let hi = -9, side = 0; for (let i = 0; i < 40; i++) A.update(1 / 30, c, env);
      for (let i = 0; i < 14; i++) { for (let j = 0; j < 14; j++) A.update(1 / 10, c, env); for (const g of parts) for (const p of skinned(g, A.rig.skin)) { const [x, y] = seen(s, V.mul(p, G.size), back); hi = Math.max(hi, y); side = Math.max(side, Math.abs(x)); } }
      assert.ok(hi < 1 && side < 1, `${k}, ${id} : coupé (haut ${hi.toFixed(2)}, côté ${side.toFixed(2)})`); assert.ok(hi > 0.8, `${k}, ${id} : trop loin (${hi.toFixed(2)})`);
    }
  }
});

once('petit et chaussé, le bout de ses pieds reste sous sa table', () => {
  const bad = []; for (const stage of [0, 1, 2]) { const G = growOf(stage), legs = new Set(Object.entries(createActor(LOOK, { grow: G }).rig.id).filter(([k]) => /^(thigh|shin|foot)/.test(k)).map(([, v]) => v)), c = roleAt('peindre', 0, G);
    for (const it of [null, ...Object.keys(FEET).map((k) => 'feet:' + k), ...Object.keys(SUITS).map((k) => 'suit:' + k)]) { const F = forgeCat(LOOK, 0, it ? itemOf(it).wear || {} : {}, {}, stage), w = F.worn, g = it ? w && w.geo : F.skin; if (!g) continue; const A = createActor(LOOK, { rand: rnd(), grow: G }); if (it) A.dress({ weight: 0, mount: w.mount, fold: w.fold, twist: w.twist, skirt: w.skirt });
      const L = []; for (let i = 0; i < g.pos.length / 3; i++) { let q = 0, b = 0; for (let j = 0; j < 4; j++) if (g.skW[i * 4 + j] > q) { q = g.skW[i * 4 + j]; b = g.skI[i * 4 + j]; } if (legs.has(b)) L.push(i); }
      let o; for (let i = 0; i < 40; i++) o = A.update(1 / 20, c, { eye: [0, 4, -12] }); const m = A.rig.skin, top = (c.desk[1] - o.y) / (0.02 * G.size); let hi = -99; for (const i of L) { let y = 0, z = 0; for (let j = 0; j < 4; j++) { const k = g.skW[i * 4 + j] / 255, b = g.skI[i * 4 + j] * 12, P = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], 1]; if (k) for (let e = 0; e < 4; e++) { y += k * m[b + 4 + e] * P[e]; z += k * m[b + 8 + e] * P[e]; } } if (z > 22) hi = Math.max(hi, y - top); }
      if (hi > 0) bad.push(`étape ${stage}, ${it || 'pieds nus'} : ${hi.toFixed(1)} au-dessus de la table`); } }
  assert.deepEqual(bad, []);
});

// Un « z », un cœur, une étincelle, un peu de vapeur : leur vrai chemin (puffs.js), depuis l'endroit d'où ils partent (comme cat3d.js).
for (const stage of [0, 1, 2, 3, 5, 6]) test(`étape ${stage} : ses petits signes s’effacent avant le bord de l’image`, () => {
  const G = growOf(stage), u1 = U * G.size, bad = new Map();
  for (const id of MINE) { const s = frameOf(id, stage), S = createPuffs({}, rnd(9)), geo = S.parts[0].geo, dt = 1 / 30; let beat = 0, slept = false; work(id, { stage, fps: 30, seconds: 60, each: (t, o) => {
    const e = o.emit, naps = !!e && e.k === 'z'; if (slept && !naps) S.hush('z'); slept = naps; if (!e) beat = 0; else if ((beat -= dt) <= 0) { beat = e.every; S.spawn(e.k, [e.p[0] * u1, o.y + e.p[1] * u1, -e.p[2] * u1], { v: e.v }); }
    const n = S.step(dt), P = geo.attributes.position.array, D = geo.attributes.aD.array; for (let i = 0; i < n; i++) { const [half, , a] = D.subarray(i * 16, i * 16 + 3), r = 0.8 * half; if (a < 0.3) continue; const at = [0, 1, 2].map((k) => P[i * 12 + k]); for (const [x, y] of [[0, r], [r, 0], [-r, 0], [0, -r]]) { const q = seen(s, [at[0] + x, at[1] + y, at[2]].map((v) => v / U)), out = Math.max(Math.abs(q[0]), Math.abs(q[1])); if (out > 1 && out > (bad.get(id) || [0])[0]) bad.set(id, [out, t, a]); } }
  } }); }
  assert.deepEqual([...bad].map(([id, [out, t, a]]) => `${id} : coupé (${out.toFixed(2)}), à ${t.toFixed(1)} s, opaque à ${Math.round(a * 100)} %`), []);
});

for (const k of ['miniboss', 'minirobe']) test(`étape 6 : ${k} : penché sur sa table, son grelot se pose dessus, il ne la traverse pas`, () => {
  const bad = [], G = growOf(6), X = createActor(LOOK).rig.id.x0; for (const weight of [0, 3]) { const { worn } = forgeCat(LOOK, weight, itemOf('suit:' + k).wear, {}, 6), g = worn.geo, L = []; for (let i = 0; i < g.pos.length / 3; i++) if (g.skI[i * 4] === X) L.push([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]); assert.ok(L.length > 200, 'sa chaîne');
    for (const id of MINE) { const A = createActor(LOOK, { rand: rnd(), grow: G }), c = roleAt(id, weight, G), env = { eye: [0, 4, -12] }; A.dress({ weight, mount: worn.mount, fold: worn.fold, twist: worn.twist }); for (let i = 0; i < 60; i++) A.update(1 / 30, c, env); let low = 9, at = 0;
      for (let i = 0; i < 320; i++) { A.update(1 / 10, c, env); const h = A.state.hold[id] || A.state.hold.write, m = A.rig.skin; for (let j = 0; j < L.length; j += 3) { const [x, y, z] = L[j], [Y, Z] = [1, 2].map((r) => m[X * 12 + r * 4] * x + m[X * 12 + r * 4 + 1] * y + m[X * 12 + r * 4 + 2] * z + m[X * 12 + r * 4 + 3]); if (Z > h.o.z + 0.5 && Y - h.o.y < low) { low = Y - h.o.y; at = h.t; } } }
      if (low < -1.2) bad.push(`${id}, poids ${weight} : ${(-low).toFixed(1)} sous le dessus de la table, à ${at.toFixed(1)} s`); } }
  assert.deepEqual(bad, []);
});

// La règle de la carte graphique (glsl.js, REST), relue ici mot pour mot : un point p de l'os aI, et la table du chat.
const rested = new Function('p', 'aI', 'uRest', 'abs', 'max', REST);
for (const [k, stage] of [['rouge', 3], ['soie', 6], ['rouge', 1]]) test(`étape ${stage} : ${k} : même très rond, le bout de son écharpe s’arrête sur sa table`, () => {
  const bad = [], G = growOf(stage), X = createActor(LOOK).rig.id.x0; for (const weight of [0, 1.5, 3]) { const { worn } = forgeCat(LOOK, weight, itemOf('neck:' + k).wear, {}, stage), g = worn.geo, L = []; for (let i = 0; i < g.pos.length / 3; i++) if (g.skI[i * 4] === X) L.push(i); assert.ok(L.length > 200, 'ses pans');
    for (const id of MINE) { const A = createActor(LOOK, { rand: rnd(), grow: G }), c = roleAt(id, weight, G), env = { eye: [0, 4, -12] }; A.dress({ weight, mount: worn.mount, fold: worn.fold, twist: worn.twist }); for (let i = 0; i < 60; i++) A.update(1 / 30, c, env); let low = 9, at = 0;
      for (let i = 0; i < 450; i++) { const o = A.update(1 / 15, c, env), h = A.state.hold[id] || A.state.hold.write, m = A.rig.skin, top = (c.desk[1] - o.y) / (U * G.size), rest = o.rest || [-999, 0]; for (let j = 0; j < L.length; j += 5) { const n = L[j], p = { x: 0, y: 0, z: 0 }; for (let e = 0; e < 4; e++) { const w = g.skW[n * 4 + e] / 255, b = g.skI[n * 4 + e] * 12, q = [g.pos[n * 3], g.pos[n * 3 + 1], g.pos[n * 3 + 2], 1]; if (w) for (let r = 0; r < 4; r++) { p.y += w * m[b + 4 + r] * q[r]; p.z += w * m[b + 8 + r] * q[r]; } } rested(p, { x: X / 255 }, { x: X, y: rest[0], z: rest[1] }, Math.abs, Math.max); if (p.z > edgeOf(weight) + 1 && p.y - top < low) { low = p.y - top; at = h.t; } } }
      if (low < 0) bad.push(`${id}, poids ${weight} : ${(-low).toFixed(1)} sous le dessus de la table, à ${at.toFixed(1)} s`); } }
  assert.deepEqual(bad, []);
});
test('dans sa pièce, où la table n’est pas à sa mesure, son écharpe pend comme avant', () => {
  const A = createActor(LOOK, { rand: rnd() }), c = { ...roleAt('lire'), own: false }; assert.equal(A.update(1 / 30, c, {}).rest, null); assert.equal(A.update(1 / 30, { ...c, work: null, desk: null }, {}).rest, null);
});

// ---------- Dans sa pièce ----------
// Les tables de sa pièce ne changent pas avec lui : petit, il s'assoit au bord et sur des coussins, pour écrire comme il faut.
import { TABLES } from '../src/cat/home.js';
import { cushion } from '../src/cat/r3d/props.js';
import { anchorsOf } from '../src/cat/routine.js';
function writes(k, stage, weight, each) {
  const id = 'table:' + k, tb = anchorsOf({ [id]: { x: 0, z: 4, a: 0, y: 0 } })[id], p = tb.sit || { x: tb.behind[0], y: tb.behind[1], z: tb.behind[2] }, c = { x: p.x, y: p.y, z: p.z, pose: 'sit', on: tb.sit ? id : null, seat: tb.sit, face: Math.atan2(tb.desk[0] - p.x, p.z - tb.desk[2]), work: 'ecrire', desk: tb.desk };
  const G = growOf(stage), A = createActor(LOOK, { rand: rnd(), grow: G }), edge = tb.desk[2] + TABLES[k].d / 2; A.dress({ weight }); for (let i = 0; i < 60; i++) A.update(1 / 30, c, {});
  for (let i = 0; i < 300; i++) each(A.update(1 / 20, c, {}), A, c, { u1: U * G.size, edge, y: tb.desk[1] });
}
once('dans sa pièce, à chaque table, le petit écrit pour de vrai : ses pattes arrivent à la feuille, sa tête passe au-dessus', () => {
  const bad = []; for (const stage of [0, 1, 2]) { const body = [0, 3].map((w) => forgeCat(LOOK, w, null, {}, stage).skin); for (const k of Object.keys(TABLES)) for (const weight of [0, 3]) {
    let miss = 0, low = 99, far = 0, n = 0; writes(k, stage, weight, (o, A, c, T) => { miss = Math.max(miss, A.rig.missed()); assert.ok(o.held.page, 'sa feuille'); const z = o.z - o.held.page.z * T.u1; far = Math.max(far, Math.abs(z - (T.edge - 0.2))); if (n++ % 20 === 0) { const S = body[weight ? 1 : 0], H = skinned(S, A.rig.skin); for (let i = 0; i < H.length; i++) if (S.skI[i * 9 * 4] === HID && o.z - H[i][2] * T.u1 < T.edge) low = Math.min(low, o.y + H[i][1] * T.u1 - T.y); } });
    const at = `étape ${stage}, ${k}, poids ${weight}`; if (miss > 2) bad.push(`${at} : il manque ${miss.toFixed(1)}`); if (low < -0.06) bad.push(`${at} : sa tête passe ${(-low).toFixed(2)} sous le dessus de la table`); if (far > 0.12) bad.push(`${at} : la feuille est à ${far.toFixed(2)} de sa place sur la table`);
  } } assert.deepEqual(bad, []);
});
// Ce que la caméra de la pièce voit de sa feuille : la part que sa tête ne cache pas (low : le bas de sa tête dans l'image, colonne par colonne).
import { pr } from '../src/cat/view.js';
once('dans sa pièce, le petit ne cache pas sa feuille sous son menton : on voit ce qu’il fait', () => {
  const bad = []; for (const stage of [0, 1, 2]) { const S = forgeCat(LOOK, 0, null, {}, stage).skin; for (const k of Object.keys(TABLES)) { let shown = 0, m = 0, n = 0; writes(k, stage, 0, (o, A, c, T) => {
    if (n++ % 25) return; const low = {}, at = ([x, y, z]) => pr(o.x + x * T.u1, o.y + y * T.u1, o.z - z * T.u1), H = skinned(S, A.rig.skin); for (let i = 0; i < H.length; i++) if (S.skI[i * 9 * 4] === HID) { const [x, y] = at(H[i]), b = Math.floor(x / 2); low[b] = Math.max(low[b] ?? -1e9, y); }
    const P = o.held.page, y = (T.y - o.y) / T.u1; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const [sx, sy] = at([i * 4.5 * P.s, y, P.z + j * 4 * P.s]); m++; if (!((low[Math.floor(sx / 2)] ?? -1e9) > sy)) shown++; } }); if (shown / m < 0.96) bad.push(`étape ${stage}, ${k} : on voit ${Math.round((100 * shown) / m)} % de sa feuille`); } }
  assert.deepEqual(bad, []);
});
once('ses coussins : juste sous lui, empilés, et seulement s’il en a besoin', () => {
  for (const stage of STAGES) for (const k of Object.keys(TABLES)) { let last = null, role = null, u1 = 0; writes(k, stage, 0, (o, A, c, T) => { last = o; role = c; u1 = T.u1; }); const L = Object.entries(last.held).filter(([n]) => /^cushion/.test(n)).map(([, h]) => h).sort((a, b) => a.p[1] - b.p[1]);
    if (stage > 2) { assert.equal(L.length, 0, `étape ${stage}, ${k}`); continue; } let y = role.y; for (const h of L) { const lo = last.y + h.p[1] * u1; assert.ok(Math.abs(lo - y) < 0.05, `étape ${stage}, ${k} : un coussin flotte (${lo.toFixed(2)} au lieu de ${y.toFixed(2)})`); y = lo + points(cushion(0)).reduce((m, p) => Math.max(m, p[1]), 0) * h.s[1] * h.k * u1; } if (L.length) assert.ok(Math.abs(y - last.y) < 0.05, `étape ${stage}, ${k} : il est assis à ${last.y.toFixed(2)}, le haut de la pile est à ${y.toFixed(2)}`); }
});

// ---------- Sa toile ----------
once('aux échecs : ses pièces suivent les règles, il n’y en a jamais deux sur une case, et tout est remis en place', () => {
  const way = { cavalier: [], dame: [], pion: [], roi: [] }; work('echecs', { stage: 6, seconds: 50, each: (t, o) => {
    const B = o.held.echiquier, back = [-B.q[0], -B.q[1], -B.q[2], B.q[3]], full = new Map(ARMY.map(([k, i, j]) => [i + ':' + j, k]));
    for (const k in way) { const d = Q.rot(back, V.sub(o.held[k].p, B.p)); if (Math.abs(d[1] - CHESS.top) > 0.02 || Math.hypot(d[0], d[2]) > CHESS.r) continue; // en l'air, ou à côté du plateau
      const s = [d[0], d[2]].map((v) => v / CHESS.cell + 2), c = s.map(Math.round), at = c.join(':'); assert.ok(s.every((v, i) => Math.abs(v - c[i]) < 0.02), `${k} : de travers à ${t.toFixed(1)} s (${s.map((v) => v.toFixed(2))})`);
      assert.ok(!full.has(at), `${k} et ${full.get(at)} sur la même case à ${t.toFixed(1)} s`); full.set(at, k); if (way[k].at(-1) !== at) way[k].push(at); }
  } });
  const move = (k) => { const [[a, b], [c, d]] = way[k].map((at) => at.split(':').map(Number)); return [c - a, d - b]; }, [x, y] = move('dame'), from = way.dame[0].split(':').map(Number);
  for (const k of ['cavalier', 'dame', 'pion']) assert.ok(way[k].length > 2 && way[k].every((at, i) => at === way[k][i % 2]), `${k} : il joue, puis il est remis à sa place (${way[k]})`); assert.equal(way.roi.length, 1, 'le roi ne quitte pas sa case');
  assert.deepEqual(move('cavalier').map(Math.abs).sort(), [1, 2], 'le cavalier saute en L'); assert.deepEqual([Math.abs(move('pion')[0]), move('pion')[1]], [1, 1], 'le pion prend en biais, vers l’avant');
  assert.equal(Math.abs(x), Math.abs(y), 'la dame va tout droit ou en biais'); for (let n = 1; n < Math.abs(x); n++) assert.ok(!ARMY.some(([, i, j]) => i === from[0] + n * Math.sign(x) && j === from[1] + n * Math.sign(y)), 'la dame passe à travers une pièce');
});

once('sa toile avance coup de pinceau après coup de pinceau, sous la pointe, puis il en commence une autre', () => {
  assert.ok(PICTURES.length >= 3); for (const P of PICTURES) for (const s of P) assert.ok(s.p.length >= 2 && s.p.flat().every((v) => v >= 0 && v <= 1), 'dans la toile');
  let was = null; const seenAll = new Set(); for (let t = 0; t < 240; t += 0.1) { const a = paintAt(t); seenAll.add(a.n); if (was && was.n === a.n) assert.ok(a.done + a.part >= was.done + was.part - 1e-6, 'rien ne s’efface'); if (a.tip) { const s = PICTURES[a.n][a.done], end = s.p; assert.ok(end && a.part >= 0 && a.part <= 1); } was = a; } assert.equal(seenAll.size, PICTURES.length);
});

// ---------- Sa couverture ----------
once('sa couverture : à plat, puis pliée en petit paquet ; l’étoffe ne se déchire pas, ne s’étire pas, ne passe pas sous la table', () => {
  const n0 = [0, 1, 0], at = (x, z, f) => cover([x, 0, z], n0, f), W = COVER.w / 2; assert.deepEqual(at(20, 5, [0, 0, 0]), [[20, 0, 5], n0]);
  for (let x = -W; x <= W; x += 4) for (let z = 0; z <= COVER.d; z += 2) { const [p] = at(x, z, [1, 1, 1]); assert.ok(Math.abs(p[0]) < W - COVER.side + 2.5 && p[2] > COVER.mid - 2.5, 'pliée : ' + p.map((v) => v.toFixed(1))); }
  // d'un point à son voisin : à plat, 1. Un côté qui se rabat : le coin qu'il tient part le premier, l'étoffe se tend à peine. Le dernier pli : rien ne
  // s'étire ; seules les épaisseurs du dedans se serrent, dans son creux, d'autant qu'elles sont hautes (h) pour son rayon (R) ; ailleurs, rien ne bouge.
  const flat = (x, z) => at(x, z, [1, 1, 0])[0][1], check = (f, x, z, i, j) => {
    const d = gap(at(x, z, f)[0], at(x + i, z + j, f)[0]), where = `${f} en ${x}, ${z} : ${d.toFixed(2)}`; if (i || !f[2]) { assert.ok(d > 0.85 && d < 1.15, where); return; }
    const r = 5.6 + (COVER.mid - 5.6) * Math.sin(Math.PI * f[2]), R = r / (Math.PI * f[2]), inside = z < COVER.mid && z + 1 > COVER.mid - r; assert.ok(d < 1.02, where); assert.ok(d > (inside ? 1 - Math.max(flat(x, z), flat(x, z + 1)) / R : 1) - 0.03, where);
  };
  for (const f of [[0.3, 0, 0], [0.5, 0.2, 0], [0.8, 0, 0], [0.92, 0, 0], [1, 0.7, 0], [1, 0.92, 0], [1, 1, 0], [1, 1, 0.25], [1, 1, 0.6], [1, 1, 0.8], [1, 1, 0.95], [1, 1, 1]]) for (let x = -W; x <= W; x += 1) for (let z = 0; z <= COVER.d; z += 1) {
    const [p, n] = at(x, z, f); assert.ok(p[1] > -0.6, `sous la table : ${p[1].toFixed(2)} (${f})`); assert.ok(Math.abs(V.len(n) - 1) < 1e-6); if (x < W) check(f, x, z, 1, 0); if (z < COVER.d) check(f, x, z, 0, 1);
  }
});

// ---------- La page de son agenda, le cordon de son téléphone ----------
once('la page qu’il tourne : tenue à la reliure, elle se courbe sans s’étirer, et se pose à plat de l’autre côté', () => {
  const at = (x, f) => leaf([x, 0, 3], [0, 1, 0], f), near = (p, q, why) => assert.ok(gap(p, q) < 0.02, `${why} : ${p.map((v) => v.toFixed(2))}`);
  near(at(LEAF, [0, 0])[0], [LEAF, 0, 3], 'à plat, à droite'); near(at(LEAF, [Math.PI, 0])[0], [-LEAF, 0, 3], 'à plat, à gauche'); near(at(LEAF, [Math.PI / 2, 0])[0], [0, LEAF, 3], 'toute droite');
  for (let a = 0; a <= Math.PI; a += Math.PI / 24) for (const lag of [-0.9, 0, 0.6, 1.2]) for (let x = 0; x < LEAF; x += 1) {
    const [p, n] = at(x, [a, lag]), [q] = at(x + 1, [a, lag]); if (!x) near(p, [0, 0, 3], 'à la reliure'); assert.ok(Math.abs(gap(p, q) - 1) < 0.01, `elle s’étire : ${gap(p, q)}`); assert.ok(Math.abs(V.len(n) - 1) < 1e-6 && Math.abs(V.dot(n, V.unit(V.sub(q, p)))) < 0.05, 'son sens');
  }
});
once('le cordon du téléphone : attaché aux deux bouts, il garde son épaisseur, reste posé sur la table et ne se tord pas d’un coup', () => {
  const low = 2, A = [18, 24, 6], D = [30, 4, 12]; for (const [b, c] of [[[10, 6, 9], [16, -6, 16]], [[-14, 12, 2], [2, 9, 12]], [[18, 14, 6], [24, 4, 12]]]) {
    const f = [A, b, c, D, low], mid = (u) => wire([u * WIRE, 0, 0], [0, 1, 0], f)[0]; assert.ok(gap(mid(0), A) < 1e-6 && gap(mid(1), D) < 1e-6, 'attaché'); let was = null;
    for (let u = 0; u <= 1; u += 0.02) { const m = mid(u); assert.ok(m[1] >= low - 1e-9, 'sous la table'); for (let a = 0; a < 6.28; a += 0.7) { const [p, n] = wire([u * WIRE, 1.7 * Math.cos(a), 1.7 * Math.sin(a)], [0, Math.cos(a), Math.sin(a)], f); assert.ok(Math.abs(gap(p, m) - 1.7) < 0.01 && Math.abs(V.len(n) - 1) < 1e-6, 'son épaisseur'); assert.ok(V.dot(n, V.sub(p, m)) > 1.69, 'son sens'); }
      const s = wire([u * WIRE, 0, 0], [0, 1, 0], f)[1]; if (was) assert.ok(V.dot(s, was) > 0.7, `il se tord d’un coup à ${u.toFixed(2)} : ${V.dot(s, was).toFixed(2)}`); was = s; }
  }
});
