// Les tapis : leur contour, leur pile, le doigt, l'épaisseur du sol ; en poser quatre, les enregistrer, les payer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { billOf, cartOf, draftOf, pay } from '../src/cat/cart.js';
import { createEngine } from '../src/cat/engine.js';
import { bringIn, inRoom, laidAs, layoutOf, ownedPieces, placeRug, putAwayPiece, saveLayout, storedOf } from '../src/cat/free.js';
import { hasItem, homeOf, install, itemOf, RUGS, setTint } from '../src/cat/home.js';
import { designOf, hasDesign } from '../src/cat/rugDesigns.js';
import { ring } from '../src/cat/rugForms.js';
import { countRugs, drapeAt, edgeOf, floorAt, isRug, kindOf, laidPoly, MAX_RUGS, outlineOf, pileOf, ranked, restRug, rugSpot, rugUnder, thickOf } from '../src/cat/rugs.js';
import { rugVolume, traceOf } from '../src/cat/r3d/rugShape.js';
import { paintRug } from '../src/cat/r3d/rugPaint.js';
import { inPoly, shapeOf } from '../src/cat/shapes.js';
import { pr } from '../src/cat/view.js';

const KINDS = Object.keys(RUGS), OLD = ['damier', 'jute', 'raye', 'persan'], NEW = KINDS.filter((k) => !OLD.includes(k));
const own = (...ids) => Object.fromEntries(ids.map((id) => [id, '2026-12-01']));
const state = (over = {}) => ({ coins: { past: 3000, spent: 0 }, lib: { own: {}, set: {}, ...over } });
const area = (P) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

// ---- Le contour ----
test('douze nouveaux tapis, chacun sa taille ; le contour tient pile dans cette taille et n’est jamais croisé', () => {
  assert.equal(NEW.length, 12);
  for (const k of NEW) {
    const { w, d } = RUGS[k], P = outlineOf(k), us = P.map((p) => p[0]), ts = P.map((p) => p[1]);
    assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - w) < 0.06 && Math.abs(Math.max(...ts) - Math.min(...ts) - d) < 0.06, k);
    // du milieu, on en fait le tour une seule fois, toujours dans le même sens
    let turn = 0, back = 0; const s = Math.sign(P.reduce((v, p, i) => { const q = P[(i + 1) % P.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0));
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = Math.atan2(p[0] * q[1] - q[0] * p[1], p[0] * q[0] + p[1] * q[1]) * s; turn += a; if (a < -1e-9) back++; });
    assert.ok(Math.abs(turn - 2 * Math.PI) < 1e-6 && !back, `${k} : tour ${turn.toFixed(3)}, ${back} retours`);
  }
});
test('les formes sont vraiment différentes, et tiennent dans la pièce dans tous les sens', () => {
  assert.ok(new Set(NEW.map((k) => RUGS[k].form)).size >= 7); assert.ok(new Set(KINDS.map((k) => RUGS[k].mat)).size >= 5);
  for (const k of NEW) for (let a = 0; a < 6.28; a += 0.4) { const p = placeRug({ x: 0, z: 2.775, a, y: 0 }, 'rug:' + k); for (const [x, z] of laidPoly(k, p)) assert.ok(inRoom(x, z, -0.02), k + ' ' + a.toFixed(1) + ' : ' + x.toFixed(2) + ', ' + z.toFixed(2)); }
});
test('le tapis principal garde exactement son emprise d’avant', () => {
  const sh = shapeOf('rug'); assert.deepEqual([sh.w, sh.d], [5.8, 3.85]); assert.deepEqual(sh.edge, [[-2.9, -1.925], [2.9, -1.925], [2.9, 1.925], [-2.9, 1.925]]); assert.equal(sh.prisms.length, 0);
});

