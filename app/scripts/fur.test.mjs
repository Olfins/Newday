// Le poil long et les vêtements : un habit tombe toujours comme sur un chat à poil court, et le corps qu'on voit encore en prend
// la forme. Son visage et sa queue gardent leurs mèches, et tout le poil revient dès qu'il se déshabille.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_LOOK, lookOf } from '../src/cat/catalog.js';
import { catLayers, catSvg } from '../src/cat/draw.js';
import { catById, itemOf, WEAR_PARTS } from '../src/cat/home.js';
import { bonesOf, buildCat } from '../src/cat/r3d/catBody.js';
import { forgeCat } from '../src/cat/r3d/forge.js';
import { SIT } from '../src/cat/r3d/poses.js';
import { createRig } from '../src/cat/r3d/rig.js';
import { field } from '../src/cat/r3d/sdf.js';
import { floorOf, PANELS } from '../src/cat/r3d/skirt.js';
import { bareOf, clothes, outfit } from '../src/cat/r3d/wear.js';

const HAIRS = ['milong', 'long'], lookIn = (hair, tail = 'touffue', more = {}) => lookOf({ ...BASE_LOOK, hair, tail, ...more }), wearOf = (...ids) => Object.assign({}, ...ids.map((id) => itemOf(id).wear));
const bodies = new Map(), bodyOf = (look, W, bare, h) => { const k = JSON.stringify([look, W, bare, h]); if (!bodies.has(k)) bodies.set(k, buildCat(look, { weight: W, h, bare })); return bodies.get(k); };
const worn = (look, W, wear, h = 3.2) => { const o = outfit(wear), body = bodyOf(look, W, bareOf(o), h); return { body, ...clothes(body, look, o, W) }; };

// ---------- L'écart entre deux formes ----------
// Du point dessiné de l'une à la surface de l'autre, dans les deux sens. keep(g, i) : les points qui comptent.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.sqrt(dot(a, a));
const toEdge = (p, a, b) => { const d = sub(b, a), q = sub(p, a), t = Math.max(0, Math.min(1, dot(q, d) / (dot(d, d) || 1))); return len([q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t]); };
const toFace = (p, a, b, c) => { const n = cross(sub(b, a), sub(c, a)), l = len(n), over = l > 1e-9 && [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(sub(v, u), sub(p, u)), n) >= 0); return over ? Math.abs(dot(sub(p, a), n)) / l : Math.min(toEdge(p, a, b), toEdge(p, b, c), toEdge(p, c, a)); };
const CELL = 4, cell = (x, y, z) => ((x + 90) * 200 + y + 90) * 200 + z + 90, P = (g, i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], name = (p) => p.map((v) => Math.round(v * 1000)).join();
function shelf(g) { // ses triangles, rangés par petits cubes ; et ses points, par leur place
  const T = [], box = new Map(), seen = new Set(); for (let t = 0; t < g.idx.length; t += 3) {
    const f = [P(g, g.idx[t]), P(g, g.idx[t + 1]), P(g, g.idx[t + 2])], lo = [0, 1, 2].map((k) => Math.floor(Math.min(f[0][k], f[1][k], f[2][k]) / CELL)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(f[0][k], f[1][k], f[2][k]) / CELL)); for (const p of f) seen.add(name(p));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = cell(x, y, z); if (!box.has(k)) box.set(k, []); box.get(k).push(T.length); } T.push(f);
  }
  return { T, box, seen };
}
function gap(a, b, keep) {
  let worst = 0, at = ''; for (const [g, h] of [[a, b], [b, a]]) {
    const S = shelf(h); for (const i of new Set(g.idx)) {
      if (!keep(g, i)) continue; const p = P(g, i); if (S.seen.has(name(p))) continue; const c = p.map((v) => Math.floor(v / CELL)); let d = 99;
      for (let r = 0; r < 6 && d > (r - 1) * CELL; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === r) for (const t of S.box.get(cell(c[0] + x, c[1] + y, c[2] + z)) || []) d = Math.min(d, toFace(p, ...S.T[t]));
      if (d > worst) { worst = d; at = p.map(Math.round).join(', '); }
    }
  }
  return { worst, at };
}
// Sous le cou : ce qui ne tient ni à sa tête ni à ses oreilles (un chapeau, une capuche ont leur propre règle).
const BONES = bonesOf(lookOf(BASE_LOOK)).map((b) => b[0]), UP = new Set(['head', 'earL', 'earR', 'x2'].map((n) => BONES.indexOf(n))), low = (g, i) => { for (let j = 0; j < 4; j++) if (g.skW[i * 4 + j] && UP.has(g.skI[i * 4 + j])) return false; return true; };
// Le chat mesure 165, le tissu le plus fin 1,35 d'épaisseur : à 0,02, c'est la même forme, à l'arrondi des calculs près.
const TOL = 0.02;
const alike = (what, a, b) => { const { worst, at } = gap(a.geo, b.geo, low); assert.ok(worst <= TOL, `${what} : ${worst.toFixed(2)} d'écart en (${at})`); assert.deepEqual(a.skirt, b.skirt, what + ' : la jupe'); };

