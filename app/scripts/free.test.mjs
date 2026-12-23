import test from 'node:test';
import assert from 'node:assert/strict';
import { bringIn, findSpot, hang, inRoom, isGift, layoutOf, ownedPieces, PICS, placePic, placeRug, placeWindow, putAwayPiece, saveLayout, serialize, storedOf, tryLayout, untangle, winRect } from '../src/cat/free.js';
import { moveHome } from '../src/cat/home.js';
import { footAt, prismsAt, shapeOf } from '../src/cat/shapes.js';
import { overlaps } from '../src/cat/geom.js';
import { footprint } from '../src/cat/places.js';
import { specOf } from '../src/cat/home.js';

// Aucun article ne chevauche un autre (à hauteur égale), et tous sont dans la pièce.
function sound(at) {
  const ids = Object.keys(at).filter((id) => id !== 'rug');
  for (const id of ids) for (const [x, z] of footAt(shapeOf(id), at[id])) assert.ok(x >= -6.56 && x <= 6.56 && z >= -0.01 && z <= 7.96, id + ' sort de la pièce');
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    for (const a of prismsAt(shapeOf(ids[i]), at[ids[i]])) for (const b of prismsAt(shapeOf(ids[j]), at[ids[j]])) {
      if (a.y0 < b.y1 - 0.02 && b.y0 < a.y1 - 0.02) assert.ok(!overlaps(a.poly, b.poly, 0.02), ids[i] + ' chevauche ' + ids[j]);
    }
  }
}

test('un nouveau joueur : le lit contre le mur de gauche, la tête au fond ; le tapis ; la fenêtre au milieu', () => {
  const L = layoutOf({});
  assert.deepEqual(Object.keys(L.at).sort(), ['bed:bois', 'rug']);
  const bed = L.at['bed:bois'], [x0, x1, z0, z1] = footprint('mur-g', specOf('bed:bois'));
  assert.ok(Math.abs(bed.a + Math.PI / 2) < 1e-9, 'la tête au fond, comme avant');
  assert.ok(Math.abs(bed.x - (x0 + x1) / 2) < 0.05 && Math.abs(bed.z - (z0 + z1) / 2) < 0.05, 'à la même place qu’avant');
  assert.deepEqual(L.win, { u: 0, v: 2.75 });
  assert.deepEqual(Object.keys(L.wall).sort(), ['pic:1', 'pic:2', 'pic:3', 'pic:4', 'pic:5'], 'les cinq cadres offerts, et eux seuls');
  sound(L.at);
});

test('l’ancienne pièce est reprise telle quelle, et elle n’est jamais modifiée', () => {
  const S = moveHome({ cat: { look: {} }, lib: { own: { 'obj:globe': '2026-01-01', 'obj:radio': '2026-01-01' }, set: {}, put: { table: 'obj:globe', commode: 'obj:radio' } } });
  const before = JSON.stringify(S.lib.room);
  const L = layoutOf(S);
  for (const id of ['bed:bois', 'sofa:velours', 'table:basse', 'store:classique']) assert.ok(L.at[id], id);
  assert.ok(Math.abs(L.at['sofa:velours'].a) < 1e-9 && Math.abs(L.at['store:classique'].a + Math.PI / 2) < 1e-9);
  // les objets sur leurs meubles, au milieu du dessus
  assert.equal(L.at['obj:globe'].y, 1.08);
  assert.equal(L.at['obj:radio'].y, 2.68);
  sound(L.at);
  assert.equal(JSON.stringify(S.lib.room), before);
  assert.equal(S.lib.free, undefined, 'rien n’est écrit tant qu’on ne touche à rien');
});

