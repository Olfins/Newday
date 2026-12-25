// La collection Skater à plat (ce que montre un appareil sans 3D) : une coupe ample a son propre contour, le chat dessous ne change pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { itemOf } from '../src/cat/home.js';
import { catSvg, catLayers } from '../src/cat/draw.js';
import { lookOf } from '../src/cat/catalog.js';

const L = lookOf({}), wear = (...ids) => Object.assign({}, ...ids.map((id) => itemOf(id).wear)), POSES = [{}, { pose: 'sit' }, { pose: 'walk', step: 0.3 }, { pose: 'walk', step: 0.8 }], WEIGHTS = [0, 1.5, 3];
// Les pièces peintes de cette couleur qui ont leur propre contour : pour chacune, ce qu'elle couvre.
const shapes = (svg, c) => [...svg.matchAll(new RegExp(`<path d="([^"]+)" fill="${c}"/>`, 'g'))].map((m) => m[1]).filter((d) => /C/.test(d)).map((d) => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; });
const draw = (w, st) => catLayers(L, { ...st, wear: w }).map((l) => l.front).join('');

test('le jean baggy est plus large que la jambe du chat, et chaque jambe reste de son côté', () => {
  const w = wear('legs:baggy'), c = w.legsC;
  for (const W of WEIGHTS) {
    const legs = shapes(draw(w, { weight: W }), c); assert.equal(legs.length, 2, 'une forme par jambe');
    for (const s of legs) { assert.ok(s.x0 * s.x1 > 0, 'elle ne passe pas le milieu : ' + JSON.stringify(s)); assert.ok(Math.max(Math.abs(s.x0), Math.abs(s.x1)) > 26.5 + W * 2, 'large : ' + JSON.stringify(s)); assert.ok(s.y1 > -3 && s.y1 < 2, 'jusqu’au sol'); }
    assert.equal(shapes(draw(wear('legs:jean'), { weight: W }), wear('legs:jean').legsC).length, 0, 'le jean droit suit la jambe');
  }
  for (const st of [{ pose: 'walk', step: 0.3 }, { pose: 'walk', step: 0.8 }]) assert.ok(shapes(draw(w, st), c).length >= 1, 'en marche aussi');
  assert.notEqual(draw(w, { pose: 'sit' }).length, 0);
});

test('le t-shirt XXL tombe plus bas et plus large que les autres ; rentré dans une jupe', () => {
  const w = wear('top:xxl'), c = w.topC;
  for (const st of POSES) for (const W of WEIGHTS) {
    const [body] = shapes(draw(w, { ...st, weight: W }), c).sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0)); assert.ok(body, JSON.stringify(st));
    assert.ok(body.x1 - body.x0 > (st.pose === 'walk' ? 44 : 52) + W * 5, 'ample : ' + JSON.stringify(body)); assert.ok(body.y1 > -35, 'long : ' + JSON.stringify(body));
  }
  const [tucked] = shapes(draw({ ...w, ...wear('legs:plissee') }, {}), c).sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0)); assert.ok(tucked.y1 < -42, 'rentré : ' + JSON.stringify(tucked));
});

test('à plat, on reconnaît les trois pièces : la langue rouge, les manches rayées, les lacets verts', () => {
  const w = wear('top:xxl', 'legs:baggy', 'feet:skate');
  for (const st of POSES) for (const W of WEIGHTS) {
    const s = draw(w, { ...st, weight: W }), what = JSON.stringify(st) + W; assert.ok(!/NaN|undefined|Infinity/.test(s), what);
    assert.ok(s.includes('#E4472E'), 'la langue, ' + what); assert.ok(s.split(w.topC2).length > 6, 'les rayures, ' + what); if (st.pose !== 'sit') assert.ok(s.includes(w.feetC2), 'les lacets, ' + what);
  }
});

test('la lumière de la pièce passe sur toute la tenue', () => { // (amb teinte chaque couleur : aucune ne reste telle quelle)
  const w = wear('top:xxl', 'legs:baggy', 'feet:skate'); for (const st of POSES) { const s = draw(w, { ...st, amb: ['#1A2340', 0.5] }); for (const c of [w.topC, w.topC2, w.legsC, w.legsC2, w.feetC, w.feetC2, '#E4472E']) assert.ok(!s.includes(c), c + ' ' + JSON.stringify(st)); }
  assert.ok(catSvg(L, { wear: w }).length > 2000);
});
