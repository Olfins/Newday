// L'essayage d'une tenue complète : ce que le chat porte à l'écran, le panier, puis le paiement en une seule fois.
// Module pur, testé dans scripts/outfit.test.mjs. L'écran : TryOutfit.js. Les meubles, eux : cart.js et TryRoom.js.
//
// La tenue essayée (d, le brouillon) : une clé par rayon, { hat, top, legs, feet, neck, glasses, bag, suit } ; « none » : rien.
// Un costume entier cache les morceaux sans les oublier : s'il s'en va, ils reviennent.
// Rien n'est enregistré pendant l'essai : la vraie tenue et les pièces de monnaie ne changent qu'en payant.
// purse(S) : ce qu'on peut dépenser (bonsai/coins.js wallet, passé par l'appelant). T : le jour des prix (fetes.js), comme dans cart.js.
import { hasItem, homeOf, install, itemOf, undressed, WEAR_PARTS } from './home.js';
import { buyable, buyAll, lineOf, sumUp } from './cart.js';

export const CLOTHES = [...WEAR_PARTS, 'suit'];
const EMPTY = 'none', OTHER = { top: 'legs', legs: 'top' };

// Le brouillon de départ : ce que le chat porte (home : homeOf(S)).
export const outfitOf = (home) => Object.fromEntries(CLOTHES.map((c) => [c, home[c]]));
// Ce qu'on voit sur lui, dans l'ordre des rayons : le costume seul, ou ses morceaux.
export const wornOf = (d) => (d.suit !== EMPTY ? ['suit'] : WEAR_PARTS).filter((c) => d[c] !== EMPTY).map((c) => c + ':' + d[c]);
export const isOn = (d, id) => wornOf(d).includes(id);

// Une seule jupe à la fois (home.js, undressed) : le rayon c, choisi en dernier, garde la sienne.
const oneSkirt = (d, c) => { const o = undressed(d, c); return o ? { ...d, [o]: EMPTY } : d; };
// Toucher un article : il s'essaie, à la place de celui du même rayon ; s'il est déjà sur le chat, il s'enlève.
// Choisir un morceau ôte le costume entier.
export function touch(d, id) {
  const it = itemOf(id), c = it && it.cat.id;
  if (!CLOTHES.includes(c)) return d;
  return oneSkirt({ ...d, ...(c === 'suit' ? null : { suit: EMPTY }), [c]: isOn(d, id) ? EMPTY : it.k }, c);
}
// Retirer un article du panier : ce que le chat portait là au départ (d0) revient, avec la jupe ou la robe qu'il avait remplacée.
export function giveBack(d, d0, id) {
  const [c, k] = id.split(':'); if (d[c] !== k) return d;
  return skirtBack({ ...d, [c]: d0[c] }, d, d0, c);
}
// next : la tenue où le rayon c est revenu à celui de was ; sa jupe (dans d) avait vidé l'autre rayon : lui aussi revient.
function skirtBack(next, d, was, c) {
  const o = undressed({ ...d, [OTHER[c]]: was[OTHER[c]] }, c), out = o && d[o] === EMPTY ? { ...next, [o]: was[o] } : next;
  return OTHER[c] ? oneSkirt(out, OTHER[c]) : out;
}

// Les articles à payer : ce que le chat porte à l'écran et qui n'est pas encore à toi. [{ id, price, was }]
export const cartOf = (S, d, T) => wornOf(d).map(itemOf).filter((it) => buyable(it) && !hasItem(S, it.id)).map((it) => lineOf(it, T));
export const billOf = (S, d, purse, T) => sumUp(cartOf(S, d, T), purse(S));
// Les vêtements à l'essai qui se gagnent (un défi, ou la dernière étape du chat) et ne sont pas encore à toi : ils ne se
// paient pas, et ne se gardent pas.
export const lockedOf = (S, d) => wornOf(d).filter((id) => { const it = itemOf(id); return !!it && !it.price && !hasItem(S, id); });

// Ce que le chat portera une fois le panier payé : ce qui est à toi. Là où ce n'est pas le cas (un défi pas encore gagné,
// un essai caché sous un costume), ce qu'il portait avant revient.
export function keptOf(S, d) {
  const paid = cartOf(S, d).map((l) => l.id), was = outfitOf(homeOf(S));
  const next = Object.fromEntries(CLOTHES.map((c) => { const id = c + ':' + d[c]; return [c, hasItem(S, id) || paid.includes(id) ? d[c] : was[c]]; }));
  return ['top', 'legs'].reduce((n, c) => (n[c] === d[c] ? n : skirtBack(n, d, was, c)), next);
}
// Y a-t-il quelque chose à enregistrer (ou à perdre en quittant) ? On compare ce qui se voit.
export const changed = (S, d) => wornOf(keptOf(S, d)).join() !== wornOf(outfitOf(homeOf(S))).join();

// Payer (dans update, sur la copie reçue) : tout est vérifié avant le moindre changement, puis tout est fait d'un coup.
// Renvoie ce qui a été payé, ou -1 si rien n'a changé. Ce qui est déjà à toi ne se paie jamais : un second appui ne trouve
// plus rien à payer. day : le jour des prix affichés (cart.js pay).
export function pay(s, T, d, purse, day = T) {
  const bill = billOf(s, d, purse, day), next = keptOf(s, d);
  if (bill.left < 0) return -1;
  buyAll(s, T, bill.lines);
  CLOTHES.forEach((c) => install(s, c + ':' + next[c])); // (le costume en dernier : poser un morceau l'ôterait)
  return bill.total;
}
