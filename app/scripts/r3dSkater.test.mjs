// La collection Skater en volume (r3d/skaterWear.js) : des coupes amples, qui restent nettes. Le reste (chaque vêtement existe, tient à
// ses os, tient dans sa vignette) est vérifié avec tous les autres : r3dWear, r3dGrow, r3dPortrait.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { growOf } from '../src/cat/grow.js';
import { itemOf } from '../src/cat/home.js';
import { createActor } from '../src/cat/r3d/actor.js';
import { buildCat } from '../src/cat/r3d/catBody.js';
import { PATS } from '../src/cat/r3d/geo.js';
import { STEEL, light } from '../src/cat/r3d/sew.js';
import { deepen } from '../src/cat/r3d/tailor.js';
import { bareOf, clothes, outfit } from '../src/cat/r3d/wear.js';

const LOOK = lookOf(BASE_LOOK), AT = { x: 0, y: 0, z: 3, moving: false, air: false, pose: 'stand', on: null, face: 0 };
const sew = (ids, { W = 0, st = 3, look = LOOK } = {}) => { const o = outfit(Object.assign({}, ...ids.map((id) => itemOf(id).wear))), body = buildCat(look, { h: 2.4, weight: W, bare: bareOf(o) }), r = clothes(body, look, o, W, growOf(st)); return { ...r, body, W, st, look, names: body.bones.map((b) => b[0]) }; };
// Les points d'un tissu (d'après son motif) : { p, bone : l'os qui compte le plus, i }
const points = (C, ...pats) => { const g = C.geo, K = pats.map((k) => PATS[k]), out = []; for (let i = 0; i < g.pos.length / 3; i++) if (K.includes(g.pat[i * 4 + 3])) out.push({ i, p: [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], bone: C.names[g.skI[i * 4]] }); return out; };
// L'ampleur d'une jambe entre deux hauteurs : son rayon moyen, autour de l'axe de la patte.
const girth = (L, y0, y1) => { const l = L.filter((q) => q.p[1] > y0 && q.p[1] < y1).map((q) => Math.hypot(Math.abs(q.p[0]) - 13.7, q.p[2] - 0.3)); assert.ok(l.length > 40); return l.reduce((a, b) => a + b, 0) / l.length; };

