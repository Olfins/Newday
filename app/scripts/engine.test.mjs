import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, HOVER, rayEntry } from '../src/cat/engine.js';
import { overlaps } from '../src/cat/geom.js';
import { inRoom, layoutOf, ROOM } from '../src/cat/free.js';
import { prismsAt, shapeOf } from '../src/cat/shapes.js';
import { onPlane, pr } from '../src/cat/view.js';

const base = (at, extra = {}) => ({ at, wall: { 'pic:4': { w: 'r', u: 3.95, v: 7.2 } }, win: { u: 0, v: 2.75 }, mute: false, ...extra });
const run = (E, s = 1) => { for (let i = 0; i < Math.round(s * 60); i++) E.step(1 / 60); };
// un geste : appuyer en a, glisser jusqu'à b en n images, lâcher (o : options du lâcher)
function gesture(E, a, b, n = 30, o = {}) {
  E.down(a[0], a[1]);
  for (let i = 1; i <= n; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); E.step(1 / 60); }
  return E.up(b[0], b[1], o);
}
// le milieu à l'écran d'un article (un point qui est bien sur lui)
const onIt = (E, id) => { const P = E.world.pose(id), sh = shapeOf(id); return pr(P.x, P.y + Math.min(sh.h * 0.5, 1), P.z); };
function noOverlap(E) {
  const ids = E.world.ids();
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    for (const a of E.world.prisms(ids[i])) for (const b of E.world.prisms(ids[j])) {
      if (a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05 && overlaps(a.poly, b.poly, 0.04)) return `${ids[i]} / ${ids[j]}`;
    }
  }
  return null;
}

test('le rayon entre dans un volume par le dessus ou par le flanc', () => {
  const P = prismsAt(shapeOf('table:basse'), { x: 0, z: 3, a: 0, y: 0 });
  const top = rayEntry(P, ...pr(0, 1.08, 3.1));
  assert.ok(top && top.top && Math.abs(top.y - 1.08) < 0.02, JSON.stringify(top));
  const side = rayEntry(P, ...pr(0, 0.9, 2.3));
  assert.ok(!side || !side.top || side.z < 2.6);
});

test('un meuble saisi suit le doigt au point près et se pose là où on le lâche', () => {
  const saved = [];
  const E = createEngine(base({ 'sofa:velours': { x: -2, z: 4, a: 0, y: 0 } }), { onSave: (L) => saved.push(L) });
  const a = onIt(E, 'sofa:velours'), b = [a[0] + 60, a[1] + 25];
  E.down(a[0], a[1]);
  for (let i = 1; i <= 40; i++) { E.move(a[0] + (60 * i) / 40, a[1] + (25 * i) / 40); E.step(1 / 60); }
  // le point saisi est resté sous le doigt : le même rayon touche encore le canapé à la même hauteur
  const hit = rayEntry(E.world.prisms('sofa:velours'), b[0], b[1]);
  assert.ok(hit, 'le doigt est toujours sur le canapé');
  const before = E.world.pose('sofa:velours');
  E.up(b[0], b[1]);
  run(E, 2);
  const after = E.world.pose('sofa:velours');
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 1e-3, 'posé là où on le lâche');
  assert.equal(saved.length, 1, 'enregistré une fois, quand tout est posé');
  assert.deepEqual(saved[0].at['sofa:velours'], after);
});

test('le calme se compte en vrai temps : au repos, la boucle ne passe que quatre fois par seconde, et l’enregistrement arrive quand même une seconde après', () => {
  const saved = [];
  const E = createEngine(base({ 'sofa:velours': { x: -2, z: 4, a: 0, y: 0 } }), { onSave: (L) => saved.push(L) });
  const a = onIt(E, 'sofa:velours');
  gesture(E, a, [a[0] + 40, a[1] + 10], 30);
  for (let i = 0; i < 12; i++) E.step(1 / 60); // 0,2 s d'images, puis la boucle ralentit : un pas toutes les 266 ms
  assert.equal(saved.length, 0, 'pas encore');
  let idle = 0;
  while (!saved.length && idle < 10) { E.step(0.266); idle += 0.266; }
  assert.equal(saved.length, 1, 'enregistré');
  assert.ok(idle <= 1.1, 'une seconde de calme, pas sept : ' + idle.toFixed(2) + ' s');
});

