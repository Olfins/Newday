// La place des boutons de ce qui est choisi : tourner (devant, à gauche, au sol) et retirer (en haut à droite).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRIP, placeTools, ringOf, slideOn, spotOn, TOOL } from '../src/cat/edge.js';
import { picPoly } from '../src/cat/engine.js';
import { PICS, wallBounds } from '../src/cat/free.js';
import { BEDS, FURNITURE, SOFAS, STORES, TABLES, THINGS } from '../src/cat/home.js';
import { prismsAt, shapeOf } from '../src/cat/shapes.js';
import { H, pr, W } from '../src/cat/view.js';

// tous les meubles et les objets qui se posent
const ALL = Object.entries({ bed: BEDS, sofa: SOFAS, table: TABLES, store: STORES, floor: FURNITURE, obj: THINGS }).flatMap(([c, L]) => Object.keys(L).map((x) => c + ':' + x)).filter((id) => shapeOf(id));
// une pièce de w pixels de large : la boîte à l'écran de points du dessin, et la place des boutons d'un meuble posé
const boxOf = (pts, u) => ({ x0: Math.min(...pts.map((p) => p[0])) * u, x1: Math.max(...pts.map((p) => p[0])) * u, y0: Math.min(...pts.map((p) => p[1])) * u, y1: Math.max(...pts.map((p) => p[1])) * u });
const seen = (id, P) => prismsAt(shapeOf(id), P).flatMap((q) => q.poly.flatMap(([x, z]) => [pr(x, q.y0, z), pr(x, q.y1, z)]));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function tools(id, P, w = 328, o = {}) {
  const u = w / W, box = boxOf(seen(id, P), u), ring = ringOf(id, P, u);
  return { box, ring, u, w, h: H * u, mid: [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2], ...placeTools({ id, w, h: H * u, u, box, ring, ...o }) };
}
const inRoom = (q, t) => q[0] >= TOOL / 2 && q[0] <= t.w - TOOL / 2 && q[1] >= TOOL / 2 && q[1] <= t.h - TOOL / 2;

test('un cadre choisi reste libre sous le doigt : sa croix est à côté de lui, sur les trois murs et à toutes les hauteurs', () => {
  for (const w of [288, 328, 390, 900]) for (const id of Object.keys(PICS)) for (const wall of ['l', 'b', 'r']) {
    const p = PICS[id], { u: U, v: V } = wallBounds(wall, p.w, p.h), u = w / W;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 5; j++) {
      const q = { w: wall, u: U[0] + ((U[1] - U[0]) * i) / 6, v: V[0] + ((V[1] - V[0]) * j) / 5 }, box = boxOf(picPoly(id, q), u), t = { w, h: H * u, ...placeTools({ id, w, h: H * u, u, box, ring: null }) }, what = `${id} ${wall} ${q.u.toFixed(1)} ${q.v.toFixed(1)} (${w})`;
      assert.equal(t.turn, null, 'un cadre ne tourne pas');
      assert.ok(inRoom(t.remove, t), what + ' : dans la pièce ' + t.remove);
      // le milieu de ce qu'on voit du cadre : le doigt le reprend toujours
      const mid = [(Math.max(0, box.x0) + Math.min(w, box.x1)) / 2, (Math.max(0, box.y0) + Math.min(H * u, box.y1)) / 2];
      assert.ok(far(t.remove, mid) >= TOOL / 2 + GRIP - 0.01, what + ' : la croix couvre le cadre ' + far(t.remove, mid));
    }
  }
});

test('un petit objet reste libre lui aussi : les deux boutons sont de part et d’autre', () => {
  for (const id of ['obj:globe', 'obj:tasse', 'floor:laine', 'obj:cactus'].filter((x) => shapeOf(x))) for (const x of [-4, 0, 3.5]) for (const y of [0, 1.08]) {
    const t = tools(id, { x, z: 3, a: 0, y });
    assert.ok(far(t.turn, t.mid) >= TOOL / 2 + GRIP - 0.01, id + ' : tourner le couvre'); assert.ok(far(t.remove, t.mid) >= TOOL / 2 + GRIP - 0.01, id + ' : la croix le couvre');
    assert.ok(t.turn[0] < t.mid[0] && t.remove[0] > t.mid[0], id + ' : tourner à gauche, retirer à droite');
  }
});

test('un grand meuble : la croix à son coin en haut à droite, tourner au sol, devant lui, à gauche', () => {
  const P = { x: 0, z: 4.5, a: 0, y: 0 }, t = tools('sofa:velours', P);
  assert.ok(far(t.remove, [t.box.x1, t.box.y0]) < 6 && t.remove[0] >= t.box.x1, 'au coin : ' + t.remove);
  const foot = pr(P.x, 0, P.z).map((v) => v * t.u);
  assert.ok(t.turn[0] < foot[0] - 20 && t.turn[1] > foot[1], 'devant, à gauche : ' + t.turn);
  assert.ok(far(t.turn, spotOn(t.ring, t.th, t.u)) < 0.01, 'il est sur le cercle');
});

test('partout dans la pièce, tous les meubles, dans tous les sens : les boutons y restent, l’un ne couvre pas l’autre', () => {
  let n = 0;
  for (const id of ALL) for (const x of [-5.4, -2, 0, 3, 5.4]) for (const z of [0.9, 4, 7]) for (const a of [0, 0.6, Math.PI / 2, 2.4]) for (const top of [0, 82]) {
    const t = tools(id, { x, z, a, y: 0 }, 328, { top }), what = `${id} ${x} ${z} ${a.toFixed(1)} ${top}`;
    assert.ok(inRoom(t.turn, t) && inRoom(t.remove, t), what + ' : ' + JSON.stringify([t.turn, t.remove]));
    assert.ok(far(t.turn, t.remove) >= TOOL - 0.01, what + ' : l’un sur l’autre ' + JSON.stringify([t.turn, t.remove]));
    assert.ok(t.remove[1] >= top - 0.01, what + ' : sur les couleurs'); n++;
  }
  assert.ok(n > 1000);
});

