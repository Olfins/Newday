// Les couleurs des bilans (semaine et année), tirées de l'ancien feuillage du bonsaï : un vert doux,
// plus vif quand la période a été régulière (health de 0 à 1).
import { LEAVES } from '../bonsai/items';
import { mute } from '../bonsai/lofi';

const mixHex = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

export function leafColors(leaf, health = 0.8) {
  const L = LEAVES[leaf] || LEAVES.vert;
  const h = Math.max(0, Math.min(1, health));
  return {
    main: mute(mixHex('#9A9550', L.main, h)),
    shade: mute(mixHex('#6E6A37', L.shade, h)),
    light: mute(mixHex('#B8B26C', L.light, h)),
    petals: L.petals || mute(mixHex('#B8B26C', L.light, h)),
  };
}
