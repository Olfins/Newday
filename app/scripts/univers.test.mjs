// Le design « Univers » : le passage unique, la vraie lune, la météo, les vitraux, la pièce en grand (src/univers, src/cat/view.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASE, formatNow, onPlane, onWall, pr, setFormat, TALL, tallFor } from '../src/cat/view.js';
import { inRoom, WIN } from '../src/cat/free.js';
import { CROSS, HOME, UNIT } from '../src/cat/depth.js';
import { colorsOf, FURS, inkOf, lookOf } from '../src/cat/catalog.js';
import { dayOrder, DAY_CARDS, UNIVERS_FIRST } from '../src/layout.js';
import { roomFor } from '../src/univers/cadrage.js';
import { FACES, FILES } from '../src/univers/etoffe.js';
import { litPath, litSide, moonAt, moonName } from '../src/univers/lune.js';
import * as M from '../src/univers/meteo.js';
import { BEFORE, CHOICE, designAtStart, PASSED } from '../src/univers/passage.js';
import { PRINTS } from '../src/univers/prints.js';
import * as V from '../src/univers/vitrail.js';

const MIN = 60000, HOUR = 60 * MIN, NOW = Date.UTC(2027, 0, 2, 17, 0);
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, (m || '') + ' ' + a + ' ≠ ' + b);

// ---- Le passage ----
const shelf = (o = {}) => { const m = { ...o }; return { m, getItem: async (k) => (k in m ? m[k] : null), setItem: async (k, v) => { m[k] = String(v); } }; };
test('tout le monde passe une fois à « Univers », et l’ancien choix est gardé de côté', async () => {
  const s = shelf({ [CHOICE]: 'cognac', 'lockin.v1': '{"h":[]}' });
  assert.equal(await designAtStart(s), 'univers'); assert.equal(s.m[BEFORE], 'cognac'); assert.equal(s.m[CHOICE], 'univers'); assert.equal(s.m['lockin.v1'], '{"h":[]}', 'les données ne bougent pas');
  const neuf = shelf(); assert.equal(await designAtStart(neuf), 'univers'); assert.ok(!(BEFORE in neuf.m), 'rien à garder pour un nouveau');
});
test('le retour à Prestige est respecté, à chaque ouverture', async () => {
  const s = shelf({ [CHOICE]: 'chrome' }); await designAtStart(s); s.m[CHOICE] = 'prestige';
  for (let i = 0; i < 5; i++) assert.equal(await designAtStart(s), 'prestige'); assert.equal(s.m[BEFORE], 'chrome');
});
test('coupé en route, le passage reprend sans rien perdre', async () => {
  for (let stop = 0; stop < 3; stop++) { const s = shelf({ [CHOICE]: 'noel' }); let n = 0; const set = s.setItem; s.setItem = async (k, v) => { if (n++ === stop) throw new Error('coupé'); return set(k, v); };
    await assert.rejects(designAtStart(s)); s.setItem = set; assert.equal(await designAtStart(s), 'univers'); assert.ok(s.m[BEFORE] === 'noel', 'arrêt ' + stop); assert.equal(s.m[PASSED], '1'); }
});

