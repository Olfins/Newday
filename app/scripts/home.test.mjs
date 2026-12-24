// Le logement du chat : reprise des achats du bonsaï, emplacements, dessin de la pièce.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLES, canMoveWindow, homeOf, install, itemOf, moveHome, moveWindow, putAway, REFUND, REFUND2, setTint, spotsFor, SWAP, TINTS, tryHome, wearOf } from '../src/cat/home.js';
import { itemSvg, pieceArt, roomSvg } from '../src/cat/roomArt.js';
import { layoutOf, migrate } from '../src/cat/free.js';
import { depthOrder, entriesOf } from '../src/cat/scene.js';
import { anchorsOf, goalAt } from '../src/cat/routine.js';
// La pièce reprise d'un ancien aménagement (zones), et son dessin entier.
const freeOf = (home) => migrate({ cat: {}, lib: { own: Object.fromEntries([...Object.values(home.at), ...Object.values(home.on)].map((id) => [id, 't'])), room: { win: home.win, at: home.at, on: home.on } } });
const drawn = (home, L, ph) => { const at = { ...L.at }; delete at.rug; return roomSvg(home, L, ph, depthOrder(entriesOf(at))); };
import { fits, footprint, PLACES, ZONES } from '../src/cat/places.js';
import { saveCat } from '../src/cat/catalog.js';
import { CATS } from '../src/bonsai/items.js';
import { STAGES } from '../src/cat/stages.js';
import { WORKS } from '../src/cat/work.js';
import { readFileSync } from 'node:fs';

const old = () => ({ coins: { past: 2000, spent: 1070, thru: '2026-12-20' }, lib: { own: { 'pot:celadon': 'a', 'stand:marbre': 'b', 'wall:raye': 'c', 'obj:globe': 'd', 'land:mer': 'e', 'leaf:or': 'f' }, set: { pot: 'celadon', stand: 'marbre', wall: 'raye', obj: 'globe', land: 'mer', leaf: 'or' } } });
// Une donnée de la version d'avant : pièce fixe, couettes et couleurs de canapé achetées.
const before = () => ({ cat: { name: 'Mochi', look: {} }, coins: { past: 3000, spent: 1500, thru: null }, lib: { own: { 'bed:etoiles': 'a', 'sofa:emeraude': 'b', 'obj:globe': 'c', 'obj:sablier': 'd', 'floor:arbre': 'e', 'floor:panier': 'f' }, set: { bed: 'etoiles', sofa: 'emeraude', wall: 'base' }, put: { table: 'obj:globe', commode: 'obj:sablier', fenetre: 'floor:arbre', gauche: 'floor:panier' } } });

test('reprise du bonsaï : remboursé au prix payé, une seule fois ; murs, objets et paysages gardés', () => {
  const s = moveHome(old());
  assert.equal(s.coins.spent, 1070 - 220 - 450);
  assert.equal(s.lib.back.n, 670);
  assert.ok(['hat:couronne', 'land:mer', 'obj:globe', 'wall:raye'].every((id) => s.lib.own[id]));
  const h = homeOf(s);
  assert.deepEqual([h.wall, h.land, h.on.centre], ['raye', 'mer', 'obj:globe']);
  const again = JSON.stringify(s);
  assert.equal(JSON.stringify(moveHome(s)), again);
});

test('reprise de la pièce fixe : meubles offerts et à leur place, couleurs et objets retirés remboursés une fois', () => {
  const s = moveHome(before()), h = homeOf(s);
  assert.deepEqual(h.at, { 'mur-g': 'bed:bois', 'fond-d': 'sofa:velours', centre: 'table:basse', 'mur-d': 'store:classique', 'fond-g': 'floor:arbre', 'coin-g': 'floor:panier' });
  assert.deepEqual(h.on, { centre: 'obj:globe' });
  assert.equal(h.duvet, 'etoiles');
  assert.equal(h.tint['sofa:velours'], 'emeraude');
  assert.equal(s.lib.back2.n, 260 + 150);
  assert.equal(s.coins.spent, 1500 - 410);
  assert.ok(!s.lib.own['obj:sablier'] && !s.lib.put);
  assert.equal(JSON.stringify(moveHome(s)), JSON.stringify(s));
  // un chat sans aucun achat : sa pièce d'avant est gardée
  assert.equal(homeOf(moveHome({ cat: { name: 'A', look: {} } })).at.centre, 'table:basse');
});

test('un nouveau joueur commence avec un lit, et rien d’autre', () => {
  assert.deepEqual(homeOf({}).at, { 'mur-g': 'bed:bois' });
  const s = {}; saveCat(s, 'Neko', {}, '2026-12-22');
  assert.deepEqual(homeOf(moveHome(s)).at, { 'mur-g': 'bed:bois' });
  assert.ok(!s.lib.back2);
});

