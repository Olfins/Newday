// La collection Skater à plat (ce que montre un appareil sans 3D) : une coupe ample a son propre contour, le chat dessous ne change pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS } from '../src/cat/collections.js';
import { itemOf } from '../src/cat/home.js';
import { catSvg, catLayers } from '../src/cat/draw.js';
import { lookOf } from '../src/cat/catalog.js';

const L = lookOf({}), wear = (...ids) => Object.assign({}, ...ids.map((id) => itemOf(id).wear)), POSES = [{}, { pose: 'sit' }, { pose: 'walk', step: 0.3 }, { pose: 'walk', step: 0.8 }], WEIGHTS = [0, 1.5, 3];
// Les pièces peintes de cette couleur qui ont leur propre contour : pour chacune, ce qu'elle couvre.
const shapes = (svg, c) => [...svg.matchAll(new RegExp(`<path d="([^"]+)" fill="${c}"/>`, 'g'))].map((m) => m[1]).filter((d) => /C/.test(d)).map((d) => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; });
const draw = (w, st) => catLayers(L, { ...st, wear: w }).map((l) => l.front).join(''), layer = (w, st, id) => catLayers(L, { ...st, wear: w }).filter((l) => l.id === id).map((l) => l.front).join('');
const IDS = GROUPS.find((g) => g.id === 'skater').parts.flatMap((p) => p.items.map((it) => it.id)), MAIN = { top: 'topC', legs: 'legsC', feet: 'feetC', hat: 'hatC', bag: 'bagC', neck: 'phones' }, across = (s) => s.x1 - s.x0;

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