// ---- La lune ----
test('la lune : nouvelle le 7 janvier 2027, pleine le 22, et un fin croissant le soir du 2', () => {
  const at = (...a) => moonAt(Date.UTC(...a)), off = (m, a) => Math.abs(((m.el - a + 540) % 360) - 180);
  assert.ok(off(at(2027, 0, 7, 20, 25), 0) < 0.3); assert.ok(off(at(2027, 0, 22, 12, 17), 180) < 0.3);
  const s = moonAt(NOW); near(s.lit, 0.22, 0.03); assert.equal(s.waxing, false); assert.equal(litSide(s), 'left'); assert.equal(litSide(s, true), 'right', 'à l’envers dans l’hémisphère sud'); assert.equal(moonName(s), 'dernier croissant');
  // d'autres dates connues : 2024-04-08 (éclipse de Soleil), 2025-09-07 (éclipse de Lune), 2000-01-06
  assert.ok(off(at(2024, 3, 8, 18, 21), 0) < 0.3); assert.ok(off(at(2025, 8, 7, 18, 9), 180) < 0.3); assert.ok(off(at(2000, 0, 6, 18, 14), 0) < 0.3);
});
test('la lune grossit, puis diminue, et son dessin suit', () => {
  let was = 0; for (let h = 24; h < 24 * 13; h += 12) { const m = moonAt(Date.UTC(2027, 0, 7, 20 + h)); assert.ok(m.waxing && m.lit > was, h + ' h'); was = m.lit; }
  for (const lit of [0, 0.01, 0.22, 0.5, 0.78, 1]) for (const waxing of [true, false]) for (const south of [true, false]) assert.ok(/^M0 -40A40 40 [^N]*Z$/.test(litPath({ lit, waxing }, 40, south)));
});

// ---- La météo ----
test('les codes de la météo mènent aux sept scènes', () => {
  const of = { soleil: [0, 1], nuages: [2, 3], brouillard: [45, 48], pluie: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82], neige: [71, 73, 75, 77, 85, 86], orage: [95, 96, 99] };
  for (const [scene, codes] of Object.entries(of)) for (const c of codes) { assert.equal(M.sceneOf(c, true), scene, 'code ' + c); assert.equal(M.sceneOf(c, false), scene === 'soleil' ? 'nuit' : scene); assert.ok(M.wordOf(c)); }
  assert.deepEqual([...Object.keys(of), 'nuit'].sort(), [...M.SCENES].sort()); assert.equal(M.wordOf(12), null); assert.equal(M.fallOf(0), null); assert.equal(M.fallOf(73).kind, 'neige'); assert.ok(M.fallOf(51).force < M.fallOf(65).force);
});
const ICI = M.placeOf(50.8466, 4.3528), ok = (c, t, d) => ({ current: { temperature_2m: t, weather_code: c, is_day: d } });
test('la position est arrondie avant d’être gardée ou envoyée, et rien d’autre ne part', () => {
  assert.deepEqual(ICI, { lat: 50.8, lon: 4.4 }); const u = new URL(M.askUrl({ lat: 50.84661, lon: 4.35284 })); assert.equal(u.hostname, 'api.open-meteo.com');
  assert.deepEqual([...u.searchParams], [['latitude', '50.8'], ['longitude', '4.4'], ['current', 'temperature_2m,weather_code,is_day']]); assert.equal(M.placeOf(NaN, 4), null); assert.equal(M.placeOf(91, 4), null);
});
test('position refusée, hors connexion ou service en panne : la forêt suit l’heure, sans rien inventer', () => {
  const day = Date.UTC(2027, 0, 2, 12), night = Date.UTC(2027, 0, 2, 23);
  for (const st of [{ place: null, last: null }, { place: ICI, last: null }, { place: ICI, last: M.readNow(null, day) }, { place: ICI, last: M.readNow({ error: true }, day) }]) for (const [at, scene] of [[day, 'soleil'], [night, 'nuit']]) assert.deepEqual(M.skyOf(st, at, 'Europe/Brussels'), { scene, night: scene === 'nuit', temp: null, word: null });
  for (const bad of [ok(0, '4', 1), ok(12, 4, 1), ok(0, 4, 2), {}, null, 'non']) assert.equal(M.readNow(bad, day), null);
  for (const txt of [null, '', '{', '[]', '{"place":{"lat":"x"}}', '{"last":{"t":4,"c":0,"at":1}}']) assert.deepEqual(M.readKept(txt), { place: null, last: null });
});
test('le dernier résultat sert tout de suite, se redemande après 30 minutes, et ne compte plus après 3 heures', () => {
  const last = M.readNow(ok(61, 7.6, 1), NOW), st = { place: ICI, last }; assert.deepEqual(M.skyOf(st, NOW, ''), { scene: 'pluie', night: false, temp: 8, word: 'petite pluie' });
  assert.equal(M.dueAt(st, NOW + 29 * MIN), false); assert.equal(M.dueAt(st, NOW + 31 * MIN), true); assert.equal(M.dueAt({ ...st, tried: NOW + 31 * MIN }, NOW + 33 * MIN), false, 'on n’insiste pas'); assert.equal(M.dueAt({ place: null, last: null }, NOW), false, 'rien sans endroit choisi');
  assert.equal(M.skyOf(st, NOW + 2.9 * HOUR, '').word, 'petite pluie'); assert.equal(M.skyOf(st, NOW + 3.1 * HOUR, '').word, null); assert.equal(M.usable(last, NOW - HOUR), false, 'une horloge reculée');
  assert.equal(M.skyOf({ place: ICI, last: { ...last, t: -0.3 } }, NOW, '').temp, 0); assert.deepEqual(M.readKept(JSON.stringify(st)), st);
});
test('le jour et la nuit, ici et de l’autre côté de la Terre', () => {
  const sydney = M.placeOf(-33.9, 151.2); assert.equal(M.isDay(Date.UTC(2027, 0, 2, 2), sydney), true); assert.equal(M.isDay(Date.UTC(2027, 0, 2, 2), ICI), false); assert.equal(M.isDay(Date.UTC(2027, 5, 21, 19), ICI), true, 'un soir de juin'); assert.equal(M.isDay(Date.UTC(2027, 11, 21, 17), ICI), false, 'un soir de décembre');
  assert.ok(M.isSouth(sydney)); assert.ok(M.isSouth(null, 'Australia/Sydney')); assert.ok(!M.isSouth(null, 'Europe/Brussels')); assert.ok(!M.isSouth(ICI, 'Australia/Sydney'));
});

