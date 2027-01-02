// Le tableau de tâches : ses post-it, sa place au mur, et ce qui n'en sort jamais (src/cat/board.js, free.js, amis/maison.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, boardOf, changesOf, COLS, hash, isBoard, MAX, MODELS, notesOf, openTasks, PAPERS, paperOf, ROWS, SAMPLE, SIDE, slotsOf, spotOf } from '../src/cat/board.js';
import { boardSvg, LOOKS, notesSvg, PINS, pinSvg } from '../src/cat/boardArt.js';
import { boardIn, bringIn, hangBoard, layoutOf, ownedPieces, PICS, putAwayPiece, saveLayout, serialize, stampOf, storedOf, tryLayout } from '../src/cat/free.js';
import { AISLES, hasItem, homeOf, isFree, itemOf } from '../src/cat/home.js';
import { cartOf, changed, draftOf, pay } from '../src/cat/cart.js';
import { createEngine, picPoly } from '../src/cat/engine.js';
import { BOARDS, notes } from '../src/cat/r3d/boards.js';
import { builder } from '../src/cat/r3d/geo.js';
import { ART, SHAPES } from '../src/cat/r3d/pieces.js';
import { maisonDe, maisonVue } from '../src/amis/maison.js';
import { newTask, skipped, skipToday, toggleTask } from '../src/tasks.js';
import { tagOf } from '../src/bonsai/shopState.js';

const KINDS = Object.keys(MODELS), ids = (n, p = 't') => Array.from({ length: n }, (_, i) => p + i), copy = (x) => JSON.parse(JSON.stringify(x));
const S0 = (n = 0, lib = {}) => ({ t: ids(n).map((id) => ({ id, t: 'SECRET-' + id, x: false, d: '2027-01-01' })), lib: { own: {}, set: {}, tint: {}, ...lib } });
const hung = (k = 'liege', n = 0) => { const S = S0(n); assert.ok(bringIn(S, 'board:' + k)); return S; };
const purse = () => 0;
const box = (geo) => { const P = geo.pos || geo.position || geo.p; const out = [[9, -9], [9, -9], [9, -9]]; for (let i = 0; i < P.length; i++) { const q = out[i % 3]; q[0] = Math.min(q[0], P[i]); q[1] = Math.max(q[1], P[i]); } return out; };