test('le jean baggy est vraiment large, de la cuisse au soulier, à tous les poids', () => {
  for (const W of [0, 1.5, 3]) { const old = points(sew(['legs:jean'], { W }), 'jean'), wide = points(sew(['legs:baggy'], { W }), 'delave'); for (const [y0, y1] of [[10, 16], [16, 22], [22, 26]]) { const a = girth(old, y0, y1), b = girth(wide, y0, y1); assert.ok(b > 11.8 && b < 15.5, `poids ${W}, hauteur ${y0} : ${b.toFixed(1)}`); assert.ok(b > a * (W || y0 < 14 ? 1.05 : 1.25), `poids ${W}, hauteur ${y0}, à côté du jean droit : ${a.toFixed(1)}, ${b.toFixed(1)}`); } }
});
test('sous un pantalon large, la tige d’une botte s’arrête avant les plis : elle ne les traverse pas', () => {
  for (const legs of ['legs:baggy', 'legs:travail']) for (const feet of ['feet:bottes', 'feet:bottescuir', 'feet:bottines']) for (const W of [0, 1.5, 3]) { const top = Math.max(...points(sew([legs, feet], { W }), 'botte', 'lin').map((q) => q.p[1])); assert.ok(top < 18.5 && top > 14, `${legs}, ${feet}, poids ${W} : ${top.toFixed(1)}`); }
  for (const feet of ['feet:bottes', 'feet:bottines']) assert.ok(Math.max(...points(sew(['legs:short', feet]), 'botte', 'lin').map((q) => q.p[1])) > 20, feet + ' : entière sous un short');
});
test('il tombe jusqu’au sol derrière, et se pose devant sur la chaussure sans la cacher', () => {
  for (const feet of [[], ['feet:skate'], ['feet:baskets'], ['feet:bottes']]) { const C = sew(['legs:baggy', ...feet]), L = points(C, 'delave'), back = Math.min(...L.filter((q) => q.p[2] < -6).map((q) => q.p[1])), front = Math.min(...L.filter((q) => q.p[2] > 11).map((q) => q.p[1])); assert.ok(back > 0 && back < 4, feet + ' derrière : ' + back.toFixed(1)); assert.ok(front > 9 && front < 16, feet + ' devant : ' + front.toFixed(1)); assert.ok(Math.max(...L.filter((q) => q.p[1] < 16).map((q) => q.p[2])) < 16.5, 'le bout de la chaussure dépasse'); }
});
// Où est un point du tissu, une fois le chat en mouvement, dans le repère de son bassin.
const posed = (A, C, L) => { const M = A.rig.skin, g = C.geo, H = M.slice(A.rig.id.hips * 12, A.rig.id.hips * 12 + 12), s2 = H[0] ** 2 + H[4] ** 2 + H[8] ** 2; return L.map(({ i, p, bone }) => { const q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = g.skW[i * 4 + k] / 255, b = g.skI[i * 4 + k] * 12; if (w) for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * p[0] + M[b + r * 4 + 1] * p[1] + M[b + r * 4 + 2] * p[2] + M[b + r * 4 + 3]); } const d = q.map((v, r) => v - H[r * 4 + 3]); return { bone, q: [0, 1, 2].map((k) => (H[k] * d[0] + H[4 + k] * d[1] + H[8 + k] * d[2]) / s2) }; }); };
// De combien une jambe entre dans l'autre : à la même hauteur et à la même profondeur, le tissu de gauche passe-t-il à droite de celui de droite ?
const crossed = (Q) => { const cell = new Map(); for (const { bone, q } of Q) { const side = /L$/.test(bone) ? 0 : /R$/.test(bone) ? 1 : 2; if (side > 1) continue; const k = Math.round(q[1] / 3) + ',' + Math.round(q[2] / 3), c = cell.get(k) || [-99, 99]; if (side) c[1] = Math.min(c[1], q[0]); else c[0] = Math.max(c[0], q[0]); cell.set(k, c); } let most = 0; for (const [l, r] of cell.values()) if (l > -99 && r < 99) most = Math.max(most, l - r); return most; };
const WIDE = { baggy: 'delave', travail: 'travail', parachute: 'parachute', shortlong: 'noirci' }; // les bas larges, et leur tissu
for (const [cut, pat] of Object.entries(WIDE)) test('les deux jambes ne se traversent jamais : debout, en marche, assis, à sa table (' + cut + ')', () => {
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 0], [3, 6]]) {
    const C = sew(['legs:' + cut, 'feet:skate'], { W, st }), L = points(C, pat).filter((q) => /^(thigh|shin|foot)/.test(q.bone));
    assert.ok(L.length > 300); for (const q of L) if (q.p[1] < 28) assert.ok(/L$/.test(q.bone) ? q.p[0] < -0.2 : q.p[0] > 0.2, `poids ${W}, étape ${st} : un pli passe de l’autre côté (${q.p.map((v) => v.toFixed(1))})`);
    for (const [name, c, t0, t1] of [['debout', {}, 20, 40], ['en marche', { moving: true }, 20, 80], ['assis', { pose: 'sit' }, 90, 100], ['à sa table', { pose: 'sit', work: 'ecrire' }, 90, 100]]) { let seed = 7; const A = createActor(LOOK, { rand: () => (seed = (seed * 16807) % 2147483647) / 2147483647, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let f = 0; f < t1; f++) { A.update(1 / 30, { ...AT, ...c }, {}); if (f < t0 || f % 5) continue; const v = crossed(posed(A, C, L)); assert.ok(v < 0.5, `${name}, poids ${W}, étape ${st} : une jambe entre de ${v.toFixed(1)} dans l’autre`); } }
  }
});
const lowest = (L) => Math.min(...L.map((q) => q.p[1])), highest = (L) => Math.max(...L.map((q) => q.p[1]));
test('le pantalon de travail : droit et large, moins que le baggy, posé sur la chaussure, les genoux doublés', () => {
  for (const W of [0, 3]) { const jean = points(sew(['legs:jean'], { W }), 'jean'), L = points(sew(['legs:travail'], { W }), 'travail'), big = points(sew(['legs:baggy'], { W }), 'delave'); for (const [y0, y1] of [[10, 16], [16, 22]]) { const [a, b, c] = [jean, L, big].map((q) => girth(q, y0, y1)); assert.ok(b > a + (W ? 0.3 : 0.6) && b < c - 0.5, `poids ${W}, hauteur ${y0} : ${a.toFixed(1)} < ${b.toFixed(1)} < ${c.toFixed(1)}`); } }
  for (const feet of ['feet:skate', 'feet:baskets', 'feet:bottes', 'feet:plateforme']) { const L = points(sew(['legs:travail', feet]), 'travail'), back = lowest(L.filter((q) => q.p[2] < -6)), front = lowest(L.filter((q) => q.p[2] > 10)); assert.ok(back > 0.6 && back < 6, feet + ' derrière : ' + back.toFixed(1)); assert.ok(front > 8 && front < 17, feet + ' devant : ' + front.toFixed(1)); }
});
// La surface d'un tissu autour d'une jambe (s) : à quelle distance de son axe, tous les 2 degrés et tous les quarts d'unité (-1 : rien).
const around = ({ geo: g }, s, ...pats) => {
  const F = new Float32Array(180 * 76).fill(-1), K = pats.map((k) => PATS[k]), turn = (v) => v - 180 * Math.round(v / 180);
  for (let t = 0; t < g.idx.length; t += 3) {
    const v = [0, 1, 2].map((k) => g.idx[t + k]); if (v.some((i) => !K.includes(g.pat[i * 4 + 3]) || g.pos[i * 3] * s < 0 || g.pos[i * 3 + 1] > 19)) continue;
    const [p, q, r] = v.map((i) => { const x = s * g.pos[i * 3] - 13.7, z = g.pos[i * 3 + 2] - 0.3; return [Math.atan2(x, z) * 28.65, g.pos[i * 3 + 1] * 4, Math.hypot(x, z)]; }); if (Math.min(p[2], q[2], r[2]) < 5) continue;
    const a = [turn(q[0] - p[0]), q[1] - p[1]], b = [turn(r[0] - p[0]), r[1] - p[1]], D = a[0] * b[1] - b[0] * a[1], [x0, y0] = [0, 1].map((k) => p[k] + Math.min(0, a[k], b[k])), [x1, y1] = [0, 1].map((k) => p[k] + Math.max(0, a[k], b[k])); if (Math.abs(D) < 1e-6) continue;
    for (let i = Math.ceil(x0); i <= x1; i++) for (let j = Math.max(0, Math.ceil(y0)); j <= Math.min(75, y1); j++) { const u = ((i - p[0]) * b[1] - b[0] * (j - p[1])) / D, w = (a[0] * (j - p[1]) - (i - p[0]) * a[1]) / D, c = ((i + 360) % 180) * 76 + j; if (u >= 0 && w >= 0 && u + w <= 1) F[c] = Math.max(F[c], p[2] + u * (q[2] - p[2]) + w * (r[2] - p[2])); }
  }
  return F;
};
test('au bas du pantalon de travail, la chaussure reste dedans : l’ourlet la coupe d’un trait net', () => {
  for (const [feet, ...pats] of [['skate', 'skate'], ['plateforme', 'plateforme'], ['baskets', 'basket'], ['bottes', 'botte'], ['bottines', 'botte', 'lin'], ['brogues', 'brogue'], ['escarpins', 'botte'], ['chaussons', 'chausson']]) for (const W of [0, 1.5, 3]) {
    const C = sew(['legs:travail', 'feet:' + feet], { W }); for (const s of [-1, 1]) { const cloth = around(C, s, 'travail'), shoe = around(C, s, ...pats); let most = 0, n = 0; for (let c = 0; c < cloth.length; c++) if (cloth[c] > 0 && shoe[c] > 0) { n++; most = Math.max(most, shoe[c] - cloth[c]); } assert.ok(n > 200, feet + ' : ' + n + ' points comparés'); assert.ok(most < 0.12, `${feet}, poids ${W} : elle ressort de ${most.toFixed(2)}`); }
  }
  // le jean baggy, plissé, se pose aussi sur les grosses semelles : la pointe de son ourlet, entre les deux pieds, ne passe pas dedans (de -110 à -60 degrés, sous 6 de haut)
  for (const feet of ['skate', 'plateforme']) for (const W of [0, 1.5, 3]) { const C = sew(['legs:baggy', 'feet:' + feet], { W }); for (const s of [-1, 1]) { const cloth = around(C, s, 'delave'), shoe = around(C, s, feet); let most = 0; for (let i = 125; i <= 150; i++) for (let j = 0; j < 24; j++) { const c = i * 76 + j; if (cloth[c] > 0 && shoe[c] > 0) most = Math.max(most, shoe[c] - cloth[c]); } assert.ok(most < 0.7, `baggy et ${feet}, poids ${W} : la semelle ressort de ${most.toFixed(2)}`); } }
});
test('le pantalon parachute : taille haute, gonflé sur toute la jambe, serré à la cheville', () => {
  for (const W of [0, 1.5, 3]) for (const feet of [[], ['feet:plateforme']]) { const L = points(sew(['legs:parachute', ...feet], { W }), 'parachute'), jean = points(sew(['legs:jean'], { W }), 'jean'), what = `poids ${W} ${feet}`; assert.ok(highest(L) > highest(jean) + (W ? -0.4 : 5), what + ' : taille ' + highest(L).toFixed(1)); if (W) assert.ok(highest(L) < 54.6 - 4 * W, what + ' : sa patte est posée là, sa ceinture passe dessous (' + highest(L).toFixed(1) + ')'); const puff = girth(L, 17, 27); assert.ok(puff > 11.5 && puff < 14.5, what + ' : ' + puff.toFixed(1)); if (feet.length) continue; const tie = girth(L, 9, 12); assert.ok(tie < puff - 2.4, `${what} : ${tie.toFixed(1)} à la cheville, ${puff.toFixed(1)} plus haut`); assert.ok(lowest(L) > 7, 'la patte est libre'); }
});
test('pieds nus, l’ourlet du parachute est net devant : la toile part de l’élastique, elle ne déborde pas dessus d’un coup', () => {
  for (const W of [0, 0.75, 1.5, 2.25, 3]) { const L = points(sew(['legs:parachute'], { W }), 'parachute').map(({ p: [x, y, z] }) => [Math.atan2(Math.abs(x) - 13.7, z - 0.3), y, Math.hypot(Math.abs(x) - 13.7, z - 0.3)]); let seen = 0;
    for (let a = -0.8; a < 0.81; a += 0.2) { const P = L.filter((q) => Math.abs(q[0] - a) < 0.1), low = Math.min(...P.map((q) => q[1])), far = (u, v) => Math.max(...P.filter((q) => q[1] - low > u && q[1] - low < v).map((q) => q[2])), step = far(2.2, 3.4) - far(0, 1.6); if (!Number.isFinite(step)) continue; seen++; assert.ok(step < 2.8, `poids ${W}, à ${a.toFixed(1)} : elle dépasse de ${step.toFixed(1)}`); }
    assert.ok(seen > 4, 'poids ' + W); }
});
test('le short long : large, sous le genou, plus long que l’autre short ; dessous, la patte est nue', () => {
  for (const W of [0, 1.5, 3]) { const C = sew(['legs:shortlong'], { W }), L = points(C, 'noirci'), short = points(sew(['legs:short'], { W }), 'pantalon'), low = lowest(L); assert.ok(low > 9.5 && low < 15.5, `poids ${W} : ${low.toFixed(1)}`); assert.ok(low < lowest(short) - 2, 'plus long que l’autre'); assert.ok(girth(L, 14, 22) > 11.6, 'large : ' + girth(L, 14, 22).toFixed(1)); const { pos } = C.body; let bare = 0; for (let i = 0; i < C.hide.length; i++) if (pos[i * 3 + 1] < 11) { bare++; assert.ok(!C.hide[i], 'sa patte se voit'); } assert.ok(bare > 100); }
});
// Jusqu'où descend une manche, le long du bras (la patte commence vers 42).
const sleeve = (L) => Math.max(...L.filter((q) => /^(arm|fore|hand)/.test(q.bone) && Math.abs(q.p[0]) > 24).map(({ p }) => ((Math.abs(p[0]) - 14.5) * 24 + (79 - p[1]) * 26.6) / 35.8));
const onBust = (L) => L.filter((q) => !/^(arm|fore|hand)/.test(q.bone)), onArm = (L) => L.filter((q) => /^(arm|fore|hand)/.test(q.bone)), tintedAt = (C, hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), g = C.geo, out = []; for (let i = 0; i < g.pos.length / 3; i++) if (c.every((v, k) => Math.abs(g.col[i * 4 + k] - v) < 2)) out.push(i); return out; }, tinted = (C, hex) => tintedAt(C, hex).map((i) => [0, 1, 2].map((k) => C.geo.pos[i * 3 + k]));
test('le mini t-shirt : court, des manches courtes ; le ventre est à l’air, et la ceinture du bas se voit', () => {
  for (const W of [0, 1.5, 3]) {
    const C = sew(['top:mini'], { W }), L = points(C, 'etoile'), low = lowest(onBust(L)), { pos, run, zone, reg } = C.body; let skin = 0; assert.ok(low > 51 && low < 58, `poids ${W} : ${low.toFixed(1)}`); if (!W) assert.ok(sleeve(L) > 11 && sleeve(L) < 25, 'manches : ' + sleeve(L).toFixed(1));
    for (let i = 0; i < C.hide.length; i++) { const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; if (z > 6 && Math.abs(x) < 12 && y > 42 && y < low - 1) { skin++; assert.ok(!C.hide[i], 'son ventre se voit'); } }
    assert.ok(skin > 20); if (W) for (let i = 0; i < C.hide.length; i++) { const y = pos[i * 3 + 1], arm = zone[i * 3] / (reg[i * 4] + reg[i * 4 + 1] + reg[i * 4 + 2] + zone[i * 3] + zone[i * 3 + 1] + zone[i * 3 + 2]); if (y > low + 3.4 && y < 64 && run[i] > 20 && arm > 0.05 && arm < 0.55) assert.ok(C.hide[i], `poids ${W} : de la peau dans le pli, à ${y.toFixed(0)}`); }
  }
  assert.equal(tinted(sew(['top:tshirt', 'legs:shortlong']), STEEL).length, 0, 'sous un t-shirt, pas de ceinture'); assert.ok(tinted(sew(['top:mini', 'legs:shortlong']), STEEL).length > 200);
});
test('la chemise de bowling : ouverte devant sur un débardeur, fermée dans le dos, portée sur la jupe', () => {
  for (const W of [0, 3]) {
    const C = sew(['top:bowling'], { W }), shirt = points(C, 'bowling'), under = points(C, 'debardeur'), mid = (L, s) => L.filter((q) => Math.abs(q.p[0]) < 2.5 && s * q.p[2] > 6 && q.p[1] > 42 && q.p[1] < 78).length;
    assert.equal(mid(shirt, 1), 0, 'ouverte devant'); assert.ok(mid(under, 1) > 20, 'dessous, le débardeur'); assert.ok(mid(shirt, -1) > 20, 'un dos entier'); assert.equal(onArm(under).length, 0, 'sans manches'); if (!W) assert.ok(sleeve(shirt) > 15 && sleeve(shirt) < 26, 'des manches courtes : ' + sleeve(shirt).toFixed(1));
    const S = sew(['top:bowling', 'legs:plissee'], { W }), low = lowest(points(S, 'bowling')); assert.ok(low < 46, 'par-dessus la jupe : ' + low.toFixed(1));
  }
});
test('le sweat : sa capuche est baissée dans le dos, loin de son visage et de ses oreilles ; un sac à dos la remonte', () => {
  const hood = (ids, W, st) => { const C = sew(ids, { W, st }), g = C.geo, c = [169, 197, 69], out = []; for (let i = 0; i < g.pos.length / 3; i++) if (g.pat[i * 4 + 3] === 0 && C.names[g.skI[i * 4]] !== 'x1' && c.every((v, k) => Math.abs(g.col[i * 4 + k] - v) < 30) && g.pos[i * 3 + 2] < -9 && g.pos[i * 3 + 1] > 54) out.push([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]); return { C, out }; };
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 6]]) {
    const { C, out } = hood(['top:capuche'], W, st), Y = out.map((p) => p[1]), what = `poids ${W}, étape ${st}`, L = points(C, 'molleton'); assert.ok(out.length > 200, what + ' : ' + out.length); assert.ok(Math.max(...Y) < 95, what + ' : ' + Math.max(...Y).toFixed(1)); assert.ok(Math.min(...Y) < 68, what + ' : elle pend dans le dos'); assert.ok(Math.min(...out.map((p) => p[2])) < -24, 'elle a du volume');
    for (const [x, y, z] of out) assert.ok(C.body.field(x, y, z) > -1.2 || y < 88, `${what} : la capuche entre dans sa tête (${[x, y, z].map((v) => v.toFixed(0))})`);
    for (const { p } of L) assert.ok(p[1] < 93, 'le cou est libre'); if (!W) assert.ok(sleeve(L) > 30 && sleeve(L) < 40, 'des manches longues : ' + sleeve(L).toFixed(1));
    for (const bag of ['bag:dos', 'bag:planche']) { const up = hood(['top:capuche', bag], W, st).out; assert.ok(Math.min(...up.map((p) => p[1])) > Math.min(...Y) + 8, `${what}, ${bag} : la capuche est sous le sac`); }
  }
});
test('les montantes à plateforme : une semelle épaisse, une tige haute ; dedans, de hautes chaussettes rayées', () => {
  for (const W of [0, 3]) { const C = sew(['feet:plateforme'], { W }), L = points(C, 'plateforme'), low = points(sew(['feet:baskets'], { W }), 'basket'), S = points(C, 'bandes'); assert.ok(highest(L) > highest(low) + 2, 'montantes : ' + highest(L).toFixed(1)); const wide = (Q, y0, y1) => Math.max(...Q.filter((q) => q.p[1] > y0 && q.p[1] < y1).map((q) => q.p[2])); assert.ok(wide(L, 4, 6) > wide(low, 4, 6) + 0.6, 'la semelle dépasse encore à mi-hauteur du pied'); assert.ok(highest(S) > 22 && highest(S) < 28, 'chaussettes : ' + highest(S).toFixed(1)); assert.ok(lowest(S) < highest(L), 'elles entrent dans la chaussure'); }
  assert.ok(highest(points(sew(['legs:jean', 'feet:plateforme']), 'bandes')) < 14.5, 'sous un pantalon, elles ne dépassent pas');
});
// Ce qui se porte sans tissu découpé : ses points, d'après l'os qui les tient.
const held = (C, ...bones) => { const g = C.geo, out = []; for (let i = 0; i < g.pos.length / 3; i++) if (bones.includes(C.names[g.skI[i * 4]])) out.push([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]); return out; }, box = (P) => [0, 1, 2].map((k) => { const l = P.map((p) => p[k]); return [Math.min(...l), Math.max(...l)]; });
const FACE = (p) => p[2] > 12 && p[1] > 97 && p[1] < 127; // devant son visage
test('sous le pantalon parachute, qui se pose sur leur bord, pas de chaussettes : assis, un bout en ressortait', () => {
  for (const W of [0, 3]) { const socks = (legs) => points(sew([legs, 'feet:plateforme'], { W }), 'bandes').length; assert.equal(socks('legs:parachute'), 0, 'poids ' + W); assert.ok(socks('legs:shortlong') > 100, 'poids ' + W); }
});
test('la planche de skate : en travers du dos, loin de sa queue et de sa tête', () => {
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 6]]) { const C = sew(['bag:planche'], { W, st }), P = held(C, 'x1'), [X, Y, Z] = box(P), what = `poids ${W}, étape ${st}`; assert.ok(P.length > 300, what); assert.ok(Z[1] < -8, what + ' : dans le dos'); assert.ok(Math.hypot(X[1] - X[0], Y[1] - Y[0]) > 58, 'une vraie planche'); assert.ok(X[1] - X[0] > 32 && Y[1] - Y[0] > 32, 'en travers'); assert.ok(Y[0] > 40, `${what} : elle touche sa queue (${Y[0].toFixed(1)})`); for (const p of P) assert.ok(C.body.field(...p) > 0.4, `${what} : elle entre dans son corps (${p.map((v) => v.toFixed(0))})`); }
});
test('il range sa planche pour manger, pour dormir et sur un siège ; il la garde debout, et assis par terre', () => {
  // ce qu'il reste d'elle : la taille de son os (1 : entière, 0 : rangée)
  const left = (c) => { const C = sew(['bag:planche']), A = createActor(LOOK, { rand: () => 0.4, grow: growOf(3) }); A.dress(C); for (let i = 0; i < 90; i++) A.update(1 / 30, { ...AT, ...c }); const M = A.rig.skin, b = A.rig.id.x1 * 12; return Math.hypot(M[b], M[b + 4], M[b + 8]); };
  for (const [what, c] of [['debout', {}], ['par terre', { pose: 'sit' }]]) assert.ok(left(c) > 0.9, `${what} : ${left(c).toFixed(2)}`);
  for (const [what, c] of [['manger', { act: 'eat', watch: [0, 0, AT.z + 1] }], ['dormir', { pose: 'sleep' }], ['un siège', { pose: 'sit', on: 'x', seat: { pose: 'seat', x: 0, z: 0, sink: 0.05, soft: 0.6 } }]]) assert.ok(left(c) < 0.05, `${what} : ${left(c).toFixed(2)}`);
});
test('le sac boîte de sardines : une boîte de métal à la hanche, posée pour travailler et pour dormir', () => {
  for (const W of [0, 3]) { const C = sew(['bag:sardines', 'legs:parachute'], { W }), P = held(C, 'x1'), [X, Y, Z] = box(P); assert.ok(P.length > 300); assert.ok(X[0] > 0 && Z[1] > 10, 'sur sa hanche, devant'); assert.ok(X[1] - X[0] > 16 && Y[1] - Y[0] < 24); assert.equal(C.mount.x1.stow, 'lie'); assert.ok(C.mount.x1.desk); assert.ok(tinted(C, '#C3CAD0').length > 200, 'du métal');
    // sa sangle tient sur une seule épaule, celle du sac : elle ne barre ni le dessin d'un t-shirt, ni celui du dos
    const S = tinted(C, '#2B2A30'); assert.ok(S.length > 200 && box(S)[1][1] > 84, 'jusque sur l’épaule'); assert.ok(S.every((p) => p[0] > 7), `poids ${W} : la sangle barre sa poitrine (${box(S)[0][0].toFixed(1)})`); }
});
test('le casque audio : autour du cou, sous les joues, jamais devant le visage ; il compte comme une pièce du cou', () => {
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 6]]) for (const top of [[], ['top:mini'], ['top:capuche'], ['top:xxl']]) { const C = sew(['neck:audio', ...top], { W, st }), P = [...tinted(C, '#E4472F'), ...tinted(C, '#2D2C31')].filter((p) => p[1] > 66), what = `poids ${W}, étape ${st}, ${top}`; assert.ok(P.length > 200, what); assert.ok(!P.some(FACE), what); const [X, Y] = box(P); assert.ok(Y[1] < 98, what + ' : ' + Y[1].toFixed(1)); assert.ok(X[0] < -12 && X[1] > 12, 'une oreillette de chaque côté'); }
  assert.ok(bareOf(outfit(itemOf('neck:audio').wear)).neck);
});
test('le casque de skate : une coque autour du crâne, jamais devant les yeux, deux trous pour les oreilles', () => {
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 6]]) { const C = sew(['hat:casque'], { W, st }), P = held(C, 'head'), [X, Y] = box(P), what = `poids ${W}, étape ${st}`; assert.ok(P.length > 400, what); assert.ok(!P.some((p) => p[2] > 16 && Math.abs(p[0]) < 26 && p[1] < 126), what + ' : devant ses yeux'); assert.ok(Y[1] > 150 && Y[1] < 168, what + ' : ' + Y[1].toFixed(1)); assert.ok(X[1] > 33 && X[1] < 50, what + ' : ' + X[1].toFixed(1)); }
});
// Tout son habit, en place, dans la pose où l'actrice l'a mis (null : ce qui se balance).
const placed = (A, C, g = C.geo, least = 0.9) => { const M = A.rig.skin; return Array.from({ length: g.pos.length / 3 }, (_, i) => { const q = [0, 0, 0]; let t = 0; for (let k = 0; k < 4; k++) { const w = g.skW[i * 4 + k] / 255, b = g.skI[i * 4 + k] * 12; if (w) { t += w; for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * g.pos[i * 3] + M[b + r * 4 + 1] * g.pos[i * 3 + 1] + M[b + r * 4 + 2] * g.pos[i * 3 + 2] + M[b + r * 4 + 3]); } } return t < least ? null : q.map((v) => v / t); }); };
// Ceux de ces points (Q) qu'on voit, de devant (s : 1) ou de dos (s : -1) : aucun triangle du tissu (T : les rangs de ses points, dans P) ne passe devant eux.
const seen = (Q, P, T, s) => {
  const cell = new Map(), at = (v) => Math.floor(v / 4); for (const t of T) { const v = t.map((i) => P[i]), X = v.map((p) => at(p[0])), Y = v.map((p) => at(p[1])); for (let x = Math.min(...X); x <= Math.max(...X); x++) for (let y = Math.min(...Y); y <= Math.max(...Y); y++) { const k = x + ',' + y; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(v); } }
  return Q.filter((q) => !(cell.get(at(q[0]) + ',' + at(q[1])) || []).some(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-6) return false; const u = ((q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])) / d, v = ((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])) / d; return u >= 0 && v >= 0 && u + v <= 1 && s * (a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v - q[2]) > 0.3; }));
};
const tris = (C, P, keep) => { const I = C.geo.idx, out = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.every((k) => P[k] && keep(k))) out.push(t); } return out; }, boneOf = (C, i) => C.names[C.geo.skI[i * 4]];
test('un haut large fait le tour de la queue sans se froisser : son tissu ne se retourne pas', () => {
  for (const [id, pat] of [['top:xxl', 'grimace'], ['top:bowling', 'bowling'], ['top:capuche', 'molleton']]) for (const W of [0, 1.5, 3]) {
    const { geo: g } = sew([id], { W }), V = (a, i) => [0, 1, 2].map((k) => a[i * 3 + k]); let area = 0;
    for (let t = 0; t < g.idx.length; t += 3) { const I = [g.idx[t], g.idx[t + 1], g.idx[t + 2]]; if (g.pat[I[0] * 4 + 3] !== PATS[pat]) continue; const [a, b, c] = I.map((i) => V(g.pos, i)); if (a[2] > -8 || Math.abs(a[0]) > 14 || a[1] > 62) continue; const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = I.map((i) => V(g.nor, i)); if (m.reduce((q, e, k) => q + e * (n[0][k] + n[1][k] + n[2][k]), 0) < 0) area += Math.hypot(...m) / 2; }
    assert.ok(area < 3.5, `${id}, poids ${W} : ${area.toFixed(1)}`);
  }
});
test('les bretelles de la planche finissent dessous, à tous les poids : on ne voit jamais leur bout', () => {
  for (const W of [0, 0.75, 1.5, 3]) { const C = sew(['bag:planche', 'top:xxl'], { W }), S = tinted(C, '#2B2A30'), tail = S.filter((p) => p[2] < -10 && Math.abs(p[0]) < 3.6 && p[1] < 66); assert.ok(tail.length > 8, 'poids ' + W); const low = Math.min(...tail.map((p) => p[1])); assert.ok(low > 53.5, `poids ${W} : ${low.toFixed(1)}`); }
});
test('le casque de skate, vu de dos : sa coque cache le crâne jusqu’à son liseré, et le liseré se voit d’un bout à l’autre', () => {
  for (const st of [0, 2, 3, 6]) for (const W of [0, 1.5, 3]) {
    const C = sew(['hat:casque'], { W, st }), b = C.body, dots = (g) => Array.from({ length: g.pos.length / 3 }, (_, i) => [0, 1, 2].map((k) => g.pos[i * 3 + k])), P = dots(C.geo), S = dots(b), what = `poids ${W}, étape ${st}`;
    const trim = tinted(C, '#C6E24C').filter((p) => p[2] < -14 && p[1] < 117), top = (x) => Math.max(...trim.filter((q) => Math.abs(q[0] - x) < 3).map((q) => q[1])), wide = Math.max(...trim.map((q) => Math.abs(q[0]))) - 2; assert.ok(trim.length > 80 && wide > 24, what);
    const nape = S.filter((p) => p[2] < -8 && Math.abs(p[0]) < wide && p[1] > 104 && p[1] < 126 && p[1] > top(p[0]) + 0.2); assert.ok(nape.length > 60, what); assert.equal(seen(nape, P, tris(C, P, (i) => boneOf(C, i) === 'head'), -1).length, 0, what + ' : sa peau ressort');
    const near = []; for (let i = 0; i < b.idx.length; i += 3) { const t = [b.idx[i], b.idx[i + 1], b.idx[i + 2]]; if (t.every((k) => S[k][1] > 96 && S[k][1] < 130 && S[k][2] < 0)) near.push(t); }
    const out = seen(trim, S, near, -1).map((q) => q[0]); for (let x = -wide + 2; x <= wide - 2; x += 3) assert.ok(out.some((v) => Math.abs(v - x) < 2.6), `${what} : son liseré disparaît vers x = ${x.toFixed(0)}`);
  }
});
// Couché en boule, sa patte arrière du dessous est sous lui. Quelle part de son pantalon et de sa chaussure ressort dans son dos ?
// (Ses autres vêtements la cachent, et sa peau aussi, là où elle est à l'air : au-dessus d'une ceinture, sous un haut court.)
const LYING = { ...AT, pose: 'sleep' }, back = (ids, W, st) => {
  const C = sew(ids, { W, st }), A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, LYING, { still: true });
  const P = placed(A, C), L = P.filter((q, i) => q && /^(shin|foot)L/.test(boneOf(C, i))); const S = { hide: C.hide, geo: C.body, names: C.names }, F = placed(A, S, C.body), n = P.length, own = (K) => (i) => !/^(shin|foot|tail[^01])/.test(boneOf(K, i));
  return seen(L.filter((q) => q[1] > 1.5 && q[2] < -4), [...P, ...F], [...tris(C, P, own(C)), ...tris(S, F, own(S)).filter((t) => !t.every((i) => C.hide[i])).map((t) => t.map((i) => i + n))], -1).length / L.length;
};
test('couché, ni son genou ni sa chaussure ne ressortent dans son dos, avec tous les pantalons', () => {
  for (const ids of [['top:xxl', 'legs:baggy', 'feet:skate'], ['top:mini', 'legs:parachute', 'feet:plateforme'], ['top:bowling', 'legs:travail', 'feet:skate'], ['top:capuche', 'legs:shortlong', 'feet:plateforme'], ['top:tshirt', 'legs:jean', 'feet:baskets'], ['top:chemise', 'legs:jean', 'feet:bottes']]) for (const [W, st] of [[0, 3], [3, 3], [0, 5], [3, 5], [0, 6], [2, 6], [3, 6], [1.5, 1]]) { const v = back(ids, W, st); assert.ok(v < 0.001, `${ids.join(' ')}, poids ${W}, étape ${st} : ${(v * 100).toFixed(1)} % ressort`); }
});
// Couché en boule, sa queue passe devant ses pieds. De combien une chaussure dépasse le milieu de sa queue, en épaisseurs de queue (1 : son bout ressort devant).
const past = (feet, W, st, look = LOOK) => {
  const C = sew(['legs:jean', 'feet:' + feet], { W, st, look }), A = createActor(look, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, LYING, { still: true });
  const S = { hide: C.hide, geo: C.body, names: C.names }, F = placed(A, S, C.body), ax = C.names.filter((n) => /^tail/.test(n)).map((n) => A.rig.at[n]), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
  const near = (p) => { let best = null; for (let i = 0; i + 1 < ax.length; i++) { const d = sub(ax[i + 1], ax[i]), t = Math.max(0, Math.min(1, dot(d, sub(p, ax[i])) / dot(d, d))), q = ax[i].map((v, k) => v + d[k] * t), l = Math.hypot(...sub(p, q)); if (!best || l < best.l) best = { l, q }; } return best; };
  const T = F.filter((q, i) => q && /^tail[2-7]/.test(boneOf(S, i))).map((q) => near(q).l), r = T.reduce((a, b) => a + b, 0) / T.length, shoe = placed(A, C).filter((q, i) => q && boneOf(C, i) === 'footR'), mid = [0, 1, 2].map((k) => shoe.reduce((a, q) => a + q[k], 0) / shoe.length);
  return Math.max(...shoe.map((p) => { const n = near(p), u = sub(n.q, mid); return n.l > 2 * r ? -9 : dot(sub(p, n.q), u) / (Math.hypot(...u) || 1) / r; }));
};
test('couché, sa queue contourne ses chaussures, même les plus grosses : leur bout ne la traverse pas', () => {
  const bad = []; for (const feet of ['baskets', 'bottes', 'skate', 'plateforme']) for (const [W, st] of [[0, 3], [1.5, 3], [3, 3], [0, 5], [0, 6], [3, 6]]) { const v = past(feet, W, st); if (v > 0.85) bad.push(`${feet}, poids ${W}, étape ${st} : ${v.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
// Il marche pour de vrai, photographié à un instant du pas (0 à 1). Quand sa jambe revient, son pied reste à plat et le tibia se couche dessus :
// c'est là que tout se croise. local : un point, vu depuis un os.
const FOLDED = [0.14, 0.2, 0.26, 0.32], walking = (C, W, pas) => { const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(C.st) }), c = { ...AT, moving: true }; A.dress({ ...C, weight: W }); for (let i = 0; i < 400; i++) { c.z -= 1 / 60; A.update(1 / 60, c, { still: true }); if (i > 60 && Math.abs(((A.state.ph - pas + 1.5) % 1) - 0.5) < 0.012) return A; } throw new Error('il ne marche pas'); };
const local = (A, bone, p) => { const m = A.rig.turn[bone], o = A.rig.at[bone], d = p.map((v, k) => v - o[k]); return [0, 1, 2].map((k) => m[k] * d[0] + m[3 + k] * d[1] + m[6 + k] * d[2]); }, average = (L) => L.reduce((a, b) => a + b, 0) / L.length;
test('en marchant, le bas du jean baggy se plie avec sa jambe : devant, l’ourlet ne remonte jamais vers le premier pli', () => {
  const bad = []; for (const feet of [[], ['feet:skate'], ['feet:plateforme'], ['feet:baskets']]) for (const W of [0, 3]) {
    const C = sew(['legs:baggy', ...feet], { W }), F = points(C, 'delave').filter(({ p }) => p[0] < 0 && p[2] > 9.5 && p[1] < 22), low = Math.min(...F.map((q) => q.p[1])), hem = F.filter((q) => q.p[1] < low + 1.5), top = F.filter((q) => q.p[1] > 20), rest = average(top.map((q) => q.p[1])) - average(hem.map((q) => q.p[1])); assert.ok(hem.length > 8 && top.length > 8);
    for (const pas of [...FOLDED, 0.5, 0.88]) { const A = walking(C, W, pas), P = placed(A, C), y = (L) => average(L.map((q) => local(A, 'shinL', P[q.i])[1])), v = (y(top) - y(hem)) / rest; if (v < 0.85) bad.push(`${feet[0] || 'pieds nus'}, poids ${W}, ${pas} : ${v.toFixed(2)}`); }
  }
  assert.deepEqual(bad, []);
});
// La languette, par ce qu'elle porte (l'étiquette des skate, le museau des montantes), et les lacets.
const TONGUES = [['skate', '#E4472F'], ['plateforme', '#2B1418']], tongue = (feet, mark, W) => { const C = sew(['legs:jean', 'feet:' + feet], { W }), g = C.geo, is = (c) => tintedAt(C, c).filter((i) => g.pos[i * 3] < 0 && g.pos[i * 3 + 1] > 8.5 && g.pos[i * 3 + 2] > 8), front = is(mark), lace = is(itemOf('feet:' + feet).wear.feetC2); assert.ok(front.length > 80 && lace.length > 80); return { C, g, front, lace }; };
test('en marchant, la languette de ses chaussures reste devant sa jambe ; ni elle, ni les lacets ne passent sous la semelle, ni ses oreilles à travers', () => {
  const bad = []; for (const [feet, mark] of TONGUES) for (const W of [0, 3]) {
    const { C, g, front, lace } = tongue(feet, mark, W);
    for (const pas of [...FOLDED, 0.5]) { const A = walking(C, W, pas), P = placed(A, C), v = seen(front.map((i) => P[i]), P, tris(C, P, (i) => /^(thigh|shin|foot)/.test(boneOf(C, i)) && g.pat[i * 4 + 3] === PATS.jean), 1).length / front.length, y = Math.min(...[...front, ...lace].map((i) => local(A, 'footL', P[i])[1] + 7.5)); if (v < 0.7 || y < 0) bad.push(`${feet}, poids ${W}, ${pas} : on en voit ${Math.round(v * 100)} %, au plus bas ${y.toFixed(1)}`);
      const ears = P.map((_, i) => i).filter((i) => g.pos[i * 3] < 0 && g.pos[i * 3 + 1] > 23 && g.pos[i * 3 + 2] > 10 && /^(shin|foot)/.test(boneOf(C, i)) && g.pat[i * 4 + 3] !== PATS.jean).map((i) => local(A, 'footL', P[i])[1] + 7.5); if (feet === 'plateforme') { assert.ok(ears.length > 8); if (Math.min(...ears) < 7.2) bad.push(`poids ${W}, ${pas} : une oreille descend à ${Math.min(...ears).toFixed(1)}`); } }
  }
  assert.deepEqual(bad, []);
});
test('assis, la languette de ses chaussures garde sa forme, à tous les âges : elle ne s’étire pas jusqu’à sa patte avant', () => {
  const bad = [], mid = (P, L) => [0, 1, 2].map((k) => average(L.map((i) => P(i)[k]))), long = (P, a, b) => Math.hypot(...mid(P, a).map((v, k) => v - mid(P, b)[k]));
  for (const [feet, mark] of TONGUES) for (const W of [0, 3]) { const { C, g, front } = tongue(feet, mark, W), y = front.map((i) => g.pos[i * 3 + 1]), m = (Math.min(...y) + Math.max(...y)) / 2, up = front.filter((i) => g.pos[i * 3 + 1] > m), low = front.filter((i) => g.pos[i * 3 + 1] <= m), rest = long((i) => [0, 1, 2].map((k) => g.pos[i * 3 + k]), up, low);
    for (const st of [0, 1, 2, 3, 4, 5, 6]) { const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit' }, { still: true }); const P = placed(A, C), v = long((i) => P[i], up, low) / rest; if (v < 0.8 || v > 1.25) bad.push(`${feet}, poids ${W}, étape ${st} : ${v.toFixed(2)}`); } }
  assert.deepEqual(bad, []);
});
// Les morceaux d'un seul tenant parmi ces points (leurs triangles se touchent).
const pieces = (C, L) => { const up = new Map(L.map((i) => [i, i])), I = C.geo.idx, out = new Map(), root = (i) => { while (up.get(i) !== i) i = up.get(i); return i; }; for (let k = 0; k < I.length; k++) { const a = I[k], b = I[k % 3 ? k - 1 : k + 2]; if (up.has(a) && up.has(b)) up.set(root(a), root(b)); } for (const i of L) { const r = root(i); if (!out.has(r)) out.set(r, []); out.get(r).push(i); } return [...out.values()]; };
// Debout. shown : de face, quelle part d'un dessin (la surface de ses triangles tournés vers nous) ces autres triangles laissent voir.
const standing = (C, W, st) => { const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, AT, { still: true }); return placed(A, C); };
const shown = (C, P, its, over) => { const Q = []; for (const t of tris(C, P, (i) => its.has(i) && C.geo.nor[i * 3 + 2] > 0.3)) { const [a, b, c] = t.map((i) => P[i]), s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])); for (const [u, v] of [[1 / 3, 1 / 3], [2 / 3, 1 / 6], [1 / 6, 2 / 3], [1 / 6, 1 / 6]]) Q.push([...[0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v), s]); } const sum = (L) => L.reduce((n, q) => n + q[3], 0); return sum(seen(Q, P, tris(C, P, over), 1)) / sum(Q); };
test('debout, le nœud de ses chaussures se lit en entier, juste sous le museau du chat rouge ou sous l’étiquette', () => {
  const bad = []; for (const [feet, mark] of TONGUES) for (const W of [0, 1.5, 3]) { const { C, g, front, lace } = tongue(feet, mark, W), laces = new Set(lace), long = (L, k) => { const v = L.map((i) => g.pos[i * 3 + k]); return Math.max(...v) - Math.min(...v); }, loops = pieces(C, lace).filter((L) => long(L, 0) > 6 && long(L, 1) > 4.5), bow = new Set(loops.flat()); assert.equal(loops.length, 2, 'ses deux boucles');
    for (const st of [0, 3, 6]) { const P = standing(C, W, st), Y = (L) => L.map((i) => P[i][1]), over = Math.max(...Y([...bow])) - Math.min(...Y(front)), v = shown(C, P, bow, (i) => !laces.has(i) && /^(thigh|shin|foot)/.test(boneOf(C, i))); if (over > 1.8 || v < 0.75) bad.push(`${feet}, poids ${W}, étape ${st} : il monte de ${over.toFixed(1)} sur le dessin, on en voit ${Math.round(v * 100)} %`); } }
  assert.deepEqual(bad, []);
});
test('à tous les poids, le nœud de ses chaussures est posé dessus : ni ses boucles ni ses bouts ne flottent devant son pied', () => {
  const bad = []; for (const [feet, mark] of TONGUES) for (const legs of ['jean', 'baggy']) for (const W of [0, 1.5, 3]) { const C = sew(['legs:' + legs, 'feet:' + feet], { W }), g = C.geo, at = (i) => [0, 1, 2].map((k) => g.pos[i * 3 + k]), tall = (L) => { const y = L.map((i) => at(i)[1]); return Math.max(...y) - Math.min(...y); }, shoe = points(C, feet).filter((q) => q.p[0] < 0 && q.p[2] > 6).map((q) => q.p), bits = pieces(C, tintedAt(C, itemOf('feet:' + feet).wear.feetC2).filter((i) => { const [x, y, z] = at(i); return x < 0 && y > 6 && z > 8 && /^foot/.test(boneOf(C, i)); })).filter((L) => tall(L) > 3.7);
    assert.equal(bits.length, 4, `${feet} + ${legs} : deux boucles et deux bouts`); for (const L of bits) { const d = Math.min(...L.map((i) => Math.min(...shoe.map((q) => Math.hypot(...at(i).map((v, k) => v - q[k])))))); if (d > 0.62) bad.push(`${feet} + ${legs}, poids ${W} : à ${d.toFixed(1)}`); } }
  assert.deepEqual(bad, []);
});
test('sous un bas large, la languette des chaussures de skate ne dépasse pas en morceaux : ni son étiquette sous l’ourlet, ni un bout gris dans les plis du baggy', () => {
  const bad = [], grey = light(deepen(itemOf('feet:skate').wear).feetC, 0.22); for (const cut of Object.keys(WIDE)) for (const W of [0, 1.5, 3]) { const C = sew(['legs:' + cut, 'feet:skate'], { W }), g = C.geo, bits = [['l’étiquette', '#E4472F'], ...(cut === 'baggy' ? [['la languette', grey]] : [])].map(([what, col]) => [what, new Set(tintedAt(C, col).filter((i) => g.pos[i * 3 + 2] > 8 && g.pos[i * 3 + 1] > 9))]);
    for (const st of [0, 3, 6]) { const P = standing(C, W, st); for (const [what, its] of bits) { const v = its.size ? shown(C, P, its, (i) => !its.has(i)) : 0; if (v) bad.push(`${cut}, poids ${W}, étape ${st} : on voit ${(v * 100).toFixed(1)} % de ${what}`); } } }
  assert.deepEqual(bad, []);
});
test('en marchant, la boucle du cordon du parachute reste sur la toile : elle ne descend pas dans la chaussure', () => {
  const bad = []; for (const feet of [[], ['feet:baskets'], ['feet:skate'], ['feet:plateforme']]) { const C = sew(['legs:parachute', ...feet]), g = C.geo, L = tintedAt(C, '#C6E24C').filter((i) => { const [x, y, z] = [0, 1, 2].map((k) => g.pos[i * 3 + k]); return x < 0 && y < 24 && z < 11 && Math.hypot(x + 13.7, z - 0.3) > 10; }), rest = Math.min(...L.map((i) => g.pos[i * 3 + 1])); assert.ok(L.length > 40);
    for (const pas of FOLDED) { const A = walking(C, 0, pas), P = placed(A, C), y = Math.min(...L.map((i) => local(A, 'footL', P[i])[1] + 7.5)); if (y < rest - 8.2) bad.push(`${feet[0] || 'pieds nus'}, ${pas} : ${(rest - y).toFixed(1)} plus bas`); } }
  assert.deepEqual(bad, []);
});
// Assis, un Mini-boss croise les pattes : sur un chat rond, son flanc suit son bras. À quelle distance de sa peau sont ses sangles, au pire ?
const slack = (ids, W, st) => {
  const C = sew(ids, { W, st }), A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }), g = C.geo; A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit' }, { still: true });
  const P = placed(A, C, g, 0.4), F = placed(A, C, C.body).filter(Boolean), Q = P.filter((p, i) => p && boneOf(C, i) !== 'x1' && g.col[i * 4] === 43 && g.col[i * 4 + 1] === 42 && g.col[i * 4 + 2] === 48 && g.pos[i * 3 + 1] < 64 && Math.abs(g.pos[i * 3]) > 16 && i % 3 === 0); assert.ok(Q.length > 20, ids.join(' '));
  let far = 0; for (const p of Q) { let d = 99; for (const q of F) d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); far = Math.max(far, d); } return far;
};
test('sur un chat rond, la sangle d’un sac et les bretelles de la planche suivent son flanc, même les pattes croisées', () => {
  for (const ids of [['bag:planche'], ['bag:planche', 'top:capuche'], ['bag:sardines', 'top:mini']]) for (const [W, st] of [[0, 3], [2, 6], [3, 6], [3, 3]]) { const d = slack(ids, W, st), most = ids[1] === 'top:capuche' ? 7.2 : 4.8; assert.ok(d < most, `${ids.join(' ')}, poids ${W}, étape ${st} : à ${d.toFixed(1)} de sa peau`); }
});
// Assis, ses semelles sont tournées vers nous. Quelle part en cache son ventre (son haut, son bas ou sa peau), de face et de trois quarts ?
const swallowed = (ids, W, st, on = {}) => {
  const C = sew(ids, { W, st }), A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit', ...on }, { still: true });
  const S = { geo: C.body, names: C.names }, P = placed(A, C), F = placed(A, S, C.body), n = P.length, belly = (K) => (i) => /^(hips|spine|chest)/.test(boneOf(K, i)), sole = P.map((p, i) => i).filter((i) => P[i] && /^foot/.test(boneOf(C, i)) && C.geo.pos[i * 3 + 1] < 2.4);
  const T = [...tris(C, P, belly(C)), ...tris(S, F, belly(S)).filter((t) => !t.every((i) => C.hide[i])).map((t) => t.map((i) => i + n))]; assert.ok(sole.length > 100, ids.join(' '));
  return Math.max(...[-0.42, 0, 0.42].map((a) => { const c = Math.cos(a), s = Math.sin(a), V = [...P, ...F].map((p) => p && [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]); return 1 - seen(sole.map((i) => V[i]), V, T, 1).length / sole.length; }));
};
test('assis, même tout rond, à chaque étape : son haut ne passe pas devant ses semelles, ni par terre ni sur un canapé', () => {
  const sofa = { on: 'canape', seat: { pose: 'seat', sink: 0, soft: 20, x: 0, z: 3 } }, bad = [];
  for (const ids of [['top:blazer', 'legs:blanc', 'feet:brogues'], ['top:xxl', 'legs:baggy', 'feet:skate'], ['top:capuche', 'legs:shortlong', 'feet:plateforme']]) for (const [W, st, on] of [[3, 0], [2.5, 0], [2, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 0, sofa], [3, 1, sofa]]) { const v = swallowed(ids, W, st, on); if (v > 0.02) bad.push(`${ids.join(' ')}, poids ${W}, étape ${st}${on ? ', sur un canapé' : ''} : ${Math.round(v * 100)} %`); }
  assert.deepEqual(bad, []);
});
test('un pantalon entre dans ses chaussures montantes sans les traverser, même avec un revers', () => {
  const bad = []; for (const [feet, low] of [['plateforme', 12.8], ['skate', 11.8]]) for (const [legs, pat] of [['jean', 'jean'], ['velours', 'cotele'], ['raye', 'craie'], ['galon', 'galon'], ['blanc', 'pli']]) for (const W of [0, 1.5, 3]) {
    const C = sew(['legs:' + legs, 'feet:' + feet], { W }), g = C.geo, P = Array.from({ length: g.pos.length / 3 }, (_, i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]), his = (i) => g.pat[i * 4 + 3] === PATS[pat], shoe = tris(C, P, (i) => !his(i));
    const inside = tris(C, P, his).map((t) => [0, 1, 2].map((k) => t.reduce((s, i) => s + P[i][k] / 3, 0))).filter((p) => p[1] < low); assert.ok(inside.length > 5 && shoe.length > 1000, `${legs} + ${feet}`);
    let n = 0; for (let a = 0; a < 6; a++) { const c = Math.cos((a * Math.PI) / 3), s = Math.sin((a * Math.PI) / 3), T = (p) => [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; n += seen(inside.map(T), P.map(T), shoe, 1).length; } if (n) bad.push(`${legs} + ${feet}, poids ${W} : ${n}`);
  }
  assert.deepEqual(bad, []);
});
test('à tous les poids, la languette et les lacets de ses chaussures de skate restent devant sa jambe ; le pantalon parachute les recouvre sans être percé', () => {
  const front = (legs, W, col) => { const C = sew([...(legs ? ['legs:' + legs] : []), 'feet:skate'], { W }), g = C.geo, P = Array.from({ length: g.pos.length / 3 }, (_, i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]), S = Array.from({ length: C.body.pos.length / 3 }, (_, i) => [C.body.pos[i * 3], C.body.pos[i * 3 + 1], C.body.pos[i * 3 + 2]]), c = [1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16)), its = (i) => c.every((v, k) => g.col[i * 4 + k] === v);
    const Q = P.filter((p, i) => its(i) && p[2] > 8 && g.nor[i * 3 + 2] > 0.5), T = tris(C, P, (i) => !its(i) && g.pat[i * 4 + 3] !== PATS.skate), skin = legs ? [] : tris({ geo: C.body }, S, () => true); let L = seen(Q, P, T, 1); if (skin.length) L = seen(L, S, skin, 1); return [L.length, Q.length]; };
  const bad = [], RED = '#E4472F', LACE = itemOf('feet:skate').wear.feetC2;
  for (const legs of [null, 'jean', 'blanc', 'knickers']) for (const W of [0, 1.5, 3]) for (const [what, col, most] of [['l’étiquette', RED, 0.95], ['un lacet', LACE, 0.8]]) { const [n, all] = front(legs, W, col); assert.ok(all > 20, what); if (n < all * most) bad.push(`${legs || 'sans pantalon'}, poids ${W}, ${what} : ${n} points sur ${all}`); }
  for (const W of [0, 1.5, 3]) { const [n] = front('parachute', W, RED); if (n) bad.push(`parachute, poids ${W} : l’étiquette perce (${n})`); }
  assert.deepEqual(bad, []);
});
test('assis, la sangle d’un sac ou de la planche passe derrière ses semelles, jamais à travers', () => {
  const bad = []; for (const ids of [['bag:planche', 'top:capuche', 'legs:shortlong', 'feet:plateforme'], ['bag:sardines', 'top:capuche', 'legs:parachute', 'feet:skate'], ['bag:planche', 'top:xxl', 'legs:baggy', 'feet:skate'], ['bag:sardines', 'top:mini', 'legs:parachute', 'feet:plateforme']]) for (const [W, st] of [[3, 0], [2.5, 0], [3, 1], [3, 3]]) {
    const C = sew(ids, { W, st }), g = C.geo, A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit' }, { still: true });
    const P = placed(A, C, g, 0.4), sole = tris(C, P, (i) => /^foot/.test(boneOf(C, i)) && g.pos[i * 3 + 1] < 2.4), box = tris(C, P, (i) => boneOf(C, i) === 'x1'), web = P.map((p, i) => i).filter((i) => P[i] && boneOf(C, i) !== 'x1' && g.col[i * 4] === 43 && g.col[i * 4 + 1] === 42 && g.col[i * 4 + 2] === 48); assert.ok(sole.length > 60 && web.length > 100, ids.join(' '));
    let most = 0; for (const a of [-0.42, 0, 0.42]) { const c = Math.cos(a), s = Math.sin(a), V = P.map((p) => p && [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]); const Q = seen(web.map((i) => V[i]), V, box, 1); most = Math.max(most, Q.length - seen(Q, V, sole, -1).length); } if (most > 1) bad.push(`${ids.slice(0, 2).join(' ')}, poids ${W}, étape ${st} : ${most} points devant la semelle`); // (sa boîte, elle, peut cacher la sangle)
  }
  assert.deepEqual(bad, []);
});
test('assis, rien n’entre dans la boîte de sardines ouverte : il la range, sauf tout rond, où son ventre la tient loin de ses pattes', () => {
  const bad = []; for (const W of [0, 1, 2, 3]) for (const st of [0, 3, 6]) for (const [where, on] of [['par terre', {}], ['sur un canapé', { on: 'canape', seat: { pose: 'seat', sink: 0, soft: 20, x: 0, z: 3 } }]]) {
    const C = sew(['bag:sardines', 'top:mini', 'legs:parachute', 'feet:plateforme'], { W, st }), g = C.geo, A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }), what = `poids ${W}, étape ${st}, ${where}`; A.dress({ ...C, weight: W }); const left = () => { const M = A.rig.skin, b = A.rig.id.x1 * 12; return Math.hypot(M[b], M[b + 4], M[b + 8]); };
    for (let i = 0; i < 30; i++) A.update(1 / 30, AT, { still: true }); assert.ok(left() > 0.9, what + ' : debout, il la porte'); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit', ...on }, { still: true });
    if (W < 3) { if (left() > 0.05) bad.push(what + ' : pas rangée'); continue; } if (left() < 0.9) bad.push(what + ' : rangée pour rien');
    const P = placed(A, C, g, 0.4), S = { geo: C.body, names: C.names }, F = placed(A, S, C.body), limb = (K, L) => L.filter((p, i) => p && /^(foot|shin|fore|hand)/.test(boneOf(K, i)) && !(K === S && C.hide[i])), L = [...limb(C, P), ...limb(S, F)], floor = tris(C, P, (i) => boneOf(C, i) === 'x1' && g.col[i * 4] === 0x3B && g.col[i * 4 + 1] === 0x3F && g.col[i * 4 + 2] === 0x47); assert.ok(floor.length > 20 && L.length > 400, what);
    let most = 0; for (const a of [-0.42, 0, 0.42]) { const c = Math.cos(a), s = Math.sin(a), T = (p) => p && [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s], Q = L.map(T); most = Math.max(most, Q.length - seen(Q, P.map(T), floor, -1).length); } if (most) bad.push(`${what} : ${most} points au-dessus de son fond`);
  }
  assert.deepEqual(bad, []);
});
test('sur un canapé, tout rond, il n’ouvre les jambes que s’il le faut : ses souliers n’entrent pas plus loin que lui dans l’accoudoir, à une semelle près', () => {
  const bad = []; for (const st of [0, 1, 2, 3, 5]) for (const ids of [['top:capuche', 'legs:shortlong', 'feet:plateforme'], ['top:blazer', 'legs:blanc', 'feet:brogues']]) {
    const C = sew(ids, { W: 3, st }), reach = (open) => { const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, open, weight: 3 }); for (let i = 0; i < 70; i++) A.update(1 / 30, { ...AT, pose: 'sit', on: 'canape', seat: { pose: 'seat', sink: 0, soft: 20, x: 0, z: 3 } }, { still: true }); const P = placed(A, C), far = (re) => P.reduce((m, p, i) => (p && re.test(boneOf(C, i)) ? Math.max(m, Math.abs(p[0])) : m), 0); return [far(/^(foot|shin)/), far(/^(hips|spine|chest|arm|fore)/)]; };
    const [feet, body] = reach(C.open), [was] = reach(0); if ((feet > body + 3 || st > 1) && feet > was + 0.1) bad.push(`${ids[0]}, étape ${st} : ${feet.toFixed(1)}, lui ${body.toFixed(1)}, jambes serrées ${was.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});
// La ceinture cloutée (sa couleur) et le tissu du short, à la même hauteur.
const belted = (W) => { const C = sew(['legs:shortlong'], { W }), g = C.geo, L = points(C, 'noirci'), up = highest(L), belt = []; for (let i = 0; i < g.pos.length / 3; i++) if (g.col[i * 4] === 0x26 && g.col[i * 4 + 1] === 0x24 && g.col[i * 4 + 2] === 0x2A) belt.push({ i, p: [0, 1, 2].map((k) => g.pos[i * 3 + k]), bone: '' }); assert.ok(belt.length > 200); return { C, belt, cloth: L.filter((q) => q.p[1] > up - 7) }; };
test('la ceinture cloutée du short long se voit tout autour, à tous les poids : elle ne s’enfonce pas dans le tissu', () => {
  for (const W of [0, 1.5, 3]) { const { belt, cloth } = belted(W), low = Math.min(...belt.map((q) => q.p[1])), out = (L) => { const r = Array(24).fill(0); for (const { p } of L) { const k = Math.floor(((Math.atan2(p[0], p[2]) / (2 * Math.PI) + 1) % 1) * 24); if (p[1] > low) r[k] = Math.max(r[k], Math.hypot(p[0], p[2])); } return r; }, A = out(belt), B = out(cloth); A.forEach((r, k) => { if (k !== 11 && k !== 12) assert.ok(r - B[k] > 0.3 && r - B[k] < 3, `poids ${W}, à ${k * 15} degrés : ${(r - B[k]).toFixed(1)}`); }); } // (derrière, sa queue la traverse)
});
test('elle bouge avec lui quand il s’assoit, dort ou marche', () => {
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const W of [0, 1.5, 3]) { const { C, belt, cloth } = belted(W); for (const c of [{ pose: 'sit' }, { pose: 'sleep' }, { moving: true }]) { // (chaque point de la ceinture, à côté du même endroit du tissu)
    const A = createActor(LOOK, { rand: () => 0.4, grow: growOf(3) }); A.dress({ ...C, weight: W }); for (let f = 0; f < 70; f++) A.update(1 / 30, { ...AT, ...c }, {}); const P = posed(A, C, belt), Q = posed(A, C, cloth); let sum = 0;
    P.forEach((p, k) => { const m = [0, 0, 0]; let t = 0; Q.forEach((q, j) => { const w = Math.exp(-((far(belt[k].p, cloth[j].p) / 2) ** 2)); t += w; for (let e = 0; e < 3; e++) m[e] += w * (q.q[e] - cloth[j].p[e]); }); if (t > 0.05) sum += far(p.q, m.map((v, e) => belt[k].p[e] + v / t)); });
    assert.ok(sum / P.length < 0.9, `poids ${W}, ${c.pose || 'en marche'} : ${(sum / P.length).toFixed(2)}`); } }
});
// Le bas perce-t-il le bord du haut ? Ses points devant le tissu du haut (vers sa peau, il y a le haut ; vers dehors, plus rien), là où ce
// tissu continue encore d'une unité et demie, plus bas et de chaque côté : tout au bord, arrondi, il rentre toujours dans le bas. De combien, point par point.
const ray = (o, d, T, far) => { let best = far; for (const [a, e, f] of T) { const h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2], s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (!(u >= 0 && u <= 1)) continue; const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < 0 || u + v > 1) continue; const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; if (t > 0 && t < best) best = t; } return best; };
const cloth = (C, pat) => { const g = C.geo, P = (i) => [0, 1, 2].map((k) => g.pos[i * 3 + k]), out = []; for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], [a, b, c] = t.map(P); if (t.every((k) => g.pat[k * 4 + 3] === PATS[pat])) out.push([a, b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k]), t]); } return out; }, near = (T, o, r) => T.filter(([a]) => Math.hypot(...a.map((v, k) => v - o[k])) < r); // (ses triangles)
const pierced = (C, pat) => {
  const g = C.geo, P = (i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], T = [], Q = new Set(); for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], [a, b, c] = t.map(P); if (t.every((k) => g.pat[k * 4 + 3] === PATS[pat])) t.forEach((k) => Q.add(k)); else if (/^(hips|spine|chest|thigh)/.test(boneOf(C, t[0])) && Math.min(a[1], b[1], c[1]) < 56) T.push([a, b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])]); }
  assert.ok(Q.size > 100, 'son motif : ' + pat); const out = []; for (const i of Q) { const o = P(i), d = [0, 1, 2].map((k) => g.nor[i * 3 + k]), e = d.map((v) => -v); if (o[1] < 28 || o[1] > 52 || (Math.abs(o[0]) < 10 && o[2] < 0)) continue; const N = T.filter(([a]) => Math.abs(a[1] - o[1]) < 9 && Math.hypot(a[0] - o[0], a[2] - o[2]) < 14), b = ray(o, e, N, 3); if (b > 0.05 && b < 3 && ray(o, d, N, 8) === 8 && [[0, -1.5, 0], [1.5 * d[2], 0, -1.5 * d[0]], [-1.5 * d[2], 0, 1.5 * d[0]]].every((m) => ray(o.map((v, k) => v + m[k]), e, N, 3.5) < 3.5)) out.push(b); } return out; // (autour de sa queue, le haut remonte)
};
test('un bas reste sous le haut, à tous les poids : ni une jambe large, ni une taille haute, ni des knickers bouffants ne percent son bord', () => {
  const NEW = { baggy: 'delave', parachute: 'parachute' }, ALL = { ...NEW, jean: 'jean', raye: 'craie', knickers: 'chevrons' }, bad = []; for (const [top, legs] of [['rouge', NEW], ['gilet', NEW], ['bowling', NEW], ['xxl', ALL], ['capuche', ALL]]) for (const [cut, pat] of Object.entries(legs)) for (const W of [0, 1.5, 3]) { const L = pierced(sew(['top:' + top, 'legs:' + cut], { W }), pat); if (L.length) bad.push(`${top} + ${cut}, poids ${W} : ${L.length} points, jusqu’à ${Math.max(...L).toFixed(1)}`); }
  assert.deepEqual(bad, []);
});
test('les boutons de la chemise de bowling restent posés dessus, avec un pantalon aussi : le tissu, plus épais en bas, ne les avale pas', () => {
  for (const legs of [[], ['legs:jean'], ['legs:parachute']]) for (const W of [0, 1.5, 3]) {
    const C = sew(['top:bowling', ...legs], { W }), g = C.geo, at = (i, G = g.pos) => [0, 1, 2].map((k) => G[i * 3 + k]), T = cloth(C, 'bowling'), wide = (L, k) => { const v = L.map((i) => at(i)[k]); return Math.max(...v) - Math.min(...v); };
    const L = pieces(C, tintedAt(C, itemOf('top:bowling').wear.topC2).filter((i) => { const [x, y, z] = at(i); return x < -4 && x > -14 && z > 8 && y > 38 && y < 64; })).filter((l) => wide(l, 0) < 3.4 && wide(l, 1) < 3.4 && wide(l, 1) > 1.4); assert.equal(L.length, 3, 'ses trois boutons');
    for (const l of L) { const face = l.filter((i) => { const [x, , z] = at(i), [a, , c] = at(i, g.nor); return a * x + c * z > 0.75 * Math.hypot(x, z); }), sunk = face.filter((i) => ray(at(i), at(i, g.nor), near(T, at(i), 9), 3) < 3).length; assert.ok(face.length > 20 && !sunk, `${legs[0] || 'sans pantalon'}, poids ${W} : un bouton, à y ${at(l[0])[1].toFixed(0)}, à moitié dans le tissu`); }
  }
});
test('la manche rayée du t-shirt XXL rentre dans le pli de son bras d’un trait net, à tous les poids : son bord ne flotte pas, en dents, sur le t-shirt', () => {
  for (const W of [0, 0.75, 1.5, 2.25, 3]) {
    const C = sew(['top:xxl'], { W }), g = C.geo, at = (i) => [0, 1, 2].map((k) => g.pos[i * 3 + k]), n = new Map(), T = cloth(C, 'grimace'); for (const [, , , t] of cloth(C, 'bandes')) for (let j = 0; j < 3; j++) { const k = [t[j], t[(j + 1) % 3]].sort((a, b) => a - b).join('-'); n.set(k, (n.get(k) || 0) + 1); }
    const edge = new Set([...n].filter(([, v]) => v === 1).flatMap(([k]) => k.split('-').map(Number))), L = [...edge].filter((i) => { const [x, y, z] = at(i); return (Math.abs(x) - 14.5) * 24 + (79 - y) * 26.6 + 2.1 * z < 29.5 * 35.9; }); assert.ok(L.length > 40, 'son bord, hors du poignet');
    const up = L.filter((i) => { const d = ray(at(i), [0, 1, 2].map((k) => -g.nor[i * 3 + k]), near(T, at(i), 9), 3); return d > 0.12 && d < 3; }); assert.equal(up.length, 0, `poids ${W} : ${up.length} points du bord au-dessus du t-shirt`);
  }
});
test('sous un haut, le pantalon parachute n’a plus la taille haute : il monte comme un jean (plus haut, il dépasserait d’un gilet), et son cordon sort de sa ceinture, pas du débardeur', () => {
  const tall = (L) => Math.max(...L.map((q) => q.p[1])); for (const W of [0, 1.5, 3]) for (const top of ['gilet', 'bowling']) { const C = sew(['top:' + top, 'legs:parachute'], { W }), L = points(C, 'parachute'), y = tall(L), jean = tall(points(sew(['top:' + top, 'legs:jean'], { W }), 'jean')); assert.ok(y < jean + 0.3, `${top}, poids ${W} : jusqu’à ${y.toFixed(1)}, le jean ${jean.toFixed(1)}`);
    if (top === 'bowling') { const g = C.geo, eyelets = tintedAt(C, STEEL).filter((i) => g.pos[i * 3 + 1] > 30); assert.ok(eyelets.length > 20); for (const i of eyelets) { const d = Math.min(...L.map((q) => Math.hypot(...q.p.map((v, k) => v - g.pos[i * 3 + k])))); assert.ok(d < 1.9, `poids ${W} : un œillet à ${d.toFixed(1)} de la toile`); } } }
});
test('sur un chat très rond, le t-shirt XXL se pose sur le bras : il ne fait pas de poche autour de la patte', () => {
  for (const W of [1.5, 3]) { const C = sew(['top:xxl'], { W }), S = C.body.pos, L = points(C, 'grimace').filter(({ p }) => Math.abs(p[0]) > 33 && p[1] > 44 && p[1] < 57); assert.ok(L.length > 20); for (const { p } of L) { let d = 99; for (let i = 0; i < S.length; i += 3) d = Math.min(d, Math.hypot(S[i] - p[0], S[i + 1] - p[1], S[i + 2] - p[2])); assert.ok(d < 2.4, `poids ${W} : ${d.toFixed(1)} au-dessus de la peau (${p.map((v) => v.toFixed(0))})`); } }
});
test('le t-shirt XXL est ample et long ; dessous, des manches rayées jusqu’aux poignets', () => {
  for (const W of [0, 3]) { const old = points(sew(['top:tshirt'], { W }), 'coton'), C = sew(['top:xxl'], { W }), big = points(C, 'grimace'), low = (L) => Math.min(...L.map((q) => q.p[1])), arm = points(C, 'bandes').filter((q) => /^(arm|fore|hand)/.test(q.bone)); assert.ok(low(big) < low(old) - 3, `poids ${W} : ${low(big).toFixed(1)} contre ${low(old).toFixed(1)}`); if (!W) { const w = (L) => { const l = L.filter((q) => q.p[1] > 40 && q.p[1] < 48); return Math.max(...l.map((q) => q.p[2])); }; assert.ok(w(big) > w(old) + 1.5, 'il ne colle pas au ventre'); } assert.ok(arm.length > 200 && Math.max(...arm.map((q) => Math.abs(q.p[0]))) > 34, 'les manches longues'); }
});
test('les chaussures de skate : une grosse semelle, une languette qui monte, des lacets de couleur', () => {
  const C = sew(['feet:skate']), L = points(C, 'skate'), g = C.geo; assert.ok(L.length > 300); assert.ok(Math.max(...L.map((q) => q.p[2])) > 19.4 && Math.max(...L.map((q) => Math.abs(q.p[0]))) > 25.4, 'plus grosse que sa patte'); let y = 0, laces = 0; for (let i = 0; i < g.pos.length / 3; i++) { y = Math.max(y, g.pos[i * 3 + 1]); if (g.col[i * 4 + 1] > 200 && g.col[i * 4 + 2] < 120) laces++; } assert.ok(y > 18 && y < 26, 'la languette : ' + y.toFixed(1)); assert.ok(laces > 100, 'des lacets vifs');
  // sous le jean baggy, le nœud reste devant l'ourlet
  const J = sew(['legs:baggy', 'feet:skate']), G = J.geo, P = Array.from({ length: G.pos.length / 3 }, (_, i) => [G.pos[i * 3], G.pos[i * 3 + 1], G.pos[i * 3 + 2]]), bow = P.filter((_, i) => G.col[i * 4 + 1] > 200 && G.col[i * 4 + 2] < 120), v = seen(bow, P, tris(J, P, (i) => G.pat[i * 4 + 3] === PATS.delave), 1).length / bow.length; assert.ok(v > 0.9, `on n’en voit que ${(v * 100).toFixed(0)} %`);
});