for (const W of [0, 3]) for (const [part, title] of [['top', 'haut'], ['legs', 'bas'], ['feet', 'paire de chaussures'], ['suit', 'costume']]) test(`poids ${W} : chaque ${title} tombe pareil sur poil court, mi-long et long`, () => {
  const all = Object.entries(catById(part).items).filter(([, it]) => it.wear); assert.ok(all.length > 9); for (const [id, it] of all) { const short = worn(lookIn('court'), W, it.wear); for (const hair of HAIRS) alike(`${part}:${id}, ${hair}`, worn(lookIn(hair), W, it.wear), short); }
});
const OUTFITS = [['top:rouge', 'legs:jean', 'feet:baskets', 'neck:rouge'], ['legs:jean', 'feet:bottes'], ['legs:short', 'neck:bandana', 'hat:casquette'], ['top:chemise', 'legs:plissee', 'feet:babies', 'neck:perles'], ['top:gilet', 'legs:knickers', 'feet:brogues', 'bag:sacoche'], ['top:bal', 'feet:escarpins', 'neck:riviere'], ['top:veste', 'legs:plissee', 'hat:bonnet'], ['legs:plissee', 'feet:bottines']];
for (const W of [0, 3]) test(`poids ${W} : les tenues mélangées aussi, à la finesse de la pièce`, () => { for (const ids of OUTFITS) { const short = worn(lookIn('court'), W, wearOf(...ids), 2); for (const hair of HAIRS) alike(`${ids.join(' + ')}, ${hair}`, worn(lookIn(hair), W, wearOf(...ids), 2), short); } });
test('sa queue reste touffue, mais fine à sa naissance : elle ne soulève ni le pantalon ni la jupe', () => {
  for (const tail of ['longue', 'courte']) for (const W of [0, 3]) for (const ids of [['legs:jean'], ['legs:plissee'], ['top:rouge'], ['top:costume', 'legs:pantalon']]) for (const hair of HAIRS) alike(`${ids.join(' + ')}, queue ${tail}, poids ${W}, ${hair}`, worn(lookIn(hair, tail), W, wearOf(...ids)), worn(lookIn('court', tail), W, wearOf(...ids)));
  for (const hair of HAIRS) { const L = lookIn(hair, 'longue'), far = (bare) => buildCat(L, { bare }).shapes.filter((s) => s.g === 'tail' && s.a[2] < -44), nude = far({}); assert.ok(nude.filter((s) => s.lock).length >= 6); assert.deepEqual(far(bareOf(outfit(wearOf('legs:jean')))), nude, hair + ' : le reste de sa queue'); }
  const root = (g, i) => g.reg[i * 4] + g.reg[i * 4 + 1] + g.reg[i * 4 + 2] + g.reg[i * 4 + 3] < 50 && g.pos[i * 3 + 2] > -21; // (là où elle sort du tissu)
  for (const tail of ['longue', 'courte']) for (const W of [0, 3]) for (const hair of HAIRS) { const { worst } = gap(worn(lookIn(hair, tail), W, wearOf('legs:jean')).body, worn(lookIn('court', tail), W, wearOf('legs:jean')).body, root); assert.ok(worst <= TOL, `queue ${tail}, poids ${W}, ${hair} : ${worst.toFixed(2)} de trop à sa naissance`); }
});
test('assis, sa jupe se pose sur sa queue : au poil long, plus grosse, elle la soulève davantage', () => {
  // la hauteur de l'ourlet, panneau par panneau
  const hem = (look) => { const C = worn(look, 0, wearOf('legs:plissee')), k = C.skirt, rig = createRig(look), S = rig.skin; rig.mount(C.mount, C, k); rig.solve(SIT, { minY: 0, skirt: floorOf('sit', {}) }); return k.ring.map((p, i) => { const q = (i * 2 * Math.PI) / PANELS, w = Math.sin(k.flare) * k.len, b = rig.bones.findIndex((x) => x[0] === 'k' + i) * 12 + 4; return S[b] * (p[0] + Math.sin(q) * w) + S[b + 1] * (p[1] - Math.cos(k.flare) * k.len) + S[b + 2] * (p[2] + Math.cos(q) * w) + S[b + 3]; }); };
  const short = hem(lookIn('court', 'longue')); let was = 0; for (const hair of HAIRS) { const up = hem(lookIn(hair, 'longue')).map((y, i) => y - short[i]), top = Math.max(...up); assert.ok(top > was + 0.4 && Math.min(...up) > -0.05, `${hair} : ${up.map((v) => v.toFixed(1))}`); was = top; }
});

