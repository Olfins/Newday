// Disposition de l'écran Jour : quelles cartes, dans quel ordre, lesquelles masquées.
// Réglage gardé dans les données (S.lay = { order: [ids], hide: [ids] }), donc synchronisé.
// Règles pures (sans import), testées dans scripts/layout.test.mjs.

// Les cartes, dans l'ordre par défaut. half : petite carte, deux par ligne quand elles se suivent.
export const DAY_CARDS = [
  { id: 'habits', label: 'Habitudes du jour' },
  { id: 'todo', label: 'À faire' },
  { id: 'now', label: 'Maintenant' },
  { id: 'exams', label: 'Examens' },
  { id: 'review', label: 'Bilan de la semaine' },
  { id: 'gym', label: 'Salle', half: true },
  { id: 'mood', label: 'Humeur', half: true },
  { id: 'sleep', label: 'Sommeil', half: true },
  { id: 'score', label: 'Score', half: true },
  { id: 'challenges', label: 'Défis de discipline' },
  { id: 'quote', label: 'Pensée du jour' },
  { id: 'schedule', label: 'Programme' },
];
const BY_ID = Object.fromEntries(DAY_CARDS.map((c) => [c.id, c]));

// Dans le design « Univers », qui n'a jamais rangé son écran voit d'abord celles-ci. Ce n'est pas un choix : rien n'est enregistré.
export const UNIVERS_FIRST = ['habits', 'schedule', 'todo'];

// Toutes les cartes connues, dans l'ordre choisi (les nouvelles cartes viennent à leur place par défaut, à la fin).
// first : celles qui passent devant tant qu'aucun ordre n'a été choisi.
export function dayOrder(lay, first = null) {
  const chosen = ((lay && lay.order) || []).filter((id) => BY_ID[id]), saved = chosen.length || !first ? chosen : first;
  const seen = new Set(saved);
  const order = [...saved, ...DAY_CARDS.map((c) => c.id).filter((id) => !seen.has(id))];
  const hide = new Set((lay && lay.hide) || []);
  return order.map((id) => ({ ...BY_ID[id], hide: hide.has(id) }));
}

// Monte (dir = -1) ou descend (dir = 1) une carte. Renvoie un nouveau réglage.
export function moveCard(lay, id, dir, first) {
  const order = dayOrder(lay, first).map((c) => c.id);
  const i = order.indexOf(id);
  const j = i + dir;
  if (i >= 0 && j >= 0 && j < order.length) [order[i], order[j]] = [order[j], order[i]];
  return { order, hide: [...((lay && lay.hide) || [])] };
}

// Masque ou réaffiche une carte.
export function toggleCard(lay, id, first) {
  const hide = [...((lay && lay.hide) || [])];
  const i = hide.indexOf(id);
  if (i >= 0) hide.splice(i, 1); else hide.push(id);
  return { order: dayOrder(lay, first).map((c) => c.id), hide };
}

// Range les cartes à afficher en lignes : deux petites cartes qui se suivent partagent une ligne.
export function rows(cards) {
  const out = [];
  for (let i = 0; i < cards.length; i++) {
    const a = cards[i], b = cards[i + 1];
    if (BY_ID[a.id] && BY_ID[a.id].half && b && BY_ID[b.id] && BY_ID[b.id].half) { out.push([a, b]); i++; }
    else out.push([a]);
  }
  return out;
}