test('un objet porté passe au-dessus et se pose sur la table visée', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 3, a: 0, y: 0 }, 'obj:globe': { x: 3.5, z: 2, a: 0, y: 0 } }));
  const g = E.world.pose('obj:globe'), a = onIt(E, 'obj:globe'), b0 = pr(g.x, g.y, g.z), aim = pr(0.2, 1.08, 3.1);
  const b = [aim[0] - (b0[0] - a[0]), aim[1] - (b0[1] - a[1])];
  gesture(E, a, b, 40);
  run(E, 2);
  const p = E.world.pose('obj:globe');
  assert.ok(Math.abs(p.y - 1.08) < 0.02, 'sur la table : ' + p.y);
  assert.equal(E.world.support('obj:globe'), 'table:basse');
  assert.ok(Math.hypot(p.x - 0.2, p.z - 3.1) < 0.08, `là où on vise : ${p.x} ${p.z}`);
});

test('pousser : le léger glisse, le lourd résiste ; rien ne passe au travers', () => {
  const E = createEngine(base({ 'sofa:angle': { x: 2.5, z: 4, a: 0, y: 0 }, 'table:basse': { x: -2.5, z: 4, a: 0, y: 0 } }));
  const s0 = E.world.pose('sofa:angle');
  // la table (20 kg) contre le canapé d'angle (90 kg) : le canapé ne bouge pas
  const a = onIt(E, 'table:basse');
  gesture(E, a, [a[0] + 260, a[1]], 50);
  run(E, 1);
  const s1 = E.world.pose('sofa:angle');
  assert.ok(Math.hypot(s1.x - s0.x, s1.z - s0.z) < 0.01, 'le canapé résiste');
  assert.equal(noOverlap(E), null);
  // le canapé contre la table : la table est poussée
  const t0 = E.world.pose('table:basse'), c = onIt(E, 'sofa:angle');
  gesture(E, c, [c[0] - 200, c[1]], 50);
  run(E, 1);
  const t1 = E.world.pose('table:basse');
  assert.ok(t1.x < t0.x - 0.5, 'la table est poussée');
  assert.equal(noOverlap(E), null);
});

test('ranger le meuble qui porte un objet : l’objet tombe au sol, la pièce peut être vide', () => {
  const saved = [];
  const E = createEngine(base({ 'table:basse': { x: 0, z: 3, a: 0, y: 0 }, 'obj:globe': { x: 0, z: 3, a: 0, y: 1.08 } }), { onSave: (L) => saved.push(L) });
  run(E, 0.2);
  assert.equal(E.world.support('obj:globe'), 'table:basse');
  E.putAway('table:basse');
  run(E, 2);
  assert.ok(Math.abs(E.world.pose('obj:globe').y) < 1e-6);
  E.putAway('obj:globe'); E.putAway('rug');
  run(E, 1);
  const L = saved.at(-1);
  assert.deepEqual(Object.keys(L.at), []);
});

test('toucher choisit ; toucher le vide ne choisit rien', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 3, a: 0, y: 0 } }));
  const a = onIt(E, 'table:basse');
  E.down(...a); E.up(...a);
  assert.equal(E.selected(), 'table:basse');
  E.down(30, 120); E.up(30, 120);
  assert.equal(E.selected(), null);
});