// ---- Les fleurs et la rosace ----
const week = (n, done, o = {}) => ({ h: Array.from({ length: n }, (_, i) => ({ id: 'h' + i, n: 'Habitude ' + i })), d: { '2027-01-01': Array.from({ length: done }, (_, i) => 'h' + i) }, off: {}, ...o });
const freeze = (o) => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
test('une fleur par jour : avec 0, 1, 5 ou 15 habitudes', () => {
  assert.deepEqual(V.flowerOf(0, 0), { petals: 0, lit: 0, full: false }); assert.deepEqual(V.flowerOf(1, 1), { petals: 1, lit: 1, full: true }); assert.deepEqual(V.flowerOf(5, 4), { petals: 5, lit: 4, full: false }); assert.deepEqual(V.flowerOf(5, 0), { petals: 5, lit: 0, full: false });
  let was = 0; for (let d = 0; d <= 15; d++) { const f = V.flowerOf(15, d); assert.equal(f.petals, 8); assert.ok(f.lit >= was); was = f.lit; assert.equal(f.lit === 0, d === 0); assert.equal(f.lit === 8, d === 15); assert.equal(f.full, d === 15); }
  for (let n = 1; n <= 8; n++) for (let i = 0; i < n; i++) assert.ok(/^M[^N]*Z$/.test(V.petalPath(i, n)) && !/undefined|Infinity/.test(V.petalPath(i, n)));
});
test('un jour de la semaine dit ce qu’il est, sans jamais ressembler à un échec s’il ne compte pas', () => {
  const T = '2027-01-02', S = freeze(week(5, 4)); assert.deepEqual(V.dayOf(S, '2027-01-01', T), { kind: 'day', n: 5, done: 4 }); assert.equal(V.dayOf(S, '2027-01-03', T).kind, 'next'); assert.equal(V.dayOf(week(0, 0), T, T).kind, 'none');
  assert.equal(V.dayOf(week(5, 0, { off: { '2027-01-01': 1 } }), '2027-01-01', T).kind, 'off'); assert.equal(V.dayOf(week(15, 9), '2027-01-01', T).done, 9, 'le texte donne le vrai nombre');
});
test('la rosace : un pétale par jour, pour les mois de 28 à 31 jours, et chaque point du cercle répond', () => {
  for (const n of [28, 29, 30, 31]) { const all = new Set(); for (let i = 0; i < n; i++) { const { m, a, b } = V.sector(i, n); all.add(V.dayPath(i, n)); for (const r of [V.INNER + 1, 150, V.OUTER - 1]) for (const x of [m, a + 0.01, b - 0.01]) assert.equal(V.dayAt(r * Math.cos(x), r * Math.sin(x), n), i); assert.ok(!/NaN/.test(V.dayPath(i, n) + V.initialPath(i, n))); } assert.equal(all.size, n); near(V.sector(0, n).m, -Math.PI / 2, 1e-9, 'le premier est en haut'); assert.equal(V.dayAt(0, 10, n), -1, 'le chat, au milieu, n’est pas un jour'); assert.equal(V.dayAt(0, -260, n, true), 0, 'le doigt qui glisse peut s’écarter'); }
});
test('la couleur d’un jour dépend de la part faite ; zéro, à venir, off et « rien à compter » se distinguent', () => {
  assert.deepEqual([0, 0.1, 0.3, 0.5, 0.7, 0.9, 1].map(V.levelOf), [0, 1, 2, 3, 4, 4, 5]); assert.equal(V.levelOf(null), null); assert.equal(V.levelOf(3 / 5), V.levelOf(9 / 15), 'la part, pas le nombre');
  const T = '2027-01-02', S = freeze(week(5, 5, { off: { '2026-12-30': 1 } })); assert.deepEqual(V.dayIn(S, '2027-01-01', T), { kind: 'day', level: 5 }); assert.equal(V.dayIn(S, '2026-12-30', T).kind, 'off'); assert.equal(V.dayIn(S, '2027-01-09', T).kind, 'next');
});
test('chaque numéro de jour se lit sur sa couleur', () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  V.LEVELS.forEach((c, i) => { const ink = V.INK[i].length === 4 ? V.INK[i].replace(/[^#]/g, '$&$&') : V.INK[i]; assert.ok(ratio(c, ink) >= 4.5, c + ' ' + ink + ' ' + ratio(c, ink).toFixed(2)); });
});

// ---- L'écran Jour ----
test('sans réglage, les habitudes, le programme et les tâches d’abord ; un ordre choisi est respecté ; rien ne s’enregistre', () => {
  assert.deepEqual(dayOrder(undefined, UNIVERS_FIRST).slice(0, 3).map((c) => c.id), ['habits', 'schedule', 'todo']); assert.deepEqual(new Set(dayOrder(undefined, UNIVERS_FIRST).map((c) => c.id)), new Set(DAY_CARDS.map((c) => c.id)), 'aucune carte ne disparaît');
  const lay = freeze({ order: ['mood', 'todo'], hide: ['quote'] }), L = dayOrder(lay, UNIVERS_FIRST); assert.deepEqual(L.slice(0, 2).map((c) => c.id), ['mood', 'todo']); assert.ok(L.find((c) => c.id === 'quote').hide); assert.deepEqual(L, dayOrder(lay), 'comme dans les autres designs');
  assert.ok(dayOrder(freeze({ hide: ['todo'] }), UNIVERS_FIRST).find((c) => c.id === 'todo').hide, 'une carte masquée le reste');
});

// ---- La pièce en grand ----
const SIZES = [[375, 599, 124], [375, 599, 144], [390, 750, 171], [412, 824, 124], [430, 838, 183], [360, 572, 124]];
test('le format de la pièce est un réglage : celui de toujours n’a pas changé', () => {
  assert.deepEqual(BASE, { W: 560, H: 420, EYE: 5.6, D: 8, F: 368, HY: 150 }); setFormat(BASE); assert.deepEqual(pr(0, 0, 0), [280, 150 + 5.6 * 46]); const was = [UNIT, CROSS];
  assert.equal(setFormat(tallFor(390, 750, 124)), true); assert.notEqual(UNIT, was[0]); near(CROSS, was[1], 0.01, 'la traverse reste au même endroit du paysage'); setFormat(BASE); assert.deepEqual([UNIT, CROSS], was); assert.equal(formatNow(), BASE);
});
test('sur chaque téléphone, la pièce remplit la hauteur, la fenêtre se voit sous l’en-tête, et le sol va jusqu’en bas', () => {
  for (const [w, h, top] of SIZES) { const r = roomFor(w, h, top), f = r.format, u = w / f.W; assert.equal(r.w, w); near(f.H * u, h, 1); setFormat(f);
    assert.ok(pr(0, HOME.v + WIN.h + WIN.rod, 8)[1] * u >= top - 2, [w, h, top].join() + ' : la tringle'); assert.ok(f.H - f.HY <= TALL.FLOOR + 30, 'le sol'); const [, y] = pr(0, 0, 0); assert.ok(y < f.H - 90 / u, 'le devant de la pièce passe au-dessus des boutons du bas ' + y); }
  setFormat(BASE);
});
test('en grand, aucun meuble permis ne sort de l’image de plus de sa moitié, et le doigt retrouve ce qu’il touche', () => {
  for (const [w, h, top] of SIZES) { setFormat(roomFor(w, h, top).format);
    for (let x = -5.9; x <= 5.9; x += 0.59) for (let z = 0.6; z <= 7.4; z += 0.68) { if (!inRoom(x, z, 0.55)) continue; const [sx, sy] = pr(x, 0.5, z); assert.ok(sx > -8 && sx < 568, [x, z, sx].join()); const q = onPlane(sx, sy, 0.5); near(q[0], x, 1e-6); near(q[1], z, 1e-6); }
    for (const [W, u, v] of [['b', 2, 6], ['l', 5, 6], ['r', 5, 6]]) { const P = W === 'b' ? [u, v, 8] : [W === 'l' ? -6.6 : 6.6, v, u], a = onWall(W, ...pr(...P)); near(a.u, u, 1e-6); near(a.v, v, 1e-6); } }
  setFormat(BASE);
});
test('sur un ordinateur, une colonne au milieu ; un téléphone couché garde la petite pièce', () => {
  for (const [w, h] of [[1280, 732], [1920, 1010], [1024, 700], [768, 950]]) { const r = roomFor(w, h, 124); assert.ok(r && r.w <= 640 && r.w > 300, [w, h].join()); assert.ok(r.format.H - r.format.HY >= 430); }
  assert.equal(roomFor(844, 322, 124), null); assert.equal(roomFor(667, 307, 124), null);
});
test('seul le pelage noir change, et seulement en volume', () => {
  for (const fur of Object.keys(FURS)) { const l = lookOf({ fur }); if (fur !== 'noir') assert.deepEqual(inkOf(l), colorsOf(l)); }
  const n = lookOf({ fur: 'noir' }); assert.equal(colorsOf(n).base, '#3E3D45'); assert.ok(parseInt(inkOf(n).base.slice(1, 3), 16) < 0x3e); assert.equal(inkOf({ ...n, mark: 'roux' }).mark, colorsOf({ ...n, mark: 'roux' }).mark, 'une couleur de marque choisie reste la sienne');
});

// ---- Les fichiers ----
test('chaque matière et chaque police a son fichier, son empreinte, et sa place dans la réserve hors connexion', () => {
  const dir = new URL('../public/univers/', import.meta.url), list = JSON.stringify(JSON.parse(fs.readFileSync(new URL('liste.json', dir), 'utf8')));
  for (const f of [...Object.keys(FILES).map((x) => x + '.webp'), ...new Set(FACES.map((x) => x[1]))]) { assert.ok(fs.existsSync(new URL(f, dir)), f); assert.ok(PRINTS[f], f + ' : empreinte'); if (!/-ext-/.test(f)) assert.ok(list.includes(f), f + ' : liste'); } // (les lettres rares se rangent à leur premier usage)
  assert.ok(fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(new URL(f, dir)).size, 0) < 1e6, 'moins d’un mégaoctet en tout'); assert.ok(fs.existsSync(new URL('OFL.txt', dir)), 'la licence des polices');
});
