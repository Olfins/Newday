// La catégorie de chaque habitude (h.c), obligatoire. Elle décidera de l'état du chat.
// Module pur, testé dans scripts/categories.test.mjs. Les icônes sont dans components/CategoryPicker.js.
export const CATEGORIES = [
  { id: 'sport', label: 'Sport' },
  { id: 'tete', label: 'Intellectuel' },
  { id: 'repas', label: 'Nutrition' },
  { id: 'soin', label: 'Soin' },
  { id: 'autre', label: 'Autre' },
];
export const isCategory = (id) => CATEGORIES.some((c) => c.id === id);
export const categoryOf = (h) => (h && isCategory(h.c) ? h.c : 'autre');

// Une proposition d'après le nom, en français, russe et anglais. Seulement une aide : l'utilisateur valide.
const HINTS = [
  ['soin', /dent|skin|peau|visage|douche|hygi|cr[eè]me|cheveu|soin|brosse|зуб|кож|лиц|душ|крем|волос|уход|teeth|shower|floss|face/i],
  ['repas', /repas|meal|manger|mange|fruit|l[ée]gume|eau\b|boire|vitamine|cuisin|sucre|petit.d[ée]j|еда|вода|воды|пить|фрукт|овощ|витамин|завтрак|готов|water|vegetable|vitamin|sugar|cook|breakfast/i],
  ['sport', /salle|gym|sport|muscu|cour(ir|se)|marche|v[ée]lo|yoga|natation|[ée]tire|pompe|зал|спорт|бег|ходьб|йога|плава|трениров|растяж|run|walk|bike|swim|stretch|workout|push.?up/i],
  ['tete', /lire|lecture|livre|[ée]tud|r[ée]vis|cours\b|langue|apprend|[ée]cri|code|anki|чита|чтени|книг|учеб|учи|язык|урок|писа|read|book|study|learn|language|writ|cod(e|ing)/i],
];
export const guessCategory = (name) => { const x = HINTS.find(([, re]) => re.test(name || '')); return x ? x[0] : 'autre'; };

// Anciennes données : les habitudes sans catégorie passent en « Autre », et l'app propose de les trier (s.sortHabits).
export function migrateCategories(s) {
  let n = 0;
  s.h.forEach((h) => { if (!isCategory(h.c)) { h.c = 'autre'; n++; } });
  if (n) s.sortHabits = 1;
}
export function setCategory(s, id, c) {
  const h = s.h.find((x) => x.id === id);
  if (h && isCategory(c)) h.c = c;
}
