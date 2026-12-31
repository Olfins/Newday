// La place que prend un chapeau autour de la tête, en unités du chat (hats.js) : side, sa demi-largeur ; brim, de combien il dépasse devant le museau. De quoi
// éloigner un peu deux chats qui se penchent l'un vers l'autre. Module pur ; ces mesures sont vérifiées sur les vraies formes dans scripts/duo.test.mjs.
import { dress } from './draw.js';
const SIZES = { bonnet: [40, 0], paille: [47, 0], beret: [48, 0], casquette: [37, 14], bob: [49, 2], melon: [43, 0], hautforme: [30, 0], bandeau: [41, 0], diplome: [34, 0], fleurs: [37, 0], couronne: [28, 0], homburg: [44, 0], fedora: [49, 1], bibi: [33, 0], detective: [36, 9], cloche: [42, 0], canotier: [46, 0], capeline: [55, 4], casque: [42, 0], capitaine: [33, 3] };
export function hatRoom(wear) { const o = dress(wear || {}), hat = o.hat && o.hat !== 'none' ? o.hat : null, s = hat && (SIZES[hat] || [46, 4]); return { on: !!hat, side: s ? s[0] : 0, brim: s ? s[1] : 0 }; }
