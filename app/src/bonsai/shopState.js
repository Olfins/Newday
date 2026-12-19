// La vitrine de la boutique, sans dessin : ce que la pièce montre pendant un essai, et l'état
// du bouton de chaque carte. Module pur, testé dans scripts/shopState.test.mjs.

// La pièce telle qu'on la voit pendant un essai : l'installation, avec l'objet essayé à sa place.
// trying : { cat, k } ou null. Rien n'est acheté ni installé.
export function lookOf(setup, trying) {
  return trying ? { ...setup, [trying.cat]: trying.k } : setup;
}

// L'état du bouton d'une carte.
// installed : déjà dans la pièce ; install : possédé ; locked : défi pas encore gagné ;
// confirm : 2e appui pour acheter ; buy : achetable ; short : il manque `missing` pièces.
export function cardState({ item, has, on, coins, asking }) {
  if (has) return { kind: on ? 'installed' : 'install' };
  if (item.ch) return { kind: 'locked' };
  if (coins < item.price) return { kind: 'short', missing: item.price - coins };
  return { kind: asking ? 'confirm' : 'buy' };
}

// Ce que le lecteur d'écran annonce pour une carte : l'action (ou le nom), la phrase d'ambiance,
// puis les états (installé, offert, défi…). Les morceaux vides sont omis.
export function cardLabel({ action, desc, notes = [] }) {
  return [action, desc, ...notes].filter(Boolean).map((x) => String(x).replace(/\.$/, '')).join('. ');
}
