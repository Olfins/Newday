// Les étiquettes de prix posées sur les articles à l'essai, dans la pièce (useRoom.js). Rien que du calcul, testé dans
// scripts/fetes.test.mjs. Une étiquette : { id, x, y, tw }, son milieu, son bas et sa largeur, en points.
const STEP = 20; // d'une étiquette à celle du dessus : sa hauteur (18), et un peu d'air
const TOP = 22, SIDE = 4; // elle reste dans la pièce : la plus haute, et les trois autres bords
const END = 6; // deux bouts ronds peuvent se toucher : ils sont vides
const CAP = 9; // le rayon de ces bouts
const KNOB = 16 + CAP + 1; // du milieu d'un bouton (tourner, retirer : 16 de rayon) au milieu d'une étiquette, avec un peu d'air

// was : l'ancien prix, barré devant le nouveau (0 hors promo).
export const tagWidth = (n, was) => 26 + 7 * String(n).length + (was ? 7 + 7 * String(was).length : 0);

// Un prix se lit toujours en entier. De la plus basse (celle de devant) à la plus haute, chacune garde sa place si elle est
// libre ; sinon elle prend la plus proche : au-dessus, plutôt qu'au-dessous où elle cacherait son meuble, ou à côté quand la
// pile devient haute. Le meuble qu'on déplace (last) passe après les autres : leurs étiquettes ne bougent pas devant lui.
// w, h : la pièce ; knobs : les boutons autour du meuble choisi, [x, y], posés par-dessus ; top : rien plus haut (ses
// couleurs y sont).
export function apart(tags, { w = Infinity, h = Infinity, knobs = [], top = TOP, last = null } = {}) {
  const done = [];
  for (const g of [...tags].sort((a, b) => (a.id === last) - (b.id === last) || b.y - a.y)) {
    const near = (x) => Math.max(g.tw / 2 + SIDE, Math.min(w - g.tw / 2 - SIDE, x)), at = near(g.x), from = Math.max(top, g.y);
    let best = { x: at, y: from, cost: Infinity };
    for (const x of [at, near(at - g.tw), near(at + g.tw)]) {
      // les hauteurs déjà prises à cet endroit : par les autres étiquettes, et par les boutons (ronds, comme ses bouts)
      const taken = done.filter((q) => Math.abs(q.x - x) < (q.tw + g.tw) / 2 - END).map((q) => [q.y - STEP, q.y + STEP]);
      for (const [kx, ky] of knobs) { const d = Math.max(0, Math.abs(kx - x) - g.tw / 2 + CAP), r = Math.sqrt(KNOB ** 2 - d ** 2); if (r > 0) taken.push([ky + CAP - r, ky + CAP + r]); }
      for (const y of [from, ...taken.flat()]) {
        const cost = 1.5 * Math.abs(x - at) + (y > from ? 3 * (y - from) : from - y);
        if (cost < best.cost && y >= top && y <= h - SIDE && taken.every(([a, b]) => y <= a || y >= b)) best = { x, y, cost };
      }
    }
    g.x = best.x; g.y = best.y; done.push(g);
  }
  return tags;
}
