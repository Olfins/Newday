import test from 'node:test';
import { prismsAt, shapeOf } from '../src/cat/shapes.js';
import assert from 'node:assert/strict';
import { depthOrder, entriesOf, pickAt, rel, silhouette } from '../src/cat/scene.js';
import { CX, D, EYE, F, HY, pr } from '../src/cat/view.js';
import { createEngine } from '../src/cat/engine.js';

const keys = (at, cat) => depthOrder(entriesOf(at, cat)).map((e) => e.key);
const before = (list, a, b) => assert.ok(list.indexOf(a) < list.indexOf(b), `${a} avant ${b} : ${list.join(' ')}`);

test('l’objet posé sur la table passe devant elle ; la table devant ce qui est derrière elle', () => {
  const at = { 'table:basse': { x: 0, z: 3, a: 0, y: 0 }, 'obj:globe': { x: 0, z: 3, a: 0, y: 1.08 }, 'sofa:velours': { x: 0.3, z: 5.5, a: 0, y: 0 } };
  const L = keys(at);
  before(L, 'table:basse', 'obj:globe');
  before(L, 'sofa:velours', 'table:basse');
});

test('le chat assis au bureau : devant sa chaise, derrière la table', () => {
  const at = { 'table:bureau': { x: 0, z: 4, a: 0, y: 0 } };
  const E = entriesOf(at), chair = E.find((e) => e.key === 'table:bureau#chair'), main = E.find((e) => e.key === 'table:bureau#main');
  assert.ok(chair && main, 'la table avec chaise donne deux entrées');
  // la chaise est derrière la table (vers le mur) : le chat s'y assoit
  const [cx, cz] = chair.c, L = keys(at, { x: cx, y: 0.95, z: cz, pose: 'sit' });
  before(L, 'table:bureau#chair', 'cat');
  before(L, 'cat', 'table:bureau#main');
});

test('l’ordre suit la vraie place, même tourné : le chat devant ou derrière le canapé', () => {
  for (const a of [0, 0.7, Math.PI / 2, Math.PI, -2]) {
    const at = { 'sofa:angle': { x: 0, z: 4, a, y: 0 } };
    before(keys(at, { x: 0, y: 0, z: 0.8, pose: 'front' }), 'sofa:angle', 'cat');
    before(keys(at, { x: 0, y: 0, z: 7.4, pose: 'front' }), 'cat', 'sofa:angle');
  }
});

test('sur le meuble qui le porte, le doigt prend le meuble ; l’objet, seulement tout près de lui', () => {
  const at = { 'table:basse': { x: 0, z: 3, a: 0, y: 0 }, 'obj:globe': { x: 0, z: 3, a: 0, y: 1.08 } };
  const O = depthOrder(entriesOf(at));
  const foot = Math.max(...prismsAt(shapeOf('obj:globe'), at['obj:globe']).flatMap((p) => p.poly.map(([x, z]) => pr(x, p.y0, z)[1])));
  assert.equal(pickAt(O, CX, foot - 8).key, 'obj:globe', 'sur le globe');
  assert.equal(pickAt(O, CX, foot + 4).key, 'obj:globe', 'à son pied');
  for (const d of [11, 14, 18, 24]) assert.equal(pickAt(O, CX, foot + d).key, 'table:basse', 'sur la table, à ' + d + ' points sous le globe');
  // posé par terre devant un meuble, un petit objet se prend toujours un peu à côté
  const at2 = { 'sofa:velours': { x: 0, z: 4, a: 0, y: 0 }, 'obj:globe': { x: 0, z: 2.2, a: 0, y: 0 } };
  const O2 = depthOrder(entriesOf(at2));
  const top = Math.min(...prismsAt(shapeOf('obj:globe'), at2['obj:globe']).flatMap((p) => p.poly.map(([x, z]) => pr(x, p.y1, z)[1])));
  assert.equal(pickAt(O2, CX, top - 14).key, 'obj:globe', 'juste au-dessus, sur le canapé derrière');
});

