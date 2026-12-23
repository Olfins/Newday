// La vue de la fenêtre en profondeur : des images à plat, l'une derrière l'autre (src/cat/depth.js, views.js, plans.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAR, CLOSE, CROSS, DEEP, FAR, HOME, padOf, REACH, sashOf, slide, SWAY, swayOf, UNIT, viewOf } from '../src/cat/depth.js';
import { WIN, winRect } from '../src/cat/free.js';
import { AISLES } from '../src/cat/home.js';
import { PLANS } from '../src/cat/plans.js';
import { pr } from '../src/cat/view.js';
import { lightsOf, painted, planesOf, VH, viewSvg, VW } from '../src/cat/views.js';

const LANDS = Object.keys(AISLES[0].cats.find((c) => c.id === 'land').items);
// toutes les places permises de la fenêtre (free.js) : les coins, les bords, le milieu
const SPOTS = [-3.6, -1.8, 0, 1.8, 3.6].flatMap((u) => [1.3, 2.1, 2.75, 2.95].map((v) => ({ u, v })));
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);

test('à sa place habituelle, la vue est exactement la peinture', () => {
  for (const f of [FAR, 0.1, CLOSE]) assert.deepEqual(slide(f, HOME).map((x) => x + 0), [0, 0]);
});

test('la fenêtre glisse à droite : le lointain reste en arrière, le premier plan la suit', () => {
  const w = { u: 1, v: HOME.v }, [sky] = slide(FAR, w), [mid] = slide(0.08, w), [front] = slide(CLOSE, w);
  assert.ok(sky < mid && mid < front && front < 0, [sky, mid, front].join()); near(sky / mid, 2);
  assert.ok(slide(FAR, { u: 0, v: 1.5 })[1] < 0, 'plus basse, elle montre le ciel moins haut'); near(slide(FAR, { u: -1, v: HOME.v })[0], -sky);
});

test('l’œil qui se penche fait la même chose, sans jamais aller trop loin', () => {
  near(slide(FAR, HOME, [0.5, 0])[0], slide(FAR, { u: 0.5, v: HOME.v })[0]);
  for (const w of SPOTS) for (const l of [[-9, -9], [9, 9], [0, 0]]) { const [x, y] = slide(1, w, l); assert.ok(Math.abs(x) <= REACH.x + 1e-9 && y >= -REACH.up - 1e-9 && y <= REACH.down + 1e-9); for (const f of [FAR, 0.07, CLOSE]) assert.ok(Math.abs(slide(f, w, l)[0]) <= padOf(f) + 1e-9 && padOf(f) < 20, 'un oiseau attend plus loin que ça'); }
});

test('la fenêtre est plus grande, mais elle prend la même place sur le mur : aucun cadre accroché ne bouge', () => {
  const r = winRect({ u: 1, v: 2 }); [-1.8, 3.8, 1.5, 8.15].forEach((x, i) => near(r[i], x)); // (les mesures d'avant, écrites en dur)
  assert.ok(WIN.w / 2 + WIN.out < 2.8 && WIN.h + WIN.rod < 6.15 && WIN.rod > 0.3 && WIN.out > 0.8, 'la tringle et les rideaux y tiennent');
  const s = sashOf(HOME); assert.ok(s.w >= 67 && s.h >= 105, 'on voit au moins autant du paysage que sans l’épaisseur du mur : ' + s.w + ' × ' + s.h);
  const [pw, ph] = WIN.pane; assert.ok(pw <= WIN.w - 2 * BAR && ph <= WIN.h - 2 * BAR && pw * ph > 0.85 * (WIN.w - 2 * BAR) * (WIN.h - 2 * BAR), 'le jour entre par le carreau');
});

test('le châssis est au fond du mur, et la vue en remplit l’ouverture partout', () => {
  assert.ok(DEEP > 0.4 && BAR > 0.05); assert.ok(CROSS > 0.36 && CROSS < 0.4, 'la traverse, sous le tiers du haut : ' + CROSS);
  for (const w of SPOTS) {
    const s = sashOf(w), g = viewOf(w), [x0, y0] = pr(w.u - WIN.w / 2, w.v + WIN.h, 8), [x1, y1] = pr(w.u + WIN.w / 2, w.v, 8);
    // l'embrasure se voit : de chaque côté au milieu du mur ; sur un côté, elle s'ouvre d'un bord et cache un rien du carreau de l'autre
    const l = s.x - x0, r = x1 - s.x - s.w; assert.ok(l > -1.5 && r > -1.5 && s.y - y0 > 1 && y1 - s.y - s.h > 3, JSON.stringify([w, l, r])); if (!w.u) assert.ok(l > 3 && Math.abs(l - r) < 1e-6); if (w.u > 3) assert.ok(r > 8 && l < 1);
    assert.ok(g.x < s.x && g.y < s.y && g.x + g.w > s.x + s.w && g.y + g.h > s.y + s.h, 'la vue dépasse derrière les montants');
    near(g.w, VW * UNIT); near(g.h, VH * UNIT); assert.ok(g.w - s.w < 5 && g.h - s.h < 5, 'mais guère : on voit presque toute la peinture');
  }
});