// du haut du meuble (un peu sous son bord) à son milieu : c'est là qu'on le prend
const grip = (box) => { const x = (box.x0 + box.x1) / 2, m = (box.y0 + box.y1) / 2, y0 = Math.min(m, box.y0 + 12); return [0, 0.25, 0.5, 0.75, 1].map((i) => [x, y0 + (m - y0) * i]); };
test('le chat devant ou à côté, les boutons s’écartent de lui mais jamais jusque là où le doigt prend le meuble (la croix le retirait)', () => {
  let n = 0, near = Infinity;
  for (const id of ALL) for (const [x, z, a] of [[2.34, 2.2, -0.87], [0, 3, 0], [-3, 4.5, Math.PI / 2], [3.6, 5.5, 0.6], [0.5, 1.4, Math.PI]]) for (const dx of [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4]) for (const dz of [-2, -1.4, -0.8, 1]) {
    const cx = x + dx, cz = z + dz; if (cz < 0.3 || Math.abs(cx) > 6) continue;
    const u = 328 / W, kc = 368 / (cz + 8), face = { x: (280 + cx * kc) * u, y: pr(cx, 1.5, cz)[1] * u, r: 0.6 * kc * u }, t = tools(id, { x, z, a, y: 0 }, 328, { face });
    for (const [k, q] of [['tourner', t.turn], ['retirer', t.remove]]) { const d = Math.min(...grip(t.box).map((p) => far(p, q))); n++; near = Math.min(near, d); assert.ok(d > TOOL / 2 + GRIP - 0.5, [id, x, z, 'chat', dx, dz, k, d.toFixed(1)].join(' ')); assert.ok(inRoom(q, t)); }
    assert.ok(far(t.turn, t.remove) > TOOL - 0.5, id + ' : l’un ne couvre pas l’autre');
  }
  assert.ok(n > 5000, n + ' cas, le plus proche à ' + near.toFixed(1));
});

test('un meuble haut et fin (un lampadaire) : la croix est à côté de son abat-jour, pas dessus', () => {
  const t = tools('floor:lampadaire', { x: 0, z: 4, a: 0, y: 0 }); assert.ok(t.remove[0] - t.box.x1 > 0 && t.remove[0] - t.mid[0] >= TOOL / 2 + GRIP - 0.01, 'à droite de lui'); assert.ok(t.remove[1] < t.box.y0 + 30, 'en haut');
});

test('d’un quart de tour à l’autre, le bouton tourner ne bouge pas : on peut le toucher quatre fois de suite', () => {
  for (const id of ['sofa:velours', 'bed:bois', 'table:bureau', 'obj:globe', 'store:classique']) {
    const at = [0, 1, 2, 3].map((i) => tools(id, { x: 0, z: 4, a: (i * Math.PI) / 2, y: 0 }).turn);
    for (const q of at) assert.ok(far(q, at[0]) < 1, id + ' : ' + JSON.stringify(at));
  }
});

test('pendant qu’on tourne, le bouton suit son cercle sans sortir de la pièce : on le voit en entier, même celui du tapis', () => {
  for (const w of [288, 328, 900]) for (const [id, P] of [['rug', { x: 0, z: 2.775 }], ['bed:bois', { x: -3.6, z: 5.6 }], ['sofa:velours', { x: 1, z: 1.4 }], ['floor:gamelle', { x: 5.9, z: 0.6 }]]) {
    const u = w / W, h = H * u, g = ringOf(id, P, u); let out = 0;
    for (let d = 0; d < 360; d += 5) {
      const th = (d * Math.PI) / 180, free = spotOn(g, th, u), q = slideOn(g, th, u, w, h), what = id + ' ' + d + '° ' + q;
      assert.ok(inRoom(q, { w, h }), what + ' : dans la pièce');
      if (inRoom([free[0] - 2, free[1] - 2], { w, h }) && inRoom([free[0] + 2, free[1] + 2], { w, h })) assert.ok(far(q, free) < 0.01, what + ' : sur le cercle'); else out++;
    }
    if (id === 'rug') assert.ok(out > 10, 'le cercle du tapis passe bien sous le bord');
  }
});

test('ils ne couvrent pas la tête du chat, et ne dansent pas quand elle bouge un peu', () => {
  const P = { x: 0, z: 4.5, a: 0, y: 0 }, free = tools('floor:coussin', P), face = { x: free.remove[0] - 6, y: free.remove[1] + 4, r: 17 };
  const t = tools('floor:coussin', P, 328, { face });
  for (const q of [t.turn, t.remove]) assert.ok(far(q, [face.x, face.y]) >= face.r + 16 - 0.01, 'sur sa tête : ' + JSON.stringify([q, face]));
  // il respire, il penche la tête : les boutons gardent leur place
  let was = t; for (let i = 0; i < 12; i++) { const now = tools('floor:coussin', P, 328, { face: { ...face, y: face.y + 1.2 * Math.sin(i) }, was }); assert.deepEqual([now.turn, now.remove], [t.turn, t.remove], 'image ' + i); was = now; }
  // il est parti : ils reviennent à leur place
  const back = tools('floor:coussin', P, 328, { face: { x: 40, y: 220, r: 17 }, was }); assert.deepEqual([back.turn, back.remove], [free.turn, free.remove]);
});
