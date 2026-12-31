// La petite déco (home.js : GROUND, HANGINGS, et la fin de THINGS) : ses mesures, sa place, ses lampes, et le chat autour.
// node --test scripts/deco.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCat, gridOf } from '../src/cat/catSim.js';
import { createEngine } from '../src/cat/engine.js';
import { bringIn, layoutOf, ownedPieces, picRect, PICS, saveLayout, storedOf, WIN } from '../src/cat/free.js';
import { AISLES, GROUND, HANGINGS, hasItem, homeOf, itemOf, moveHome, needsMove, REFUND, REFUND2 } from '../src/cat/home.js';
import { PLAT } from '../src/cat/plats.js';
import { LUEURS, MUR, OBJETS, PEINT, SOL } from '../src/cat/r3d/deco.js';
import { LAMPS } from '../src/cat/r3d/glsl.js';
import { chosen, shareOut } from '../src/cat/r3d/lamps.js';
import { ART, LIGHTS, SHAPES } from '../src/cat/r3d/pieces.js';
import { itemSvg, picArt, pieceArt } from '../src/cat/roomArt.js';
import { anchorsOf } from '../src/cat/routine.js';
import { OVERHEAD, prismsAt, shapeOf } from '../src/cat/shapes.js';
import { SHEET_IDS } from '../src/cat/sheets.js';
import { wallPt } from '../src/cat/view.js';