test('chaque paysage a ses plans, du ciel au premier plan', () => {
  assert.ok(LANDS.length >= 10);
  for (const id of LANDS) {
    const P = planesOf(id); assert.ok(P.length >= 4 && P.length <= 6, id + ' ' + P.length); assert.equal(P[0].far, FAR, id); assert.ok(P.at(-1).far <= 0.02, id);
    P.forEach((p, i) => { if (i) assert.ok(p.far < P[i - 1].far, id + ' ' + i); assert.equal(p.box.length, 4); assert.ok(p.box[2] > 5 && p.box[3] > 5); });
    for (const ph of ['day', 'dusk', 'night']) for (const [i, p] of P.entries()) { const s = p.svg(ph); assert.ok(s.startsWith('<svg') && s.length > 150 && !/NaN|undefined/.test(s), [id, ph, i].join()); }
    const life = ['far', 'mid', 'near'].map((k) => P.findIndex((p) => p.life && p.life.includes(k))); assert.ok(life.every((i) => i >= 0) && life[0] <= life[1] && life[1] < life[2], id + ' : ce qui bouge a sa distance ' + life);
  }
});

test('au repos, la vue balance en deux blocs au plus, et ça ne se voit pas : moins d’un demi-pixel d’écart sur un téléphone', () => {
  for (const id of LANDS) {
    const P = planesOf(id), s = P.map((p) => swayOf(p.far)), move = (far) => slide(far, HOME, [SWAY, 0])[0] * UNIT * (328 / 560);
    assert.ok(new Set(s.filter(Boolean)).size <= 2, id + ' ' + s); assert.equal(s.at(-1), 0, 'le premier plan ne bouge pas'); s.forEach((x, i) => { if (i) assert.ok(x <= s[i - 1], id + ' ' + s); });
    P.forEach((p, i) => assert.ok(Math.abs(move(p.far) - move(s[i])) < 0.5, [id, p.far, s[i], move(p.far) - move(s[i])].join(' ')));
  }
  assert.equal(swayOf(-0.05), 0, 'le carreau non plus');
});

test('le même paysage affiché deux fois : aucun nom en commun (une vue cachée effacerait les dégradés de l’autre)', () => {
  const names = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  for (const id of LANDS) for (const ph of ['day', 'night']) { const [a, b] = [planesOf(id), planesOf(id)].map((P) => P.flatMap((p) => names(p.svg(ph)))), c = names(viewSvg(id, ph)); assert.equal(new Set([...a, ...b, ...c]).size, a.length + b.length + c.length, id + ph); }
});

test('où que soit la fenêtre, le ciel et le premier plan vont d’un bord à l’autre', () => {
  for (const id of LANDS) { const P = planesOf(id), sky = P[0], front = P.at(-1); for (const w of SPOTS) for (const l of [[-1, 0], [1, 0], [0, 0.6], [0, -0.6]]) {
    const [a, b] = slide(sky.far, w, l), [c, d] = slide(front.far, w, l), [x, y, W] = sky.box, [X, , V, h] = front.box, Y = front.box[1];
    assert.ok(x + a <= 0 && x + W + a >= VW && y + b <= 0, [id, 'ciel', JSON.stringify(w), l].join(' ')); assert.ok(X + c <= 0 && X + V + c >= VW && Y + h + d >= VH, [id, 'premier plan', JSON.stringify(w), l].join(' ')); } }
});