test('un appui tourne d’un quart de tour, sur place : 4 positions', () => {
  for (const id of ['table:bureau', 'bed:bois', 'store:classique']) {
    const E = createEngine(base({ [id]: { x: 0, z: 4, a: 0, y: 0 } }));
    E.select(id);
    for (let i = 1; i <= 4; i++) {
      assert.ok(E.turn());
      const p = E.world.pose(id), d = p.a - (i * Math.PI) / 2;
      assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1e-6, id + ' tout de suite : ' + p.a);
      assert.ok(Math.hypot(p.x, p.z - 4) < 1e-6);
    }
    run(E, 2);
    assert.equal(E.awake(), false);
  }
  const R = createEngine(base({ rug: { x: 0, z: 3, a: 0, y: 0 } }));
  R.select('rug'); R.turn();
  assert.ok(Math.abs(R.rug().a - Math.PI / 2) < 1e-6);
});

test('ce qui est posé dessus tourne avec le meuble ; sans place, rien ne bouge', () => {
  const E = createEngine(base({ 'store:classique': { x: 0, z: 4, a: 0, y: 0 }, 'obj:lampe': { x: 0.5, z: 4, a: 0, y: shapeOf('store:classique').h } }));
  run(E, 1);
  const y = E.world.pose('obj:lampe').y;
  E.turn('store:classique'); run(E, 1);
  const p = E.world.pose('obj:lampe');
  assert.ok(Math.hypot(p.x, p.z - 4.5) < 0.05 && Math.abs(p.y - y) < 0.02, JSON.stringify(p));
  assert.equal(E.turn('bed:bois'), false);
});

test('entre des voisins, tourner écarte le meuble ou passe au quart suivant : rien ne se traverse', () => {
  const at = { 'bed:bois': { x: -3.6, z: 5.4, a: 0, y: 0 }, 'sofa:velours': { x: 0.6, z: 6.6, a: 0, y: 0 }, 'table:basse': { x: 0.4, z: 3.6, a: 0, y: 0 }, 'store:classique': { x: 4.6, z: 7.2, a: 0, y: 0 } };
  for (const id of Object.keys(at)) {
    const E = createEngine(base(at));
    run(E, 0.5);
    for (let i = 0; i < 4; i++) {
      const before = E.world.poses();
      const ok = E.turn(id);
      assert.equal(noOverlap(E), null, id + ' ' + i);
      if (!ok) assert.deepEqual(E.world.poses(), before);
      run(E, 0.3);
      for (const o of Object.keys(at)) if (o !== id) assert.ok(Math.hypot(E.world.pose(o).x - before[o].x, E.world.pose(o).z - before[o].z) < 0.05, o + ' n’a pas bougé');
    }
  }
});

test('un meuble de travers revient au quart de tour ; une pièce déjà rangée aussi', () => {
  const L = layoutOf({ lib: { own: { 'sofa:velours': 1 }, free: { v: 1, at: { 'bed:bois': [-2, 4, 0.7, 0], 'sofa:velours': [2.5, 4, 1.2, 0] }, wall: {}, win: [0, 2.75] } } });
  assert.equal(L.at['bed:bois'].a, 0);
  for (const p of Object.values(L.at)) assert.ok(Math.abs(Math.sin(2 * p.a)) < 1e-6);
  const E = createEngine(base({ 'table:bureau': { x: 0, z: 4, a: 0.6, y: 0 } }));
  E.turn('table:bureau');
  assert.ok(Math.abs(E.world.pose('table:bureau').a - Math.PI / 2) < 1e-6);
});

test('le tapis glisse sous les meubles ; les cadres glissent sur les murs', () => {
  const E = createEngine(base({ rug: { x: -0.75, z: 2.775, a: 0, y: 0 }, 'table:basse': { x: 3, z: 5, a: 0, y: 0 } }));
  const t0 = E.world.pose('table:basse'), a = pr(-2.5, 0, 1.4);
  assert.equal(E.hitAt(...a).kind, 'rug');
  gesture(E, a, [a[0] + 40, a[1] - 10], 20);
  assert.ok(E.rug().x > -0.75 + 0.5);
  assert.deepEqual(E.world.pose('table:basse'), t0);
  // le cadre du mur de droite passe sur le mur du fond
  const q = E.wall()['pic:4'], p = pr(6.6, q.v, q.u);
  assert.equal(E.hitAt(...p).kind, 'pic');
  gesture(E, p, pr(3.5, 7, 8), 30);
  assert.equal(E.wall()['pic:4'].w, 'b');
});