test('les zones ne se chevauchent pas, et le chat garde un passage devant', () => {
  const all = Object.entries(ZONES).map(([k, z]) => [k, [z.x0, z.x1, z.z0, z.z1]]);
  all.push(['passage', [-2.3, 1, 1, 1.6]]);
  all.forEach(([a, p], i) => all.slice(i + 1).forEach(([b, q]) => assert.ok(!(p[0] < q[1] && q[0] < p[1] && p[2] < q[3] && q[2] < p[3]), a + ' / ' + b)));
  // chaque meuble tient quelque part, et toujours dans sa zone
  for (const c of AISLES[0].cats) if (c.place) for (const k of Object.keys(c.items)) {
    const id = c.id + ':' + k, ok = spotsFor({ at: {}, win: 'c' }, id);
    assert.ok(ok.length, id);
    for (const z of ok) { const f = footprint(z, { ...itemOf(id), cat: c.id }), Z = ZONES[z]; assert.ok(f[0] >= Z.x0 - 0.01 && f[1] <= Z.x1 + 0.01 && f[2] >= Z.z0 - 0.01 && f[3] <= Z.z1 + 0.01, id + ' ' + z); }
  }
  assert.equal(fits({ cat: 'bed', w: 4.2, d: 2.4, tall: true }, 'fond-c', 'c'), false); // rien de haut devant la fenêtre
  assert.equal(fits({ cat: 'sofa', w: 3, d: 1.7 }, 'coin-g', 'c'), false); // les coins : petits meubles seulement
});

test('placer, déplacer, remplacer, ranger ; la fenêtre bouge ; les couleurs se choisissent', () => {
  const s = { lib: { own: { 'sofa:club': 1, 'table:bureau': 1, 'obj:globe': 1, 'store:haute': 1 } } };
  assert.equal(install(s, 'obj:radio', 'mur-d'), false); // pas à toi
  assert.equal(install(s, 'obj:globe', 'mur-d'), false); // aucun meuble pour le porter
  assert.ok(install(s, 'table:bureau', 'mur-d') && install(s, 'obj:globe', 'mur-d'));
  assert.deepEqual(homeOf(s).on, { 'mur-d': 'obj:globe' });
  assert.ok(install(s, 'table:bureau', 'centre')); // déplacé : l'objet est rangé
  assert.deepEqual([homeOf(s).at.centre, homeOf(s).at['mur-d'], homeOf(s).on['mur-d']], ['table:bureau', undefined, undefined]);
  assert.ok(install(s, 'sofa:club', 'centre')); // remplacé : la table est rangée
  assert.equal(homeOf(s).at.centre, 'sofa:club');
  assert.ok(!Object.values(homeOf(s).at).includes('table:bureau'));
  putAway(s, 'bed:bois');
  assert.equal(homeOf(s).at['mur-g'], undefined); // même le lit se range
  assert.ok(install(s, 'store:haute', 'fond-g'));
  assert.equal(canMoveWindow(homeOf(s), 'g'), false); // un meuble haut cache la travée
  assert.ok(moveWindow(s, 'd'));
  assert.equal(homeOf(s).win, 'd');
  assert.equal(install(s, 'store:haute', 'fond-d'), false); // plus devant la fenêtre
  assert.ok(setTint(s, 'store:haute', 'sauge') && !setTint(s, 'sofa:club', 'rose'));
  assert.equal(homeOf(s).tint['store:haute'], 'sauge');
  assert.deepEqual(wearOf(tryHome(homeOf(s), 'hat:paille')), { hat: 'paille' });
  assert.equal(tryHome(homeOf(s), 'sofa:club', 'fond-c').at['fond-c'], 'sofa:club');
});

test('chaque ancien article est repris : prix exact, ou échange contre un vêtement du même défi', () => {
  for (const c of CATS) {
    if (['wall', 'land', 'obj'].includes(c.id)) continue;
    for (const [k, it] of Object.entries(c.items)) {
      const id = c.id + ':' + k;
      if (it.price) assert.equal(REFUND[id], it.price, id);
      if (it.ch) assert.equal(itemOf(SWAP[id]).ch, it.ch, id);
    }
  }
  for (const id of Object.keys(REFUND2)) assert.equal(itemOf(id), null, id + ' a bien quitté la boutique');
});