const HUNG = Object.keys(MUR).map((k) => 'mur:' + k), SET = [...Object.keys(OBJETS).map((k) => 'obj:' + k), ...Object.keys(SOL).map((k) => 'sol:' + k)], ALL = [...HUNG, ...SET];
const player = (ids, more = {}) => ({ coins: { past: 9000, spent: 0 }, lib: { own: Object.fromEntries(ids.map((id) => [id, '2026-12-31'])), set: {}, room: {}, ...more } });
const boundsOf = (id) => { const g = SHAPES[id](), P = [...g.pos, ...(g.glass ? g.glass.pos : [])]; assert.ok(P.every(Number.isFinite), id); return [0, 1, 2].map((k) => { let a = 99, b = -99; for (let i = k; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; }); };

test('24 articles : une forme, un dessin plat, une vignette, un prix et une phrase chacun', () => {
  assert.equal(ALL.length, 24); assert.deepEqual([HUNG.length, Object.keys(OBJETS).length, Object.keys(SOL).length], [6, 11, 7]);
  assert.deepEqual(Object.keys(GROUND).sort(), Object.keys(SOL).sort()); assert.deepEqual(Object.keys(HANGINGS).sort(), Object.keys(MUR).sort());
  const said = new Set();
  for (const id of ALL) {
    const it = itemOf(id); assert.ok(it && it.price > 0 && it.label && it.desc, id); assert.ok(!said.has(it.desc)); said.add(it.desc);
    assert.ok(SHAPES[id], id); assert.ok(PLAT[id] && PLAT[id][0].startsWith('data:image/webp;base64,') && PLAT[id][0].length > 900, id); assert.ok(SHEET_IDS.includes(id), id); assert.match(itemSvg(id), /<image /, id);
  }
  for (const id of Object.keys(PEINT)) assert.ok(ALL.includes(id) && ART[id], id);
});

test('les formes tiennent dans leurs mesures : ce qui se pose touche le sol, ce qui s’accroche touche le mur', () => {
  for (const id of SET) {
    const [x, y, z] = boundsOf(id), sh = shapeOf(id), top = Math.max(...sh.prisms.map((p) => p.y1));
    assert.ok(Math.abs(y[0]) < 0.03, `${id} : le pied à ${y[0].toFixed(3)}`); assert.ok(Math.abs(top - y[1]) < 0.09, `${id} : haut de ${y[1].toFixed(2)}, mesuré ${top}`);
    assert.ok(x[1] - x[0] <= sh.w + 0.16 && x[1] - x[0] >= sh.w - 0.35, `${id} : large de ${(x[1] - x[0]).toFixed(2)}, mesuré ${sh.w.toFixed(2)}`); assert.ok(z[1] - z[0] <= sh.d + 0.16, `${id} : profond de ${(z[1] - z[0]).toFixed(2)}, mesuré ${sh.d.toFixed(2)}`);
  }
  for (const id of HUNG) {
    const [x, y, z] = boundsOf(id), p = PICS[id]; assert.ok(z[0] > -0.03 && z[0] < 0.06, id + ' : contre le mur'); assert.ok(z[1] < (p.low ? 0.5 : 0.16), id + ' : dépasse de ' + z[1].toFixed(2));
    for (const [[a, b], s] of [[x, p.w], [y, p.h]]) assert.ok(a > -s / 2 - 0.04 && b < s / 2 + 0.04 && b - a > s * 0.9, `${id} : ${a.toFixed(2)} à ${b.toFixed(2)} pour ${s}`);
    if (p.low) assert.ok(p.low >= 3.5, id); // (au-dessus de la tête du chat)
  }
});

test('un mur plein : rien ne se couvre, ni la fenêtre ; les deux qui dépassent du mur restent hautes', () => {
  const s = player([...HUNG, 'obj:cadre'], { free: { v: 1, at: {}, wall: {}, win: [0, 2.75] } }), L = layoutOf(s); let up = 0;
  for (const id of [...HUNG, 'obj:cadre']) if (bringIn(s, id)) up++;
  const W = layoutOf(s).wall; assert.equal(up, 7); assert.equal(Object.keys(W).length, 7); assert.equal(Object.keys(L.wall).length, 0);
  const R = Object.entries(W).map(([id, q]) => ({ id, w: q.w, r: picRect(id, q) }));
  for (const [i, a] of R.entries()) {
    for (const b of R.slice(i + 1)) if (a.w === b.w) assert.ok(a.r[1] <= b.r[0] + 1e-6 || b.r[1] <= a.r[0] + 1e-6 || a.r[3] <= b.r[2] + 1e-6 || b.r[3] <= a.r[2] + 1e-6, a.id + ' et ' + b.id);
    const q = W[a.id], p = PICS[a.id]; if (a.w === 'b') assert.ok(Math.abs(q.u) >= WIN.w / 2 + p.w / 2 - 1e-6 || q.v - p.h / 2 >= 2.75 + WIN.h - 1e-6, a.id + ' devant la fenêtre'); if (p.low) assert.ok(q.v - p.h / 2 >= p.low - 1e-6, a.id);
  }
  // sur chaque mur, le dessin plat y est aussi
  for (const id of HUNG) for (const w of ['l', 'b', 'r']) { const a = picArt(id, { w, u: w === 'b' ? -4.5 : 4, v: 6 }, 'night'); assert.match(a.svg, /<image /); assert.ok(a.box.every(Number.isFinite), id); assert.ok(wallPt(w, 4, 6).every(Number.isFinite)); }
});

test('acheté puis rangé : la place est gardée, l’achat aussi ; aucune ancienne règle de remboursement ne les touche', () => {
  const s = player(ALL, { free: { v: 1, at: {}, wall: {}, win: [0, 2.75] } }); const before = JSON.stringify(s.lib.own);
  for (const id of ALL) assert.ok(bringIn(s, id), id + ' : pas de place');
  saveLayout(s, layoutOf(s)); const L = layoutOf(s); for (const id of ALL) assert.ok(L.at[id] || L.wall[id], id); assert.deepEqual(storedOf(s, L).filter((id) => ALL.includes(id)), []); assert.equal(ownedPieces(s).length >= 24, true);
  assert.equal(JSON.stringify(s.lib.own), before); assert.deepEqual(homeOf(s), homeOf(player([])), 'rien ne devient un « choix » du décor');
  for (const id of ALL) { assert.ok(!(id in REFUND) && !(id in REFUND2), id); }
  const t = JSON.parse(JSON.stringify(s)); assert.equal(needsMove(t), false); moveHome(t); for (const id of ALL) assert.ok(hasItem(t, id), id); assert.equal(t.coins.spent, 0);
  assert.deepEqual(AISLES[0].cats.filter((c) => ['sol', 'mur'].includes(c.id)).map((c) => c.label), ['Déco au sol', 'Déco murale']);
});

test('les grands arrivent à côté de la fenêtre, jamais devant, même dans une pièce meublée', () => {
  for (const base of [[], ['bed:bois', 'sofa:velours', 'table:basse', 'store:buffet']]) for (const k of Object.keys(SOL)) {
    const E = createEngine({ at: {}, wall: {}, win: { u: 0, v: 2.75 } }, {}), id = 'sol:' + k; for (const b of base) E.bringIn(b); assert.ok(E.bringIn(id), id); for (let i = 0; i < 240; i++) E.step(1 / 60);
    const p = E.world.pose(id), sh = shapeOf(id), x = prismsAt(sh, p).filter((q) => q.y1 > 2.75).flatMap((q) => q.poly.map((v) => v[0])); if (!x.length) continue;
    assert.ok(Math.min(...x) > WIN.w / 2 || Math.max(...x) < -WIN.w / 2 || (base.length && Math.min(...x.map(Math.abs)) > 0.9), `${id} devant la fenêtre : ${Math.min(...x).toFixed(1)} à ${Math.max(...x).toFixed(1)}`);
  }
});

// ---- Les lampes ----
const lamp = (id, force) => ({ id, force }), SEVEN = [lamp('sol:arc', 16), lamp('floor:lampadaire', 17), lamp('mur:applique', 8), lamp('obj:lampe', 7.5), lamp('obj:champignon', 7), lamp('obj:papier', 6.5), lamp('obj:equilibre', 6)];
test('quatre lampes éclairent, les plus fortes ; l’ordre où on les pose n’y change rien', () => {
  assert.equal(LAMPS, 4); const want = ['floor:lampadaire', 'sol:arc', 'mur:applique', 'obj:lampe'];
  assert.deepEqual(chosen(SEVEN), want); assert.deepEqual(chosen([...SEVEN].reverse()), want); assert.deepEqual(chosen(SEVEN.slice(3, 5)), ['obj:lampe', 'obj:champignon']);
  for (const l of SEVEN) assert.equal(LIGHTS[l.id].k, l.force, l.id); assert.equal(new Set(SEVEN.map((l) => l.force)).size, 7);
});
test('une cinquième lampe arrive : tout se fait en douceur, sans saut ni clignotement', () => {
  let C = shareOut([], SEVEN.slice(3), 1 / 60); assert.deepEqual(C, SEVEN.slice(3).map((l) => ({ id: l.id, k: 1 })), 'la première fois, tout est allumé');
  const at = (c) => Object.fromEntries(c.filter(Boolean).map((x) => [x.id, x.k])), step = (all) => { const was = at(C), slot = Object.fromEntries(C.map((c, i) => [c && c.id, i])); C = shareOut(C, all, 1 / 60); assert.ok(C.length <= LAMPS); const now = at(C); for (const l of all) assert.ok(Math.abs((now[l.id] || 0) - (was[l.id] || 0)) < 0.05, l.id + ' saute'); for (const [i, c] of C.entries()) if (c && was[c.id]) assert.equal(slot[c.id], i, c.id + ' change de case'); };
  for (let i = 0; i < 80; i++) step(SEVEN.slice(2)); assert.deepEqual(at(C), { 'mur:applique': 1, 'obj:lampe': 1, 'obj:champignon': 1, 'obj:papier': 1 });
  const still = JSON.stringify(C); for (let i = 0; i < 20; i++) step(SEVEN.slice(2)); assert.equal(JSON.stringify(C), still, 'puis plus rien ne bouge');
  for (let i = 0; i < 80; i++) step(SEVEN); assert.deepEqual(Object.keys(at(C)).sort(), chosen(SEVEN).sort());
  C = shareOut(C, SEVEN.slice(0, 2), 1 / 60); assert.deepEqual(at(C), { 'floor:lampadaire': 1, 'sol:arc': 1 }); assert.deepEqual(shareOut(C, [], 1 / 60), []);
});
test('les bougies brillent sans compter parmi les lampes', () => {
  assert.deepEqual(Object.entries(LUEURS).filter(([, l]) => l.flame).map(([id]) => id).sort(), ['obj:bougies', 'sol:lanterne']);
  for (const [id, l] of Object.entries(LUEURS)) { assert.ok(l.c && l.glowY, id); if (l.flame) assert.equal(l.k, undefined, id); else assert.ok(l.k > 0 && l.at && l.range, id); }
  const lit = pieceArt('obj:bougies', { x: 0, z: 3, a: 0, y: 0 }, { phase: 'night' }); assert.match(lit.svg, /#FFC46E/);
});

// ---- Le chat ----
const run = (E, secs) => { for (let i = 0; i < secs * 60; i++) E.step(1 / 60); };
test('sous l’arc, le chat passe : seul son pied l’arrête', () => {
  const P = { x: 0, z: 4, a: 0, y: 0 }, over = prismsAt(shapeOf('sol:arc'), P).filter((p) => p.y0 >= OVERHEAD); assert.equal(over.length, 2);
  const g = gridOf({ 'sol:arc': P }), foot = gridOf({}); let n = 0; for (let i = 0; i < g.length; i++) if (g[i] !== foot[i]) n++; assert.ok(n > 0 && n < 50, n + ' cases prises');
});
test('le pouf tressé : le chat s’y assoit ; s’il y a un objet dessus, il va ailleurs', () => {
  const P = { 'sol:tresse': { x: 1.5, z: 3, a: 0, y: 0 } }, A = anchorsOf(P)['sol:tresse']; assert.ok(A.sit && !A.full); assert.ok(Math.abs(shapeOf('sol:tresse').seat - 0.64) < 0.03);
  const B = anchorsOf({ ...P, 'obj:gres': { x: 1.5, z: 3, a: 0, y: 0.66 } })['sol:tresse']; assert.ok(B.full || !B.sit);
});
test('une pièce pleine de déco : rien ne tombe, le chat ne se coince pas et la pièce se rendort', () => {
  const ids = ['bed:bois', 'sofa:velours', 'table:basse', 'store:buffet', 'sol:arc', 'sol:olivier', 'sol:vasenoir', 'sol:tresse', 'sol:lanterne', 'sol:plaids', 'obj:gres', 'obj:papier', 'obj:tulipes', 'obj:penseur', 'mur:miroir', 'mur:etagere'];
  for (const hour of [8, 14.5, 22]) {
    let seed = 5; const cat = createCat({ x: 0, z: 1.2, hour: () => hour, rand: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) }), E = createEngine({ at: {}, wall: {}, win: { u: 0, v: 2.75 } }, { cat });
    for (const id of ids) assert.ok(E.bringIn(id), id); run(E, 30); let jumps = 0, air = false, busy = 0; for (let i = 0; i < 600; i++) { E.step(1 / 60); const c = cat.state(); if (c.air && !air) jumps++; air = c.air; if (cat.busy() || E.awake()) busy++; }
    assert.equal(jumps, 0, hour + ' h'); assert.ok(busy < 30, hour + ' h : la pièce ne se rendort pas (' + busy + ')'); for (const id of ids.filter((x) => !x.startsWith('mur:'))) assert.ok(E.world.pose(id).y >= -0.01, id);
  }
});
