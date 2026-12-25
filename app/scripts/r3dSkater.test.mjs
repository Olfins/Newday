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
test('il tombe jusqu’au sol derrière, et se pose devant sur la chaussure sans la cacher', () => {
  for (const feet of [[], ['feet:skate'], ['feet:baskets'], ['feet:bottes']]) { const C = sew(['legs:baggy', ...feet]), L = points(C, 'delave'), back = Math.min(...L.filter((q) => q.p[2] < -6).map((q) => q.p[1])), front = Math.min(...L.filter((q) => q.p[2] > 11).map((q) => q.p[1])); assert.ok(back > 0 && back < 4, feet + ' derrière : ' + back.toFixed(1)); assert.ok(front > 9 && front < 16, feet + ' devant : ' + front.toFixed(1)); assert.ok(Math.max(...L.filter((q) => q.p[1] < 16).map((q) => q.p[2])) < 16.5, 'le bout de la chaussure dépasse'); }
});
// Où est un point du tissu, une fois le chat en mouvement, dans le repère de son bassin.
const posed = (A, C, L) => { const M = A.rig.skin, g = C.geo, H = M.slice(A.rig.id.hips * 12, A.rig.id.hips * 12 + 12), s2 = H[0] ** 2 + H[4] ** 2 + H[8] ** 2; return L.map(({ i, p, bone }) => { const q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = g.skW[i * 4 + k] / 255, b = g.skI[i * 4 + k] * 12; if (w) for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * p[0] + M[b + r * 4 + 1] * p[1] + M[b + r * 4 + 2] * p[2] + M[b + r * 4 + 3]); } const d = q.map((v, r) => v - H[r * 4 + 3]); return { bone, q: [0, 1, 2].map((k) => (H[k] * d[0] + H[4 + k] * d[1] + H[8 + k] * d[2]) / s2) }; }); };
// De combien une jambe entre dans l'autre : à la même hauteur et à la même profondeur, le tissu de gauche passe-t-il à droite de celui de droite ?
const crossed = (Q) => { const cell = new Map(); for (const { bone, q } of Q) { const side = /L$/.test(bone) ? 0 : /R$/.test(bone) ? 1 : 2; if (side > 1) continue; const k = Math.round(q[1] / 3) + ',' + Math.round(q[2] / 3), c = cell.get(k) || [-99, 99]; if (side) c[1] = Math.min(c[1], q[0]); else c[0] = Math.max(c[0], q[0]); cell.set(k, c); } let most = 0; for (const [l, r] of cell.values()) if (l > -99 && r < 99) most = Math.max(most, l - r); return most; };
test('les deux jambes ne se traversent jamais : debout, en marche, assis, à sa table', () => {
  for (const [W, st] of [[0, 3], [3, 3], [0, 0], [3, 0], [3, 6]]) {
    const C = sew(['legs:baggy', 'feet:skate'], { W, st }), L = points(C, 'delave').filter((q) => /^(thigh|shin|foot)/.test(q.bone));
    assert.ok(L.length > 400); for (const q of L) if (q.p[1] < 28) assert.ok(/L$/.test(q.bone) ? q.p[0] < -0.2 : q.p[0] > 0.2, `poids ${W}, étape ${st} : un pli passe de l’autre côté (${q.p.map((v) => v.toFixed(1))})`);
    for (const [name, c, t0, t1] of [['debout', {}, 20, 40], ['en marche', { moving: true }, 20, 80], ['assis', { pose: 'sit' }, 90, 100], ['à sa table', { pose: 'sit', work: 'ecrire' }, 90, 100]]) { let seed = 7; const A = createActor(LOOK, { rand: () => (seed = (seed * 16807) % 2147483647) / 2147483647, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let f = 0; f < t1; f++) { A.update(1 / 30, { ...AT, ...c }, {}); if (f < t0 || f % 5) continue; const v = crossed(posed(A, C, L)); assert.ok(v < 0.5, `${name}, poids ${W}, étape ${st} : une jambe entre de ${v.toFixed(1)} dans l’autre`); } }
  }
});
// Tout son habit, en place, dans la pose où l'actrice l'a mis (null : ce qui se balance).
const placed = (A, C) => { const M = A.rig.skin, g = C.geo; return Array.from({ length: g.pos.length / 3 }, (_, i) => { const q = [0, 0, 0]; let t = 0; for (let k = 0; k < 4; k++) { const w = g.skW[i * 4 + k] / 255, b = g.skI[i * 4 + k] * 12; if (w) { t += w; for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * g.pos[i * 3] + M[b + r * 4 + 1] * g.pos[i * 3 + 1] + M[b + r * 4 + 2] * g.pos[i * 3 + 2] + M[b + r * 4 + 3]); } } return t < 0.9 ? null : q; }); };
// Ceux de ces points (Q) qu'on voit, de devant (s : 1) ou de dos (s : -1) : aucun triangle du tissu (T : les rangs de ses points, dans P) ne passe devant eux.
const seen = (Q, P, T, s) => {
  const cell = new Map(), at = (v) => Math.floor(v / 4); for (const t of T) { const v = t.map((i) => P[i]), X = v.map((p) => at(p[0])), Y = v.map((p) => at(p[1])); for (let x = Math.min(...X); x <= Math.max(...X); x++) for (let y = Math.min(...Y); y <= Math.max(...Y); y++) { const k = x + ',' + y; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(v); } }
  return Q.filter((q) => !(cell.get(at(q[0]) + ',' + at(q[1])) || []).some(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-6) return false; const u = ((q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])) / d, v = ((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])) / d; return u >= 0 && v >= 0 && u + v <= 1 && s * (a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v - q[2]) > 0.3; }));
};
const tris = (C, P, keep) => { const I = C.geo.idx, out = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.every((k) => P[k] && keep(k))) out.push(t); } return out; }, boneOf = (C, i) => C.names[C.geo.skI[i * 4]];
// Couché en boule, sa patte arrière du dessous est sous lui. Quelle part de son pantalon et de sa chaussure ressort dans son dos ?
const LYING = { ...AT, pose: 'sleep' }, back = (ids, W, st) => {
  const C = sew(ids, { W, st }), A = createActor(LOOK, { rand: () => 0.4, grow: growOf(st) }); A.dress({ ...C, weight: W }); for (let i = 0; i < 70; i++) A.update(1 / 30, LYING, { still: true });
  const P = placed(A, C), L = P.filter((q, i) => q && /^(shin|foot)L/.test(boneOf(C, i))); return seen(L.filter((q) => q[1] > 1.5 && q[2] < -4), P, tris(C, P, (i) => !/^(shin|foot|tail)/.test(boneOf(C, i))), -1).length / L.length;
};
test('couché, ni son genou ni sa chaussure ne ressortent dans son dos, avec tous les pantalons', () => {
  for (const ids of [['top:xxl', 'legs:baggy', 'feet:skate'], ['top:tshirt', 'legs:jean', 'feet:baskets'], ['top:chemise', 'legs:jean', 'feet:bottes']]) for (const [W, st] of [[0, 3], [3, 3], [0, 5], [3, 5], [0, 6], [2, 6], [3, 6], [1.5, 1]]) { const v = back(ids, W, st); assert.ok(v < 0.001, `${ids.join(' ')}, poids ${W}, étape ${st} : ${(v * 100).toFixed(1)} % ressort`); }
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
