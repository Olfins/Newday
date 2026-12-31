// Les fêtes de fin d'année 2026 : un cadeau de 250 pièces, une seule fois par personne, et toute la boutique à moitié prix,
// jusqu'au 5 janvier 2027 inclus. Ce qu'on paie est toujours ce qu'on lit ; les prix de base et les remboursements ne bougent pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cardState } from '../src/bonsai/shopState.js';
import * as cart from '../src/cat/cart.js';
import { BASE_LOOK } from '../src/cat/catalog.js';
import { findSpot, layoutOf } from '../src/cat/free.js';
import { AISLES, homeOf, itemOf, moveHome, REFUND, REFUND2 } from '../src/cat/home.js';
import * as outfit from '../src/cat/outfit.js';
import { changeLook, changeName, lookDue, LOOK_PRICE, nameDue, NAME_PRICE, SERVICES } from '../src/cat/services.js';
import { FETES, feteOn, giftDue, lastDay, openGift, priceOf, wasOf } from '../src/fetes.js';
import { apart, tagWidth } from '../src/cat/tags.js';

const J4 = '2027-01-04', J5 = '2027-01-05', J6 = '2027-01-06';
const copy = (o) => JSON.parse(JSON.stringify(o));
const purse = (s) => (s.coins ? s.coins.past - (s.coins.spent || 0) : 0);
const all = AISLES.flatMap((a) => a.cats).flatMap((c) => Object.keys(c.items).map((k) => itemOf(c.id + ':' + k)));
const sold = all.filter((it) => it.price > 0);
// Un joueur : son chat, des habitudes, un examen, quelques achats, et des pièces (il en a déjà dépensé 40).
const player = (coins = 600) => ({
  h: [{ id: 'h1', n: 'Lire', c: 'tete' }], d: { '2026-12-21': ['h1'] }, x: [{ n: 'Droit civil', d: '2027-01-11' }], u: 7,
  cat: { name: 'Mochi', since: '2026-11-02', guided: 1, look: { ...BASE_LOOK } },
  coins: { past: coins + 40, spent: 40, thru: '2027-01-03' },
  lib: { own: { 'sofa:velours': 'a', 'table:basse': 'b', 'top:rouge': 'c' }, set: { top: 'rouge' }, tint: {}, room: { win: 'c', at: { 'mur-g': 'bed:bois' }, on: {} } },
});

// ---- Les dates ----
test('du 26 décembre au 5 janvier inclus ; le 6, tout s’arrête seul', () => {
  assert.deepEqual([FETES.to, FETES.gift, FETES.cut], [J5, 250, 50]);
  for (const T of ['2026-12-26', '2026-12-31', '2027-01-01', J4, J5]) assert.equal(feteOn(T), true, T);
  for (const T of ['2026-12-25', J6, '2027-12-26', '', null, undefined]) assert.equal(feteOn(T), false, String(T));
  assert.deepEqual([J4, J5, J6].map(lastDay), [false, true, false]);
});

