// Le chat en volume hors de sa pièce (création, guide, boutique, pomodoro, bilans, repos) : ce qui se vérifie sans carte graphique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, EARS, lookOf } from '../src/cat/catalog.js';
import { BOX, HEAD_BOX } from '../src/cat/draw.js';
import { AISLES, itemOf } from '../src/cat/home.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { makeCat } from '../src/cat/r3d/catMesh.js';
import { forgeCat } from '../src/cat/r3d/forge.js';
import { createQueue } from '../src/cat/r3d/queue.js';
import { backOf, FLATS, placeOf, shotOf, SHOTS } from '../src/cat/shots.js';

const LOOK = lookOf(BASE_LOOK), wear = (...ids) => Object.assign({}, ...ids.map((id) => itemOf(id).wear));
const flat = (x, at = '', out = {}) => { if (ArrayBuffer.isView(x)) out[at] = x; else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) flat(v, at + '/' + k, out); return out; };
const same = (a, b, what) => { const A = flat(a), B = flat(b); assert.deepEqual(Object.keys(A), Object.keys(B), what); for (const k of Object.keys(A)) assert.ok(A[k].length === B[k].length && A[k].every((v, i) => v === B[k][i]), what + ' : ' + k); };
const cost = (f) => { const t = performance.now(); f(); return performance.now() - t; };

// ---------- La forge se souvient ----------
test('la forge garde les corps déjà faits : même résultat, bien plus vite', () => {
  const a = lookOf({ ...BASE_LOOK, hair: 'long', fur: 'gris' }), b = lookOf({ ...BASE_LOOK, hair: 'long', fur: 'brun', pattern: 'uni' }), W = wear('hat:beret', 'top:rouge');
  const slow = cost(() => forgeCat(a, 1)), first = forgeCat(b, 1); // même corps, autre pelage
  const quick = Math.min(...[1, 2, 3].map(() => cost(() => forgeCat(a, 1)))); assert.ok(quick < slow * 0.5, `${quick.toFixed(0)} ms contre ${slow.toFixed(0)} ms`);
  forgeCat(b, 1, W); forgeCat(LOOK, 0, W); same(forgeCat(b, 1), first, 'après d’autres chats'); // habiller l'un n'abîme pas ce qui est gardé
});
test('ce que la forge rend n’est qu’à celui qui l’a demandé (les tableaux changent de main)', () => {
  const a = flat(forgeCat(LOOK, 0, wear('neck:rouge'))), b = flat(forgeCat(LOOK, 0, wear('neck:rouge'))); for (const k of Object.keys(a)) assert.notEqual(a[k].buffer, b[k].buffer, k);
});
test('une vignette se contente d’un corps plus simple', () => {
  const big = forgeCat(LOOK, 0), small = forgeCat(LOOK, 0, null, { h: 2.6, g: 2.2 }); assert.ok(small.skin.pos.length < big.skin.pos.length * 0.7 && small.coat.data.length < big.coat.data.length * 0.45); assert.equal(small.head, big.head);
});

// ---------- Sa peau ----------
test('la carte graphique lit tel quel tout ce qu’il lui envoie (sinon Windows refait ses programmes au premier dessin, et la page se fige)', () => {
  const K = makeCat(LOOK, 1, {}, wear('hat:beret', 'top:mariniere', 'neck:rouge')); assert.ok(K.parts.length > 3);
  for (const { geo } of K.parts) for (const [name, a] of Object.entries(geo.attributes)) assert.ok(a.array instanceof Float32Array || a.normalized, name);
});
test('ses oreilles sont aussi lisses que le reste de lui, et sa peau n’a pas de trou', () => {
  for (const ears of Object.keys(EARS)) {
    const { pos: P, idx, field } = buildCat(lookOf({ ...BASE_LOOK, ears })), sides = new Map(), gap = []; for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + ((e + 1) % 3)], k = a * 1e5 + b; sides.set(k, (sides.get(k) || 0) + 1); if (a > b || [a, b].some((i) => P[i * 3 + 1] < 138 || Math.abs(P[i * 3]) < 16 || (ears === 'lynx' && P[i * 3 + 1] > 157))) continue; // (le pinceau du lynx, une touffe, n'a pas à être lisse)
      gap.push(Math.abs(field((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2))); // de combien le milieu de l'arête s'écarte de la vraie peau
    }
    let open = 0; for (const [k, n] of sides) if (sides.get((k % 1e5) * 1e5 + Math.floor(k / 1e5)) !== n) open++; assert.equal(open, 0, ears + ' : ' + open + ' bords ouverts');
    gap.sort((x, y) => x - y); const p99 = gap[Math.floor(gap.length * 0.99)], worst = gap[gap.length - 1]; assert.ok(p99 < 0.2 && worst < 0.42, `${ears} : ${p99.toFixed(2)} pour presque toutes les arêtes, ${worst.toFixed(2)} au pire`);
  }
});