test('la pièce et chaque article se dessinent, dans tous les aménagements', () => {
  const sound = (x, why) => assert.ok(!/NaN|undefined|null|Infinity/.test(x.replace(/data:image[^"]+/g, '')), why); // le texte d'une image peut contenir n'importe quelles lettres
  const all = { win: 'g', at: { 'fond-c': 'bed:cabane', 'fond-d': 'sofa:griffe', 'mur-g': 'table:bureau', 'mur-d': 'store:buffet', centre: 'table:ronde', 'coin-g': 'floor:laine', 'coin-d': 'floor:gamelle' }, on: { 'mur-g': 'obj:aquarium', centre: 'obj:maneki' }, tint: {} };
  const La = freeOf(all);
  for (const ph of ['day', 'dusk', 'night']) { sound(drawn(homeOf({}), layoutOf({}), ph), ph); sound(drawn(all, La, ph), ph); sound(pieceArt('table:ronde', La.at['table:ronde'], { phase: ph }).svg, ph); }
  for (const c of AISLES[0].cats) if (c.id !== 'land') for (const k of Object.keys(c.items)) sound(itemSvg(c.id + ':' + k), c.id + k);
  for (const z of Object.keys(ZONES)) for (const id of ['bed:baldaquin', 'sofa:banane', 'table:verre', 'store:classique', 'floor:arbre']) if (fits({ ...itemOf(id), cat: id.split(':')[0] }, z, 'c')) sound(drawn({ win: 'c', at: { [z]: id }, on: {}, tint: {} }, freeOf({ win: 'c', at: { [z]: id }, on: {} }), 'day'), id + z);
  assert.ok(anchorsOf(La.at)['table:ronde'].top[1] > 1);
});

test('tout est traduit en russe et en anglais', async () => {
  const keys = new Set([...STAGES, ...Object.values(ZONES).map((p) => p.label), ...Object.values(PLACES.appart.bays).map((p) => p.label), ...Object.values(TINTS).flatMap((x) => Object.values(x).map((p) => p.label))]);
  for (const w of Object.values(WORKS)) keys.add(w.label);
  for (const a of AISLES) { keys.add(a.label); for (const c of a.cats) { keys.add(c.label); for (const it of Object.values(c.items)) { keys.add(it.label); if (it.desc) keys.add(it.desc); } } }
  for (const f of ['cat/Room', 'cat/HomeCard', 'cat/Shop', 'cat/BossShelf', 'cat/TryOutfit', 'cat/Fitting', 'cat/Party', 'cat/Guide', 'cat/Life', 'screens/Bonsai', 'screens/Today', 'components/discipline', 'components/WeekRecap', 'components/YearRecap', 'components/Intro']) {
    const src = readFileSync(new URL('../src/' + f + '.js', import.meta.url), 'utf8');
    for (const m of src.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    for (const m of src.matchAll(/\btn\([^']*'[^']*', '([^']*)'/g)) keys.add(m[1]);
    // Les textes rangés dans des tableaux : diapositives, besoins, profils de l'année.
    for (const m of src.matchAll(/(?:title|body|tip): '((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
    for (const m of src.matchAll(/\[(?:'\w+', )?'([^']+)', '([^']+)'(?:, '([^']+)')?\]/g)) if (/[a-zé]{3}/i.test(m[1]) && !/^#/.test(m[1])) m.slice(f === 'cat/Guide' ? 1 : 1).forEach((x) => x && !/^\w+$/.test(x) && keys.add(x));
  }
  for (const l of ['ru', 'en']) {
    const dict = Object.values(await import('../src/lang/' + l + '.js'))[0];
    assert.deepEqual([...keys].filter((k) => dict[k] == null), [], l);
  }
});

test('la récompense de chaque défi existe et porte le nom du défi', () => {
  const src = readFileSync(new URL('../src/challenges.js', import.meta.url), 'utf8');
  const all = [...src.matchAll(/id: '(\w+)'.*reward: '([^']+)'/g)];
  assert.equal(all.length, 16);
  for (const [, id, reward] of all) assert.equal(itemOf(reward).ch, id);
});

test('on peut tout retirer, même le lit : la pièce reste vide et le chat dort sur le tapis', async () => {
  const S = { cat: {}, lib: { own: {}, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } } };
  putAway(S, 'bed:bois');
  const h = homeOf(S);
  assert.deepEqual(h.at, {});
  const L = { at: {}, wall: {}, win: { u: 0, v: 2.75 }, mute: false };
  for (const ph of ['day', 'dusk', 'night']) assert.ok(!/NaN|undefined/.test(drawn(h, L, ph)));
  for (const hr of [3, 8, 12.5, 14, 15, 19]) { const a = goalAt(hr, { at: {}, rug: null, win: L.win }); assert.ok(Number.isFinite(a.x + a.y + a.z), String(hr)); assert.equal(a.y, 0, 'sans meuble, il reste au sol à ' + hr + ' h'); }
  // le lit revient quand on veut, à n'importe quelle place libre
  assert.ok(install(S, 'bed:bois', 'mur-d'));
  assert.equal(homeOf(S).at['mur-d'], 'bed:bois');
});
