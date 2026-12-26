// Les fêtes de fin d'année 2026 : un cadeau de pièces dans une enveloppe (components/Envelope.js), et toute la boutique à moitié
// prix (cat/Shop.js, cat/Fitting.js, cat/ServiceUi.js). Les dates et les règles des deux sont ici, et nulle part ailleurs.
// Rien ici ne lit l'horloge : T est le jour (« AAAA-MM-JJ »), donné par l'appelant. Après le dernier jour, tout s'arrête seul.
// Module pur, testé dans scripts/fetes.test.mjs.

// from, to : le premier et le dernier jour, compris ; gift : les pièces du cadeau ; cut : la remise, en %.
export const FETES = { from: '2026-12-26', to: '2027-01-05', gift: 250, cut: 50 };
export const feteOn = (T) => !!T && T >= FETES.from && T <= FETES.to;
export const lastDay = (T) => T === FETES.to;

// ---- La boutique ----
// Ce que coûte un article (ou un service) le jour T. C'est le seul calcul du prix : l'écran et le paiement passent tous par lui.
// it.price reste le prix de base, jamais modifié. Ce qui n'a pas de prix (offert, gagné avec un défi) n'en a toujours pas : 0.
export function priceOf(it, T) {
  const base = (it && it.price) || 0;
  return feteOn(T) ? Math.floor((base * (100 - FETES.cut)) / 100) : base;
}
// Le prix d'avant, à barrer à côté du nouveau ; 0 si rien n'a baissé.
export const wasOf = (it, T) => (it && priceOf(it, T) < it.price ? it.price : 0);

// ---- Le cadeau ----
// Une seule fois par personne : la marque (s.gifts.noel2026, le jour où l'enveloppe a été ouverte) et les pièces s'écrivent
// ensemble ; elles voyagent donc ensemble dans la synchro et dans la sauvegarde. Il faut déjà une banque (s.coins) : celle d'un
// nouvel utilisateur se crée d'abord (bonsai/coins.js).
export const giftDue = (S, T) => !!S && !!S.coins && feteOn(T) && !(S.gifts && S.gifts.noel2026);
// (dans update) Ouvrir l'enveloppe. Renvoie les pièces reçues : 0 si elle était déjà ouverte.
export function openGift(s, T) {
  if (!giftDue(s, T)) return 0;
  s.gifts = { ...s.gifts, noel2026: T };
  s.coins.past += FETES.gift;
  return FETES.gift;
}
