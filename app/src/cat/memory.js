// Ce dont le chat se souvient sur cet appareil : ses dernières phrases, pour ne pas se répéter, et ses visites au tableau de tâches
// (boardVisit.js, boardTalk.js), même après avoir fermé l'app. Rien ici n'est synchronisé : ce n'est pas un changement de la personne. Les
// phrases sont gardées sans les noms ({x}), les tâches par leur identifiant seulement.
// Module pur, testé dans scripts/speech.test.mjs et scripts/visits.test.mjs ; la lecture et l'écriture sont dans useVoice.js.
export const SAID = 40;
export const DAILY = 4, GAP = 4 * 60000; // quatre visites au tableau par jour, au plus ; et au moins quatre minutes entre deux
const TOUR = 200, texts = (x, n) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string').slice(-n) : []), word = (x) => (typeof x === 'string' ? x : null);
// dit : ses phrases ; tab : { j (le jour), n (ses visites ce jour-là), at (la dernière, en millisecondes), cit (les tâches dont il a parlé ce
// jour-là), tour (toutes, la dernière à la fin), der (celle de la dernière fois, ou null), fin (sa dernière façon de regarder) }.
export function readMemory(text) {
  let o = null; try { o = JSON.parse(text); } catch (e) { /* une mémoire neuve */ }
  const b = (o && typeof o.tab === 'object' && o.tab) || {};
  return { dit: texts(o && o.dit, SAID), tab: { j: word(b.j), n: Number.isInteger(b.n) && b.n > 0 ? b.n : 0, at: Number.isFinite(b.at) ? b.at : 0, cit: texts(b.cit, TOUR), tour: texts(b.tour, TOUR), der: word(b.der), fin: word(b.fin) } };
}
// Il vient de dire cette phrase (la dernière de la liste est la plus récente).
export const remember = (m, text) => ({ ...m, dit: [...m.dit.filter((x) => x !== text), text].slice(-SAID) });

// ---- Ses visites au tableau ----
const onDay = (m, T) => (m.tab.j === T ? m.tab : { ...m.tab, j: T, n: 0, cit: [] });
export const leftToday = (m, T) => Math.max(0, DAILY - onDay(m, T).n);
// Combien de millisecondes encore avant la prochaine (l'horloge du téléphone a pu reculer : on n'attend jamais plus de GAP).
export const waitFor = (m, now) => (m.tab.at > now ? 0 : Math.max(0, m.tab.at + GAP - now));
// Il est devant (look : sa façon de regarder), puis il en a parlé (id : de cette tâche ; null : du tableau).
export const visited = (m, T, now, look) => { const b = onDay(m, T); return { ...m, tab: { ...b, n: b.n + 1, at: now, fin: look } }; };
export const cited = (m, T, id) => { const b = onDay(m, T), put = (L) => [...L.filter((x) => x !== id), id].slice(-TOUR); return { ...m, tab: id ? { ...b, cit: put(b.cit), tour: put(b.tour), der: id } : { ...b, der: null } }; };