// ---- Les données ----
test('une pièce d’avant est reprise à l’identique : le même tapis, au même endroit, dans le même sens', () => {
  for (const main of OLD) for (const p of [[0, 2.775, 0, 0], [-0.61, 3.02, 1.57, 0], [1.2, 2.4, -0.42, 0]]) {
    const s = state({ own: own('rug:' + main), set: { rug: main }, free: { v: 1, at: { 'bed:bois': [-3.6, 5.6, 0, 0], rug: p }, wall: {}, win: [0, 2.75] } }), L = layoutOf(s);
    assert.deepEqual(L.at.rug, { x: p[0], z: p[1], a: p[2], y: 0 }, main); assert.equal(homeOf(s).rug, main); assert.equal(countRugs(L.at), 1);
    const before = JSON.stringify(s.lib.free.at.rug); saveLayout(s, L); assert.equal(JSON.stringify(s.lib.free.at.rug), before); assert.equal(s.lib.set.rug, main);
  }
});
test('une pièce jamais arrangée garde son damier au milieu', () => {
  const L = layoutOf(state()); assert.deepEqual(L.at.rug, { x: 0, z: 2.775, a: 0, y: 0 }); assert.equal(countRugs(L.at), 1);
});
const FOUR = { rug: { x: 0, z: 2.775, a: 0, y: 0 }, 'rug:halo': { x: -1.5, z: 3, a: 0.4, y: 1 }, 'rug:galet': { x: 2.1, z: 1.6, a: -0.3, y: 2 }, 'rug:patte': { x: -1.4, z: 2.9, a: 1, y: 3 } };
test('quatre tapis enregistrés puis relus : les mêmes places, le même ordre, les mêmes couleurs', () => {
  const s = state({ own: own('rug:halo', 'rug:galet', 'rug:patte') }), L = layoutOf(s); L.at = { ...L.at, ...FOUR }; saveLayout(s, L); setTint(s, 'rug:halo', 'bordeaux');
  const back = JSON.parse(JSON.stringify(s)), R = layoutOf(back); for (const [id, p] of Object.entries(FOUR)) for (const k of ['x', 'z', 'a', 'y']) assert.ok(Math.abs(R.at[id][k] - p[k]) < 0.011, id + ' ' + k);
  assert.deepEqual(pileOf(R.at, homeOf(back).rug).map((r) => r.kind), ['damier', 'halo', 'galet', 'patte']); assert.equal(homeOf(back).tint['rug:halo'], 'bordeaux');
});
test('ranger un tapis ne touche pas aux autres ; il reste à toi', () => {
  const s = state({ own: own('rug:halo', 'rug:galet', 'rug:patte') }), L = layoutOf(s); L.at = { ...L.at, ...FOUR }; saveLayout(s, L); const was = layoutOf(s).at;
  putAwayPiece(s, 'rug:halo'); const R = layoutOf(s); assert.deepEqual(pileOf(R.at, 'damier').map((r) => r.id), ['rug', 'rug:galet', 'rug:patte']);
  for (const id of ['rug', 'rug:galet', 'rug:patte']) assert.deepEqual([R.at[id].x, R.at[id].z, R.at[id].a], [was[id].x, was[id].z, was[id].a], id);
  assert.ok(storedOf(s, R).includes('rug:halo') && hasItem(s, 'rug:halo'));
});
test('un cinquième tapis ne sort pas : il faut en ranger un ; rien ne change', () => {
  const s = state({ own: own('rug:halo', 'rug:galet', 'rug:patte', 'rug:lune') }), L = layoutOf(s); L.at = { ...L.at, ...FOUR }; saveLayout(s, L); const was = JSON.stringify(s);
  assert.equal(MAX_RUGS, 4); assert.equal(bringIn(s, 'rug:lune'), null); assert.equal(JSON.stringify(s), was);
  putAwayPiece(s, 'rug:patte'); assert.ok(bringIn(s, 'rug:lune')); assert.equal(pileOf(layoutOf(s).at, 'damier').at(-1).id, 'rug:lune', 'il arrive au-dessus');
});
test('les anciens tapis se posent aussi ensemble ; jamais deux fois le même', () => {
  const s = state({ own: own('rug:jute', 'rug:persan'), set: { rug: 'persan' } }); assert.deepEqual([laidAs(s, 'persan'), laidAs(s, 'damier'), laidAs(s, 'jute')], ['rug', 'rug:damier', 'rug:jute']);
  assert.deepEqual(ownedPieces(s).filter(isRug).sort(), ['rug', 'rug:damier', 'rug:jute']); assert.ok(bringIn(s, 'rug:jute')); assert.ok(bringIn(s, 'rug:damier')); assert.equal(countRugs(layoutOf(s).at), 3);
  // le motif du principal change sur un appareil resté à l'ancienne version : celui-là n'y est plus en double
  install(s, 'rug:jute'); const L = layoutOf(s); assert.equal(homeOf(s).rug, 'jute'); assert.ok(L.at.rug && !L.at['rug:jute']); assert.ok(hasItem(s, 'rug:persan')); assert.ok(ownedPieces(s).includes('rug:persan'));
});
test('des données abîmées ne cassent rien : cinq tapis, un inconnu, un qui n’est pas à toi', () => {
  const at = { rug: [0, 2.7, 0, 0], 'rug:halo': [0, 3, 0, 1], 'rug:galet': [0, 3, 0, 2], 'rug:patte': [0, 3, 0, 3], 'rug:lune': [0, 2, 0, 9], 'rug:licorne': [0, 3, 0, 1], 'rug:vague': [0, 3, 0, 1] };
  const s = state({ own: own('rug:halo', 'rug:galet', 'rug:patte', 'rug:lune'), free: { v: 1, at, wall: {}, win: [0, 2.75] } }), P = pileOf(layoutOf(s).at, 'damier');
  assert.equal(P.length, 4); assert.deepEqual(P.map((r) => r.p.y), [0, 1, 2, 3]); assert.equal(P.at(-1).id, 'rug:lune'); assert.ok(!P.some((r) => /licorne|vague/.test(r.id)));
});

