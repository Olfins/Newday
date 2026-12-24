// Il grandit : ses étapes, ses quatre âges, ses proportions, ce que chaque âge change (et ce qu'aucun ne change).
import test from 'node:test';
import assert from 'node:assert/strict';
import { AGES, ageOf, STAGES } from '../src/cat/stages.js';

// ---------- Étapes et âges ----------
test('sept étapes, la dernière est le Mini-boss, et quatre âges les regroupent', () => {
  assert.equal(STAGES.length, 7); assert.equal(STAGES[6], 'Mini-boss'); assert.ok(!STAGES.includes('Vieux sage'));
  assert.deepEqual(STAGES.map((_, st) => ageOf(st)), ['chaton', 'chaton', 'jeune', 'jeune', 'adulte', 'adulte', 'boss']); assert.deepEqual(AGES, ['chaton', 'jeune', 'adulte', 'boss']);
});
test('sans étape connue, c’est le chat de toujours', () => { for (const st of [undefined, null, -1, 9, 'x']) assert.equal(ageOf(st), 'jeune'); });

// ---------- Ses proportions ----------
import { BASE, growOf, riseOf } from '../src/cat/grow.js';
const ALL = STAGES.map((_, st) => growOf(st));
test('le « Bon compagnon » est le chat de toujours : rien ne change pour lui, ni sans étape connue', () => {
  assert.equal(growOf(3), BASE); for (const st of [undefined, null, 'x', 9]) assert.equal(growOf(st), BASE);
  for (const [k, v] of Object.entries(BASE)) if (Array.isArray(v) && k !== 'gaze') assert.ok(v.every((x) => x === 1 || x === 0), k); assert.equal(BASE.size, 1); assert.equal(BASE.tempo, 1); assert.deepEqual([BASE.stand, BASE.sit], ['stand', 'sit']);
  for (const y of [0, 40, 93, 165]) assert.ok(Math.abs(riseOf(BASE, y) - y) < 1.2, 'hauteur ' + y);
});
test('il grandit d’un cran à chaque étape : plus grand, la tête moins grosse, les jambes plus longues, les gestes plus lents', () => {
  const big = (G) => (92 * G.size * G.head[0]) / riseOf(G, 93), tall = (G) => riseOf(G, 165); // sa tête, pour la hauteur de son corps ; sa hauteur, oreilles comprises
  for (let st = 1; st < 7; st++) {
    const [a, b] = [ALL[st - 1], ALL[st]]; assert.ok(b.size >= a.size, st + ' : sa taille'); assert.ok(b.tempo < a.tempo, st + ' : son rythme'); if (st < 6) assert.ok(big(b) < big(a) - 0.05, `${st} : sa tête (${big(a).toFixed(2)} puis ${big(b).toFixed(2)})`); if (st < 6) assert.ok(b.leg[0] * b.size > a.leg[0] * a.size + 0.03, st + ' : ses jambes');
    assert.notEqual(a.stand, b.stand, st + ' : sa posture debout'); assert.notEqual(a.sit, b.sit, st + ' : sa posture assise');
  }
  assert.ok(tall(ALL[0]) < 0.85 * tall(BASE), 'le chaton est petit'); assert.ok(tall(ALL[5]) > 1.02 * tall(BASE) && riseOf(ALL[5], 93) > 1.09 * riseOf(BASE, 93), 'le grand chat est élancé'); assert.ok(big(ALL[0]) > 1.4 && big(ALL[6]) < 0.92, 'une grosse tête, puis une petite'); assert.ok(ALL[6].chest[0] > 1.2 && ALL[6].chest[0] > 1.25 * ALL[6].hips[0], 'le boss a les épaules larges');
});
test('grandir ne touche pas à ce que le joueur a choisi : ni paupières, ni forme des yeux, ni sourire', () => {
  const known = new Set(Object.keys(BASE)); for (const w of ['lid', 'lids', 'droop', 'skew', 'smirk', 'cool', 'squint', 'mouth']) assert.ok(!known.has(w), w);
  for (const G of ALL) { assert.deepEqual(Object.keys(G).sort(), [...known].sort()); assert.equal(typeof G.eye, 'number'); assert.ok(G.eye >= 0.9 && G.eye <= 1.25); } // (une seule mesure : ses yeux gardent leur forme)
});

