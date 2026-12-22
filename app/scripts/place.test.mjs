// Le placement au glisser : places libres sur la grille, calage contre les murs, collisions, ordre de dessin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { canMoveWindow, clashes, dropSpot, homeOf, install, moveTo, specOf } from '../src/cat/home.js';
import { drawOrder, roomSvg } from '../src/cat/roomArt.js';
import { faceOf, footprint, GRID, overlap, parseKey, placeFor, ROOM } from '../src/cat/places.js';

const own = (...ids) => Object.fromEntries(ids.map((id) => [id, 't']));
const S0 = () => ({ cat: { name: 'Mochi', look: {} }, lib: { own: own('sofa:velours', 'table:basse', 'store:haute', 'floor:plante', 'floor:laine', 'obj:globe', 'store:classique'), set: {}, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } } });

test('près d’un mur, le meuble s’y cale et se tourne ; au milieu, il est libre ; toujours sur la grille', () => {
  const sp = specOf('sofa:velours');
  assert.equal(faceOf(placeFor(sp, 1, 7.2)), 'back');
  assert.equal(faceOf(placeFor(sp, -6.1, 3)), 'left');
  assert.equal(faceOf(placeFor(sp, 6.1, 3)), 'right');
  assert.equal(faceOf(placeFor(sp, 0.3, 3)), 'free');
  for (let i = 0; i < 200; i++) {
    const p = parseKey(placeFor(sp, -7 + Math.random() * 14, Math.random() * 8));
    assert.ok(Math.abs(p.u / GRID - Math.round(p.u / GRID)) < 1e-9 && Math.abs(p.t / GRID - Math.round(p.t / GRID)) < 1e-9);
  }
  assert.equal(parseKey(placeFor(sp, 0, 7.6)).t, 0); // collé au mur
  assert.equal(parseKey(placeFor(specOf('table:basse'), 0, 6.6)).t, 0.9); // une table garde du recul
});

test('lâché sur un autre meuble : il glisse à la place libre la plus proche, sans chevaucher', () => {
  const s = S0();
  assert.ok(moveTo(s, 'sofa:velours', 0, 3));
  const h = homeOf(s), sofa = Object.keys(h.at).find((z) => h.at[z] === 'sofa:velours');
  const { spot, why } = dropSpot(h, 'table:basse', 0, 3);
  assert.ok(spot && why === 'taken');
  assert.equal(clashes(h, 'table:basse', spot).length, 0);
  const a = footprint(sofa, specOf('sofa:velours')), b = footprint(spot, specOf('table:basse'));
  assert.ok(!overlap(a, b));
  assert.ok(Math.hypot((b[0] + b[1]) / 2, (b[2] + b[3]) / 2 - 3) < 3, 'pas trop loin du point lâché');
});

test('10 meubles déplacés d’affilée : jamais de chevauchement, jamais hors de la pièce', () => {
  const s = S0(), ids = ['sofa:velours', 'table:basse', 'store:haute', 'floor:plante', 'floor:laine', 'store:classique', 'bed:bois'];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const id = ids[i % ids.length];
    moveTo(s, id, -6.5 + rnd() * 13, rnd() * 7.9);
    const h = homeOf(s), list = Object.entries(h.at).map(([z, x]) => footprint(z, specOf(x)));
    assert.equal(Object.keys(h.at).length, Object.keys(s.lib.room.at).length, 'rien n’a disparu');
    for (const f of list) assert.ok(f[0] >= ROOM.x0 - 0.02 && f[1] <= ROOM.x1 + 0.02 && f[2] >= -0.02 && f[3] <= ROOM.z1 + 0.02);
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) assert.ok(!overlap(list[a], list[b]), `chevauchement au coup ${i}`);
  }
  assert.ok(roomSvg(homeOf(s), 'day').length > 1000);
});

test('un meuble haut ne se cale pas devant la fenêtre ; il dit pourquoi', () => {
  const s = S0(), h = homeOf(s), r = dropSpot(h, 'store:haute', 0, 7.5);
  assert.ok(r.spot);
  assert.notEqual(r.why, null);
  install(s, 'store:haute', r.spot);
  assert.ok(canMoveWindow(homeOf(s), 'c'));
});

test('l’objet posé suit son meuble', () => {
  const s = S0();
  moveTo(s, 'table:basse', 0, 3);
  let h = homeOf(s); const tb = Object.keys(h.at).find((z) => h.at[z] === 'table:basse');
  install(s, 'obj:globe', tb);
  moveTo(s, 'table:basse', 3, 2);
  h = homeOf(s); const tb2 = Object.keys(h.at).find((z) => h.at[z] === 'table:basse');
  assert.notEqual(tb, tb2);
  assert.equal(h.on[tb2], 'obj:globe');
});

test('ordre de dessin : ce qui est derrière d’abord', () => {
  const s = S0();
  moveTo(s, 'sofa:velours', 0, 7.5); moveTo(s, 'table:basse', 0, 2);
  const h = homeOf(s), o = drawOrder(h), z = (id) => o.indexOf(Object.keys(h.at).find((k) => h.at[k] === id));
  assert.ok(z('sofa:velours') < z('table:basse'));
});
