// Le plan de la pluie de pièces (sans dessin) : combien de pièces tombent, d'où, à quel rythme.
// Tout vient de rng('pluie' + gain) : un même gain donne toujours la même pluie, douce et lente.
import { rng } from '../bonsai/lofi.js';

export function rainPlan(amount, width) {
  const r = rng('pluie' + amount);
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
