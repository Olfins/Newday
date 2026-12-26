// La garde-robe du chat en volume : chaque vêtement existe, tient à son corps, et suit ses oreilles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createActor } from '../src/cat/r3d/actor.js';
import { seatsOf } from '../src/cat/r3d/seats.js';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';

const rnd = (s = 3) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// ---------- La garde-robe en volume (r3d/wear.js, r3d/hats.js) ----------
import { EARS as LOOK_EARS, HAIR as LOOK_HAIR } from '../src/cat/catalog.js';
import { catById, WEAR_PARTS } from '../src/cat/home.js';
import { EARS as EAR_RULE } from '../src/cat/draw.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { bareOf, clothes, outfit, wears } from '../src/cat/r3d/wear.js';
import { isCoat } from '../src/cat/r3d/bossBits.js';
import { GOWNS } from '../src/cat/r3d/bossWear.js';

const WARDROBE = [...WEAR_PARTS, 'suit'].flatMap((c) => Object.entries(catById(c).items).filter(([, it]) => it.wear).map(([k, it]) => [c + ':' + k, it.wear]));
const bodies = new Map(), dressed = (look, weight, w) => { const o = outfit(w), bare = bareOf(o), key = JSON.stringify([look, weight, bare]); if (!bodies.has(key)) bodies.set(key, buildCat(look, { weight, bare })); const body = bodies.get(key); return { o, body, r: clothes(body, look, o, weight) }; };
// une forme saine : des nombres, des normales d'une longueur de 1, chaque point tenu par ses os
const sound = (g, name, bones) => {
  const n = g.pos.length / 3; assert.ok(n > 20 && g.idx.length % 3 === 0, name + ' : vide'); for (const v of g.pos) assert.ok(Math.abs(v) < 260, name + ' : un point au loin'); for (const v of g.idx) assert.ok(v < n, name + ' : un triangle perdu');
  for (let i = 0; i < n; i++) { const l = Math.hypot(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]), w = g.skW[i * 4] + g.skW[i * 4 + 1] + g.skW[i * 4 + 2] + g.skW[i * 4 + 3]; assert.ok(Math.abs(l - 1) < 0.02, name + ' : normale ' + l); assert.ok(w === 255 || w === 128 || w === 64, name + ' : attache ' + w); for (let j = 0; j < 4; j++) assert.ok(g.skI[i * 4 + j] < bones, name + ' : os inconnu'); }
};
test('chaque vêtement de la boutique existe en volume, bien attaché', () => {
  const look = lookOf(BASE_LOOK); assert.ok(WARDROBE.length > 55); for (const [name, w] of WARDROBE) { const { o, body, r } = dressed(look, 0, w); assert.ok(wears(o), name + ' : rien à porter'); sound(r.geo, name, body.bones.length); if (r.geo.glass) sound(r.geo.glass, name + ' (verre)', body.bones.length); for (const [k, m] of Object.entries(r.mount)) assert.ok(['x0', 'x1', 'x2'].includes(k) && body.bones.some((b) => b[0] === m.to) && m.at.every(Number.isFinite), name + ' : ' + k); }
});
test('les costumes et les hauts vont aux chats lourds, aux longs poils et à toutes les oreilles', () => {
  const W = Object.fromEntries(WARDROBE); for (const [look, weight] of [[{ hair: 'long' }, 0], [{}, 3], [{ hair: 'milong', tail: 'touffue' }, 1.5], [{ ears: 'grandes', tail: 'courte' }, 0]]) for (const name of ['suit:dinosaure', 'suit:astronaute', 'top:rouge', 'legs:jean', 'neck:rouge', 'hat:bonnet']) { const { body, r } = dressed(lookOf(look), weight, W[name]); sound(r.geo, name + JSON.stringify(look) + weight, body.bones.length); }
  assert.ok(Object.keys(LOOK_HAIR).length >= 3);
});
test('les chapeaux tiennent compte des oreilles : cachées, couchées, ou libres', () => {
  const tall = (b) => { let y = 0; for (let i = 0; i < b.pos.length / 3; i++) if (b.reg[i * 4 + 1] > 127) y = Math.max(y, b.pos[i * 3 + 1]); return y; };
  for (const [name, w] of WARDROBE.filter(([n]) => n.startsWith('hat:'))) for (const ears of Object.keys(LOOK_EARS)) { const { o, body, r } = dressed(lookOf({ ears }), 0, w), rule = EAR_RULE[o.hat] || 'show'; if (rule === 'hide') assert.equal(tall(body), 0, name + ' : des oreilles dépassent'); else assert.ok(tall(body) > 130, name + ' : plus d’oreilles'); assert.equal(r.fold > 20, rule === 'fold', name + ' ' + ears); } // libres : écartées de 20° au plus, par un chapeau large
});
test('ce qu’un tissu couvre n’est plus dessiné dessous, et rien d’autre ne disparaît', () => {
  const W = Object.fromEntries(WARDROBE), look = lookOf(BASE_LOOK), hidden = (name, y0, y1, min, max) => { const { body, r } = dressed(look, 0, W[name]); let n = 0, k = 0; for (let i = 0; i < r.hide.length; i++) { const y = body.pos[i * 3 + 1]; if (y > y0 && y < y1 && body.reg[i * 4 + 2] > 200) { n++; k += r.hide[i]; } } assert.ok(k / n >= min && k / n <= max, name + ' : ' + (k / n).toFixed(2)); };
  hidden('top:rouge', 46, 80, 0.95, 1); hidden('top:rouge', 0, 34, 0, 0); hidden('legs:jean', 50, 88, 0, 0); hidden('neck:rouge', 0, 200, 0, 0); hidden('suit:grenouille', 20, 80, 0.95, 1);
});
test('un chat rond : le pli entre son ventre et sa patte est sous le tissu, et sa patte reste libre', () => {
  // La part du bras va de 0 (le ventre) à 1 (la patte). Entre les deux, sa peau s'étire quand il écarte la patte : elle se verrait.
  const look = lookOf(BASE_LOOK), skirt = catById('legs').items.plissee.wear, tops = WARDROBE.filter(([n]) => /^(top|suit):/.test(n) && n !== 'top:pois' && n !== 'top:mini'); assert.ok(tops.length > 30); // (la robe à pois a le dos nu, le mini t-shirt s'arrête au-dessus de la patte : r3dSkater.test.mjs)
  for (const [name, w] of tops) for (const weight of [1.5, 3]) for (const worn of name.startsWith('suit:') ? [w] : [w, { ...w, ...skirt }]) {
    const { o, body: b, r } = dressed(look, weight, worn), belt = GOWNS.has(o.top) || (o.legs === 'jupe' && !isCoat(o.top)), what = name + (worn === w ? '' : ' avec une jupe') + ', poids ' + weight; let open = 0, bare = 0, under = 0;
    for (let i = 0; i < r.hide.length; i++) {
      const y = b.pos[i * 3 + 1], arm = b.zone[i * 3] / (b.reg[i * 4] + b.reg[i * 4 + 1] + b.reg[i * 4 + 2] + b.zone[i * 3] + b.zone[i * 3 + 1] + b.zone[i * 3 + 2]); if (b.run[i] < 24 || y > 62) continue;
      if (y > 44 && arm > 0.05 && arm < (belt ? 0.4 : 0.6) && !r.hide[i]) open++; // (sous la ceinture d'une jupe, le tissu s'arrête plus tôt : au repos, la patte est devant ; une veste, elle, se porte sur la jupe)
      if (arm > 0.95 ? b.run[i] > 34 : belt && y < 52 && arm > 0.65) r.hide[i] ? under++ : bare++;
    }
    assert.equal(open, 0, what + ' : de la peau dans le pli'); assert.ok(!under || !bare, what + ' : ' + under + ' points de la patte dans une poche'); // (ou toute la patte est dans un gant)
  }
});
test('le sac et le casque se rangent quand il s’installe, l’écharpe se balance sans s’affoler', () => {
  const W = Object.fromEntries(WARDROBE), look = lookOf(BASE_LOOK), play = (w, from) => { const { r } = dressed(look, 0, w), A = createActor(look, { rand: rnd(4) }); A.dress(r); let out; for (let i = 0; i < 240; i++) { const t = i / 60, c = from(t); out = A.update(1 / 60, c, {}); for (const v of A.rig.skin) assert.ok(Number.isFinite(v)); } return { A, out }; };
  const size = (A, k) => { const i = A.rig.id[k] * 12; return Math.hypot(A.rig.skin[i], A.rig.skin[i + 4], A.rig.skin[i + 8]); }, seat = seatsOf('sofa:velours', { x: 0, z: 4, a: 0, y: 0 }).sit[0];
  const stand = (t) => ({ x: t * 0.6, y: 0, z: 3, moving: t < 2, air: false, pose: 'stand', on: null, face: 0 }), sit = () => ({ x: seat.x, y: seat.y, z: seat.z, moving: false, air: false, pose: 'sit', on: 'sofa:velours', face: seat.face, seat });
  for (const name of ['bag:dos', 'suit:astronaute']) { const a = play(W[name], stand), b = play(W[name], sit); assert.ok(size(a.A, 'x1') > 0.95, name); assert.ok(size(b.A, 'x1') < 0.01, name + ' : encore sur le dos'); assert.equal(b.out.off[0], 0); }
  const s = play(W['neck:rouge'], stand); assert.ok(size(s.A, 'x0') > 0.95);
});