test('0, 1, 12 et 30 tâches : un post-it chacune, puis un paquet au coin', () => {
  for (const n of [0, 1, 12]) { const L = notesOf(ids(n), slotsOf(ids(n))); assert.equal(L.length, n); assert.equal(new Set(L.map((x) => x.slot)).size, n); assert.ok(!L.some((x) => x.more)); }
  const L = notesOf(ids(30), slotsOf(ids(30))); assert.equal(L.length, MAX); assert.deepEqual(L.filter((x) => x.more).map((x) => [x.slot, x.more]), [[MAX - 1, 18]]);
  const S = S0(5); S.t[2].x = true; assert.equal(openTasks(S).length, 4, 'une tâche cochée n’a plus de post-it'); assert.deepEqual(openTasks({}), []);
});
test('un post-it garde sa couleur, son angle et sa place, quoi qu’il arrive aux autres', () => {
  const A = ids(9), a = slotsOf(A), less = A.filter((x) => x !== 't3' && x !== 't0'), b = slotsOf(['neuf', ...less.reverse()], a);
  for (const id of less) assert.equal(b[id], a[id], id); assert.ok([a.t0, a.t3].includes(b.neuf) || !Object.values(a).includes(b.neuf));
  assert.deepEqual(paperOf('t4'), paperOf('t4')); assert.equal(new Set(ids(60).map((x) => paperOf(x).paper)).size, PAPERS.length, 'toutes les couleurs servent');
  assert.equal(new Set(ids(60).map((x) => hash(x) % MAX)).size, MAX, 'toutes les cases aussi');
  // des cases abîmées, ou prises deux fois
  const c = slotsOf(['a', 'b', 'c'], { a: 2, b: 2, c: 99 }); assert.equal(c.a, 2); assert.equal(new Set(Object.values(c)).size, 3); assert.ok(Object.values(c).every((x) => x >= 0 && x < MAX));
});
test('au-delà de douze : on en coche une, celle qui attendait prend sa place, et rien d’autre ne bouge', () => {
  const A = ids(14), a = slotsOf(A), out = A.find((x) => x in a && a[x] !== MAX - 1), B = A.filter((x) => x !== out), b = slotsOf(B, a), ch = changesOf(notesOf(A, a), notesOf(B, b));
  assert.deepEqual(ch.gone.map((x) => x.id), [out]); assert.equal(ch.come.length, 1); assert.equal(ch.come[0].slot, a[out]); for (const id of B) if (id in a) assert.equal(b[id], a[id]);
});
test('chaque modèle : un article gratuit, sa forme, sa peinture, sa place, et des post-it qui ne cachent pas le cadre', () => {
  const cat = AISLES[0].cats.find((c) => c.id === 'board'); assert.deepEqual(Object.keys(cat.items), KINDS); assert.deepEqual(Object.keys(BOARDS), KINDS); assert.deepEqual(Object.keys(LOOKS), KINDS);
  for (const k of KINDS) {
    const id = 'board:' + k, it = itemOf(id), M = MODELS[k]; assert.ok(isFree(it) && hasItem({}, id) && it.label && it.desc, k); assert.equal(tagOf(it, true), 'free'); assert.ok(SHAPES[id] && ART[id] && PICS[id], k); assert.ok(isBoard(id));
    assert.ok(M.w >= 2.6 && M.w <= 3.05 && M.h >= 2 && M.h <= 2.2, k + ' : sa taille');
    const [x, y, z] = box(SHAPES[id]()); assert.ok(x[1] - x[0] < M.w + 0.14 && y[1] - y[0] < M.h + 0.14, `${k} : ${(x[1] - x[0]).toFixed(2)} × ${(y[1] - y[0]).toFixed(2)}`); assert.ok(z[0] > -0.03 && z[1] < 0.42, `${k} : ${z}`);
    for (let slot = 0; slot < COLS * ROWS; slot++) for (const [dx, dy] of [[-0.04, -0.03], [0.04, 0.03]]) { const [a, b] = spotOf(k, { slot, dx, dy }); assert.ok(Math.abs(a) + SIDE / 2 < M.w / 2 - 0.05 && Math.abs(b) + SIDE / 2 < M.h / 2 - 0.05, `${k} ${slot} : sur le cadre`); }
    for (const n of [0, 1, 12, 30]) { const B = builder(), L = notesOf(ids(n), slotsOf(ids(n))); notes(B, k, L); const q = box(B.out()); assert.ok(q[2][0] > 0.05 && q[2][1] < 0.5, `${k} ${n} : ${q[2]}`); assert.ok(!/NaN|undefined/.test(notesSvg(k, L))); }
    for (const [w, h] of [[366, 420], [980, 640]]) assert.ok(!/NaN|undefined/.test(boardSvg(k, w, h) + pinSvg(k, 3)));
  }
});
test('les douze post-it d’un tableau se lisent tous : aucun n’en cache un autre, et le paquet « +4 » est au bout', () => {
  for (const k of KINDS) { const P = Array.from({ length: MAX }, (_, slot) => spotOf(k, { slot, dx: 0, dy: 0 })); P.forEach((a, i) => P.slice(i + 1).forEach((b) => assert.ok(Math.abs(a[0] - b[0]) >= SIDE || Math.abs(a[1] - b[1]) >= SIDE, k))); assert.equal(Math.min(...P.map((q) => q[1])), P.at(-1)[1], k + ' : la dernière case est en bas'); assert.ok(P.slice(0, -1).every((q) => q[1] > P.at(-1)[1] || q[0] < P.at(-1)[0]), k + ' : et à droite'); }
});
test('chaque modèle a ses quatre attaches à lui, et toutes se dessinent', () => {
  assert.equal(new Set(KINDS.map((k) => MODELS[k].hold)).size, KINDS.length, 'on les reconnaît aussi à ce qui tient les post-it');
  for (const k of KINDS) { assert.equal(new Set(MODELS[k].pins).size, 4); assert.ok(PINS[MODELS[k].hold], k); for (let pen = 0; pen < 4; pen++) assert.ok(pinSvg(k, pen).includes(MODELS[k].pins[pen]), k); }
});
test('accroché, puis rechargé : il est à sa place, et le reste de la pièce n’a pas bougé', () => {
  const S = S0(3), L0 = layoutOf(S), before = serialize(L0); assert.equal(boardIn(L0), null, 'rien ne s’accroche tout seul'); assert.equal(asked(S), false);
  const q = bringIn(S, 'board:liege'), R = layoutOf(copy(S)); assert.deepEqual(R.wall['board:liege'], q); assert.equal(boardIn(R), 'board:liege'); assert.deepEqual(serialize(R), before, 'les cadres et les meubles sont là où ils étaient');
  assert.ok(!Object.keys(S.lib.free.wall).some(isBoard), 'il s’enregistre à part'); assert.equal(asked(S), true); assert.deepEqual(S.t, S0(3).t);
});
test('un appareil resté sur l’ancienne version réécrit la pièce : le tableau ne perd pas sa place', () => {
  const S = hung('blanc'), at = S.lib.board.at; const old = copy(S); // l'ancienne version ne connaît ni l'article ni lib.board : elle relit la pièce, la réécrit, et garde le reste tel quel
  const L = layoutOf({ ...old, lib: { ...old.lib, board: undefined } }); old.lib.free = serialize(L); assert.deepEqual(layoutOf(old).wall['board:blanc'], { w: at[0], u: at[1], v: at[2] });
  // là-bas, un cadre a pris sa place : le cadre reste, le tableau se met juste à côté
  old.lib.free.wall['pic:1'] = at.slice(); const M = layoutOf(old); assert.ok(M.wall['pic:1'] && M.wall['board:blanc']); assert.deepEqual([M.wall['pic:1'].u, M.wall['pic:1'].v], at.slice(1));
});
test('un seul à la fois : en changer garde la place, et le rangé ne revient pas', () => {
  const S = hung('liege'); saveLayout(S, { ...layoutOf(S), wall: { ...layoutOf(S).wall, 'board:liege': { w: 'b', u: -4.5, v: 5.2 } } }); const at = S.lib.board.at;
  bringIn(S, 'board:blanc'); const L = layoutOf(S); assert.equal(Object.keys(L.wall).filter(isBoard).length, 1); assert.equal(boardIn(L), 'board:blanc'); assert.ok(Math.abs(L.wall['board:blanc'].u - at[1]) < 0.4 && Math.abs(L.wall['board:blanc'].v - at[2]) < 0.3);
  assert.deepEqual(ownedPieces(S).filter(isBoard), ['board:blanc']); putAwayPiece(S, 'board:blanc'); assert.equal(boardIn(layoutOf(S)), null); assert.deepEqual(boardOf(S), { k: 'blanc', at: null }); assert.ok(storedOf(S, layoutOf(S)).includes('board:blanc'));
  const T = S0(); T.lib.board = { no: 1 }; assert.equal(boardOf(T), null); assert.equal(asked(T), true, 'refusé pour de bon'); assert.equal(boardIn(layoutOf(T)), null); saveLayout(T, layoutOf(T)); assert.deepEqual(T.lib.board, { no: 1 });
  for (const b of [3, 'x', { k: '__proto__' }, { k: 'constructor', at: ['b', 0, 5] }, { k: 'liege', at: ['x', 0, 5] }, { k: 'liege', at: ['b', null, 5] }]) assert.equal(boardIn(layoutOf(S0(0, { board: b }))), null);
});
test('des murs pleins : rien ne bouge, et il ne s’accroche pas', () => {
  const own = Object.fromEntries(Object.keys(PICS).filter((id) => id.startsWith('mur:')).map((id) => [id, 1])), S = S0(0, { own }); const L = layoutOf(S), wall = { ...L.wall }; for (const w of ['l', 'b', 'r']) for (let u = -6; u <= 8; u += 0.5) for (let v = 3; v <= 9; v += 0.5) { const q = tryLayout({ ...L, wall }, 'board:liege').wall['board:liege']; if (!q) break; wall['faux' + Object.keys(wall).length] = q; PICS['faux' + (Object.keys(wall).length - 1)] = { w: 2.8, h: 2 }; }
  try { const M = { ...L, wall }, E = createEngine(M); assert.equal(hangBoard(M, 'board:liege'), null); assert.equal(tryLayout(M, 'board:liege'), M); const was = stampOf(E.layout()); assert.equal(E.bringIn('board:liege'), false); assert.equal(stampOf(E.layout()), was); }
  finally { for (const k of Object.keys(PICS)) if (k.startsWith('faux')) delete PICS[k]; }
});
test('dans la pièce : un appui court le désigne, même à côté ; glissé, il change de place et s’enregistre', () => {
  const S = hung('liege'); const E = createEngine(layoutOf(S)), q = E.wall()['board:liege'], P = picPoly('board:liege', q), x = (P[0][0] + P[2][0]) / 2, y = (P[0][1] + P[2][1]) / 2;
  E.down(x, y); assert.equal(E.up().tap.id, 'board:liege'); E.select(null);
  assert.equal(stampOf(E.layout()), stampOf(layoutOf(S)), 'touché, il n’a pas bougé');
  E.down(x, y); for (let i = 1; i <= 12; i++) { E.move(x - i * 2, y - i * 5); E.step(1 / 60); } assert.ok(!E.up().tap, 'glissé, ce n’est pas un appui'); for (let i = 0; i < 30; i++) E.step(1 / 60);
  const m = E.wall()['board:liege']; assert.ok(m.w !== q.w || Math.hypot(m.u - q.u, m.v - q.v) > 0.5, JSON.stringify(m)); const Z = copy(S); saveLayout(Z, E.layout()); assert.equal(stampOf(layoutOf(Z)), stampOf(E.layout())); assert.deepEqual(Z.lib.board.at[0], m.w); E.bringIn('board:blanc'); assert.equal(boardIn(E.layout()), 'board:blanc'); assert.equal(Object.keys(E.wall()).filter(isBoard).length, 1); assert.notEqual(stampOf(E.layout()), stampOf(layoutOf(S)));
  E.putAway('board:blanc'); assert.equal(boardIn(E.layout()), null);
});
test('à l’essai dans la boutique : gratuit, jamais au panier, et la pièce essayée le garde', () => {
  const S = hung('liege', 4), d0 = draftOf(homeOf(S), layoutOf(S)), d = { ...d0, L: tryLayout(d0.L, 'board:blanc') }; assert.ok(changed(d0, d)); assert.deepEqual(cartOf(S, d), []);
  const t = copy(S.t); assert.equal(pay(S, '2027-01-02', d, purse), 0); assert.equal(boardIn(layoutOf(S)), 'board:blanc'); assert.deepEqual(S.t, t); assert.equal(S.coins, undefined);
});
test('chez mes amis : le modèle et sa place, jamais une tâche ni leur nombre', () => {
  const A = hung('liege', 0), B = hung('liege', 30), C = hung('liege', 30); C.t.forEach((x, i) => { x.t = 'AUTRE' + i; x.r = { at: '2027-01-02T10:00' }; x.z = '2027-01-02'; });
  assert.equal(maisonDe(A), maisonDe(B), 'le même texte avec 0 ou 30 tâches'); assert.equal(maisonDe(B), maisonDe(C)); for (const x of ['SECRET', '"t0"', 'AUTRE']) assert.ok(!maisonDe(C).includes(x), x);
  const p = JSON.parse(maisonDe(B)); assert.deepEqual(p.b, ['liege', ...B.lib.board.at]); assert.ok(!Object.keys(p.wall).some(isBoard));
  const v = maisonVue(maisonDe(B)); assert.deepEqual(v.L.wall['board:liege'], layoutOf(B).wall['board:liege']); assert.deepEqual(Object.keys(v).sort(), ['L', 'home']);
  assert.equal(SAMPLE.length, 3, 'trois post-it de décoration, les mêmes pour tous'); assert.equal(JSON.parse(maisonDe(S0(3))).b, undefined);
  putAwayPiece(B, 'board:liege'); assert.equal(JSON.parse(maisonDe(B)).b, undefined, 'rangé : il ne part pas');
  for (const b of [3, [], ['liege'], ['constructor', 'b', 0, 5], [{}, 'b', 0, 5], ['liege', 'b', 99, 5], ['liege', 'z', 0, 5]]) assert.equal(boardIn(maisonVue(JSON.stringify({ b })).L), null, JSON.stringify(b));
});
test('cocher, et « Pas aujourd’hui » : sur la tâche elle-même, pour un jour', () => {
  const S = { t: [newTask('Néerlandais', '2027-01-01')] }, id = S.t[0].id; assert.ok(toggleTask(S, id, '2027-01-02')); assert.deepEqual([S.t[0].x, S.t[0].d], [true, '2027-01-02']); toggleTask(S, id, '2027-01-02'); assert.equal(S.t[0].x, false); assert.equal(toggleTask(S, 'rien', '2027-01-02'), false);
  skipToday(S.t[0], '2027-01-02'); assert.ok(skipped(S.t[0], '2027-01-02')); assert.ok(!skipped(S.t[0], '2027-01-03'), 'demain, on peut en reparler'); assert.equal(openTasks(S).length, 1, 'elle reste sur la liste'); skipToday(S.t[0], null); assert.ok(!('z' in S.t[0]));
});