// ---------- Les cadrages ----------
// Où tombe un point du chat (debout, au repos) dans l'image : de -1 à 1 si le cadre le montre. slim : la part de la largeur qu'on voit vraiment.
const FAR = 650, put = (s, [x, y, z], slim = 1) => {
  const a = (s.yaw * Math.PI) / 180, p = (s.pitch * Math.PI) / 180, X = x * Math.cos(a) + z * Math.sin(a) - (s.x || 0), Z = z * Math.cos(a) - x * Math.sin(a), Y = y - s.mid, k = FAR / (FAR - Z * Math.cos(p) - Y * Math.sin(p));
  return [(X * k * 2) / (s.box[0] * slim), ((Y * Math.cos(p) - Z * Math.sin(p)) * k * 2) / s.box[1]];
};
test('dans sa vignette, chaque vêtement se voit en entier, et de près', () => {
  for (const c of AISLES[1].cats) for (const k of Object.keys(c.items)) {
    if (k === 'none' || c.id === 'suit') continue; const id = c.id + ':' + k, s = SHOTS[shotOf(id)], { pos } = forgeCat(LOOK, 0, itemOf(id).wear).worn.geo; let lo = 9, hi = -9, side = 0;
    assert.ok(s && s.box[0] / s.box[1] >= 2, id + ' : son cadre couvre toute la vignette, même large');
    for (let i = 0; i < pos.length; i += 3) { const [x, y] = put(s, [pos[i], pos[i + 1], pos[i + 2]], 0.6); lo = Math.min(lo, y); hi = Math.max(hi, y); side = Math.max(side, Math.abs(x)); }
    assert.ok(lo > -0.98 && hi < 0.98 && side < 0.98, `${id} est coupé : ${lo.toFixed(2)} à ${hi.toFixed(2)}, côté ${side.toFixed(2)}`); assert.ok(Math.max((hi - lo) / 2, side) > 0.3, `${id} est trop loin : ${(hi - lo).toFixed(2)}, ${side.toFixed(2)}`);
  }
});
test('dans sa vignette, un sac est du côté qu’on voit : le chat ne le cache pas', () => {
  const { field } = buildCat(LOOK), bone = createActor(LOOK).rig.id.x1;
  for (const k of Object.keys(AISLES[1].cats.find((x) => x.id === 'bag').items)) {
    if (k === 'none') continue; const s = SHOTS[shotOf('bag:' + k)], a = (s.yaw * Math.PI) / 180, p = (s.pitch * Math.PI) / 180, to = [-Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], g = forgeCat(LOOK, 0, itemOf('bag:' + k).wear).worn.geo; let n = 0, seen = 0;
    for (let i = 0; i < g.pos.length / 3; i += 3) { if (g.skI[i * 4] !== bone) continue; n++; let free = true; for (let d = 2; d < 70 && free; d += 2) free = field(g.pos[i * 3] + to[0] * d, g.pos[i * 3 + 1] + to[1] * d, g.pos[i * 3 + 2] + to[2] * d) > 0; if (free) seen++; } // (de ce point jusqu'à nous, son corps est-il sur le chemin ?)
    assert.ok(n > 40 && seen / n > 0.8, `${k} : on n’en voit que ${((100 * seen) / n).toFixed(0)} %`);
  }
});
test('à plat aussi (sans 3D), chaque vêtement a son gros plan, qui le montre en entier', () => {
  for (const c of AISLES[1].cats) for (const k of Object.keys(c.items)) {
    if (k === 'none') continue; const id = c.id + ':' + k, f = FLATS[shotOf(id)]; assert.ok(f && f !== FLATS.full, id + ' : son cadrage à plat'); if (!itemOf(id).coll) continue;
    const [tall, top, head] = f, box = (head ? HEAD_BOX : BOX).split(' ').map(Number), hi = -box[1] + (top / tall) * box[3], lo = hi - box[3] / tall; let a = 999, b = -999; // ce que le cadre montre : de lo à hi
    const { pos } = forgeCat(LOOK, 0, itemOf(id).wear).worn.geo; for (let i = 1; i < pos.length; i += 3) { a = Math.min(a, pos[i]); b = Math.max(b, pos[i]); }
    const seen = (Math.min(b, hi) - Math.max(a, lo)) / (b - a), part = (b - a) / (hi - lo); assert.ok(seen > 0.94, `${id} : on n’en voit que ${(seen * 100).toFixed(0)} %`); assert.ok(part > 0.1, `${id} est trop loin : ${part.toFixed(2)}`);
  }
});
test('les cadres du chat entier et de sa tête gardent la place qu’ils avaient dans les pages', () => {
  const as = (box) => box.split(' ').slice(2).map(Number); assert.deepEqual(SHOTS.full.box, as(BOX)); assert.deepEqual(SHOTS.head.box, as(HEAD_BOX));
  assert.deepEqual(placeOf('full', 196), { w: 152, h: 196 }); assert.equal(placeOf('head', 54).w, 52); assert.equal(shotOf('hat:beret'), 'hat'); assert.equal(shotOf('bag:tote'), 'tote'); assert.equal(shotOf('bag:dos'), 'bag');
});
test('le haut de sa tenue compte tout ce qui dépasse : pompon, antennes, plumet, bulle de verre', () => {
  const ears = createActor(LOOK).rig.bones.map((b, i) => (/^ear/.test(b[0]) ? i : -1)); for (const c of ['hat', 'suit']) for (const k of Object.keys(AISLES[1].cats.find((x) => x.id === c).items)) {
    if (k === 'none') continue; const F = forgeCat(LOOK, 0, itemOf(c + ':' + k).wear); let tip = 150; for (const g of [F.worn.geo, F.worn.geo.glass]) if (g) for (let i = 0; i < g.pos.length / 3; i++) if (!ears.includes(g.skI[i * 4])) tip = Math.max(tip, g.pos[i * 3 + 1]);
    assert.ok(Math.abs(F.top - tip) < 1, `${c}:${k} monte à ${tip.toFixed(0)}, compté ${F.top.toFixed(0)}`);
  }
});
test('un grand chapeau ne sort pas du cadre : on recule un peu, jamais sans raison', () => {
  assert.equal(backOf(SHOTS.full, 165), 1); for (const id of ['hat:hautforme', 'suit:chevalier', 'suit:abeille']) { const F = forgeCat(LOOK, 0, itemOf(id).wear), top = F.top, k = backOf(SHOTS.full, top), [, y] = put(SHOTS.full, [0, top, 0]); assert.ok(k >= 1 && k < 1.2, id + ' ' + k); assert.ok((y + 1) / k - 1 < 1, id + ' dépasse'); }
});