test('un grand meuble frôlé devant ne vole pas le doigt posé en plein sur celui de derrière', () => {
  const at = { 'sofa:velours': { x: 4.4, z: 7.09, a: 0, y: 0 }, 'store:classique': { x: 5.895, z: 3.125, a: -Math.PI / 2, y: 0 } };
  const O = depthOrder(entriesOf(at)), [sofa] = O.filter((e) => e.id === 'sofa:velours'), [comm] = O.filter((e) => e.id === 'store:classique');
  const S = silhouette(sofa), C = silhouette(comm);
  const near = (P, x, y) => { let b = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); b = Math.min(b, Math.hypot(x - ax - u * dx, y - ay - u * dy)); } return b; };
  const ins = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [p, q] = P[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
  let n = 0;
  for (let x = 0; x < 560; x += 2) for (let y = 0; y < 420; y += 2) {
    if (!ins(S, x, y) || ins(C, x, y) || near(C, x, y) > 12) continue;
    n++;
    assert.equal(pickAt(O, x, y, 14).id, 'sofa:velours', 'en plein sur le canapé, à ' + near(C, x, y).toFixed(1) + ' de la commode');
  }
  assert.ok(n > 10, 'des points à essayer : ' + n);
});

test('deux choses qui ne se recouvrent pas à l’écran n’ont pas d’ordre imposé', () => {
  const E = entriesOf({ 'store:haute': { x: -5, z: 6, a: 0, y: 0 }, 'floor:laine': { x: 5, z: 1, a: 0, y: 0 } });
  assert.equal(rel(E[0], E[1]), 0);
});

test('le doigt prend la chose la plus proche de nous ; un petit objet se prend un peu à côté', () => {
  const at = { 'table:basse': { x: 0, z: 3, a: 0, y: 0 }, 'obj:souris': { x: 0, z: 3, a: 0, y: 1.08 } };
  const O = depthOrder(entriesOf(at));
  const [mx, my] = pr(0, 1.2, 3);
  assert.equal(pickAt(O, mx, my).key, 'obj:souris');
  const [tx, ty] = pr(1, 0.6, 2.4);
  assert.equal(pickAt(O, tx, ty).key, 'table:basse');
  const [sx, sy] = pr(0.55, 1.15, 3);
  assert.equal(pickAt(O, sx + 6, sy).key, 'obj:souris', 'à quelques points de la souris');
  assert.equal(pickAt(O, 10, 10), null);
});

test('la table glissée sous le bord de la couette reste devant le lit', () => {
  // (vu dans l'app : le lit tourné, la table basse posée devant ; la couette déborde un peu au-dessus de son plateau)
  const at = { 'bed:bois': { x: -4.23, z: 3.047, a: 0, y: 0 }, 'table:basse': { x: -3.356, z: 1.284, a: -0.054, y: 0 } };
  before(keys(at), 'bed:bois', 'table:basse');
});

test('un cycle (le bol au bord de la table, le griffoir qui en cache un liseré) se rompt là où ça se voit le moins', () => {
  // la gamelle (au bord de la table) passe devant la table, la table devant le griffoir, le griffoir devant le bord de
  // la gamelle : on sacrifie le plus petit des trois (le bord de la gamelle)
  const at = { 'table:basse': { x: 0, z: 1, a: 0, y: 0 }, 'floor:griffoir': { x: -1.36, z: 1.04, a: 0, y: 0 }, 'floor:gamelle': { x: -0.64, z: 1.22, a: 0, y: 1.08 } };
  const L = keys(at);
  before(L, 'table:basse', 'floor:gamelle');
  before(L, 'floor:griffoir', 'table:basse');
});

