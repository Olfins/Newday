// La place de la pièce sur l'écran Chat : toute la largeur d'un téléphone ; sur un grand écran, une colonne au milieu, aussi large que
// possible sans couper la pièce. Module pur, testé dans scripts/univers.test.mjs.
import { tallFor } from '../cat/view.js';

const WIDE = 640, SHOW = 560, LEAST = 300; // (SHOW : sur un grand écran, on garde au moins ça de hauteur sous l'horizon, en unités de la pièce)
// w, h : la place libre, en pixels ; top : ce que l'en-tête couvre. Rend { w, format }, ou null (trop peu de hauteur : un téléphone couché) :
// la pièce garde alors son format de toujours, dans une page qui défile.
export function roomFor(w, h, top) {
  let rw = Math.min(w, WIDE), f = tallFor(rw, h, top);
  if (w <= 480 && f) return { w, format: f };
  while (rw > LEAST && !(f && f.H - f.HY >= SHOW)) { rw -= 4; f = tallFor(rw, h, top); }
  return f && rw > LEAST ? { w: rw, format: f } : null;
}
