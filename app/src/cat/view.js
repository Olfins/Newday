// La caméra de la pièce : la perspective de roomArt.js, et son inverse (de l'écran vers la pièce). Module pur.
// x : gauche/droite (−6,6 à 6,6), y : hauteur, z : profondeur (0 devant, 8 au mur du fond).
// L'œil est en (0, EYE, −D) ; l'écran fait W × H unités de dessin. Le format est un réglage : BASE, celui de toujours, et tallFor, toute
// la hauteur d'un téléphone (le design « Univers »). Une seule pièce est vivante à la fois : chacune prend le sien (setFormat) avant de
// calculer quoi que ce soit, et ce module donne toujours les mesures du format en cours. Ce qui est enregistré (free.js) n'en dépend pas.
export const XW = 6.6, ZB = 8;
export const BASE = { W: 560, H: 420, EYE: 5.6, D: 8, F: 368, HY: 150 };
export let W = BASE.W, H = BASE.H, EYE = BASE.EYE, D = BASE.D, F = BASE.F, HY = BASE.HY, CX = W / 2;
let now = BASE; const ears = [];
export const formatNow = () => now;
export function setFormat(f = BASE) { if (f === now) return false; now = f; ({ W, H, EYE, D, F, HY } = f); CX = W / 2; for (const g of ears) g(f); return true; }
export const onFormat = (g) => { ears.push(g); g(now); }; // des mesures qui en découlent (depth.js)
// La pièce sur toute la hauteur : w × h pixels ; top : ce que l'en-tête couvre, en haut. L'œil recule et la focale s'allonge : le chat et
// les meubles gardent leur taille, et un meuble posé devant, contre un mur de côté, reste dans l'image (on n'en voit jamais moins de la moitié). SKY : ce qu'il faut entre l'en-tête et l'horizon pour voir la fenêtre et sa tringle ; AIR : au-delà,
// trop de plafond ; FOOT à FLOOR : ce qu'on montre sous l'horizon (plus bas que FLOOR, il n'y a plus de sol). null : trop peu de hauteur, la pièce garde son format de toujours.
export const TALL = { W: 560, EYE: 5.6, D: 16, F: 808, FOOT: 627, FLOOR: 735, SKY: 136, AIR: 222, LEAST: 430 };
export function tallFor(w, h, top = 0) {
  const u = TALL.W / w, H2 = Math.round(h * u), HY2 = Math.round(Math.max(top * u + TALL.SKY, Math.min(H2 - TALL.FOOT, Math.max(top * u + TALL.AIR, H2 - TALL.FLOOR))));
  return w > 0 && H2 - HY2 >= TALL.LEAST ? { W: TALL.W, H: H2, EYE: TALL.EYE, D: TALL.D, F: TALL.F, HY: HY2 } : null;
}
export const k = (z) => F / (z + D);
export const pr = (x, y, z) => [CX + x * k(z), HY + (EYE - y) * k(z)];
// Le point du plan horizontal y = h vu en (sx, sy) : [x, z], ou null s'il est derrière l'horizon.
export function onPlane(sx, sy, h = 0) {
  const kk = (sy - HY) / (EYE - h);
  if (!(kk > 0.2)) return null;
  return [(sx - CX) / kk, F / kk - D];
}
// Le point d'un mur vu en (sx, sy) : 'b' (fond, z = 8), 'l' (gauche, x = −6,6), 'r' (droite, x = 6,6).
// Renvoie { u, v } dans le repère du mur (fond : u = x ; côtés : u = z ; v = y), ou null.
export function onWall(w, sx, sy) {
  if (w === 'b') { const kk = k(ZB); return { u: (sx - CX) / kk, v: EYE - (sy - HY) / kk }; }
  const x = w === 'l' ? -XW : XW;
  // sx = CX + x·k(z) → k(z) = (sx − CX) / x
  const kk = (sx - CX) / x;
  if (!(kk > 0.2)) return null;
  return { u: F / kk - D, v: EYE - (sy - HY) / kk };
}
// Un point d'un mur dans la pièce.
export const wallPt = (w, u, v) => (w === 'b' ? [u, v, ZB] : [w === 'l' ? -XW : XW, v, u]);
