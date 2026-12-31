// La maison envoyée et reçue (src/amis/maison.js), sans réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aEnvoyer, CALME, dansCombien, deMesAmis, ECART, garder, GARDEES, LONG_MAISON, maisonDe, maisonVue, oublier } from '../src/amis/maison.js';
import { bringIn, layoutOf, ownedPieces, serialize, storedOf } from '../src/cat/free.js';
import { AISLES, catById, homeOf, itemOf, RUGS, TINTS } from '../src/cat/home.js';
import { createEngine } from '../src/cat/engine.js';

const SECRET = 'NE-DOIT-PAS-SORTIR';
const every = () => { const own = {}; for (const c of ['bed', 'sofa', 'table', 'store', 'floor', 'obj', 'sol', 'mur', 'rug', 'wall', 'duvet', 'land']) { const cat = catById(c); if (cat) for (const k of Object.keys(cat.items)) own[c + ':' + k] = 1; } return own; };
const last = (c) => Object.keys(catById(c).items).at(-1);
// Une pièce pleine : tout ce qui trouve une place.
function full() {
  const S = { h: [{ n: SECRET }], d: { '2026-12-30': [SECRET] }, x: [{ n: SECRET }], ev: { a: [{ t: SECRET }] }, m: { a: 1 }, coins: { past: 4321, secret: SECRET }, amis: { secret: SECRET }, u: 1234567890123,
    cat: { name: SECRET, weight: 3, care: 0.2, mood: 'low' }, lib: { own: every(), set: { wall: last('wall'), rug: 'dunes', duvet: last('duvet'), land: last('land'), hat: 'beret' }, tint: {}, secret: SECRET } };
  for (const id of ownedPieces(S)) { if (!storedOf(S, layoutOf(S)).includes(id)) continue; bringIn(S, id); }
  for (const id of Object.keys(S.lib.own)) { const it = itemOf(id); if (it && it.tints) S.lib.tint[id] = Object.keys(TINTS[it.tints]).at(-1); }
  return S;
}
const S0 = full(), L0 = layoutOf(S0), stored = storedOf(S0, L0), T0 = maisonDe(S0);
const near = (a, b, why) => { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), why); for (const id of Object.keys(a)) a[id].forEach((v, i) => (typeof v === 'number' ? assert.ok(Math.abs(v - b[id][i]) < 0.0021, `${why} ${id} ${a[id]} / ${b[id]}`) : assert.equal(v, b[id][i], id))); };

test('la pièce d’essai est pleine, et il reste des choses rangées', () => { assert.ok(Object.keys(L0.at).length > 30, String(Object.keys(L0.at).length)); assert.ok(Object.keys(L0.wall).length > 6); assert.ok(stored.length > 3); });
test('l’aller-retour rend la même pièce, au millimètre', () => {
  const v = maisonVue(T0), a = serialize(L0), b = serialize(v.L), h = homeOf(S0); near(a.at, b.at, 'au sol'); near(a.wall, b.wall, 'au mur'); assert.deepEqual(a.win, b.win);
  for (const c of ['wall', 'rug', 'duvet', 'land']) assert.equal(v.home[c], h[c], c); for (const id of [...Object.keys(L0.at), 'rug:' + h.rug]) assert.equal(v.home.tint[id], h.tint[id], id);
});
test('rien d’autre ne sort : ni habitudes, ni examens, ni pièces, ni ce qui est rangé', () => {
  assert.deepEqual(Object.keys(JSON.parse(T0)).sort(), ['at', 'd', 'l', 'm', 'r', 't', 'v', 'wall', 'win']); assert.ok(T0.length <= LONG_MAISON, String(T0.length));
  for (const x of [SECRET, '4321', 'beret', 'weight', 'care', 'mood', 'mute', 'own', '1234567890123', ...stored.filter((id) => id !== 'rug').map((id) => JSON.stringify(id))]) assert.ok(!T0.includes(x), x);
});
test('un tapis principal roulé ne part pas non plus', () => { const S = JSON.parse(JSON.stringify(S0)); delete S.lib.free.at.rug; assert.ok(!maisonDe(S).includes('dunes')); });
test('le son coupé ou non : le même texte', () => { const S = JSON.parse(JSON.stringify(S0)); S.lib.free.mute = !S.lib.free.mute; assert.equal(maisonDe(S), T0); });
test('un compte neuf : sa pièce part et revient', () => { const v = maisonVue(maisonDe({})); assert.ok(v.L.at['bed:bois']); });