test('enregistré puis relu : chaque chose revient exactement à sa place', () => {
  const S = { lib: { own: { 'sofa:club': 1, 'table:bureau': 1, 'obj:lampe': 1 } } };
  const L = layoutOf(S);
  L.at['sofa:club'] = { x: 1.2345678, z: 4.3210987, a: 1.5707963, y: 0 };
  L.at['table:bureau'] = { x: -2.5, z: 2.1, a: -0.31, y: 0 };
  L.at['obj:lampe'] = { x: -2.4, z: 1.7, a: 0, y: 1.75 };
  L.win = { u: -3.2, v: 2.1 };
  saveLayout(S, L);
  const R = layoutOf(S);
  assert.deepEqual(R.at['sofa:club'], { x: 1.235, z: 4.321, a: 1.571, y: 0 });
  assert.deepEqual(R.at['obj:lampe'], { x: -2.4, z: 1.7, a: 0, y: 1.75 });
  assert.deepEqual(R.win, { u: -3.2, v: 2.1 });
  // relire puis réécrire ne change rien (aucune dérive d'une ouverture à l'autre)
  const once = JSON.stringify(S.lib.free);
  saveLayout(S, layoutOf(S));
  assert.equal(JSON.stringify(S.lib.free), once);
  assert.equal(JSON.stringify(serialize(layoutOf(S))), once);
});

test('une place libre ne chevauche rien et reste dans la pièce, même pleine', () => {
  const at = { 'bed:bois': { x: -4.4, z: 5.5, a: Math.PI / 2, y: 0 }, 'sofa:angle': { x: 2, z: 6.5, a: 0, y: 0 } };
  for (const id of ['table:basse', 'store:buffet', 'floor:arbre', 'sofa:velours', 'floor:panier', 'table:ronde', 'obj:globe', 'floor:laine', 'store:haute', 'sofa:chesterfield']) {
    const p = findSpot(at, id, { x: 0, z: 2.6 });
    assert.ok(p, id + ' trouve une place');
    at[id] = p;
    sound(at);
  }
  // une pièce vraiment pleine : plus de place, on le dit (null) plutôt que de chevaucher
  const full = {};
  let n = 0;
  for (let i = 0; i < 40; i++) { const p = findSpot(full, 'store:classique', { x: 0, z: 3 }); if (!p) break; full['store:classique' + i] = p; n++; }
  void n; // (les identifiants inconnus n'ont pas de forme : la boucle s'arrête d'elle-même)
});

test('acheter : l’article arrive dans la pièce ; ranger : il revient dans les affaires ; ce qu’il portait tombe', () => {
  const S = { lib: { own: { 'sofa:club': 1, 'table:basse': 1, 'obj:globe': 1 } } };
  assert.deepEqual(storedOf(S, layoutOf(S)).sort(), ['obj:globe', 'sofa:club', 'table:basse']);
  assert.ok(bringIn(S, 'table:basse'));
  assert.ok(bringIn(S, 'sofa:club'));
  sound(layoutOf(S).at);
  const L = layoutOf(S), tb = L.at['table:basse'];
  L.at['obj:globe'] = { x: tb.x, z: tb.z, a: 0, y: 1.08 };
  saveLayout(S, L);
  putAwayPiece(S, 'table:basse');
  assert.equal(layoutOf(S).at['table:basse'], undefined);
  assert.equal(layoutOf(S).at['obj:globe'].y, 0, 'le globe est au sol');
  assert.ok(storedOf(S, layoutOf(S)).includes('table:basse'));
  assert.equal(bringIn(S, 'sofa:velours'), null, 'pas à toi');
  // même le lit se range : la pièce peut rester vide
  for (const id of ['bed:bois', 'sofa:club', 'obj:globe', 'rug', ...Object.keys(PICS)]) putAwayPiece(S, id);
  assert.deepEqual(layoutOf(S).at, {});
  assert.deepEqual(layoutOf(S).wall, {});
  assert.equal(storedOf(S, layoutOf(S)).length, ownedPieces(S).length);
});

test('la boutique essaie un article sur une place libre, sans rien enregistrer', () => {
  const S = { lib: { own: {} } }, L = layoutOf(S), T = tryLayout(L, 'sofa:velours');
  assert.ok(T.at['sofa:velours'] && !L.at['sofa:velours']);
  sound(T.at);
  assert.equal(S.lib.free, undefined);
});

