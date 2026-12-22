// La caméra de la pièce : la perspective de roomArt.js, et son inverse (de l'écran vers la pièce). Module pur.
// x : gauche/droite (−6,6 à 6,6), y : hauteur, z : profondeur (0 devant, 8 au mur du fond).
// L'œil est en (0, EYE, −D) ; l'écran fait W × H unités de dessin.
export const W = 560, H = 420, EYE = 5.6, D = 8, F = 368, HY = 150, CX = 280, XW = 6.6, ZB = 8;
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