// ---------- Ce qu'on voit encore de lui ----------
test('habillé, la peau qui se voit encore a la forme du poil court', () => {
  const skin = (g, i) => g.reg[i * 4 + 2] + g.reg[i * 4 + 3] > 200 && g.pos[i * 3 + 1] < 70; // (plus haut, ses joues tombent sur ses épaules)
  for (const W of [0, 3]) for (const id of ['legs:jean', 'feet:baskets', 'top:tshirt', 'top:bal']) for (const hair of HAIRS) { const { worst, at } = gap(worn(lookIn(hair), W, wearOf(id), 2).body, worn(lookIn('court'), W, wearOf(id), 2).body, skin); assert.ok(worst <= TOL, `${id}, ${hair}, poids ${W} : ${worst.toFixed(2)} en (${at})`); }
});
const tufts = (body) => body.shapes.filter((s) => s.lock && s.g === 'head'), reach = (s) => len(sub(s.b, s.a));
test('son visage garde toutes ses mèches ; devant un col, elles tombent par-dessus, sans rester prises dedans', () => {
  for (const hair of HAIRS) for (const W of [0, 3]) {
    const L = lookIn(hair), nude = tufts(bodyOf(L, W, {}, 3.2)); assert.equal(nude.length, 25);
    for (const id of ['legs:jean', 'feet:baskets']) assert.deepEqual(tufts(worn(L, W, wearOf(id)).body), nude, id + ' : rien au cou, rien ne bouge');
    for (const ids of [['top:rouge'], ['top:chemise', 'neck:noeud'], ['top:tshirt', 'legs:jean'], ['legs:jean', 'neck:rouge']]) {
      const { body } = worn(L, W, wearOf(...ids)), locks = tufts(body), bald = (g) => field(body.shapes.filter((s) => !s.lock && !s.cut && g.test(s.g))), own = bald(/^(torso|arm)/), head = bald(/^head/); assert.equal(locks.length, 25);
      locks.forEach((s, i) => { // de sa racine à sa pointe, la place d'un tissu entre elle et le corps ; et elle tient toujours à sa tête
        const free = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => own(...s.a.map((v, j) => v + (s.b[j] - v) * t)) - s.ra - (s.rb - s.ra) * t)), n = nude[i];
        assert.ok(free >= 4, `${hair}, poids ${W}, ${ids} : une mèche à ${free.toFixed(1)} du corps, le tissu la coupe`); assert.ok(head(...s.a) < 0, `une racine sortie de sa tête : ${head(...s.a).toFixed(1)}`); assert.ok(reach(s) < reach(n) * 1.3, 'une mèche étirée');
        if (own(...n.b) >= 8 && own(...n.a) >= 13) assert.deepEqual(s, n);
      });
    }
  }
});