test('les cadres et la fenêtre restent accrochés à leur mur, sans se chevaucher', () => {
  const L = layoutOf({});
  // la fenêtre ne sort pas du mur du fond
  const far = placeWindow(L, -40, 9);
  assert.ok(far.u - 1.55 - 1.25 >= -6.6 && far.v + 4.8 + 1.35 <= 9.5);
  // un cadre posé sur la fenêtre s'en écarte
  const q = placePic(L, 'pic:1', 'b', 0, 5);
  assert.ok(q && q.w === 'b');
  const r = winRect(L.win), p = PICS['pic:1'];
  assert.ok(q.u + p.w / 2 <= r[0] + 1e-6 || q.u - p.w / 2 >= r[1] - 1e-6 || q.v - p.h / 2 >= r[3] - 1e-6 || q.v + p.h / 2 <= r[2] + 1e-6);
  // deux cadres sur le même mur ne se recouvrent pas
  L.wall['pic:1'] = placePic(L, 'pic:1', 'l', 4, 6);
  const q2 = placePic(L, 'pic:2', 'l', 4, 6);
  assert.ok(Math.abs(q2.u - 4) + Math.abs(q2.v - 6) > 0.5);
  // le tapis reste entier dans la pièce, même tourné
  const rug = placeRug({ x: 6, z: 7.9, a: 0.8 });
  for (const [x, z] of footAt(shapeOf('rug'), rug)) assert.ok(x >= -6.56 && x <= 6.56 && z >= -0.01 && z <= 7.96);
  assert.ok(inRoom(0, 3) && !inRoom(6.3, 0.1));
});

// Sur les murs : rien ne se recouvre (ni deux cadres, ni un cadre et la fenêtre), et chaque cadre est entier sur son mur.
function hung(L) {
  const box = ([id, q]) => { const p = PICS[id]; assert.ok(p && ['l', 'b', 'r'].includes(q.w), id); return [q.u - p.w / 2, q.u + p.w / 2, q.v - p.h / 2, q.v + p.h / 2]; };
  const all = Object.entries(L.wall), over = (a, b) => a[0] < b[1] - 1e-6 && b[0] < a[1] - 1e-6 && a[2] < b[3] - 1e-6 && b[2] < a[3] - 1e-6;
  all.forEach((A, i) => {
    const a = box(A); assert.ok(a[2] > 1 && a[3] <= 9.5 && a[0] >= (A[1].w === 'b' ? -6.6 : 1.3) && a[1] <= (A[1].w === 'b' ? 6.6 : 8), A[0] + ' entier sur son mur : ' + a);
    if (A[1].w === 'b') assert.ok(!over(a, winRect(L.win)), A[0] + ' sur la fenêtre');
    for (const B of all.slice(i + 1)) if (A[1].w === B[1].w) assert.ok(!over(a, box(B)), A[0] + ' sur ' + B[0]);
  });
}

test('une photo encadrée s’accroche au mur : ni au sol, ni sur un meuble', () => {
  const S = { lib: { own: { 'obj:cadre': 1 } } };
  assert.ok(storedOf(S, layoutOf(S)).includes('obj:cadre'), 'à toi, pas encore accrochée');
  assert.ok(bringIn(S, 'obj:cadre'));
  const L = layoutOf(S);
  assert.ok(L.wall['obj:cadre']); assert.equal(L.at['obj:cadre'], undefined); hung(L);
  assert.ok(!storedOf(S, L).includes('obj:cadre'));
  putAwayPiece(S, 'obj:cadre');
  assert.ok(!layoutOf(S).wall['obj:cadre'] && storedOf(S, layoutOf(S)).includes('obj:cadre'), 'rangée, et toujours à toi');
  // la boutique l'essaie au mur aussi
  const T = tryLayout(layoutOf({}), 'obj:cadre'); assert.ok(T.wall['obj:cadre'] && !T.at['obj:cadre']); hung(T);
});