test('une photo encadrée arrive au mur, qu’on la touche ou qu’on la glisse ; elle suit le doigt sur les murs', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 3, a: 0, y: 0 } })), photo = () => E.wall()['obj:cadre'];
  assert.ok(E.bringIn('obj:cadre')); run(E, 1.5);
  assert.ok(photo() && !E.world.has('obj:cadre') && !E.layout().at['obj:cadre'], 'touchée : au mur, pas au sol');
  assert.equal(E.turn('obj:cadre'), false, 'un cadre ne tourne pas');
  assert.ok(E.putAway('obj:cadre')); assert.equal(photo(), undefined);
  // glissée depuis les affaires, sous la pièce : le doigt entre par le sol, puis monte au mur ; elle est sous le doigt
  const a = pr(3, 0, 0.6), b = pr(4.7, 6.2, 8);
  assert.ok(E.bringIn('obj:cadre', ...a, { drag: true })); assert.equal(E.dragging().kind, 'pic');
  assert.ok(photo().v > 1.5, 'le doigt sur le sol : elle est déjà au mur');
  for (let i = 1; i <= 20; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / 20, a[1] + ((b[1] - a[1]) * i) / 20); E.step(1 / 60); }
  assert.ok(photo().w === 'b' && Math.abs(photo().u - 4.7) < 0.05 && Math.abs(photo().v - 6.2) < 0.05, 'sous le doigt : ' + JSON.stringify(photo()));
  const c = pr(-6.6, 6, 3.4); E.move(...c); E.step(1 / 60); assert.equal(photo().w, 'l', 'le mur que montre le doigt');
  E.up(...c); run(E, 1.5); assert.equal(E.layout().wall['obj:cadre'].w, 'l');
  // lâchée sur les affaires : rangée
  const q = photo(), p = pr(-6.6, q.v, q.u); gesture(E, p, [p[0], 470], 10, { tray: true }); assert.equal(photo(), undefined);
});

test('la fenêtre couvre la place d’un cadre : il s’accroche ailleurs au lieu de rester rangé', () => {
  for (const u of [-3.6, 0, 3.6]) {
    const E = createEngine(base({}, { win: { u, v: 2.75 } }));
    assert.ok(E.bringIn('obj:cadre'), 'fenêtre en ' + u); assert.ok(E.wall()['obj:cadre']);
  }
});

test('un article acheté arrive dans la pièce, sur une place libre ; glissé depuis les affaires, on le tient', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 2.6, a: 0, y: 0 } }));
  assert.ok(E.bringIn('sofa:club'));
  run(E, 2);
  assert.equal(noOverlap(E), null);
  assert.ok(E.bringIn('obj:lampe', ...pr(-3, 0, 3), { drag: true }));
  assert.equal(E.dragging().id, 'obj:lampe');
  E.move(...pr(-3.5, 0, 3.5)); E.step(1 / 60);
  E.up(...pr(-3.5, 0, 3.5));
  run(E, 2);
  assert.ok(E.world.has('obj:lampe'));
  // lâché sur les affaires : rangé
  const a = onIt(E, 'obj:lampe');
  gesture(E, a, [a[0], 470], 10, { tray: true });
  assert.ok(!E.world.has('obj:lampe'));
});

test('ce qu’on sort des affaires tombe sur une place libre : jamais sur ce qui est déjà posé', () => {
  // la table au milieu, le globe dessus ; on sort l'un après l'autre des petites choses, qui tombent d'en haut
  const E = createEngine(base({ 'table:basse': { x: 0.6, z: 1.3, a: 0, y: 0 }, 'obj:globe': { x: 0.6, z: 1.3, a: 0, y: 1.08 } }));
  run(E, 0.5);
  for (const id of ['floor:coussin', 'floor:laine', 'floor:gamelle', 'obj:lampe', 'obj:livres', 'obj:radio', 'obj:souris', 'obj:bocal']) {
    assert.ok(E.bringIn(id), id);
    run(E, 0.4);
    const g = E.world.pose('obj:globe');
    assert.equal(E.world.support('obj:globe'), 'table:basse', id + ' a fait tomber le globe : ' + JSON.stringify(g));
    assert.ok(Math.hypot(g.x - 0.6, g.z - 1.3) < 0.05, id + ' a poussé le globe : ' + JSON.stringify(g));
  }
  run(E, 3);
  assert.equal(noOverlap(E), null);
  for (const id of E.world.ids()) assert.ok(E.world.pose(id).y === 0 || E.world.support(id), id + ' flotte');
});