// ---------- Déshabillé ----------
// L'empreinte d'une forme : ses points, ses triangles, et deux sommes où chaque nombre a son propre poids (un seul point déplacé se voit).
const print = (g) => { let s = 1, a = 0, b = 0; const r = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5; for (const v of g.pos) a += v * r(); for (const v of g.skW) b += v * r(); return [g.pos.length / 3, g.idx.length / 3, a, b]; };
// Relevées sur la version 96e0f21, avant que les vêtements ne couchent son poil : [allure, poids, joues du boss, ce qu'il porte] → le corps, puis l'habit.
const BEFORE = [
  [{ hair: 'long' }, 0, 0, [], [15984, 31976, -492.729, -5414.7]],
  [{ hair: 'long' }, 3, 3.2, [], [18202, 36404, -2971.348, 15315.4]],
  [{ hair: 'milong' }, 0, 0, [], [14922, 29844, 3615.071, 19568.6]],
  [{ hair: 'milong', tail: 'touffue', ears: 'lynx' }, 1.5, 0, [], [16550, 33100, -1700.323, 14205.9]],
  [{ hair: 'long', tail: 'courte', ears: 'pliees' }, 0, 0, [], [13932, 27868, 435.627, -1739.7]],
  [{ hair: 'long', tail: 'touffue', ears: 'rondes' }, 3, 0, [], [17663, 35324, -4445.486, 1473.4]],
  [{ hair: 'long' }, 0, 0, ['hat:bonnet'], [14008, 28020, -1374.034, 1019.7], [761, 1328, -37.818, -1345.2]],
  [{ hair: 'long' }, 0, 0, ['hat:casquette', 'glasses:noires'], [15984, 31976, -492.729, -5414.7], [1620, 3072, -706.349, 792]],
  [{ hair: 'long' }, 1.5, 0, ['neck:rouge'], [16893, 33796, 396.561, -1043.6], [1260, 2428, -385.105, 2275]],
  [{ hair: 'milong' }, 0, 0, ['neck:bandana', 'bag:sacoche'], [14930, 29860, 2790.125, 14815.1], [2286, 4524, 336.697, 1451]],
  [{ hair: 'long' }, 0, 0, ['bag:dos'], [15984, 31976, -492.729, -5414.7], [2690, 5348, -556.079, -3178]],
  [{ hair: 'long' }, 3, 0, ['neck:perles', 'hat:capeline', 'bag:mallette'], [18209, 36424, -2987.836, -1194.9], [11507, 22096, 963.784, -5311.5]],
];
const same = (got, was, what) => { assert.deepEqual(got.slice(0, 2), was.slice(0, 2), what + ' : points et triangles'); assert.ok(Math.abs(got[2] - was[2]) < 0.05, `${what} : ${got[2]} au lieu de ${was[2]}`); assert.ok(Math.abs(got[3] - was[3]) < 5, `${what} : ${got[3]} au lieu de ${was[3]}`); };
test('sans vêtement sur le corps (nu, ou un chapeau, des lunettes, une écharpe, un sac), le chat à poil long n’a pas changé du tout', () => {
  assert.ok(BEFORE.length > 9); for (const [look, W, jaw, ids, body, habit] of BEFORE) { const L = lookOf({ ...BASE_LOOK, ...look }), o = ids.length ? outfit(wearOf(...ids)) : null, B = buildCat(L, { weight: W, jaw, bare: o ? bareOf(o) : {} }), what = JSON.stringify([look, W, jaw, ids]); same(print(B), body, what); if (o) same(print(clothes(B, L, o, W).geo), habit, what + ' (l’habit)'); }
});
test('tout son poil revient quand il se déshabille, et son allure n’est jamais modifiée', () => {
  const look = Object.freeze(lookIn('long')), fine = { h: 3.2, g: 3 }, shot = (wear) => { const F = forgeCat(look, 0, wear, fine); return [[...F.skin.pos], F.skin.idx.length]; }, nude = shot({}), dressed = shot(wearOf('top:rouge', 'legs:jean')); assert.notEqual(dressed[0].length, nude[0].length); assert.deepEqual(shot({}), nude); assert.deepEqual(shot(null), nude); assert.equal(look.hair, 'long');
});