test('une photo pas achetée n’est jamais dans la pièce ; les cadres offerts sont à tout le monde', () => {
  const S = { lib: { own: {}, free: { v: 1, at: { 'bed:bois': [-3, 5, 0, 0], 'obj:cadre': [0, 2.6, 0, 0] }, wall: { 'obj:cadre': ['b', 4.7, 6.4], 'pic:2': ['l', 5, 6] }, win: [0, 2.75], mute: false } } }, L = layoutOf(S);
  assert.deepEqual([Object.keys(L.at), Object.keys(L.wall)], [['bed:bois'], ['pic:2']]);
  assert.ok(!ownedPieces(S).includes('obj:cadre')); assert.equal(bringIn(S, 'obj:cadre'), null);
  assert.equal(ownedPieces(S).filter(isGift).length, 5); assert.equal(isGift('obj:cadre'), false);
});

test('un cadre reste à hauteur de mur, même lâché vers le sol ou le plafond : jamais au ras de la plinthe', () => {
  const L = layoutOf({ lib: { own: { 'obj:cadre': 1 } } }); L.wall = {};
  for (const id of Object.keys(PICS)) for (const w of ['l', 'b', 'r']) for (const v of [-6, 0, 1, 12]) {
    const q = placePic(L, id, w, w === 'b' ? 4.7 : 4, v), h = PICS[id].h; assert.ok(q, id);
    assert.ok(q.v - h / 2 >= 1.8 && q.v + h / 2 <= 9.5, id + ' sur ' + w + ' : de ' + (q.v - h / 2).toFixed(2) + ' à ' + (q.v + h / 2).toFixed(2));
  }
});

test('la place d’un cadre est prise : il trouve un autre bout de mur', () => {
  // la fenêtre poussée d'un bout à l'autre du mur, et les cinq cadres offerts serrés autour de sa place
  for (const u of [-3.6, -2, 0, 2, 3.6]) for (const tight of [false, true]) {
    const L = layoutOf({}); L.win = placeWindow({ wall: {} }, u, 2.75);
    if (tight) for (const id of Object.keys(L.wall)) { delete L.wall[id]; L.wall[id] = placePic(L, id, 'b', 4.7 * (u > 0 ? -1 : 1), 6.4) || hang(L, id); }
    const q = hang(L, 'obj:cadre'); assert.ok(q, 'une place, fenêtre en ' + u); L.wall['obj:cadre'] = q; hung(L);
  }
});

test('une photo posée au sol ou sur un meuble, d’avant, passe au mur toute seule ; les données et le reste de la pièce ne bougent pas', () => {
  const at = { 'bed:bois': [-3.2, 5.6, 0, 0], 'table:basse': [1, 3.6, 0, 0], 'obj:globe': [0.6, 3.6, 0, 1.08] }, wall = { 'pic:1': ['b', 4.7, 6.4], 'pic:4': ['r', 3.95, 7.2] };
  for (const pose of [[0, 1.4, 0, 0], [1.4, 3.6, 0, 1.08], [4, 2, 1.2, 0]]) {
    const S = { lib: { own: { 'table:basse': 1, 'obj:globe': 1, 'obj:cadre': 1 }, set: {}, tint: {}, free: { v: 1, at: { ...at, 'obj:cadre': pose }, wall, win: [0, 2.75], mute: true } } }, saved = JSON.stringify(S), L = layoutOf(S);
    assert.equal(JSON.stringify(S), saved, 'lire ne change rien aux données');
    assert.equal(L.at['obj:cadre'], undefined); assert.ok(L.wall['obj:cadre'], 'au mur'); hung(L);
    for (const [id, p] of Object.entries(at)) assert.deepEqual(L.at[id], { x: p[0], z: p[1], a: p[2], y: p[3] }, id);
    for (const [id, q] of Object.entries(wall)) assert.deepEqual(L.wall[id], { w: q[0], u: q[1], v: q[2] }, id);
    assert.equal(L.mute, true); assert.deepEqual(L.win, { u: 0, v: 2.75 });
    // toujours au même endroit, puis enregistrée telle quelle
    assert.deepEqual(layoutOf(S).wall, L.wall);
    saveLayout(S, L); const once = JSON.stringify(S.lib.free); assert.deepEqual(Object.keys(S.lib.free.at).includes('obj:cadre'), false); saveLayout(S, layoutOf(S)); assert.equal(JSON.stringify(S.lib.free), once);
  }
  // l'ancienne pièce, par zones : la photo était sur la table
  const O = moveHome({ cat: { look: {} }, lib: { own: { 'obj:cadre': 1 }, set: {}, put: { table: 'obj:cadre' } } }), M = layoutOf(O);
  assert.ok(M.wall['obj:cadre'] && !M.at['obj:cadre'], 'reprise de l’ancienne pièce'); assert.ok(M.at['table:basse']); hung(M);
});

