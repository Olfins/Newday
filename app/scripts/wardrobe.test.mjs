// La garde-robe par parties : chaque vêtement se dessine sur chaque chat, dans chaque pose ; un costume remplace tout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, homeOf, install, wearOf, WEAR_PARTS } from '../src/cat/home.js';
import { catSvg, dress, EARS, SUITS } from '../src/cat/draw.js';
import { lookOf } from '../src/cat/catalog.js';
import { viewSvg } from '../src/cat/views.js';

const CLOTHES = AISLES[1].cats;
const LOOKS = [{}, { fur: 'noir', pattern: 'bicolore' }, { fur: 'gris', hair: 'long', tail: 'touffue', ears: 'rondes' }, { fur: 'creme', pattern: 'siamois', ears: 'pliees' }];
const POSES = [{}, { pose: 'sit' }, { pose: 'walk', step: 0.3 }, { pose: 'sleep' }, { pose: 'sit', weight: 3 }, { weight: 2, care: 0.3 }];
const ok = (svg, what) => { assert.ok(!/NaN|undefined|Infinity/.test(svg), what); assert.ok(svg.length > 2000, what); };

test('chaque vêtement et chaque costume se dessine sur chaque chat et dans chaque pose', () => {
  for (const c of CLOTHES) for (const [k, it] of Object.entries(c.items)) {
    const wear = wearOf({ [c.id]: k });
    LOOKS.forEach((l, i) => POSES.forEach((p, j) => ok(catSvg(lookOf(l), { ...p, wear }), `${c.id}:${k} chat ${i} pose ${j}`)));
    assert.ok(it.label && (k === 'none' || [it.price, it.ch, it.stage].filter(Boolean).length === 1), c.id + ':' + k); // il s'achète, se gagne, ou s'offre en grandissant
  }
});

test('les chapeaux disent quoi faire des oreilles, et chaque costume existe au dessin', () => {
  for (const it of Object.values(CLOTHES.find((c) => c.id === 'hat').items)) if (it.wear) assert.ok(EARS[it.wear.hat], it.label);
  for (const [k, it] of Object.entries(CLOTHES.find((c) => c.id === 'suit').items)) if (k !== 'none') { assert.ok(SUITS[k], k); assert.ok(EARS[SUITS[k].hat] || (it.boss && !('hat' in SUITS[k])), k); } // (un costume Boss peut laisser la tête nue)
  // les oreilles cachées ne se dessinent pas : le dessin change avec le chapeau
  const l = lookOf({}), a = catSvg(l, { wear: { hat: 'bonnet' } }), b = catSvg(l, { wear: { hat: 'couronne' } });
  assert.notEqual(a.length, b.length);
});

test('un costume remplace tout le reste ; s’habiller pièce par pièce l’ôte', () => {
  const own = {}; for (const id of ['top:jean', 'legs:jean', 'hat:casquette', 'suit:abeille', 'feet:bottes']) own[id] = 1;
  const S = { cat: {}, lib: { own: { ...own, 'top:tshirt': 1 }, set: { top: 'tshirt', legs: 'jean', hat: 'casquette' } } };
  assert.deepEqual(Object.keys(wearOf(homeOf(S))).sort(), ['hat', 'hatC', 'legs', 'legsC', 'top', 'topC']);
  assert.ok(install(S, 'suit:abeille'));
  assert.deepEqual(wearOf(homeOf(S)), { suit: 'abeille' });
  assert.equal(dress(wearOf(homeOf(S))).wings, true);
  assert.ok(install(S, 'feet:bottes'));
  const w = wearOf(homeOf(S));
  assert.equal(w.suit, undefined); assert.equal(w.feet, 'bottes'); assert.equal(w.top, 'tshirt'); // le reste de la tenue revient
  assert.deepEqual(WEAR_PARTS, ['hat', 'top', 'legs', 'feet', 'neck', 'glasses', 'bag']);
});

test('les anciens pulls restent des pulls', () => {
  const w = dress({ pull: '#3F5F7E', pull2: '#EADBC0' });
  assert.equal(w.top, 'pull'); assert.equal(w.topC, '#3F5F7E'); assert.equal(w.topC2, '#EADBC0');
});

test('chaque paysage se dessine, de jour, au crépuscule et de nuit', () => {
  const lands = Object.keys(AISLES[0].cats.find((c) => c.id === 'land').items);
  assert.ok(lands.length >= 10);
  for (const id of lands) for (const ph of ['day', 'dusk', 'night']) { const s = viewSvg(id, ph); assert.ok(!/NaN|undefined/.test(s) && s.includes('<image href=') && s.includes('land-' + id + '.webp'), id + ph); }
});

test('au travail : une activité nouvelle à chaque séance, et chacune se dessine', async () => {
  const { WORK_IDS, nextWork, workSvg, workOf, FRAMES } = await import('../src/cat/work.js');
  assert.ok(WORK_IDS.length >= 6);
  let prev = null;
  for (let i = 0; i < 60; i++) { const w = nextWork(prev); assert.ok(WORK_IDS.includes(w)); assert.notEqual(w, prev); prev = w; }
  assert.equal(workOf('inconnu'), 'ecrire');
  for (const id of WORK_IDS) {
    const all = [];
    for (let f = 0; f < FRAMES; f++) { const s = workSvg(id, f, '#D9874A'); assert.ok(!/NaN|undefined/.test(s), id + f); all.push(s); }
    assert.ok(new Set(all).size >= 2, id + ' : l’activité doit bouger');
    assert.ok(!/NaN/.test(workSvg(id, 0, '#1E1A18', { desk: false, dy: 12.5 })));
  }
  const { startWork } = await import('../src/bonsai/Pomodoro.js').catch(() => ({}));
  if (startWork) { const s = {}; startWork(s, 0); const a = s.pomo.task; startWork(s, 0); assert.notEqual(s.pomo.task, a); }
});

test('chapeaux : aucune oreille ne passe jamais devant un chapeau (chaque chapeau × chaque oreille × poses × poids)', async () => {
  const { catLayers, EARS: RULES } = await import('../src/cat/draw.js');
  const { EARS: SHAPES } = await import('../src/cat/catalog.js');
  const head = (look, st) => catLayers(lookOf(look), { ...st, __head: 1 });
  let n = 0;
  for (const ears of Object.keys(SHAPES)) for (const pose of ['front', 'sit', 'walk']) for (const weight of [0, 3]) {
    const st = { pose, weight }, bare = head({ ears }, { ...st, wear: {} }), hidden = head({ ears }, { ...st, wear: { hat: 'bonnet' } });
    const earD = bare.parts.map((p) => p.d).filter((d) => !hidden.parts.some((q) => q.d === d)); // les oreilles : ce que le bonnet fait disparaître
    assert.ok(earD.length >= 2, ears);
    for (const [hat, rule] of Object.entries(RULES)) {
      const h = head({ ears }, { ...st, wear: { hat } }), inParts = earD.filter((d) => h.parts.some((p) => p.d === d)).length;
      for (const d of earD) assert.ok(!h.face.includes(d) && !h.back.includes(d), `${hat} / ${ears} / ${pose} : oreille par-dessus le chapeau`);
      if (rule === 'hide' || rule === 'fold') assert.equal(inParts, 0, `${hat} / ${ears} : oreilles visibles alors qu’elles devraient être ${rule === 'hide' ? 'cachées' : 'rabattues'}`);
      else assert.equal(inParts, earD.length, `${hat} / ${ears} : oreilles absentes`);
      n++;
    }
  }
  assert.ok(n > 400);
});
