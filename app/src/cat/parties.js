// Il change d'âge : ça se fête, une seule fois (l'écran : Party.js). Son âge se calcule à partir de l'historique, comme toujours
// (stages.js) ; on garde seulement la dernière fête vue, s.cat.feted. À la mise à jour, un joueur déjà avancé n'en voit donc
// qu'une, celle de son âge du moment, et décocher puis recocher une habitude ne la fait pas revenir. Module pur, testé dans
// scripts/grow.test.mjs.
import { catOf } from './catalog.js';
import { AGES, ageOf } from './stages.js';

const seen = (S) => { const n = S.cat.feted; return Number.isInteger(n) && n > 0 ? n : 0; };
// La fête à montrer à l'étape st : le rang de son âge (dans AGES), ou 0.
export const partyOf = (S, st) => { const a = catOf(S) ? AGES.indexOf(ageOf(st)) : 0; return a > 0 && a > seen(S) ? a : 0; };
// (dans update) la fête est finie.
export function celebrated(s, a) { if (s.cat) s.cat.feted = Math.max(seen(s), a); }
// Ce qu'on montre avant : lui, au début de l'âge qu'il quitte ; le boss se souvient du tout petit chaton.
export const beforeOf = (a) => (a === 3 ? 0 : 2 * (a - 1));