test('la lune et les étoiles sont dans le ciel ; chaque lumière est sur le plan de sa maison', () => {
  for (const id of LANDS) { const P = planesOf(id), moon = (s) => (s.match(/#F3EBD2/g) || []).length; assert.ok(moon(P[0].svg('night')) > 10, id); P.slice(1).forEach((p, i) => assert.equal(moon(p.svg('night')), 0, id + ' ' + (i + 1))); }
  const lamps = (id, ph) => planesOf(id).map((p) => (p.svg(ph).match(/#FFC261/g) || []).length > 0);
  assert.ok(lamps('noel', 'night').some(Boolean) && !lamps('noel', 'night')[0]); assert.ok(lamps('paris', 'dusk').some(Boolean)); assert.ok(!lamps('jardin', 'day').some(Boolean));
});

test('aucune étoile devant un nuage, un sommet ou une branche', () => {
  // (relevés sur les peintures, bords compris : [gauche, haut, droite, bas])
  const FRONT = { jardin: [[67, 26, 86, 35]], montagne: [[58, 4, 71, 12]], chine: [[4, 14, 31, 23], [41, 29, 63, 37], [0, 9, 12, 20]], ville: [[7, 15, 28, 22.5], [43, 29, 60, 37]], neige: [[6, 15, 31, 22.5], [63, 16.5, 76, 22.5], [41, 29, 63, 36.5], [0, 8, 9, 14], [26, 35, 31, 39]] };
  for (const id of LANDS) for (const svg of [viewSvg(id, 'night'), planesOf(id)[0].svg('night')]) { const L = [...svg.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)"[^>]*#F3EBD2/g)].map((m) => [+m[1], +m[2]]);
    assert.ok(L.length > 12, id + ' : ' + L.length + ' étoiles'); for (const [x, y] of L) for (const [a, b, c, d] of FRONT[id] || []) assert.ok(x < a || x > c || y < b || y > d, id + ' : une étoile en ' + x + ' ' + y); }
});

test('aucune étoile dans le creux de la lune', () => {
  for (const id of LANDS) for (const svg of [viewSvg(id, 'night'), planesOf(id)[0].svg('night')]) { const [, x, y] = svg.match(/M([-\d.]+) ([-\d.]+) a5\.6 5\.6/).map(Number); // le haut du croissant, à 1 à droite et 5,6 au-dessus du milieu
    for (const [, a, b] of svg.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)"[^>]*#F3EBD2/g)) assert.ok(Math.hypot(a - (x - 1), b - (y + 5.6)) > 6, id + ' : une étoile en ' + a + ' ' + b); }
});

test('chaque lumière du soir a son plan (plans.mjs les a relues), jamais le ciel, et elle est bien dans ce plan', () => {
  for (const id of LANDS) { const L = lightsOf(id), { lit, list } = PLANS[id]; assert.equal(lit.length, L.length, id); L.forEach(([x, y], j) => { const [, a, b, w, h] = list[lit[j]] || []; assert.ok(lit[j] > 0 && x > a && x < a + w && y > b && y < b + h, [id, x, y, lit[j]].join(' ')); }); }
});

test('la grande ville s’allume le soir : des fenêtres à toutes ses tours, sur leur plan ; éteintes le jour', () => {
  const L = lightsOf('ville').filter((l) => l.length === 4), P = planesOf('ville'), lit = (ph) => P.map((p) => (p.svg(ph).match(/#FFE0A0/g) || []).length > 0); // [x, y, largeur, hauteur]
  assert.ok(L.length >= 40, L.length + ' fenêtres'); for (const [a, b] of [[2, 14], [18, 30], [52, 64], [66, 83]]) assert.ok(L.filter(([x, y]) => x > a && x < b && y < 104).length >= 5, 'la tour de ' + a + ' à ' + b);
  for (const ph of ['dusk', 'night']) { assert.ok(!lit(ph)[0] && lit(ph).filter(Boolean).length >= 2, ph); assert.ok(viewSvg('ville', ph).includes('#FFE0A0')); } assert.ok(!lit('day').some(Boolean) && !viewSvg('ville').includes('#FFE0A0'));
});

const dir = new URL('../public/pieces/', import.meta.url), sizeOf = (b) => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
test('les peintures découpées : une image par paysage, légère, à la bonne taille', () => {
  assert.ok(LANDS.every(painted), 'plus aucun paysage dessiné'); assert.deepEqual(Object.keys(PLANS).sort(), [...LANDS].sort());
  for (const id of LANDS) {
    const b = fs.readFileSync(new URL('plan-' + id + '.webp', dir)), { size, list } = PLANS[id]; assert.deepEqual(sizeOf(b), size, id); assert.ok(b.length < 90 * 1024, id + ' ' + b.length);
    for (const [, , , , , ax, ay, aw, ah] of list) assert.ok(ax >= 0 && ay >= 0 && ax + aw <= size[0] && ay + ah <= size[1], id);
    assert.ok(planesOf(id)[0].svg('day').includes('plan-' + id + '.webp')); assert.ok(viewSvg(id, 'day').includes('land-' + id + '.webp'), 'ailleurs, la peinture entière');
  }
});
