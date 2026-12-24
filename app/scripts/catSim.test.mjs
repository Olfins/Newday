import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/cat/engine.js';
import { createCat, fieldOf, gridOf, nearestFree, stillPose } from '../src/cat/catSim.js';
import { activityOf, goalAt } from '../src/cat/routine.js';
import { inPoly, prismsAt, shapeOf } from '../src/cat/shapes.js';
import { pr } from '../src/cat/view.js';

const room = (at) => ({ at, wall: {}, win: { u: 0, v: 2.75 }, mute: false });
const make = (at, hour, start = { x: 0, z: 1.2 }) => {
  let seed = 3;
  const cat = createCat({ ...start, hour: () => hour, rand: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
  const E = createEngine(room(at), { cat });
  return { E, cat };
};
const run = (E, s) => { for (let i = 0; i < Math.round(s * 60); i++) E.step(1 / 60); };
// au sol, il n'est jamais dans un meuble qu'il ne peut pas pousser
function inFurniture(E, c) {
  if (c.y > 0.05 || c.air) return null;
  for (const id of E.world.ids()) {
    const sh = shapeOf(id);
    if (sh.mass <= 2.6 && !sh.tall) continue;
    if (E.world.prisms(id).some((p) => p.y0 < 1 && inPoly(p.poly, c.x, c.z))) return id;
  }
  return null;
}

test('la nuit, il va dormir sur son lit, en le contournant ; jamais dans un meuble en chemin', () => {
  const at = { 'bed:bois': { x: -4.4, z: 5, a: -Math.PI / 2, y: 0 }, 'table:basse': { x: -2, z: 3, a: 0, y: 0 }, rug: { x: -0.75, z: 2.775, a: 0, y: 0 } };
  const { E, cat } = make(at, 2, { x: 3, z: 1.5 });
  let bad = null;
  for (let i = 0; i < 60 * 14; i++) { E.step(1 / 60); const c = cat.state(); bad = bad || inFurniture(E, c); }
  const c = cat.state();
  assert.equal(bad, null, 'traversé : ' + bad);
  assert.equal(c.pose, 'sleep');
  assert.ok(c.y > 1.2, 'sur le lit : ' + JSON.stringify(c));
  assert.ok(inPoly(E.world.prisms('bed:bois').flatMap((p) => p.poly).length ? E.world.prisms('bed:bois')[0].poly : [], c.x, c.z) || E.world.prisms('bed:bois').some((p) => inPoly(p.poly, c.x, c.z)));
});

test('il marche à l’allure de son étape (pace), et arrive quand même', () => {
  const at = { 'bed:bois': { x: -4.4, z: 5, a: -Math.PI / 2, y: 0 } }, go = (pace) => {
    let seed = 3; const cat = createCat({ x: 3, z: 1.5, hour: () => 2, rand: () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pace }), E = createEngine(room(at), { cat }); let was = null, top = 0;
    for (let i = 0; i < 60 * 14; i++) { E.step(1 / 60); const c = cat.state(); if (was && was.moving && c.moving && !c.air && !was.air) top = Math.max(top, Math.hypot(c.x - was.x, c.z - was.z) * 60); was = c; } assert.equal(cat.state().pose, 'sleep'); return top;
  }, now = go(undefined), slow = go(() => 0.82);
  assert.ok(Math.abs(slow / now - 0.82) < 0.05, `${slow.toFixed(2)} contre ${now.toFixed(2)}`);
});

test('dans son panier, sur le coussin, en haut de l’arbre : il s’y installe à la bonne hauteur et n’en bouge plus', () => {
  for (const [id, hour, seat, pose] of [['floor:panier', 2, 0.3, 'sleep'], ['floor:coussin', 14.5, 0.6, 'sit'], ['floor:arbre', 14.5, 3.2, 'sit']]) {
    const { E, cat } = make({ [id]: { x: 2.5, z: 4.5, a: 0, y: 0 } }, hour, { x: -2, z: 1.5 });
    run(E, 20);
    const P0 = { ...E.world.pose(id) }, c0 = cat.state();
    assert.equal(c0.pose, pose, id + ' : ' + JSON.stringify(c0));
    assert.ok(Math.abs(c0.y - seat) < 0.05, id + ' : à la hauteur de sa place (' + seat + '), pas sur le haut de sa forme : ' + c0.y.toFixed(2));
    // dix secondes ensuite : plus un saut, plus un pas, et l'objet n'a pas bougé sous lui
    let jumps = 0, wasAir = false, far = 0;
    for (let i = 0; i < 600; i++) {
      E.step(1 / 60);
      const c = cat.state();
      if (c.air && !wasAir) jumps++;
      wasAir = c.air;
      far = Math.max(far, Math.hypot(c.x - c0.x, c.z - c0.z), Math.abs(c.y - c0.y));
    }
    const P1 = E.world.pose(id);
    assert.equal(jumps, 0, id + ' : il ressaute sans fin');
    assert.ok(far < 0.05, id + ' : il bouge encore (' + far.toFixed(2) + ')');
    assert.ok(Math.hypot(P1.x - P0.x, P1.z - P0.z) < 0.01, id + ' : le chat le pousse');
    assert.ok(!E.awake(), id + ' : la pièce se rendort');
  }
});

test('on bouge le meuble où il est : il sursaute et redescend, sans rester dedans', () => {
  const at = { 'sofa:velours': { x: 0, z: 4.5, a: 0, y: 0 } };
  const { E, cat } = make(at, 19, { x: 0, z: 1.5 });
  run(E, 10);
  assert.ok(cat.state().y > 0.8, 'sur le canapé');
  // on saisit le canapé et on le tire
  const P = E.world.pose('sofa:velours'), a = pr(P.x + 1.35, 0.7, P.z + 0.2);
  assert.equal(E.hitAt(...a).id, 'sofa:velours', 'on prend le canapé par son accoudoir');
  E.down(...a);
  for (let i = 1; i <= 20; i++) { E.move(a[0] + i * 4, a[1]); E.step(1 / 60); }
  E.up(a[0] + 80, a[1]);
  run(E, 1.5);
  const c = cat.state();
  assert.ok(c.y < 0.05, 'redescendu : ' + JSON.stringify(c));
  assert.equal(inFurniture(E, c), null);
  // il y retourne, là où est le canapé maintenant
  run(E, 14);
  const d = cat.state(), Q = E.world.pose('sofa:velours');
  assert.ok(d.y > 0.8 && Math.abs(d.x - Q.x) < 1.6, 'il revient sur le canapé déplacé : ' + JSON.stringify(d));
});

test('un meuble glissé sur lui : il saute de côté ; enfermé, il saute par-dessus', () => {
  const { E, cat } = make({ 'sofa:angle': { x: 3.5, z: 2.5, a: 0, y: 0 } }, 10, { x: 0, z: 2.5 });
  run(E, 0.5);
  const P = E.world.pose('sofa:angle'), a = pr(P.x, 0.6, P.z), c0 = cat.state(), b = pr(c0.x + 0.8, 0.6, c0.z);
  E.down(...a);
  for (let i = 1; i <= 40; i++) { E.move(a[0] + ((b[0] - a[0]) * i) / 40, a[1] + ((b[1] - a[1]) * i) / 40); E.step(1 / 60); }
  E.up(...b);
  run(E, 1);
  assert.equal(inFurniture(E, cat.state()), null);
  // enfermé entre quatre meubles : il en sort quand même pour aller dormir sur le lit
  const box = { 'store:buffet': { x: 0, z: 1.2, a: 0, y: 0 }, 'store:classique': { x: 0, z: 4.6, a: Math.PI, y: 0 }, 'table:bureau': { x: -2.2, z: 2.9, a: Math.PI / 2, y: 0 }, 'sofa:club': { x: 2.2, z: 2.9, a: -Math.PI / 2, y: 0 }, 'bed:futon': { x: 4.6, z: 6.3, a: 0, y: 0 } };
  const m = make(box, 2, { x: 0, z: 2.9 });
  run(m.E, 16);
  const c = m.cat.state();
  assert.ok(c.y > 0.5 && c.pose === 'sleep', 'sur le futon : ' + JSON.stringify(c));
});

test('il connaît le plus court chemin : toute place libre d’un seul tenant est atteinte, sans détour', () => {
  for (const at of [{}, { 'sofa:angle': { x: 0, z: 4.4, a: (3 * Math.PI) / 2, y: 0 } }]) {
    const g = gridOf(at, null, 0.55, 'sofa:angle'), s = nearestFree(g, -1.75, 2.1), F = fieldOf(g, s), NX = 51, G = 0.25; let free = 0;
    for (let c = 0; c < g.length; c++) if (!g[c] && [1, -1, NX, -NX].some((n) => g[c + n] === 0)) { free++; assert.ok(Number.isFinite(F.d[c]), 'case oubliée ' + (c % NX) + ' ' + ((c / NX) | 0)); if (!Object.keys(at).length) { const dx = Math.abs((c % NX) - (s % NX)), dz = Math.abs(((c / NX) | 0) - ((s / NX) | 0)); assert.ok(F.d[c] < (Math.max(dx, dz) + 0.415 * Math.min(dx, dz)) * G + 0.01, 'détour'); } }
    assert.ok(free > 600);
  }
});

test('ce qu’il pousse est gardé, sans compter comme une modification de l’utilisateur (la synchronisation n’en dit rien)', () => {
  const kept = [], at = { 'floor:laine': { x: 0, z: 2.5, a: 0, y: 0 } };
  let walk = 90; // une seconde et demie tout droit, par la pelote, puis il s'arrête
  const cat = { x: -3, z: 2.5, step: (dt, api) => { api.world.cat.drive(walk-- > 0 ? 2.2 : 0, 0); return null; } };
  const E = createEngine(room(at), { cat, onSave: (L, mine) => kept.push([L.at['floor:laine'].x, mine]) });
  run(E, 12);
  assert.ok(kept.length > 0 && Math.abs(kept[kept.length - 1][0]) > 0.3, 'la pelote a roulé, et sa place est gardée : ' + JSON.stringify(kept));
  assert.ok(kept.every(([, mine]) => mine === false), 'personne n’a touché la pièce : ' + JSON.stringify(kept));
  // puis le doigt la prend : là, c’est bien l’utilisateur
  const P = E.world.pose('floor:laine'), a = pr(P.x, P.y + 0.3, P.z), n = kept.length;
  E.down(...a); for (let i = 1; i <= 20; i++) { E.move(a[0] + i, a[1] + i / 2); E.step(1 / 60); } E.up(a[0] + 20, a[1] + 10);
  run(E, 6);
  assert.ok(kept.length > n && kept[n][1] === true, 'déplacée au doigt, elle compte : ' + JSON.stringify(kept.slice(n)));
});

test('il pousse les petits objets en passant', () => {
  const at = { 'floor:laine': { x: 0, z: 2.5, a: 0, y: 0 } };
  const { E } = make(at, 2, { x: -3, z: 2.5 }); // la nuit, il va sur le tapis… par la pelote
  E.world.cat.set(-3, 2.5);
  const l0 = E.world.pose('floor:laine');
  for (let i = 0; i < 120; i++) { E.world.cat.drive(2.2, 0); E.world.step(1 / 60); }
  const l1 = E.world.pose('floor:laine');
  assert.ok(Math.hypot(l1.x - l0.x, l1.z - l0.z) > 0.3, 'la pelote a roulé');
});

// Le milieu de sa feuille (r3d/actor.js : à 0,48 à 0,76 devant lui), dans le repère de la table : il doit être posé sur elle.
const onTable = (w, pose, W, D) => { const d = Math.max(0.48, Math.min(0.76, Math.hypot(w.desk[0] - w.x, w.desk[2] - w.z))), x = w.x + d * Math.sin(w.face) - pose.x, z = w.z - d * Math.cos(w.face) - pose.z, c = Math.cos(pose.a || 0), s = Math.sin(pose.a || 0); return Math.min(...[1, -1].map((k) => Math.max(Math.abs(x * c + k * z * s) - W / 2, Math.abs(z * c - k * x * s) - D / 2))) < 0; };
test('la place derrière sa table est prise : il s’assoit au bout, tourné vers elle, et sa feuille reste sur la table', () => {
  const table = { x: 1.2, z: 2.2, a: 0, y: 0 }, room = (more) => ({ at: { 'table:basse': table, ...more }, rug: null, win: { u: 0, v: 2.75 } }), sofa = { 'sofa:velours': { x: 1.3, z: 4.7, a: 0, y: 0 } }, store = { 'store:classique': { x: 3.1, z: 2.4, a: -Math.PI / 2, y: 0 } };
  const free = goalAt(14.5, room({})); assert.ok(free.z > 3.3 && Math.abs(free.x - 1.2) < 0.01, 'derrière elle, quand la place est libre');
  const side = goalAt(14.5, room(sofa)); assert.equal(side.do, 'write'); assert.ok(Math.abs(side.z - 2.2) < 0.01 && Math.abs(Math.abs(side.x - 1.2) - 1.62) < 0.01, `à un bout de la table (${side.x.toFixed(2)}, ${side.z.toFixed(2)})`); assert.ok(onTable(side, table, 2, 1.45), 'sa feuille est sur la table');
  const other = goalAt(14.5, room({ ...sofa, ...store })); assert.ok(other.do === 'write' && other.x < 0, 'l’autre bout, si celui-ci est pris aussi');
  const full = goalAt(14.5, room({ ...sofa, ...store, 'store:buffet': { x: -0.9, z: 2.4, a: Math.PI / 2, y: 0 } })); assert.notEqual(full.do, 'write', 'plus aucune place : il fait autre chose, il n’écrit pas dans le vide');
  const { E, cat } = make({ 'table:basse': table, ...sofa }, 14.5, { x: -3, z: 2.5 }); run(E, 40); const c = cat.state(); assert.equal(c.work, 'ecrire'); assert.ok(Math.hypot(c.x - side.x, c.z - side.z) < 0.4 && onTable(c, table, 2, 1.45), 'il y va, et il écrit sur elle');
});

test('sa journée suit les meubles, où qu’ils soient et quel que soit leur sens', () => {
  const at = { 'table:bureau': { x: 2, z: 4, a: 0, y: 0 }, 'sofa:velours': { x: -3, z: 5.5, a: 0.4, y: 0 }, 'floor:arbre': { x: 5, z: 6.5, a: 0, y: 0 } };
  const ctx = { at, rug: null, win: { u: 0, v: 2.75 } };
  const w = goalAt(14.5, ctx);
  assert.deepEqual([w.do, w.behind, w.work], ['write', 'table:bureau', 'ecrire']);
  assert.ok(w.z > 4 && Math.abs(w.y - 0.96) < 0.03 && w.on === 'table:bureau', 'sur sa chaise, derrière la table');
  // la table tournée vers le mur : la chaise est devant, il n'écrit pas (il irait de dos)
  assert.notEqual(goalAt(14.5, { ...ctx, at: { ...at, 'table:bureau': { x: 2, z: 4, a: Math.PI, y: 0 } } }).do, 'write');
  const s = goalAt(19, ctx);
  assert.equal(s.on, 'sofa:velours'); assert.ok(s.y > 0.9);
  assert.ok(Math.abs(goalAt(15.5, ctx).y - 3.2) < 0.05); // en haut de l'arbre
  assert.equal(activityOf(8), 'coffee');
  // sous la fenêtre : sur la commode basse qui s'y trouve
  const win = goalAt(12.5, { at: { 'store:buffet': { x: 1, z: 7.2, a: 0, y: 0 } }, rug: null, win: { u: 1.2, v: 2.75 } });
  assert.equal(win.on, 'store:buffet'); assert.ok(win.y > 1.4 && win.y < 2);
  // sans rien : par terre, dégagé
  const still = stillPose(room({ 'sofa:chesterfield': { x: -0.75, z: 2.8, a: 0, y: 0 }, rug: { x: -0.75, z: 2.775, a: 0, y: 0 } }), 'day');
  const g = gridOf({ 'sofa:chesterfield': { x: -0.75, z: 2.8, a: 0, y: 0 } });
  assert.ok(!prismsAt(shapeOf('sofa:chesterfield'), { x: -0.75, z: 2.8, a: 0, y: 0 }).some((p) => inPoly(p.poly, still.x, still.z)), 'pas dans le canapé');
  assert.ok(g.length > 0);
});

test('à chaque heure, dans une pièce pleine (avec ou sans panier) : une fois arrivé, il se tient tranquille et la pièce se rendort', () => {
  const full = ['bed:bois', 'sofa:velours', 'table:basse', 'table:bureau', 'store:haute', 'store:buffet', 'floor:plante', 'floor:lampadaire', 'floor:panier', 'floor:coussin', 'floor:laine', 'floor:gamelle', 'obj:globe', 'obj:lampe', 'obj:cactus', 'obj:livres', 'obj:radio', 'obj:souris', 'obj:bocal', 'floor:griffoir', 'floor:arbre'];
  for (const ids of [full, full.filter((id) => id !== 'floor:panier' && id !== 'floor:arbre')]) {
    for (const hour of [2, 7, 8, 12.5, 14.5, 15.5, 19, 22]) {
      let seed = 5;
      const cat = createCat({ x: 0, z: 1.2, hour: () => hour, rand: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
      const E = createEngine(room({}), { cat });
      for (const id of ids) E.bringIn(id);
      run(E, 30);
      let jumps = 0, wasAir = false, busy = 0;
      for (let i = 0; i < 600; i++) { E.step(1 / 60); const c = cat.state(); if (c.air && !wasAir) jumps++; wasAir = c.air; if (cat.busy() || E.awake()) busy++; }
      const where = hour + ' h, ' + ids.length + ' articles : ' + JSON.stringify(cat.state());
      assert.equal(jumps, 0, 'il ressaute : ' + where);
      assert.ok(busy < 30, 'la pièce ne se rendort pas (' + busy + ' images sur 600) : ' + where);
    }
  }
});

// (une journée accélérée dans une pièce pleine, des meubles bougés au hasard : il ne reste jamais à marcher sur place)
export function lifeIn(dir, secs = 150, seed0 = 23) {
  return Promise.all([import(dir + 'engine.js'), import(dir + 'catSim.js'), import(dir + 'shapes.js')]).then(([{ createEngine: mk }, { createCat: cc }, { shapeOf: so }]) => {
    const ids = ['bed:bois', 'sofa:velours', 'table:basse', 'table:bureau', 'store:haute', 'store:buffet', 'floor:plante', 'floor:lampadaire', 'floor:panier', 'floor:coussin', 'floor:laine', 'floor:gamelle', 'obj:globe', 'obj:lampe', 'obj:cactus', 'obj:livres', 'obj:radio', 'obj:souris', 'obj:bocal', 'floor:griffoir'];
    let seed = seed0, hour = 8, still = 0, longest = 0, last = null;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), dt = 1 / 60;
    const cat = cc({ x: 0, z: 1.2, hour: () => hour, rand: rnd });
    const E = mk(room({}), { cat });
    for (const id of ids) E.bringIn(id);
    for (let i = 0; i < secs * 60; i++) {
      if (i % (60 * 50) === 0) hour = (hour + 3) % 24;
      if (i % (60 * 7) === 0 && i > 0) {
        const id = ids[Math.floor(rnd() * ids.length)], P = E.world.pose(id), sh = so(id);
        if (P) { const a = pr(P.x, P.y + Math.min(sh.h * 0.5, 1), P.z), b = [a[0] + (rnd() - 0.5) * 200, a[1] + (rnd() - 0.5) * 100]; E.down(...a); for (let k = 1; k <= 12; k++) { E.move(a[0] + ((b[0] - a[0]) * k) / 12, a[1] + ((b[1] - a[1]) * k) / 12); E.step(dt); } E.up(...b); }
      }
      E.step(dt);
      const c = cat.state();
      if (last && c.pose === 'walk' && Math.hypot(c.x - last.x, c.z - last.z) < 1e-4) { still += dt; longest = Math.max(longest, still); } else still = 0;
      last = c;
    }
    return longest;
  });
}
test('bloqué en chemin, il cherche un autre chemin, puis il saute : jamais il ne marche sur place', async () => {
  const longest = await lifeIn(new URL('../src/cat/', import.meta.url).href);
  assert.ok(longest < 3, 'il a marché sur place ' + longest.toFixed(1) + ' s');
});