test('le chat du t-shirt tire la langue sous son sourire : elle ne cache ni sa bouche, ni son nez', () => {
  const w = wear('top:xxl'), ink = w.topC, high = (d) => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number); return n.filter((_, i) => i % 2); };
  for (const st of POSES) {
    const [face] = [...draw(w, st).matchAll(/<g transform="translate[^>]*>((?:(?!<g ).)*?)<\/g>/g)].map((m) => m[1]).filter((g) => g.includes('#E4472E')), what = JSON.stringify(st); assert.ok(face, what);
    const bits = [...face.matchAll(/<(path|circle)[^>]*>/g)].map((m) => ({ d: /d="([^"]+)"/.exec(m[0])?.[1], fill: /fill="([^"]+)"/.exec(m[0])?.[1], pen: /stroke="([^"]+)"/.exec(m[0])?.[1] })), last = (f) => bits.length - 1 - [...bits].reverse().findIndex(f);
    const tongue = last((b) => b.fill === '#E4472E' || b.pen === '#E4472E'), smile = last((b) => b.pen === ink && /a.*a/i.test(b.d || '')), nose = last((b) => b.fill === ink && b.d); assert.ok(bits[tongue]?.d && bits[smile]?.d && bits[nose]?.d, 'une langue, un sourire et un nez, ' + what);
    assert.ok(smile > tongue && nose > tongue, 'le sourire et le nez sont peints après la langue, ' + what); assert.ok(Math.max(...high(bits[nose].d)) < 1.7, 'le nez est au-dessus de la bouche');
    const [mouth] = [...bits[smile].d.matchAll(/ 0 (-?[\d.]+) A/g)].map((m) => +m[1]), y = high(bits[tongue].d.replace(/A[\d. ]+ 0 0 [01] /g, 'L')); assert.ok(Math.min(...y) >= mouth, 'elle part de la bouche : ' + y); assert.ok(Math.max(...y) > mouth + 5, 'elle pend');
  }
});

test('à plat, chaque article Skater se voit dans chaque pose, sur un chat mince ou rond', () => {
  assert.equal(IDS.length, 14);
  for (const id of IDS) for (const st of [...POSES, { wave: true }, { pose: 'sit', cup: true }, { stage: 0 }, { stage: 6, pose: 'sit' }]) for (const W of WEIGHTS) {
    const w = wear(id), s = draw(w, { ...st, weight: W }), what = `${id} ${JSON.stringify(st)} poids ${W}`; assert.ok(!/NaN|undefined|Infinity/.test(s), what); assert.ok(s.includes(w[MAIN[id.split(':')[0]]]), what);
  }
});

test('à plat, la chemise de bowling s’ouvre sur un débardeur, le mini t-shirt laisse voir le ventre, le sweat garde sa capuche dans le dos', () => {
  for (const st of POSES) for (const W of WEIGHTS) {
    const s = { ...st, weight: W }, what = JSON.stringify(s), bowling = wear('top:bowling'), panels = shapes(draw(bowling, s), bowling.topC).filter((p) => p.y1 - p.y0 > 40).sort((a, b) => a.x0 - b.x0); assert.ok(panels.length >= 2, 'deux pans, ' + what);
    assert.ok(panels.at(-1).x0 - panels[0].x1 > 6, 'ouverte, ' + what); assert.ok(panels.at(-1).x1 - panels[0].x0 > (st.pose === 'walk' ? 42 : 50) + W * 5, 'ample, ' + what); assert.ok(panels[0].y1 > -38, 'jusqu’aux hanches, ' + what);
    const mini = wear('top:mini'), [tee] = shapes(draw(mini, s), mini.topC).sort((a, b) => across(b) - across(a)); assert.ok(tee, what); assert.ok(across(tee) > 34 + W * 5, what); assert.ok(tee.y1 < -49, `court, ${what} : ${tee.y1}`);
    const sweat = wear('top:capuche'), [body] = shapes(draw(sweat, s), sweat.topC).sort((a, b) => across(b) - across(a)); assert.ok(across(body) > (st.pose === 'walk' ? 42 : 50) + W * 5, 'ample, ' + what); assert.ok(body.y1 > -38, 'jusqu’aux hanches, ' + what);
    for (const w of [sweat, { ...sweat, ...wear('neck:audio') }]) { const roll = shapes(layer(w, s, st.pose === 'walk' ? 'worn' : 'body'), sweat.topC).filter((p) => p.y0 < -92 && p.y1 > -84 && p.y1 < -66); assert.ok(roll.length >= 2 && Math.max(...roll.map((p) => p.x1)) - Math.min(...roll.map((p) => p.x0)) > 44, 'la capuche autour du cou, ' + what); }
  }
  for (const id of ['top:bowling', 'top:capuche']) { // avec une jupe : debout, il tombe par-dessus ; assis, la jupe s'étale sur ses genoux et le cache
    const w = { ...wear(id), ...wear('legs:plissee') }, low = (st) => Math.max(...shapes(draw(w, st), w.topC).filter((p) => p.y1 - p.y0 > 40).map((p) => p.y1)), skirt = (s) => s.lastIndexOf(`fill="${w.legsC}"`);
    assert.ok(low({}) > -36, id); assert.ok(low({ pose: 'sit' }) < -33, id + ' assis : ' + low({ pose: 'sit' })); const s = draw(w, {}); assert.ok(s.lastIndexOf(`fill="${w.topC}"`) > skirt(s), id + ' : devant la jupe');
  }
});

test('à plat, chaque pantalon Skater a sa coupe, et chaque jambe reste de son côté', () => {
  const at = (d, y0, y1) => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number), p = n.filter((_, i) => i % 2 === 0).map((x, i) => [Math.abs(x), n[i * 2 + 1]]).filter(([, y]) => y > y0 && y < y1); return Math.max(...p.map(([x]) => x)); };
  for (const W of WEIGHTS) {
    const legs = Object.fromEntries(['travail', 'parachute', 'shortlong'].map((k) => { const w = wear('legs:' + k), s = draw(w, { weight: W }), two = shapes(s, w.legsC); assert.equal(two.length, 2, k + ' : une forme par jambe'); for (const p of two) assert.ok(p.x0 * p.x1 > 0, k + ' : elle ne passe pas le milieu'); return [k, { ...two[0], d: [...s.matchAll(new RegExp(`<path d="([^"]+)" fill="${w.legsC}"/>`, 'g'))].map((m) => m[1]).find((d) => /C/.test(d)), s, c: w.legsC }]; }));
    const { travail, parachute, shortlong } = legs; assert.ok(travail.y1 > -6, 'jusqu’à la chaussure'); assert.ok(shortlong.y1 > -20 && shortlong.y1 < -9, 'sous le genou : ' + shortlong.y1);
    assert.ok(at(parachute.d, -30, -14) - at(parachute.d, -7, 4) > 3, 'serré aux chevilles'); assert.ok(at(parachute.d, -30, -14) > at(travail.d, -30, -14) + 1, 'gonflé');
    const belt = ({ s, c }) => Math.min(...[...s.matchAll(new RegExp(`M-70 (-?[\\d.]+) H70 V20 H-70Z" fill="${c}"`, 'g'))].map((m) => +m[1])); assert.ok(belt(parachute) < belt(travail) - 5, 'taille haute');
  }
  for (const k of ['travail', 'parachute', 'shortlong']) for (const step of [0.1, 0.3, 0.55, 0.8]) assert.ok(shapes(draw(wear('legs:' + k), { pose: 'walk', step }), wear('legs:' + k).legsC).length >= 1, k + ' en marche');
});

