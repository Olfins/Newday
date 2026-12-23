// Les images clés d'un petit mouvement (Fly.web.js). Un mouvement : une valeur v va de 0 à 1 en dur ms, après une attente
// (delay) à chaque passage, à l'allure ease ; move dit ce qu'elle déplace : { x, y (px), rotate (degrés), scaleX, scaleY,
// opacity }, chacun un nombre fixe, ou [[les v], [les valeurs]]. Module pur, testé dans scripts/window.test.mjs.
const sin = (t) => 1 - Math.cos((t * Math.PI) / 2);
export const EASE = { linear: (t) => t, out: (t) => 1 - (1 - t) * (1 - t), inout: (t) => (t < 0.5 ? sin(t * 2) / 2 : 1 - sin((1 - t) * 2) / 2) };
const PARTS = [['x', (n) => `translateX(${n}px)`], ['y', (n) => `translateY(${n}px)`], ['rotate', (n) => `rotate(${n}deg)`], ['scaleX', (n) => `scaleX(${n})`], ['scaleY', (n) => `scaleY(${n})`]];
const r4 = (n) => Math.round(n * 1e4) / 1e4;

// La valeur d'une part quand v vaut v.
export function valueAt(p, v) {
  if (!Array.isArray(p)) return p; const [xs, ys] = p; let i = 1; while (i < xs.length - 1 && v > xs[i]) i++;
  return ys[i - 1] + ((ys[i] - ys[i - 1]) * (v - xs[i - 1])) / (xs[i] - xs[i - 1]);
}
// Quand v vaut x (f ne fait que monter).
function when(f, x) { let a = 0, b = 1; if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (f(m) < x) a = m; else b = m; } return (a + b) / 2; }
// D'un bord à l'autre de la vue (large de wide) : ce qui la traverse part et finit caché, même quand le paysage a glissé de pad
// d'un côté ou de l'autre ; slow : le trajet s'allonge, il prend d'autant plus de temps.
export function crossing(size, wide, pad = 0, dx = 0) { const a = -size - 4, b = wide + 20; return { from: a - pad + dx, to: b + pad + dx, slow: (b - a + 2 * pad) / (b - a) }; }
export function keysOf(move, { dur, delay = 0, ease = 'linear' }) {
  const f = EASE[ease], all = delay + dur, ts = new Set([0, 1]);
  // les tournants (quand v y passe) suffisent à allure égale ; sinon, assez d'images pour suivre la courbe
  for (const p of Object.values(move)) if (Array.isArray(p)) for (const x of p[0]) ts.add(when(f, x)); if (ease !== 'linear') for (let i = 1; i < 32; i++) ts.add(i / 32);
  const at = (t) => { const v = f(t), o = { offset: r4((delay + t * dur) / all), transform: PARTS.filter(([k]) => move[k] != null).map(([k, css]) => css(r4(valueAt(move[k], v)))).join(' ') || 'none' }; if (move.opacity != null) o.opacity = r4(valueAt(move.opacity, v)); return o; };
  const keys = [...ts].sort((a, b) => a - b).map(at); if (delay > 0) keys.unshift({ ...keys[0], offset: 0 }); return keys;
}
