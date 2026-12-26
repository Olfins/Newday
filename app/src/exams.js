// Les examens (s.x) : { n: nom, d: 'AAAA-MM-JJ', s: '09:00' }. L'heure est facultative : sans heure, il n'y a pas de champ s du tout,
// comme dans les examens notés avant elle. Un appareil resté sur l'ancienne version garde l'heure sans la montrer.
//
// Un examen n'a pas d'identifiant : on le retrouve par ce qu'il contient, jamais par sa place, que le tri et la synchro changent.
// Le jour T vient toujours de l'appelant : ce module ne lit jamais l'horloge.

// L'ordre : par date, puis par heure ; sans heure, à la fin de son jour.
const rank = (x) => x.d + (x.s || '99');
const inOrder = (a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0);

const same = (a, b) => a.n === b.n && a.d === b.d && (a.s || '') === (b.s || '');
export const findExam = (s, was) => s.x.findIndex((x) => same(x, was));

export function addExam(s, n, d, hour) {
  s.x.push(hour ? { n, d, s: hour } : { n, d });
  s.x.sort(inOrder);
}

// Passé : sa date ne change plus. Il a déjà rapporté ses pièces (bonsai/coins.js), et ailleurs il les rapporterait une deuxième fois.
// Un jour déjà mis à la banque compte comme passé, même si le téléphone revient à la veille (un voyage, une horloge réglée).
export const isPast = (s, x, T) => x.d < T || !!(s.coins && s.coins.thru && x.d <= s.coins.thru);

// Ce qui empêche d'enregistrer : 'name' (pas de nom), 'date' (un examen à venir déplacé dans le passé), sinon null.
export function examError(s, was, next, T) {
  if (!next.n.trim()) return 'name';
  return next.d !== was.d && next.d < T && !isPast(s, was, T) ? 'date' : null;
}

// Corrige l'examen qui était was : son nom, sa date (s'il est à venir) et son heure (vide : retirée).
// false : il n'existe plus, ou la correction est refusée ; rien n'a changé.
export function editExam(s, was, next, T) {
  const x = s.x[findExam(s, was)];
  if (!x || examError(s, was, next, T)) return false;
  x.n = next.n.trim();
  if (!isPast(s, x, T)) x.d = next.d;
  if (next.s) x.s = next.s; else delete x.s;
  s.x.sort(inOrder);
  return true;
}

export function removeExam(s, was) {
  const i = findExam(s, was);
  if (i >= 0) s.x.splice(i, 1);
  return i >= 0;
}

// Les examens d'aujourd'hui et des jours qui viennent, dans l'ordre.
export const upcoming = (S, T) => (S.x || []).filter((x) => x.d >= T).sort(inOrder);

// Le programme d'un jour. ev : les événements sans heure, puis tout ce qui a une heure ; un examen s'y lit comme un événement (type 'ex',
// l'examen lui-même dans x), avant un cours qui commence en même temps. ex : les examens sans heure, à la fin de leur jour.
export function dayItems(S, k) {
  const all = S.x.filter((x) => x.d === k).sort(inOrder);
  const ev = [...all.filter((x) => x.s).map((x) => ({ t: x.n, s: x.s, ty: 'ex', x })), ...(S.ev[k] || []).map((e, i) => ({ ...e, i }))];
  return { ev: ev.sort((a, b) => (a.s || '').localeCompare(b.s || '')), ex: all.filter((x) => !x.s) };
}