test('des articles qui se chevauchent sont écartés (le plus léger bouge)', () => {
  const at = untangle({ 'sofa:velours': { x: 0, z: 4, a: 0, y: 0 }, 'floor:laine': { x: 0.2, z: 4, a: 0, y: 0 }, 'table:basse': { x: 0.5, z: 4.2, a: 0.4, y: 0 }, 'store:haute': { x: 7, z: 9, a: 0, y: 0 } });
  sound(at);
  assert.deepEqual([at['sofa:velours'].x, at['sofa:velours'].z], [0, 4], 'le canapé, le plus lourd, ne bouge pas');
});

test('une pièce rangée quand les volumes étaient plus minces : tout est encore là, rien ne pivote, rien ne se chevauche, et l’enregistrement ne change pas', () => {
  const at = { 'bed:bois': [2.6, 5.9, 0, 0], 'sofa:angle': [-3.2, 5.8, 0, 0], 'floor:coussin': [0.1, 7.4, 0, 0], 'floor:panier': [-0.3, 2.2, 0, 0], 'floor:gamelle': [0.95, 2.2, 0, 0], 'table:basse': [-3.2, 3.6, 0, 0], 'obj:livres': [1.15, 5.9, 0, 1.42], 'obj:lampe': [-3.2, 3.6, 0, 1.08] };
  const S = { lib: { own: Object.fromEntries(Object.keys(at).map((id) => [id, 1])), set: {}, tint: {}, free: { v: 1, at, wall: {}, win: [0, 2.75], mute: false } } }, saved = JSON.stringify(S), L = layoutOf(S);
  assert.equal(JSON.stringify(S), saved, 'les données ne sont pas touchées'); assert.deepEqual(Object.keys(L.at).sort(), Object.keys(at).sort());
  for (const [id, p] of Object.entries(at)) { const q = L.at[id]; assert.ok(Math.hypot(q.x - p[0], q.z - p[1]) < 0.55, id + ' a bougé de ' + Math.hypot(q.x - p[0], q.z - p[1]).toFixed(2)); assert.equal(q.a, p[2]); }
  for (const id of ['bed:bois', 'sofa:angle', 'table:basse', 'obj:lampe']) assert.ok(Math.hypot(L.at[id].x - at[id][0], L.at[id].z - at[id][1]) < 1e-9, id + ' ne bouge pas');
  assert.ok(L.at['obj:livres'].y > 1.9, 'les livres sont sur l’oreiller, pas dedans');
  const ids = Object.keys(at), P = Object.fromEntries(ids.map((id) => [id, prismsAt(shapeOf(id), L.at[id])])); for (const a of ids) for (const b of ids) if (a < b) assert.ok(!P[a].some((p) => P[b].some((q) => p.y0 < q.y1 - 0.02 && q.y0 < p.y1 - 0.02 && overlaps(p.poly, q.poly, 0.02))), a + ' dans ' + b);
  const again = layoutOf({ lib: { ...S.lib, free: serialize(L) } }); for (const id of ids) assert.ok(Math.hypot(again.at[id].x - L.at[id].x, again.at[id].z - L.at[id].z) < 0.002, id + ' : une fois suffit');
});