// ---------- La file d'attente ----------
const rest = () => new Promise((ok) => setTimeout(ok, 0));
test('la file fait d’abord ce qu’on regarde, deux choses à la fois au plus, et jamais deux fois la même', async () => {
  const did = [], open = []; let most = 0; const Q = createQueue((job) => { did.push(job); most = Math.max(most, open.length + 1); return new Promise((ok) => open.push(ok)); }, 2), one = async () => { open.shift()(); await rest(); };
  Q.ask('a', 'a', 2); Q.ask('b', 'b', 2); Q.ask('c', 'c', 2); Q.ask('d', 'd', 1); Q.ask('c', 'c', 2); Q.ask('e', 'e', 0); assert.deepEqual(did, ['a', 'b']);
  await one(); assert.deepEqual(did, ['a', 'b', 'e']); Q.ask('c', 'c', 0.5); Q.drop('d'); Q.ask('f', 'f', 3); while (open.length) await one();
  assert.deepEqual(did, ['a', 'b', 'e', 'c', 'f']); assert.equal(most, 2); assert.equal(Q.size(), 0);
});
test('un travail raté ne bloque pas la file', async () => {
  const did = [], Q = createQueue(async (job) => { did.push(job); if (job === 'x') throw new Error('raté'); }, 1); for (const k of ['x', 'y', 'z']) Q.ask(k, k, 1); await rest(); await rest(); assert.deepEqual(did, ['x', 'y', 'z']); assert.equal(Q.size(), 0);
});