// ---- Le doigt ----
const engine = (at, o = {}) => createEngine({ at, wall: {}, win: { u: 0, v: 2.75 } }, o), press = (E, x, z) => { const q = pr(x, 0, z); E.down(...q); return E.up(...q); };
test('le toucher suit la vraie forme : au coin d’un tapis rond, on touche le sol', () => {
  const E = engine({ 'rug:halo': { x: 0, z: 2.8, a: 0, y: 0 } }), at = (x, z) => { const h = E.hitAt(...pr(x, 0, z)); return h && h.id; };
  assert.equal(at(0, 2.8), 'rug:halo'); assert.equal(at(2.05, 2.8), 'rug:halo'); assert.equal(at(1.95, 2.8 + 1.95), null); assert.equal(at(-1.9, 2.8 - 1.9), null);
  const P = engine({ 'rug:patte': { x: 0, z: 2.8, a: 0, y: 0 } }); assert.equal(P.hitAt(...pr(0, 0, 2.7)).id, 'rug:patte');
});
test('celui du dessus répond d’abord ; le dernier touché passe au-dessus ; un tapis caché reste à portée', () => {
  const E = engine({ 'rug:galet': { x: 0, z: 2.8, a: 0, y: 0 }, 'rug:dunes': { x: 0, z: 2.775, a: 0, y: 1 } });
  press(E, 0, 2.8); assert.equal(E.selected(), 'rug:dunes'); assert.deepEqual(E.pile().map((r) => r.id), ['rug:galet', 'rug:dunes']);
  press(E, 0, 2.8); assert.equal(E.selected(), 'rug:galet', 'un deuxième appui donne celui du dessous'); assert.deepEqual(E.pile().map((r) => r.id), ['rug:dunes', 'rug:galet']);
  press(E, 2.6, 2.8); assert.equal(E.selected(), 'rug:dunes'); assert.deepEqual(E.pile().map((r) => r.id), ['rug:galet', 'rug:dunes']);
});
test('glisser, tourner et ranger un tapis : les autres ne bougent pas', () => {
  const E = engine({ rug: { x: 0, z: 2.775, a: 0, y: 0 }, 'rug:lune': { x: 1, z: 2, a: 0, y: 1 } }), a = pr(1, 0, 2.2), b = pr(-1.4, 0, 2.6); E.down(...a); E.move(...a); for (let i = 1; i <= 8; i++) E.move(a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8); E.up(...b);
  const p = E.rug('rug:lune'); assert.ok(Math.abs(p.x + 1.4) < 0.15 && Math.abs(p.z - 2.4) < 0.2, JSON.stringify(p)); assert.deepEqual([E.rug().x, E.rug().z, E.rug().a], [0, 2.775, 0]);
  assert.ok(E.turn('rug:lune')); assert.ok(Math.abs(E.rug('rug:lune').a) > 1.5); assert.equal(E.rug().a, 0);
  assert.ok(E.putAway('rug:lune')); assert.equal(E.rug('rug:lune'), null); assert.ok(E.rug()); assert.equal(E.putAway('rug:lune'), false);
});
test('dans la pièce aussi, le cinquième est refusé, et on peut le dire', () => {
  const E = engine(Object.fromEntries(Object.entries(FOUR))); assert.equal(E.full('rug:lune'), true); assert.equal(E.full('rug:halo'), false); assert.equal(E.bringIn('rug:lune'), false); assert.equal(E.pile().length, 4);
  E.putAway('rug'); assert.ok(E.bringIn('rug:lune')); assert.equal(E.pile().at(-1).id, 'rug:lune'); assert.equal(E.bringIn('rug:lune'), false, 'il y est déjà');
});
test('un tapis n’arrête rien : une table se pose dessus, et passe d’un tapis à l’autre', () => {
  const E = engine({ 'rug:dunes': { x: 0, z: 2.775, a: 0, y: 0 }, 'rug:galet': { x: 0, z: 2, a: 0, y: 1 }, 'table:basse': { x: 0, z: 3, a: 0, y: 0 } }); for (let i = 0; i < 30; i++) E.step(1 / 60);
  const p = E.world.pose('table:basse'); assert.ok(Math.abs(p.x) < 0.01 && Math.abs(p.z - 3) < 0.01 && Math.abs(p.y || 0) < 0.01);
});
test('un petit tapis arrive là où il se voit ; un grand, au milieu', () => {
  assert.deepEqual(rugSpot(FOUR, 'dunes', 'damier'), { x: 0, z: 2.775 }); const p = rugSpot({ rug: FOUR.rug }, 'patte', 'damier');
  const c = laidPoly('patte', { ...p, a: 0 }).filter(([x, z]) => inPoly(laidPoly('damier', FOUR.rug), x, z)).length / outlineOf('patte').length; assert.ok(c < 0.5, String(c));
  assert.equal(restRug({ 'rug:galet': FOUR['rug:galet'], 'rug:halo': FOUR['rug:halo'] }), FOUR['rug:halo'], 'sans tapis principal, il choisit le plus grand');
});
test('un tout petit tapis se prend au doigt, même un peu à côté', () => {
  const far = pileOf({ 'rug:patte': { x: 0, z: 6.4, a: 0, y: 0 } }, 'damier'); assert.equal(rugUnder(far, () => true), 'rug:patte');
  const E = engine({ 'rug:patte': { x: 0, z: 6.4, a: 0, y: 0 } }), ys = laidPoly('patte', { x: 0, z: 6.4, a: 0 }).map(([x, z]) => pr(x, 0, z)[1]); assert.equal(E.hitAt(pr(0, 0, 6.4)[0], Math.max(...ys) + 5).id, 'rug:patte'); assert.equal(E.hitAt(pr(0, 0, 6.4)[0], Math.max(...ys) + 20), null);
});

