// Les calculs des animations de l'interface (sans dessin, testés dans scripts/anim.test.mjs). Les composants : components/fx.js.

// Écraser puis étirer (squash and stretch) : le volume reste à peu près le même, l'un s'élargit quand l'autre se tasse.
export const SQUASH = { at: [0, 0.3, 0.6, 0.82, 1], x: [1, 1.2, 0.9, 1.04, 1], y: [1, 0.82, 1.12, 0.97, 1] };

// L'arrivée des cartes l'une après l'autre : 45 ms entre deux, et jamais plus de 7 pas d'attente.
export const riseDelay = (i) => Math.min(7, Math.max(0, i)) * 45;

// Une trajectoire en arc de from à to (courbe de Bézier) : le point de contrôle est décalé sur le côté (side : -1, 0 ou 1).
export function arc(from, to, side = 1, n = 12) {
  const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
  const bend = Math.min(130, 40 + Math.hypot(to.x - from.x, to.y - from.y) * 0.3);
  const c = { x: mx + side * bend, y: my - bend * 0.25 };
  const at = Array.from({ length: n + 1 }, (_, i) => i / n);
  const q = (a, b, d) => at.map((v) => (1 - v) * (1 - v) * a + 2 * v * (1 - v) * b + v * v * d);
  return { at, x: q(from.x, c.x, to.x), y: q(from.y, c.y, to.y) };
}

// Le compteur à rouleaux (odometer) : ce que chaque caractère fait défiler pour passer d'un texte à l'autre.
// Rend null si autre chose que les nombres change (« 1 restante » -> « 2 restantes »). Un caractère fixe : { c } ;
// un rouleau : { c, reel }, les chiffres dans l'ordre où ils passent ; up : vrai si le nombre monte.
export function rollPlan(from, to) {
  const a = String(from), b = String(to), mask = (s) => s.replace(/\d+/g, '#');
  if (a === b || mask(a) !== mask(b)) return null;
  const olds = a.match(/\d+/g) || [], out = [];
  let k = 0;
  for (const part of b.match(/\d+|\D/g) || []) {
    if (!/\d/.test(part)) { out.push({ c: part }); continue; }
    const old = olds[k++], up = +part >= +old, was = old.padStart(part.length, ' ').slice(-part.length);
    [...part].forEach((c, i) => {
      if (was[i] === c) { out.push({ c }); return; }
      const reel = [was[i] === ' ' ? '' : was[i]];
      let d = was[i] === ' ' ? (up ? 0 : 9) : (+was[i] + (up ? 1 : 9)) % 10;
      if (was[i] === ' ') d = +c; // (un chiffre qui apparaît : il entre directement)
      while (d !== +c) { reel.push(String(d)); d = (d + (up ? 1 : 9)) % 10; }
      reel.push(c);
      out.push({ c, reel, up });
    });
  }
  return out;
}

// L'effet « génie » : la fenêtre (box) sort du point touché (from). Un filet étroit d'abord, qui s'allonge puis s'élargit.
export function genie(from, box) {
  const dx = from.x - (box.x + box.width / 2), dy = from.y - (box.y + box.height / 2);
  return {
    at: [0, 0.35, 0.7, 1],
    x: [dx, dx * 0.72, dx * 0.16, 0],
    y: [dy, dy * 0.5, dy * 0.08, 0],
    sx: [0.04, 0.2, 0.8, 1],
    sy: [0.04, 0.55, 0.96, 1],
  };
}

// Le tour d'un rectangle arrondi : la lueur en parcourt exactement un.
export const perimeter = (w, h, r) => 2 * (w + h - 4 * r) + 2 * Math.PI * r;
