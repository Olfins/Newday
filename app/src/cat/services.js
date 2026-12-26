// Les deux services payants du chat : changer son apparence, changer son prénom. On ne paie que ce qui change vraiment, et
// un service se rachète à chaque usage (il ne va donc pas dans s.lib.own). Module pur, testé dans scripts/services.test.mjs.
// Les écrans : ServiceUi.js (les deux boutons), Creator.js (l'apparence), Passport.js (le prénom).
// purse(S) : ce qu'on peut dépenser (bonsai/coins.js wallet, passé par l'appelant). T : le jour des prix (fetes.js) ; sans lui, ceux de base.
import { priceOf } from '../fetes.js';
import { catOf, cleanName, colorsOf, eyesOf, lookOf } from './catalog.js';

export const LOOK_PRICE = 100;
export const NAME_PRICE = 50;
export const SERVICES = [
  { id: 'look', label: 'Changement esthétique', price: LOOK_PRICE, desc: 'Nouveau pelage, nouveaux yeux, même appétit.' },
  { id: 'name', label: 'Changement de prénom', price: NAME_PRICE, desc: 'Des papiers en règle, tamponnés d’un coup de patte.' },
];

const [LOOK, NAME] = SERVICES;

// Ce qu'une apparence donne à voir : « Assortie », ou la même couleur choisie à la main, c'est le même chat.
const seen = (o) => { const l = lookOf(o); return JSON.stringify({ ...l, mark: 0, nose: 0, eyeR: 0, colors: colorsOf(l), eyes: eyesOf(l) }); };
// Ce qu'il faudra payer pour cette apparence, ou pour ce prénom : 0 si rien ne change.
export const lookDue = (S, look, T) => { const cat = catOf(S); return cat && seen(look) !== seen(cat.look) ? priceOf(LOOK, T) : 0; };
export const nameDue = (S, name, T) => { const cat = catOf(S), n = cleanName(name); return cat && n && n !== cleanName(cat.name) ? priceOf(NAME, T) : 0; };

// Payer et changer d'un coup (dans update, sur la copie reçue) : le solde est revérifié à ce moment-là. Renvoie ce qui a été
// payé : 0 si rien ne change (un second appui ne trouve plus rien à changer), -1 s'il manque des pièces.
function serve(s, due, purse, change) {
  if (!due) return 0;
  if (!(purse(s) >= due)) return -1;
  Object.assign(s.cat, change);
  s.coins.spent = (s.coins.spent || 0) + due;
  return due;
}
export const changeLook = (s, look, purse, T) => serve(s, lookDue(s, look, T), purse, { look: lookOf(look) });
export const changeName = (s, name, purse, T) => serve(s, nameDue(s, name, T), purse, { name: cleanName(name) });