// ---- Le panier ----
test('acheter deux tapis d’un coup : le bon total, chacun à sa place, et un double appui ne paie pas deux fois', () => {
  const s = state(), home = homeOf(s), L = layoutOf(s), d = draftOf(home, L), purse = (x) => x.coins.past - x.coins.spent, T = '2027-02-01';
  d.L = { ...L, at: { ...L.at, 'rug:halo': { x: 1, z: 3, a: 0.2, y: 1 }, 'rug:patte': { x: -2, z: 2, a: 0, y: 2 } } };
  assert.deepEqual(cartOf(s, d, T).map((l) => [l.id, l.price]), [['rug:halo', 290], ['rug:patte', 90]]); assert.equal(billOf(s, d, purse, T).total, 380);
  assert.equal(pay(s, T, d, purse, T), 380); assert.equal(purse(s), 3000 - 380); assert.ok(hasItem(s, 'rug:halo') && hasItem(s, 'rug:patte'));
  const R = layoutOf(s); assert.deepEqual(pileOf(R.at, 'damier').map((r) => r.id), ['rug', 'rug:halo', 'rug:patte']); assert.ok(Math.abs(R.at['rug:halo'].x - 1) < 0.01); assert.equal(homeOf(s).rug, 'damier');
  pay(s, T, d, purse, T); assert.equal(purse(s), 3000 - 380);
});