test('à plat, les montantes à plateforme : semelle épaisse, chaussettes rayées, cachées sous un pantalon', () => {
  const w = wear('feet:plateforme'), socks = (s) => s.split('#2C2B33').length - 1, thick = (id) => { const u = wear(id), [p] = shapes(draw(u, {}), u.feetC); return p.y1 - p.y0; };
  for (const W of WEIGHTS) for (const st of [{}, { pose: 'walk', step: 0.3 }]) { const s = { ...st, weight: W }; assert.ok(socks(draw(w, s)) >= 1, 'des chaussettes'); assert.ok(socks(draw({ ...w, ...wear('legs:short') }, s)) >= 1, 'sous un short'); for (const k of ['legs:jean', 'legs:raye', 'legs:baggy', 'legs:travail', 'legs:parachute']) assert.equal(socks(draw({ ...w, ...wear(k) }, s)), 0, k); }
  assert.ok(thick('feet:plateforme') > thick('feet:skate') + 0.5, 'plus hautes que les chaussures de skate');
});

test('à plat, les accessoires Skater : la planche dépasse des deux côtés, la boîte est à la hanche, le casque audio au cou', () => {
  for (const st of POSES) for (const W of WEIGHTS) {
    const s = { ...st, weight: W }, what = JSON.stringify(s), p = wear('bag:planche'), behind = shapes(layer(p, s, 'gear'), p.bagC)[0]; assert.ok(behind, 'dans son dos, ' + what); if (st.pose !== 'walk') { assert.ok(behind.x0 < -36 && behind.x1 > 36, 'des deux côtés, ' + what); }
    const t = wear('bag:sardines'), [tin] = shapes(draw(t, s), t.bagC); assert.ok(tin && tin.x0 > 8 && across(tin) > 18 && across(tin) < 32, 'à la hanche, ' + what + JSON.stringify(tin));
    const a = wear('neck:audio'), cups = shapes(draw(a, s), a.phones).filter((c) => across(c) > 9); assert.ok(cups.length >= 2, 'deux écouteurs, ' + what); const mid = (Math.min(...cups.map((c) => c.x0)) + Math.max(...cups.map((c) => c.x1))) / 2; assert.ok(Math.abs(mid) < 8, 'de chaque côté du cou, ' + what);
  }
});

test('à plat, ses oreilles dépassent du casque de skate, à tous les âges', () => {
  const w = wear('hat:casque');
  for (const stage of [0, 1, 3, 6]) for (const W of WEIGHTS) {
    const { parts, face } = catLayers(L, { stage, weight: W, wear: w, __head: 1 }), high = (d) => Math.min(...d.match(/-?\d+(\.\d+)?/g).map(Number).filter((_, i) => i % 2)), dome = [...face.matchAll(new RegExp(`<path d="([^"]+)" fill="${w.hatC}"/>`, 'g'))].map((m) => m[1])[0]; assert.ok(dome, 'une calotte');
    const n = dome.match(/-?\d+(\.\d+)?/g).map(Number), on = [[n[0], n[1]]]; for (let i = 6; i < n.length; i += 6) on.push([n[i], n[i + 1]]); // les points du contour
    const tip = Math.min(high(parts[0].d), high(parts[1].d)), i = on.findIndex(([x]) => x > 35), [a, b] = [on[i - 1], on[i]], side = a[1] + ((b[1] - a[1]) * (35 - a[0])) / (b[0] - a[0]); // la calotte, là où pointe l'oreille
    assert.ok(side - tip > (stage < 1 ? 4 : 7), `étape ${stage}, poids ${W} : ${(side - tip).toFixed(1)}`);
  }
});

test('la lumière de la pièce passe sur toute la tenue', () => { // (amb teinte chaque couleur : aucune ne reste telle quelle)
  const w = wear('top:xxl', 'legs:baggy', 'feet:skate'); for (const st of POSES) { const s = draw(w, { ...st, amb: ['#1A2340', 0.5] }); for (const c of [w.topC, w.topC2, w.legsC, w.legsC2, w.feetC, w.feetC2, '#E4472E']) assert.ok(!s.includes(c), c + ' ' + JSON.stringify(st)); }
  assert.ok(catSvg(L, { wear: w }).length > 2000);
  const tones = (s) => new Set([...s.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase()));
  for (const id of IDS) for (const st of POSES) { const plain = tones(draw({}, st)), dark = tones(draw(wear(id), { ...st, amb: ['#1A2340', 0.5] })); for (const c of tones(draw(wear(id), st))) if (!plain.has(c) && c !== '#FFFFFF') assert.ok(!dark.has(c), `${id} ${JSON.stringify(st)} : ${c} reste allumé la nuit`); }
});