test('la pièce enregistrée revient à l’identique', () => {
  const saved = [];
  const E = createEngine(base({ 'table:basse': { x: 0.123, z: 3.456, a: 0.789, y: 0 }, 'obj:globe': { x: 0.2, z: 3.4, a: 0, y: 1.08 } }), { onSave: (L) => saved.push(L) });
  const a = onIt(E, 'table:basse');
  gesture(E, a, [a[0] + 30, a[1] + 8], 20);
  run(E, 3);
  const L = saved.at(-1), E2 = createEngine(L);
  run(E2, 2);
  for (const id of ['table:basse', 'obj:globe']) {
    const p = E.world.pose(id), q = E2.world.pose(id);
    for (const k of ['x', 'z', 'a', 'y']) assert.ok(Math.abs(p[k] - q[k]) < 1e-9, `${id}.${k} ${p[k]} ${q[k]}`);
  }
});

test('vingt choses, des gestes vifs : rien ne passe au travers, ne tremble, ne sort ni ne disparaît', () => {
  const ids = ['bed:bois', 'sofa:velours', 'table:basse', 'table:bureau', 'store:haute', 'store:buffet', 'floor:plante', 'floor:lampadaire', 'floor:panier', 'floor:coussin', 'floor:laine',
    'floor:gamelle', 'obj:globe', 'obj:lampe', 'obj:cactus', 'obj:livres', 'obj:radio', 'obj:souris', 'obj:bocal', 'floor:griffoir'];
  const E = createEngine(base({}));
  for (const id of ids) assert.ok(E.bringIn(id), id);
  run(E, 3);
  assert.equal(E.world.ids().length, 20);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let worst = 0;
  const t0 = performance.now();
  let frames = 0;
  for (let g = 0; g < 40; g++) {
    const id = ids[Math.floor(rnd() * ids.length)], a = onIt(E, id);
    const b = [a[0] + (rnd() - 0.5) * 300, a[1] + (rnd() - 0.5) * 160];
    E.down(...a);
    for (let i = 1; i <= 12; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / 12, a[1] + ((b[1] - a[1]) * i) / 12); E.step(1 / 60); frames++; }
    E.up(...b);
    for (let i = 0; i < 30; i++) { E.step(1 / 60); frames++; }
    const bad = noOverlap(E);
    if (bad) worst++;
  }
  const ms = (performance.now() - t0) / frames;
  run(E, 4);
  assert.equal(E.world.ids().length, 20, 'rien ne disparaît');
  for (const id of ids) { const p = E.world.pose(id); assert.ok(Number.isFinite(p.x + p.z + p.y + p.a) && inRoom(p.x, p.z, -0.01), `${id} dans la pièce`); }
  assert.equal(noOverlap(E), null, 'au repos, rien ne se chevauche');
  // au repos, plus rien ne bouge
  const snap = JSON.stringify(E.world.poses());
  run(E, 2);
  assert.equal(JSON.stringify(E.world.poses()), snap, 'immobile');
  assert.ok(!E.awake(), 'le moteur dort');
  console.log(`  ${ms.toFixed(3)} ms par image ; chevauchements passagers : ${worst}/40`);
});