// ---------- Partout où on le voit ----------
import fs from 'node:fs';
const filesIn = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? filesIn(new URL(f.name + '/', d)) : /\.js$/.test(f.name) ? [new URL(f.name, d)] : []));
const SOURCES = filesIn(new URL('../src/', import.meta.url)).map((f) => [f.pathname.split('/src/')[1], fs.readFileSync(f, 'utf8')]);
// Les balises d'un composant, attributs compris.
const tagsOf = (s, name) => [...s.matchAll(new RegExp(`<${name}\\s`, 'g'))].map((m) => { let d = 0, i = m.index; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}') d--; else if (!d && (s.startsWith('/>', i) || (s[i] === '>' && s[i - 1] !== '='))) break; } return s.slice(m.index, i); });
test('partout où le chat apparaît, son étape est donnée : sinon, c’est le chat de toujours qui s’afficherait', () => {
  let n = 0; const missing = [];
  for (const [f, s] of SOURCES) {
    for (const tag of [...tagsOf(s, 'Cat'), ...tagsOf(s, 'Room')]) { if (/^<Room/.test(tag) && !/\bcat=\{\{|\bcat=\{cat \?/.test(tag)) continue; n++; if (!/\bstage\b|nowOf\(|state=\{(state|st)\}|\.\.\.me\b|\{\.\.\.P\}/.test(tag)) missing.push(f + ' : ' + tag.slice(0, 110)); }
    if (!/^cat\/(state|now)\.js$/.test(f) && /\bdrawState\(/.test(s)) missing.push(f + ' : son état sans son étape (now.js)');
  }
  assert.ok(n > 12, 'balises trouvées : ' + n); assert.deepEqual(missing, []);
});

// ---------- À plat (sans 3D) ----------
import { BASE_LOOK, lookOf, randomLook } from '../src/cat/catalog.js';
import { catInner, catLayers, catSvg, sizesOf, tallOf } from '../src/cat/draw.js';
const FLAT = [{ pose: 'front' }, { pose: 'front', wave: true }, { pose: 'front', cup: true }, { pose: 'sit' }, { pose: 'walk', step: 0.2 }, { pose: 'sleep' }], FITS = ['full', 'real', 'near', 'head', 'work'];
const same = (svg) => svg.replace(/nd\d+/g, 'id');
test('à plat aussi, le « Bon compagnon » est le chat de toujours, trait pour trait', () => {
  for (const look of [BASE_LOOK, lookOf({ fur: 'gris', hair: 'long', ears: 'rondes' })]) for (const st of FLAT) for (const fit of FITS) assert.equal(same(catSvg(look, { ...st, stage: 3 }, { fit })), same(catSvg(look, st)), JSON.stringify([st, fit]));
});
test('à plat, chaque étape a son dessin, dans toutes les poses et tous les cadrages', () => {
  for (const st of FLAT) for (const fit of FITS) { const seen = ALL.map((_, stage) => same(catSvg(BASE_LOOK, { ...st, stage }, { fit }))); assert.equal(new Set(seen).size, 7, JSON.stringify([st, fit])); for (const x of seen) assert.ok(!/NaN|undefined|Infinity/.test(x)); }
});
test('à plat, son visage reste celui que le joueur a choisi : les mêmes traits à chaque étape, sans paupières ni sourire en plus', () => {
  const bones = (stage, look, mood) => catLayers(look, { stage, mood }).find((l) => l.id === 'head').front.replace(/nd\d+/g, 'id').replace(/<g transform="[^"]*">|<\/g>/g, '').replace(/-?\d+(\.\d+)?/g, '');
  for (const eye of ['ronds', 'amande', 'endormis']) for (const mood of ['happy', 'calm']) { const look = lookOf({ eye }); for (let st = 0; st < 7; st++) assert.equal(bones(st, look, mood), bones(3, look, mood), `${eye} ${mood} étape ${st}`); }
});
test('à plat, il grandit dans son cadre : petit, il laisse de la place au-dessus de lui ; grand, son chapeau n’est pas coupé', () => {
  for (const pose of ['front', 'sit', 'walk', 'sleep']) for (let st = 1; st < 6; st++) assert.ok(tallOf(st, pose) > tallOf(st - 1, pose) - (st < 4 || pose === 'front' ? 1e-9 : 0.03), `${pose} ${st}`); // (assis, un grand a surtout la tête plus petite)
  assert.equal(tallOf(3, 'front'), 1); assert.equal(tallOf(undefined, 'sit'), 1); assert.ok(tallOf(0, 'front') < 0.85 && tallOf(0, 'sit') > tallOf(0, 'front'), 'le chaton');
  for (let st = 0; st < 7; st++) for (const fit of FITS) for (const pose of ['front', 'sit']) {
    if (fit === 'work' && pose !== 'sit') continue; const z = sizesOf(st, pose, fit); if (!z) { assert.equal(st, 3); continue; } // z.at : là où arrive son cou ; un haut-de-forme monte 92 plus haut
    if (fit === 'head') assert.ok(Math.abs(z.head[1] - 1) < 1e-9 && Math.abs(z.at - z.neck) < 1e-9, 'son portrait : sa tête garde sa place'); else assert.ok(z.at - 92 * z.head[1] > -185, `étape ${st} ${pose} ${fit} : son chapeau monte à ${(z.at - 92 * z.head[1]).toFixed(0)}`);
  }
});

// ---------- Ses phrases, selon son âge ----------
import { AGED, phraseOf, PHRASES } from '../src/cat/speech.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';
const TALK = { speech: 3, energy: 2, care: 1, weight: 0 }, QUIET = { h: [], d: {}, off: {}, m: {} }, TODAY = '2026-12-24';
test('il parle selon son âge : 8 phrases au moins au chaton, 12 au boss, à tous ses niveaux de langage, traduites et jamais dures', () => {
  assert.deepEqual(Object.keys(AGED), AGES); const said = (age) => Object.values(AGED[age]).flat();
  assert.ok(said('chaton').length >= 8, 'chaton'); assert.ok(said('boss').length >= 12, 'boss'); for (const age of ['chaton', 'boss']) for (const lv of [0, 1, 2, 3]) assert.ok(AGED[age][lv].length >= 2, `${age}, niveau ${lv}`);
  assert.ok(said('boss').includes('J’ai déplacé la réunion. C’était l’heure de la sieste.')); const all = AGES.flatMap(said), old = Object.values(PHRASES).flatMap((p) => Object.values(p).flat()); assert.equal(new Set([...all, ...old]).size, all.length + old.length, 'une phrase en double');
  for (const x of all) { for (const [n, d] of [['en', en], ['ru', ru]]) { assert.ok(d[x], n + ' : ' + x); assert.ok(d[x].length <= 92, n + ' trop long : ' + d[x]); } assert.ok(x.length <= 92, 'trop long : ' + x); assert.ok(!/ta faute|à cause de toi|oublié|négligé|paresse|tu devrais|il faut|tu dois|en retard|déçu/i.test(x), x); }
  for (const x of [...AGED.chaton[0], ...AGED.boss[0]]) assert.ok(/m+[ir]|prr/i.test(x) && x.split(/\s+/).filter((m) => /[a-z]/i.test(m)).length <= 3, 'il ne sait que miauler : ' + x);
});
test('ses phrases d’âge passent avant les phrases de tous les jours, après celles du moment, et changent de jour en jour', () => {
  const list = (S, day, st, age) => Array.from({ length: 40 }, (_, n) => phraseOf(S, day, st, 15, n, age).text), mine = AGED.boss[3];
  assert.ok(mine.includes(list(QUIET, TODAY, TALK, 'boss')[0]), 'le patron parle en patron'); assert.deepEqual(new Set(list(QUIET, TODAY, TALK, 'boss')), new Set([...mine, ...PHRASES[3].any]));
  assert.deepEqual(new Set(list(QUIET, TODAY, { ...TALK, speech: 0 }, 'chaton')), new Set([...AGED.chaton[0], ...PHRASES[0].any]), 'il garde son niveau de langage'); assert.ok(new Set(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'].map((d) => list(QUIET, d, TALK, 'boss')[0])).size > 2, 'chaque jour la même');
  assert.equal(phraseOf({ ...QUIET, m: { [TODAY]: 1 } }, TODAY, TALK, 15, 0, 'boss').text, PHRASES[3].hard[0], 'une journée difficile passe avant tout'); assert.deepEqual(list(QUIET, TODAY, TALK), Array.from({ length: 40 }, (_, n) => PHRASES[3].any[n % 3]), 'sans âge connu : comme avant');
});

// ---------- La fête de son âge ----------
import { beforeOf, celebrated, partyOf } from '../src/cat/parties.js';
import { saveCat } from '../src/cat/catalog.js';
import { changeLook, changeName } from '../src/cat/services.js';
const withCat = (more) => ({ cat: { name: 'Mochi', look: BASE_LOOK, since: '2026-01-01', ...more } });
test('chaque âge se fête une seule fois ; un petit chaton n’a rien à fêter', () => {
  const s = withCat(), seen = [];
  for (const st of [0, 1, 1, 2, 2, 3, 4, 3, 4, 5, 6, 6]) { const a = partyOf(s, st); if (a) { seen.push(AGES[a]); celebrated(s, a); } assert.equal(partyOf(s, st), 0); }
  assert.deepEqual(seen, ['jeune', 'adulte', 'boss']); assert.equal(partyOf({}, 6), 0); assert.equal(partyOf({ cat: { name: 'x' } }, 6), 0, 'sans chat, pas de fête');
});
test('la fête montre celui qu’il était : au début de l’âge qu’il quitte, et le tout petit chaton pour le boss', () => { assert.deepEqual([1, 2, 3].map(beforeOf), [0, 2, 0]); });
test('un joueur déjà avancé ne voit que la fête de son âge du moment', () => { for (const [st, age] of [[3, 'jeune'], [5, 'adulte'], [6, 'boss']]) { const s = withCat({ guided: 1 }); assert.equal(AGES[partyOf(s, st)], age); celebrated(s, partyOf(s, st)); for (let k = 0; k <= st; k++) assert.equal(partyOf(s, k), 0); } });
test('on garde seulement la dernière fête vue : ni l’étape, ni rien d’autre ; et elle survit aux services et à une vieille version', () => {
  const s = withCat({ guided: 1 }), before = JSON.parse(JSON.stringify(s)); celebrated(s, 2); const { feted, ...rest } = s.cat; assert.equal(feted, 2); assert.deepEqual(rest, before.cat); celebrated(s, 1); assert.equal(s.cat.feted, 2, 'elle ne recule pas');
  s.h = []; s.d = {}; s.lib = { own: {}, set: {} }; s.coins = { past: 500, spent: 0 }; const purse = () => 500; changeName(s, 'Biscotte', purse); changeLook(s, lookOf({ fur: 'gris' }), purse); assert.equal(s.cat.feted, 2); assert.equal(partyOf(s, 5), 0);
  for (const odd of ['x', null, -3, {}, NaN]) assert.equal(partyOf(withCat({ feted: odd }), 6), 3, String(odd)); assert.equal(partyOf(withCat({ feted: 99 }), 6), 0);
});