test('le module ne lit jamais l’horloge', () => {
  assert.doesNotMatch(fs.readFileSync(new URL('../src/fetes.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''), /Date|today|now\(/);
});

// ---- Le cadeau ----
test('le cadeau attend jusqu’au 5 janvier inclus, plus le 6', () => {
  const s = player();
  assert.deepEqual([J4, J5, J6].map((T) => giftDue(s, T)), [true, true, false]);
  const late = player(), was = copy(late);
  assert.equal(openGift(late, J6), 0); assert.deepEqual(late, was, 'trop tard : rien ne change');
});

test('ouvrir : 250 pièces et la marque, écrites ensemble ; rien d’autre ne bouge', () => {
  for (const T of [J4, J5]) {
    const s = player(), was = copy(s);
    assert.equal(openGift(s, T), 250);
    assert.deepEqual(s, { ...was, coins: { ...was.coins, past: was.coins.past + 250 }, gifts: { noel2026: T } });
    assert.equal(giftDue(s, T), false);
  }
});

test('un double appui, ou une deuxième ouverture un autre jour, ne donne rien de plus', () => {
  const s = player(); assert.equal(openGift(s, J4), 250); const was = copy(s);
  assert.equal(openGift(s, J4), 0); assert.equal(openGift(s, J5), 0);
  assert.deepEqual(s, was); assert.equal(purse(s), 850);
});

test('un nouvel utilisateur sans banque attend la sienne, puis reçoit son cadeau comme les autres', () => {
  const s = { ...player(), coins: undefined }, was = copy(s);
  assert.equal(giftDue(s, J4), false); assert.equal(openGift(s, J4), 0); assert.deepEqual(copy(s), was);
  assert.equal(giftDue(null, J4), false);
  s.coins = { past: 0, spent: 0, thru: '2027-01-03' };
  assert.equal(openGift(s, J4), 250); assert.equal(s.coins.past, 250);
});

test('synchro : la marque voyage avec les pièces, l’autre appareil ne propose plus rien', () => {
  const phone = player(); openGift(phone, J4);
  let laptop = player(); assert.equal(giftDue(laptop, J4), true, 'avant de recevoir les données');
  laptop = copy(phone); const was = copy(laptop);
  assert.equal(giftDue(laptop, J4), false); assert.equal(openGift(laptop, J4), 0); assert.deepEqual(laptop, was);
});

test('sauvegarde restaurée : jamais deux fois 250 pièces dans les mêmes données', () => {
  const s = player(), before = copy(s); openGift(s, J4); const after = copy(s);
  assert.equal(giftDue(copy(after), J5), false, 'une copie d’après le cadeau garde la marque');
  const back = copy(before); assert.equal(openGift(back, J5), 250); // une copie d'avant : ni la marque, ni les pièces
  assert.equal(purse(back), purse(after), 'le même solde qu’avant de restaurer');
});

test('un autre cadeau déjà reçu reste noté', () => {
  const s = { ...player(), gifts: { autre: '2026-06-01' } }; openGift(s, J5);
  assert.deepEqual(s.gifts, { autre: '2026-06-01', noel2026: J5 });
});

// ---- Les prix ----
test('le 5 janvier, chaque article en vente est à exactement la moitié ; le 6, à son prix de base', () => {
  assert.equal(sold.length, 173 + COUNT);
  for (const it of sold) {
    assert.equal(priceOf(it, J5) * 2, it.price, it.id); assert.equal(wasOf(it, J5), it.price, it.id);
    for (const T of [J6, '2026-12-25', undefined]) { assert.equal(priceOf(it, T), it.price, it.id + ' ' + T); assert.equal(wasOf(it, T), 0, it.id + ' ' + T); }
  }
});

test('une collection ajoutée d’ici là en profite aussi ; un prix impair s’arrondit vers le bas', () => {
  assert.equal(priceOf({ id: 'top:nouveau', price: 90 }, J4), 45); assert.equal(priceOf({ price: 25 }, J5), 12); assert.equal(priceOf({ price: 25 }, J6), 25);
});

test('ce qui est offert ou se gagne avec un défi ne change pas', () => {
  for (const it of all.filter((x) => !x.price)) for (const T of [J5, J6]) { assert.equal(priceOf(it, T), 0, it.id); assert.equal(wasOf(it, T), 0, it.id); }
  assert.deepEqual(cardState({ item: { ch: 'medit' }, has: false, on: false, coins: 9999, T: J5 }), { kind: 'locked' });
});

test('« Il manque » suit le prix du jour', () => {
  const at = (coins, T) => cardState({ item: { price: 300 }, has: false, on: false, coins, T });
  assert.deepEqual([at(120, J5), at(149, J5), at(150, J5)], [{ kind: 'short', missing: 30 }, { kind: 'short', missing: 1 }, { kind: 'buy' }]);
  assert.deepEqual(at(150, J6), { kind: 'short', missing: 150 });
});

// ---- Payer ----
// Les trois caisses : ce qu'elles affichent (la somme, et ce qu'on économise), et ce qu'elles prennent.
const room = (s) => {
  const L = layoutOf(s), d = copy(cart.draftOf(homeOf(s), L));
  for (const [id, near] of [['floor:arbre', { x: 0, z: 3 }], ['obj:cactus', { x: -3, z: 5 }], ['store:buffet', { x: 3, z: 6 }]]) d.L.at[id] = findSpot(d.L.at, id, near);
  d.set.wall = 'briques';
  return d;
};
const dress = (s) => ['hat:casque', 'top:xxl', 'legs:baggy', 'feet:skate', 'neck:soie'].reduce(outfit.touch, outfit.outfitOf(homeOf(s)));
const TILLS = {
  'le panier des meubles': { base: 420 + 70 + 180 + 320, shown: (s, T) => { const b = cart.billOf(s, room(s), purse, T); return [b.total, b.saved]; }, pay: (s, T) => cart.pay(s, T, room(s), purse), again: 0 },
  'le panier des vêtements': { base: 80 + 110 + 140 + 140 + 220, shown: (s, T) => { const b = outfit.billOf(s, dress(s), purse, T); return [b.total, b.saved]; }, pay: (s, T) => outfit.pay(s, T, ['hat:casque', 'top:xxl', 'legs:baggy', 'feet:skate', 'neck:soie'].reduce((d, id) => (outfit.isOn(d, id) ? d : outfit.touch(d, id)), outfit.outfitOf(homeOf(s))), purse), again: 0 },
  'l’apparence': { base: 100, shown: (s, T) => [lookDue(s, { ...s.cat.look, fur: 'noir' }, T), 100 - lookDue(s, { ...s.cat.look, fur: 'noir' }, T)], pay: (s, T) => changeLook(s, { ...s.cat.look, fur: 'noir' }, purse, T), again: 0 },
  'le prénom': { base: 50, shown: (s, T) => [nameDue(s, 'Miso', T), 50 - nameDue(s, 'Miso', T)], pay: (s, T) => changeName(s, 'Miso', purse, T), again: 0 },
};
for (const [name, till] of Object.entries(TILLS)) {
  test(name + ' : on paie exactement ce qui est affiché, à moitié prix jusqu’au 5, au prix de base le 6', () => {
    for (const [T, total] of [[J4, till.base / 2], [J5, till.base / 2], [J6, till.base]]) {
      const s = player(2000), before = purse(s);
      assert.deepEqual(till.shown(s, T), [total, till.base - total], T);
      assert.equal(till.pay(s, T), total, T); assert.equal(before - purse(s), total, T + ' : le solde baisse de ce qui était affiché');
    }
  });
  test(name + ' : le solde juste suffisant passe et tombe à zéro ; une pièce de moins, rien ne change', () => {
    for (const [T, total] of [[J5, till.base / 2], [J6, till.base]]) {
      const rich = player(total); assert.equal(till.pay(rich, T), total, T); assert.equal(purse(rich), 0, T);
      const poor = player(total - 1), was = copy(poor); assert.equal(till.pay(poor, T), -1, T); assert.deepEqual(poor, was, T);
    }
  });
  test(name + ' : un double appui ne fait payer qu’une fois', () => {
    const s = player(2000); assert.equal(till.pay(s, J5), till.base / 2); const left = purse(s);
    assert.equal(till.pay(s, J5), till.again); assert.equal(purse(s), left);
  });
}

test('minuit passe pendant un essayage : on paie le prix du jour où on l’a ouvert, celui qui est affiché', () => {
  const s = player(2000), d = room(s); assert.equal(cart.billOf(s, d, purse, J5).total, 495);
  assert.equal(cart.pay(s, J6, d, purse, J5), 495); assert.equal(purse(s), 2000 - 495); assert.equal(s.lib.own['floor:arbre'], J6, 'acheté le 6');
  const o = player(2000), w = dress(o); assert.equal(outfit.billOf(o, w, purse, J5).total, 345);
  assert.equal(outfit.pay(o, J6, w, purse, J5), 345); assert.equal(purse(o), 2000 - 345); assert.equal(o.lib.own['top:xxl'], J6);
});

test('le panier dit, pour chaque article, son prix du jour et celui d’avant', () => {
  const s = player(), line = (T) => cart.cartOf(s, room(s), T).find((l) => l.id === 'store:buffet');
  assert.deepEqual(line(J5), { id: 'store:buffet', price: 90, was: 180 }); assert.deepEqual(line(J6), { id: 'store:buffet', price: 180 });
  assert.deepEqual(outfit.cartOf(s, dress(s), J5).find((l) => l.id === 'top:xxl'), { id: 'top:xxl', price: 55, was: 110 });
});

// ---- Ce qui ne bouge pas ----
// Les prix de base, relevés avant la promo (b7f597f).
const BASE = {
  bed: { futon: 150, barreaux: 260, cabane: 420, baldaquin: 650, nuage: 900 },
  sofa: { velours: 260, pouf: 120, banane: 300, angle: 380, griffe: 340, club: 280, chesterfield: 950 },
  table: { basse: 140, bureau: 220, ronde: 280, verre: 520 }, store: { classique: 220, buffet: 180, haute: 340 },
  floor: { laine: 60, gamelle: 80, coussin: 120, griffoir: 140, plante: 150, panier: 180, lampadaire: 240, arbre: 420 },
  obj: { souris: 40, cactus: 70, livres: 90, cadre: 110, lampe: 180, bocal: 160, radio: 220, globe: 220, pendule: 260, boule: 300, maneki: 480, aquarium: 650 },
  duvet: { lin: 180, sauge: 220, carreaux: 280, etoiles: 340 }, rug: { jute: 160, raye: 200, persan: 380 },
  wall: { vert: 120, bordeaux: 120, lambris: 200, raye: 220, larges: 240, ocre: 260, boisclair: 280, metro: 300, briques: 320, washi: 320, beton: 340, fleuri: 380, chats: 450, etoile: 600 },
  land: { foret: 50, ferme: 50, montagne: 50, mer: 50, chine: 50, noel: 50, ville: 50, paris: 120, neige: 120 },
  hat: { bonnet: 180, sapin: 180, paille: 220, beret: 240, casquette: 160, bob: 170, melon: 320, hautforme: 520, homburg: 380, fedora: 400, bibi: 340, detective: 340, cloche: 300, canotier: 300, capeline: 340, casque: 80 },
  top: { rouge: 240, foret: 240, bleu: 260, marin: 280, tshirt: 120, mariniere: 150, tshirtjaune: 130, chemise: 200, bucheron: 230, veste: 320, costume: 480, smoking: 900, croisee: 560, gilet: 340, tailleur: 560, velours: 720, bal: 860, tweed: 540, blazer: 540, pois: 480, xxl: 110, bowling: 120, mini: 90, capuche: 140 },
  legs: { jean: 200, pantalon: 220, velours: 240, short: 140, shortbleu: 150, raye: 260, galon: 280, knickers: 320, plissee: 300, blanc: 240, baggy: 140, travail: 120, parachute: 150, shortlong: 120 },
  feet: { baskets: 180, basketsbleues: 180, bottes: 200, bottescuir: 280, chaussons: 120, boucles: 340, babies: 320, escarpins: 360, brogues: 320, bottines: 340, bicolores: 360, skate: 140, plateforme: 150 },
  neck: { clochette: 100, noeud: 140, rouge: 160, moutarde: 160, bandana: 130, bandanableu: 130, cravate: 180, perles: 260, soie: 220, riviere: 420, lavalliere: 200, audio: 80 },
  glasses: { laiton: 200, noires: 200, ecaille: 260, monocle: 300, aviateur: 280, papillon: 260 },
  bag: { sacoche: 220, dos: 260, tote: 150, mallette: 460, minaudiere: 380, docteur: 420, panier: 240, sardines: 120, planche: 180 },
  suit: { abeille: 600, grenouille: 600, dinosaure: 700, chevalier: 800, licorne: 750, astronaute: 1200, opera: 1400, capitaine: 1000, palace: 850, folles: 1100 },
};
// Les articles arrivés depuis, à leur prix de base.
const SINCE = {
  rug: { dunes: 340, natte: 260, jardin: 210, galet: 140, cadre: 360, halo: 290, galerie: 190, lune: 110, vague: 380, soleil: 230, dormeur: 240, patte: 90 },
  obj: { gres: 110, papier: 170, fruits: 80, equilibre: 200, torsade: 90, plateau: 130, serrelivres: 140, penseur: 480, champignon: 160, bougies: 60, tulipes: 90 },
  sol: { olivier: 240, tresse: 160, plaids: 130, arc: 450, vasenoir: 180, paravent: 290, lanterne: 120 },
  mur: { tenture: 190, assiettes: 150, miroir: 240, applique: 160, affiche: 90, etagere: 220 },
};
const COUNT = Object.values(SINCE).reduce((n, l) => n + Object.keys(l).length, 0);
test('les nouveaux articles sont au prix convenu, et à moitié prix pendant la promo', () => {
  for (const [c, l] of Object.entries(SINCE)) for (const [k, n] of Object.entries(l)) { const it = itemOf(c + ':' + k); assert.equal(it.price, n, it.id); assert.equal(priceOf(it, J5), n / 2, it.id); assert.equal(priceOf(it, J6), n, it.id); assert.equal((BASE[c] || {})[k], undefined, it.id); }
});
test('les prix de base n’ont pas bougé : l’article garde le sien, même pendant la promo', () => {
  const lines = Object.entries(BASE).flatMap(([c, l]) => Object.entries(l).map(([k, n]) => [c + ':' + k, n]));
  assert.equal(lines.length, 173); assert.equal(lines.reduce((n, l) => n + l[1], 0), 51940);
  for (const [id, n] of lines) { priceOf(itemOf(id), J5); assert.equal(itemOf(id).price, n, id); }
  assert.deepEqual([LOOK_PRICE, NAME_PRICE, ...SERVICES.map((x) => x.price)], [100, 50, 100, 50]);
});

test('les anciens achats se remboursent toujours au prix plein', () => {
  const own = Object.fromEntries([...Object.keys(REFUND), ...Object.keys(REFUND2)].map((id) => [id, '2026-11-28'])), s = { coins: { past: 20000, spent: 15000 }, lib: { own, set: {} } };
  moveHome(s);
  assert.deepEqual([s.lib.back.n, s.lib.back2.n, s.coins], [8300, 1570, { past: 20000, spent: 15000 - 8300 - 1570 }]);
});

// Un écran qui lirait it.price afficherait un prix qu'on ne paie pas.
test('l’écran et le paiement ne connaissent qu’un seul calcul du prix : fetes.js', () => {
  const read = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const f of ['cat/Shop.js', 'cat/Fitting.js', 'cat/TryRoom.js', 'cat/TryOutfit.js', 'cat/ServiceUi.js', 'cat/Creator.js', 'cat/Passport.js', 'cat/PriceTag.js']) assert.doesNotMatch(read(f), /\b(it|item|x|i)\.price\b|\b(LOOK|NAME)_PRICE\b/, f);
  for (const f of ['cat/cart.js', 'cat/outfit.js', 'cat/services.js', 'bonsai/shopState.js']) assert.match(read(f), /priceOf|lineOf/, f);
});

// ---- Les étiquettes de prix dans la pièce : plus larges avec l'ancien prix barré ----
const tag = (id, x, y, n, was) => ({ id, x, y, tw: tagWidth(n, was) });
const covers = (a, b) => Math.abs(a.x - b.x) < (a.tw + b.tw) / 2 - 6 && Math.abs(a.y - b.y) < 18; // (18 : leur hauteur ; 6 : leurs bouts ronds, vides)
test('dans la pièce, deux étiquettes ne se couvrent jamais ; celle de devant ne bouge pas', () => {
  const l = apart([tag('floor', 199, 151, 90, 180), tag('sofa', 187, 163, 110, 220), tag('obj', 195, 187, 30, 60), tag('table', 195, 197, 20, 40), tag('bed', 135, 185, 75, 150), tag('store', 295, 198, 60, 120)]);
  l.forEach((a, i) => l.slice(i + 1).forEach((b) => assert.ok(!covers(a, b), a.id + ' et ' + b.id)));
  assert.deepEqual(l.map((g) => g.id), ['floor', 'sofa', 'obj', 'table', 'bed', 'store'], 'le même ordre');
  assert.equal(l.find((g) => g.id === 'table').y, 197); assert.equal(l.find((g) => g.id === 'store').y, 198); assert.equal(l.find((g) => g.id === 'bed').y, 185, 'frôler n’est pas couvrir');
});
test('des étiquettes déjà séparées ne bougent pas ; tout en haut, elles restent dans la pièce', () => {
  const l = [tag('a', 60, 100, 75, 150), tag('b', 200, 100, 75, 150), tag('c', 60, 140, 75, 150)], y = l.map((g) => g.y);
  assert.deepEqual(apart(l).map((g) => g.y), y);
  assert.ok(apart([tag('a', 60, 30, 75), tag('b', 62, 26, 75), tag('c', 64, 24, 75)]).every((g) => g.y >= 20));
});
// Tourner et retirer, autour du meuble choisi : deux ronds de 16 points de rayon, posés par-dessus les étiquettes.
const under = (g, [x, y]) => Math.hypot(Math.max(0, Math.abs(x - g.x) - g.tw / 2 + 9), y - (g.y - 9)) < 16 + 9;
test('un bouton du meuble choisi ne cache jamais un prix : l’étiquette s’écarte, juste ce qu’il faut', () => {
  // (relevé sur un téléphone : la croix cachait le 5 de « 75 »)
  const knobs = [[149, 200], [227, 173]], l = [tag('futon', 192, 170, 75, 150), tag('sofa', 152, 190, 60, 120)], was = l.map((g) => g.y);
  assert.ok(under(l[0], knobs[1]) && under(l[1], knobs[0]), 'cachées au départ');
  apart(l, { knobs });
  for (const g of l) for (const q of knobs) assert.ok(!under(g, q), g.id);
  l.forEach((g, i) => assert.ok(g.y < was[i] && was[i] - g.y < 14, g.id + ' monte de ' + (was[i] - g.y)));
  // presque entière sous le bouton : elle descend un peu, au lieu de l'enjamber
  const [low] = apart([tag('a', 100, 130, 75, 150)], { knobs: [[100, 101]] });
  assert.ok(!under(low, [100, 101]) && low.y > 130 && low.y < 137, String(low.y));
});
const inRoom = (g, w, h, top) => g.y >= top && g.y <= h && g.x - g.tw / 2 >= 0 && g.x + g.tw / 2 <= w;
test('où que soient les boutons, chaque prix reste lisible, dans la pièce, et sous les couleurs du meuble choisi', () => {
  let s = 7; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + ((s % 10007) / 10007) * (b - a); };
  for (let k = 0; k < 600; k++) {
    const [w, h] = k % 4 ? [366, 275] : [274, 206], l = Array.from({ length: 1 + (k % 8) }, (_, i) => tag('m' + i, rnd(0, w), rnd(24, h - 20), 75, k % 3 ? 150 : 0)), knobs = [[rnd(24, w - 24), rnd(24, h - 24)], [rnd(24, w - 24), rnd(24, h - 24)]].slice(0, k % 3), top = k % 2 ? 22 : 72;
    apart(l, { w, h, knobs, top });
    l.forEach((a, i) => { assert.ok(inRoom(a, w, h, top), 'hors de la pièce, cas ' + k); knobs.forEach((q) => assert.ok(!under(a, q), 'sous un bouton, cas ' + k)); l.slice(i + 1).forEach((b) => assert.ok(!covers(a, b), 'l’une sur l’autre, cas ' + k)); });
  }
});
test('pendant qu’on déplace un meuble, les étiquettes des autres ne bougent pas : la sienne s’écarte', () => {
  const others = () => [tag('lit', 123, 194, 75, 150), tag('table', 187, 208, 20, 40), tag('pouf', 190, 170, 60, 120), tag('canapé', 283, 186, 150, 300)], seen = new Set();
  for (let x = 60; x <= 320; x += 2) {
    const l = [...others(), tag('pelote', x, 206 + 4 * Math.sin(x / 9), 30, 60)]; apart(l, { w: 366, h: 274.5, last: 'pelote' });
    seen.add(l.slice(0, 4).map((g) => Math.round(g.x) + ',' + Math.round(g.y)).join(' ')); l.forEach((a, i) => l.slice(i + 1).forEach((b) => assert.ok(!covers(a, b), a.id + ' et ' + b.id + ', à ' + x)));
  }
  assert.equal(seen.size, 1, 'elles ont bougé');
});
test('quinze articles à l’essai sur un tout petit téléphone : aucun prix ne sort de la pièce, ni n’en cache un autre', () => {
  // (leurs places, relevées dans l'app à 320 points de large, un cadre choisi)
  const w = 274, h = 205.5, knobs = [[224, 64]], l = [[101, 115, 90], [192, 111, 190], [140, 114, 150], [153, 135, 70], [137, 146, 30], [92, 144, 75], [189, 97, 170], [137, 153, 20], [32, 160, 60], [132, 128, 110], [212, 154, 60], [145, 130, 35], [151, 142, 45], [75, 149, 260], [190, 50, 55]].map(([x, y, n]) => tag('à ' + n, x, y, n, 2 * n));
  apart(l, { w, h, knobs });
  l.forEach((a, i) => { assert.ok(inRoom(a, w, h, 22), a.id + ' hors de la pièce'); assert.ok(!under(a, knobs[0]), a.id + ' sous la croix'); l.slice(i + 1).forEach((b) => assert.ok(!covers(a, b), a.id + ' et ' + b.id)); });
});
