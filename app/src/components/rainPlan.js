// Le plan de la pluie de pièces (sans dessin) : combien de pièces tombent, d'où, à quel rythme.
// Tout vient de rng('pluie' + gain + numéro de la pluie) : reproductible, mais chaque pluie est différente.
import { rng } from '../bonsai/lofi.js';

// k : le numéro de la pluie depuis l'ouverture de l'app (deux pluies de suite ne se ressemblent pas).
export function rainPlan(amount, width, k = 0) {
  const r = rng('pluie' + amount + ':' + k);
  const n = Math.max(4, Math.min(10, Math.round(amount / 6)));
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    x: r() * Math.max(0, width - 30),
    delay: i * 140 + r() * 220,
    dur: 1800 + r() * 800,
    size: 20 + r() * 10,
    sway: (r() < 0.5 ? -1 : 1) * (6 + r() * 6),
  }));
}