// ---------- Le chat à plat ----------
const POSES = [{ pose: 'front' }, { pose: 'sit' }, { pose: 'walk', step: 0.3 }, { pose: 'front', wave: true }, { pose: 'front', cup: true }], plain = (s) => s.replace(/nd\d+/g, 'id');
const layer = (hair, state, id) => { const L = catLayers(lookIn(hair), state).find((l) => l.id === id); return plain(L.back + L.front); };
test('le chat à plat suit la même règle : habillé, son corps est celui du poil court ; sa tête et sa queue gardent leurs mèches', () => {
  for (const ids of [['top:rouge'], ['legs:jean'], ['feet:baskets'], ['suit:grenouille'], ['top:pois', 'feet:babies'], ['legs:plissee']]) for (const st of POSES) for (const care of [1, 0.3]) for (const hair of HAIRS) {
    const at = { ...st, care, weight: 1, wear: wearOf(...ids) }, what = JSON.stringify([ids, st, care, hair]); for (const id of ['body', 'far', 'arm']) if (catLayers(BASE_LOOK, at).some((l) => l.id === id)) assert.equal(layer(hair, at, id), layer('court', at, id), what + ' : ' + id);
    assert.notEqual(layer(hair, at, 'head'), layer('court', at, 'head'), what + ' : ses joues'); if (!at.wear.suit) assert.equal(layer(hair, at, 'tail'), layer(hair, { ...at, wear: {} }, 'tail'), what + ' : sa queue');
  }
  const lying = (hair, ...ids) => catSvg(lookIn(hair), { pose: 'sleep', wear: wearOf(...ids) }).match(/<path d="([^"]+)/)[1]; for (const hair of HAIRS) { for (const id of ['top:rouge', 'legs:jean', 'feet:baskets']) assert.equal(lying(hair, id), lying('court', id), id + ' : couché'); assert.notEqual(lying(hair), lying('court')); } // (couché : le contour de son corps vient en premier)
});
// Un petit résumé d'un dessin.
const mark = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
const FLAT = [
  [{ hair: 'long' }, { pose: 'front' }, [], 4243790053],
  [{ hair: 'long' }, { pose: 'sit', weight: 2 }, [], 114500479],
  [{ hair: 'long' }, { pose: 'walk', step: 0.3 }, [], 2532883361],
  [{ hair: 'long' }, { pose: 'sleep' }, [], 2503645172],
  [{ hair: 'long', tail: 'touffue' }, { pose: 'front', care: 0.3 }, [], 3725725916],
  [{ hair: 'milong' }, { pose: 'front', weight: 3 }, [], 1316332624],
  [{ hair: 'milong', pattern: 'siamois' }, { pose: 'sit' }, [], 812074875],
  [{ hair: 'milong' }, { pose: 'walk', step: 0.7, care: 0.3 }, [], 1346726545],
  [{ hair: 'long' }, { pose: 'front' }, ['hat:bonnet', 'neck:rouge'], 3834864777],
  [{ hair: 'long' }, { pose: 'sit' }, ['glasses:noires', 'bag:dos'], 1968727109],
  [{ hair: 'milong' }, { pose: 'sleep' }, ['neck:bandana'], 3783311318],
  [{ hair: 'long' }, { pose: 'front', stage: 6 }, [], 1311246857],
];
test('à plat aussi, sans vêtement sur le corps, le poil long n’a pas changé', () => { assert.ok(FLAT.length > 9); for (const [look, state, ids, was] of FLAT) assert.equal(mark(plain(catSvg(lookOf({ ...BASE_LOOK, ...look }), { ...state, wear: wearOf(...ids) }))), was, JSON.stringify([look, state, ids])); });
