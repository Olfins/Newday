// Le passage au design « Univers » : tout le monde y passe une fois, même ceux qui en avaient choisi un autre. L'ancien choix est
// gardé de côté, et le passage est noté : ensuite, le design choisi dans Réglages est respecté pour toujours.
// Tout reste sur l'appareil, hors de S. Module pur (la réserve est donnée par l'appelant), testé dans scripts/univers.test.mjs.
export const CHOICE = 'newday.palette'; // le design choisi (theme.js THEME_KEY)
export const BEFORE = 'newday.palette.avant'; // celui d'avant le passage
export const PASSED = 'newday.univers'; // le passage est fait
export const UNIVERS = 'univers';

// Le design à l'ouverture. store : { getItem, setItem } (AsyncStorage).
// L'ordre compte : si l'app est coupée en route, le passage reprend à la prochaine ouverture sans rien perdre.
export async function designAtStart(store) {
  const was = await store.getItem(CHOICE);
  if (await store.getItem(PASSED)) return was || UNIVERS;
  if (was && was !== UNIVERS) await store.setItem(BEFORE, was);
  await store.setItem(CHOICE, UNIVERS);
  await store.setItem(PASSED, '1');
  return UNIVERS;
}