// La plus forte interpénétration du moment (au même étage) : [profondeur, paire].
async function deepestOf(E) {
  const { pushOut } = await import('../src/cat/geom.js');
  const ids = E.world.ids();
  let best = [0, null];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (const a of E.world.prisms(ids[i])) for (const b of E.world.prisms(ids[j])) {
    if (!(a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05)) continue;
    const m = pushOut(a.poly, b.poly), d = m ? Math.hypot(m[0], m[1]) : 0;
    if (d > best[0]) best = [d, ids[i] + ' / ' + ids[j]];
  }
  return best;
}

test('la table qu’on déplace vivement emporte le globe, à 60 comme à 144 images par seconde', () => {
  for (const hz of [60, 144]) {
    const E = createEngine(base({ 'table:basse': { x: 0, z: 2.8, a: 0, y: 0 }, 'obj:globe': { x: 0.5, z: 2.8, a: 0, y: 1.08 } }));
    run(E, 0.5);
    const T0 = E.world.pose('table:basse'), a = pr(T0.x - 0.8, 0.7, T0.z - 0.5), b = [a[0] + 110, a[1] + 60];
    E.down(...a);
    // le doigt n'est lu que toutes les 16 ms ; l'écran, lui, peut aller plus vite
    for (let i = 1; i <= 24; i++) { const t = i / 24, e = t * t * (3 - 2 * t); E.move(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); for (let k = 0; k < Math.round((0.016 * hz)); k++) E.step(1 / hz); }
    E.up(...b);
    for (let i = 0; i < hz; i++) E.step(1 / hz);
    const T = E.world.pose('table:basse'), G = E.world.pose('obj:globe');
    assert.ok(Math.hypot(T.x - T0.x, T.z - T0.z) > 2, 'la table a bien bougé');
    assert.equal(E.world.support('obj:globe'), 'table:basse', hz + ' Hz : le globe est resté sur la table');
    assert.ok(Math.hypot(G.x - T.x - 0.5, G.z - T.z) < 0.08, hz + ' Hz : à sa place sur la table ' + JSON.stringify([G, T]));
  }
});

test('la table soulevée emporte à l’image ce qui est posé dessus : il monte et se balance avec elle', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 2.6, a: 0, y: 0 }, 'obj:globe': { x: 0.3, z: 2.6, a: 0, y: 1.08 } }));
  run(E, 0.5);
  const a = pr(-0.9, 0.7, 1.9);
  assert.equal(E.hitAt(...a).id, 'table:basse');
  E.down(...a);
  for (let i = 1; i <= 20; i++) { E.move(a[0] + i * 3, a[1]); E.step(1 / 60); }
  const t = E.viewOf('table:basse'), g = E.viewOf('obj:globe');
  assert.ok(t.pose.y > 0.1, 'la table est soulevée : ' + t.pose.y);
  assert.ok(Math.abs(g.pose.y - t.pose.y - 1.08) < 0.01, 'le globe reste sur le dessus : ' + g.pose.y + ' / ' + t.pose.y);
  assert.equal(g.sway, t.sway, 'il se balance avec elle');
  assert.deepEqual(g.pivot, t.pivot);
  // l'ordre de dessin le voit aussi au-dessus : il reste devant le dessus de la table
  const ids = E.order().map((e) => e.id);
  assert.ok(ids.indexOf('obj:globe') > ids.indexOf('table:basse'), ids.join(' '));
  E.up(a[0] + 60, a[1]);
  run(E, 2);
  assert.equal(E.viewOf('table:basse').pose.y, 0);
  assert.ok(Math.abs(E.viewOf('obj:globe').pose.y - 1.08) < 0.005);
});

test('au bord, le centre dans le vide : l’objet bascule et tombe à côté, sans être projeté', () => {
  const E = createEngine(base({ 'table:basse': { x: 0, z: 3, a: 0, y: 0 } }));
  const w = shapeOf('table:basse').w;
  E.world.add('obj:globe', { x: w / 2 + 0.06, z: 3, a: 0, y: 1.08 }, { awake: true });
  let far = 0;
  for (let i = 0; i < 120; i++) { E.step(1 / 60); const g = E.world.pose('obj:globe'); far = Math.max(far, g.x - w / 2); }
  const g = E.world.pose('obj:globe');
  assert.equal(g.y, 0, 'il est tombé au sol');
  assert.ok(far < 0.9 && Math.abs(g.z - 3) < 0.1, 'juste à côté de la table : ' + JSON.stringify(g));
  assert.ok(!E.world.moving().length, 'et il s’est arrêté');
});

