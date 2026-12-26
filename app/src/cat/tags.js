// Les étiquettes de prix posées sur les articles à l'essai, dans la pièce (useRoom.js). Rien que du calcul, testé dans
// scripts/fetes.test.mjs. Une étiquette : { id, x, y, tw }, son milieu, son bas et sa largeur, en points.
const STEP = 20; // d'une étiquette à celle du dessus : sa hauteur (18), et un peu d'air
const TOP = 22; // la plus haute reste dans la pièce
const END = 6; // deux bouts ronds peuvent se toucher : ils sont vides

// was : l'ancien prix, barré devant le nouveau (0 hors promo).
export const tagWidth = (n, was) => 26 + 7 * String(n).length + (was ? 7 + 7 * String(was).length : 0);

// Deux étiquettes se couvriraient : celle de devant (la plus basse) garde sa place, l'autre monte juste au-dessus.
export function apart(tags) {
  const done = [];
  for (const g of [...tags].sort((a, b) => b.y - a.y)) {
    for (const q of done.filter((d) => Math.abs(d.x - g.x) < (d.tw + g.tw) / 2 - END).sort((a, b) => b.y - a.y)) if (Math.abs(q.y - g.y) < STEP) g.y = q.y - STEP;
    g.y = Math.max(TOP, g.y); done.push(g);
  }
  return tags;
}