test('un texte cassé donne une pièce simple, et le moteur l’ouvre', () => {
  for (const x of [undefined, null, 3, '', '{', '[]', 'null', '"x"', '{"at":[1],"wall":3,"win":{},"t":[]}', '{"at":{"bed:bois":"x","sofa:velours":[null,null]}}', '{"m":{"a":1},"r":"__proto__","l":"constructor","at":{"__proto__":[0,3],"obj:constructor":[0,3]}}']) {
    const v = maisonVue(x); assert.ok(v.home.wall && v.home.rug && v.home.duvet && v.home.land, String(x)); const E = createEngine(v.L, { rug: () => v.home.rug }); for (let i = 0; i < 5; i++) E.step(1 / 60);
  }
});
test('une couleur inventée est laissée de côté (elle ferait planter le dessin)', () => {
  const id = Object.keys(L0.at).find((k) => (itemOf(k) || {}).tints); for (const k of ['constructor', '__proto__', 'toString', 'inconnue', 3, null, {}]) assert.equal(Object.hasOwn(maisonVue(JSON.stringify({ at: { [id]: [0, 3, 0, 0] }, t: { [id]: k } })).home.tint, id), false, String(k));
});
test('des nombres énormes : tout reste dans la pièce', () => {
  const v = maisonVue('{"win":[1e9,2.75],"at":{"bed:bois":[1e9,3,0,0],"sofa:velours":[19,19,0,0]},"wall":{"pic:1":["b",1e9,3],"pic:2":["b",15,-15]}}');
  assert.deepEqual(v.L.win, { u: 0, v: 2.75 }); assert.ok(!v.L.at['bed:bois'] && !v.L.wall['pic:1']); const s = v.L.at['sofa:velours'], q = v.L.wall['pic:2']; assert.ok(Math.abs(s.x) < 6.6 && s.z < 8 && s.z > 0, JSON.stringify(s)); assert.ok(Math.abs(q.u) < 6.6 && q.v > 1.9 && q.v < 9.5, JSON.stringify(q));
  const w = maisonVue('{"win":[15,15]}').L.win; assert.ok(Math.abs(w.u) < 4 && w.v <= 2.95, JSON.stringify(w));
});
test('un meuble inconnu : ce qui était posé dessus descend', () => {
  const v = maisonVue('{"at":{"table:du-futur":[0,3,0,0],"obj:globe":[0,3,0,1.6]}}'), id = 'obj:globe'; assert.ok(itemOf(id)); assert.ok(!v.L.at['table:du-futur']); assert.equal(v.L.at[id].y, 0);
});

test('un objet poussé par le chat ne fait rien partir ; un vrai changement, si', () => {
  const e = { texte: 'a', u: 5, le: 0 };
  assert.ok(aEnvoyer({ texte: 'a', u: 5 }), 'jamais envoyé d’ici'); assert.ok(!aEnvoyer({ texte: 'a', u: 9, envoi: e }), 'le même texte'); assert.ok(!aEnvoyer({ texte: 'b', u: 5, envoi: e }), 'poussé : l’heure des données n’a pas bougé');
  assert.ok(!aEnvoyer({ texte: 'b', u: 6, envoi: e, pousse: 'b' }), 'une habitude cochée ensuite n’y change rien'); assert.ok(aEnvoyer({ texte: 'c', u: 7, envoi: e, pousse: 'b' })); assert.ok(!aEnvoyer({ texte: '', u: 7 }));
});
test('une minute de calme, et dix minutes entre deux envois', () => { assert.equal(dansCombien(null, 1e6), CALME); assert.equal(dansCombien({ le: 1e6 }, 1e6), ECART); assert.equal(dansCombien({ le: 1e6 }, 1e6 + ECART - 5), CALME); assert.equal(dansCombien({ le: 1e6 }, 1e6 + 2 * 60000), 8 * 60000); });
test('les maisons gardées : les dernières seulement, et jamais celle d’un ami retiré', () => {
  let v = {}; for (let i = 0; i < 9; i++) v = garder(v, 'u' + i, 'p' + i, i); assert.deepEqual(Object.keys(v), ['u8', 'u7', 'u6', 'u5', 'u4', 'u3']); assert.equal(Object.keys(v).length, GARDEES);
  assert.ok(!oublier(v, 'u8').u8); assert.deepEqual(Object.keys(deMesAmis(v, [{ uid: 'u5' }, { uid: 'x' }])), ['u5']); assert.deepEqual(garder(null, 'a', 'p', 1), { a: { piece: 'p', le: 1 } });
});