test('pousser une chaîne de meubles contre le mur : rien ne s’enfonce dans rien', async () => {
  const E = createEngine(base({ 'bed:bois': { x: -0.5, z: 2.3, a: 0, y: 0 }, 'sofa:velours': { x: 0, z: 5.1, a: 0, y: 0 }, 'store:buffet': { x: 0.2, z: 7.35, a: 0, y: 0 }, 'floor:coussin': { x: 1.8, z: 6.2, a: 0, y: 0 } }));
  run(E, 0.5);
  const a = onIt(E, 'bed:bois'), b = [a[0] + 30, a[1] - 70];
  let worst = [0, null];
  E.down(...a);
  for (let i = 1; i <= 10; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / 10, a[1] + ((b[1] - a[1]) * i) / 10); E.step(1 / 60); const d = await deepestOf(E); if (d[0] > worst[0]) worst = d; }
  for (let i = 0; i < 30; i++) { E.step(1 / 60); const d = await deepestOf(E); if (d[0] > worst[0]) worst = d; }
  E.up(...b);
  run(E, 2);
  assert.ok(worst[0] < 0.12, 'pendant la poussée : ' + worst.join(' '));
  assert.equal(noOverlap(E), null, 'au repos');
  assert.ok(!E.awake(), 'et tout dort');
});

test('porter le globe sur la commode : sur son dessus (à côté de la radio), ou devant elle si on vise son flanc', () => {
  const at = { 'store:classique': { x: 5.895, z: 3.125, a: -Math.PI / 2, y: 0 }, 'obj:radio': { x: 5.95, z: 3.125, a: 0, y: 2.68 }, 'obj:globe': { x: 0, z: 2.7, a: 0, y: 0 } };
  for (const [what, to, top] of [['le dessus', [5.6, 2.68, 2.4], true], ['la radio', [5.95, 2.68, 3.125], true], ['le flanc', [5.4, 1.2, 3.4], false]]) {
    const E = createEngine(base(at));
    run(E, 0.5);
    const g = E.world.pose('obj:globe'), a = pr(g.x, g.y + 0.4, g.z), b0 = pr(g.x, g.y, g.z), aim = pr(...to);
    gesture(E, a, [aim[0] - (b0[0] - a[0]), aim[1] - (b0[1] - a[1])], 30);
    run(E, 1.5);
    const p = E.world.pose('obj:globe');
    if (top) { assert.equal(E.world.support('obj:globe'), 'store:classique', what + ' : ' + JSON.stringify(p)); assert.ok(Math.abs(p.y - 2.68) < 0.01); }
    else { assert.equal(p.y, 0, what); assert.ok(p.x < 5.25 && Math.abs(p.z - 3.4) < 0.6, what + ' : juste devant la commode ' + JSON.stringify(p)); }
    assert.equal(noOverlap(E), null, what);
  }
});

test('contre un mur, un meuble qu’on tourne pivote et s’en écarte (il ne reste pas bloqué)', () => {
  for (const [id, P] of [['sofa:velours', { x: 4.4, z: 7.085, a: 0, y: 0 }], ['bed:bois', { x: -5.405, z: 3.125, a: -Math.PI / 2, y: 0 }]]) {
    const E = createEngine(base({ [id]: P }));
    run(E, 0.3);
    E.turn(id);
    run(E, 1.5);
    const q = E.world.pose(id);
    assert.ok(Math.abs(Math.atan2(Math.sin(q.a - P.a - Math.PI / 2), Math.cos(q.a - P.a - Math.PI / 2))) < 0.06, id + ' : un quart de tour ' + q.a);
    assert.ok(inRoom(q.x, q.z, -0.01) && noOverlap(E) === null, id);
  }
});