// ---- L'épaisseur ----
test('le sol monte avec chaque tapis, sans marche ; à côté, il est à zéro', () => {
  const pile = pileOf({ rug: FOUR.rug, 'rug:halo': { x: 0, z: 2.8, a: 0, y: 1 }, 'rug:galet': { x: 0, z: 2.8, a: 0, y: 2 } }, 'damier');
  assert.equal(floorAt(pile, 5.5, 6), 0); assert.ok(Math.abs(floorAt(pile.slice(0, 1), 0, 2.8) - 0.045) < 1e-9, 'un seul, comme avant'); assert.ok(Math.abs(floorAt(pile.slice(0, 2), 1.6, 2.8) - (0.045 + 0.07)) < 1e-6);
  let last = floorAt(pile, -4, 2.8); for (let x = -4; x < 4; x += 0.01) { const h = floorAt(pile, x, 2.8); assert.ok(Math.abs(h - last) < 0.012, `${x.toFixed(2)} : ${last} → ${h}`); last = h; }
  assert.ok(floorAt(pile, 0, 2.8) > 0.19 && floorAt(pile, 0, 2.8) < 0.24);
});
test('chaque tapis a son volume : fermé dessus, dans sa taille, et une trace douce pour celui qu’on met par-dessus', () => {
  for (const k of KINDS) {
    const g = rugVolume(k), n = g.pos.length / 3, { w, d } = RUGS[k]; let top = 0; for (const a of [g.pos, g.nor, g.uv]) assert.ok(a.every(Number.isFinite), k); assert.ok(g.idx.every((i) => i < n), k); assert.equal(g.col.length, n * 4);
    for (let i = 0; i < n; i++) { top = Math.max(top, g.pos[i * 3 + 1]); assert.ok(Math.abs(g.pos[i * 3]) < w / 2 + 0.25 && Math.abs(g.pos[i * 3 + 2]) < d / 2 + 0.12 && g.pos[i * 3 + 1] > -1e-6, k); }
    assert.ok(Math.abs(top - thickOf(k)) < 0.008, `${k} : ${top}`); assert.ok(n < 9000, `${k} : ${n} points`);
    // le dessus regarde vers le haut, et couvre tout le contour
    let up = 0; const P = g.pos; for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3]; if (!k.length || !NEW.includes(k) || g.mat[g.idx[i] * 4]) continue; const s = ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2])) / 2; if (s > 0 && g.uv[g.idx[i] * 2] + g.uv[g.idx[i] * 2 + 1] > 0) up += s; }
    if (NEW.includes(k)) assert.ok(up > area(outlineOf(k)) * (RUGS[k].mat === 'long' ? 0.82 : 0.9) && up < area(outlineOf(k)) * 1.06, `${k} : ${up.toFixed(2)} / ${area(outlineOf(k)).toFixed(2)}`);
    const t = traceOf(k); assert.equal(t.data[((t.height / 2) | 0) * t.width + ((t.width / 2) | 0)], 255); assert.equal(t.data[0], 0, k);
  }
  assert.equal(drapeAt(-1), 1); assert.equal(drapeAt(0.05), 1); assert.equal(drapeAt(0.4), 0); assert.ok(edgeOf('halo', 0, 0) < -2 && edgeOf('halo', 2.5, 0) > 0.2);
});
test('un point tous les 15 centièmes le long du bord : un tapis se couche sans se casser', () => {
  for (const k of NEW) { const { form, w, d } = RUGS[k], R = ring(form, w, d, 0.15); R.forEach((p, i) => { const q = R[(i + 1) % R.length]; assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3, k); }); }
});

// ---- Le dessin ----
test('chaque nouveau tapis a son dessin, sa matière et ses couleurs', () => {
  for (const k of NEW) { const r = RUGS[k]; assert.ok(hasDesign(k)); const D = designOf(k, r.w, r.d); assert.match(D.base, /^#[0-9A-F]{6}$/i); assert.ok(D.over.every((o) => /^#/.test(o.c) && (o.p || (o.l && o.w > 0)))); assert.ok(r.desc && r.price, k); if (r.tints) assert.equal(D.base, '#FFFFFF', 'peint en blanc, teint ensuite'); }
  assert.deepEqual(OLD.filter(hasDesign), [], 'les quatre premiers gardent leur peinture'); assert.equal(NEW.filter((k) => itemOf('rug:' + k).tints).length, 3);
  assert.equal(kindOf('rug', 'persan'), 'persan'); assert.equal(kindOf('rug', 'inconnu'), 'damier'); assert.equal(kindOf('rug:halo'), 'halo');
  assert.deepEqual(Object.values(ranked({ rug: { y: 5 }, 'rug:halo': { y: 2 } })).map((p) => p.y), [1, 0]); assert.equal(typeof paintRug, 'function');
});