// Le rayon de l'œil vers le point (sx, sy) de l'écran : où il entre dans un volume (sa profondeur), ou Infinity.
function enter(p, sx, sy) {
  const dx = (sx - CX) / F, dy = -(sy - HY) / F;
  let t0 = 0, t1 = Infinity;
  { let a = (p.y0 - EYE) / dy, b = (p.y1 - EYE) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  const P = p.poly; let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], c1 = bx - ax - (bz - az) * dx, c0 = (bx - ax) * (-D - az) + (bz - az) * ax, o = s > 0 ? 1 : -1;
    if (Math.abs(c1) < 1e-12) { if (o * c0 < 0) return Infinity; continue; }
    if (o * c1 > 0) t0 = Math.max(t0, -c0 / c1); else t1 = Math.min(t1, -c0 / c1);
  }
  return t0 <= t1 ? t0 : Infinity;
}

test('vérifié rayon par rayon : dans une pièce pleine, ce qui est devant est peint après (presque partout)', () => {
  const ids = ['bed:bois', 'sofa:velours', 'table:basse', 'table:bureau', 'store:haute', 'store:buffet', 'floor:plante', 'floor:lampadaire', 'floor:panier', 'floor:coussin', 'floor:laine', 'floor:gamelle', 'obj:globe', 'obj:lampe', 'obj:cactus', 'obj:livres', 'obj:radio', 'obj:souris', 'obj:bocal', 'floor:griffoir'];
  const E = createEngine({ at: {}, wall: {}, win: { u: 0, v: 2.75 }, mute: true });
  for (const id of ids) E.bringIn(id);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), run = (s) => { for (let i = 0; i < s * 60; i++) E.step(1 / 60); };
  run(3);
  let multi = 0, bad = 0;
  for (let round = 0; round < 4; round++) {
    for (let n = 0; n < 3; n++) {
      const id = ids[Math.floor(rnd() * ids.length)], P = E.world.pose(id), a = pr(P.x, P.y + 0.5, P.z), b = [a[0] + (rnd() - 0.5) * 300, a[1] + (rnd() - 0.5) * 160];
      E.down(...a);
      for (let i = 1; i <= 12; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / 12, a[1] + ((b[1] - a[1]) * i) / 12); E.step(1 / 60); }
      E.up(...b); run(1);
    }
    run(1);
    const at = E.world.poses(), list = depthOrder(entriesOf(at, null)), idx = new Map(list.map((e, i) => [e.key, i]));
    for (let sy = 0; sy < 420; sy += 4) for (let sx = 0; sx < 560; sx += 4) {
      let best = null, bt = Infinity, top = -1, hits = 0;
      for (const e of list) {
        const bx = e.box; if (sx < bx[0] || sx > bx[2] || sy < bx[1] || sy > bx[3]) continue;
        const t = Math.min(...e.prisms.map((p) => enter(p, sx, sy)));
        if (t === Infinity) continue;
        hits++; top = Math.max(top, idx.get(e.key));
        if (t < bt) { bt = t; best = e; }
      }
      if (hits < 2) continue;
      multi++;
      if (idx.get(best.key) !== top) bad++;
    }
  }
  assert.ok(multi > 1000 && bad / multi < 0.01, `${bad} points faux sur ${multi}`);
});

test('sur un canapé peint : de face le chat est devant ; de côté et de dos, l’accoudoir ou le dossier passe devant lui', () => {
  for (const k of ['velours', 'angle', 'griffe', 'club', 'chesterfield']) for (let q = 0; q < 4; q++) {
    const id = 'sofa:' + k, at = { [id]: { x: 0, z: 4, a: (q * Math.PI) / 2, y: 0 } }, cat = { x: 0, y: 1.3, z: 4, pose: 'sit', on: id };
    const O = depthOrder(entriesOf(at, cat)), c = O.find((e) => e.key === 'cat'), last = O[O.length - 1].key;
    assert.equal(last, q ? id : 'cat', id + ' ' + q);
    assert.ok(q ? c.pose.z < 4 : c.pose.z === 4, id + ' ' + q);
  }
});
