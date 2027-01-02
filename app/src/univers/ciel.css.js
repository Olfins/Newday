// Les mouvements du ciel (Ciel.web.js) : seulement des déplacements et des transparences, que la carte graphique fait seule, sans code à
// chaque image. Rien ne bouge avec « Réduire les animations », ni quand l'écran n'est pas visible (.nd-halt).
const enc = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
// Des carreaux qui se répètent sans raccord : ce qui dépasse d'un bord revient de l'autre.
function rain(seed, n, w, h, len, op) {
  const r = rnd(seed); let d = '';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, L = len * (0.6 + 0.7 * r()), dx = -L * 0.2, o = (op * (0.45 + 0.55 * r())).toFixed(2), sw = (0.7 + 0.5 * r()).toFixed(2); for (const ox of [0, w, -w]) for (const oy of [0, -h]) d += `<path d="M${(x + ox).toFixed(1)} ${(y + oy).toFixed(1)}l${dx.toFixed(1)} ${L.toFixed(1)}" stroke-opacity="${o}" stroke-width="${sw}"/>`; }
  return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g stroke="#dfeaf0" stroke-linecap="round">${d}</g></svg>`);
}
function snow(seed, n, w, h, r0, r1, op) {
  const r = rnd(seed); let d = '';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = r0 + (r1 - r0) * r(), o = (op * (0.5 + 0.5 * r())).toFixed(2); for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { const X = x + ox, Y = y + oy; if (X > -6 && X < w + 6 && Y > -6 && Y < h + 6) d += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${q.toFixed(2)}" fill-opacity="${o}"/>`; } }
  return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g fill="#f4f8fb">${d}</g></svg>`);
}
// [fond, largeur, hauteur, dérive vers la gauche à chaque tour, durée d'un tour (s)]
export const RAIN = () => [[rain(7, 26, 260, 320, 16, 0.34), 260, 320, 0.2, 1.05], [rain(19, 17, 340, 420, 26, 0.5), 340, 420, 0.2, 0.9]];
export const SNOW = () => [[snow(3, 34, 240, 240, 0.7, 1.2, 0.62), 240, 240, 0, 17], [snow(11, 20, 300, 300, 1.3, 2, 0.8), 300, 300, 0, 13], [snow(29, 8, 380, 380, 2.2, 3.2, 0.9), 380, 380, 0, 10]];
export const STARS = (seed = 5, n = 26) => { const r = rnd(seed); return Array.from({ length: n }, () => ({ x: r() * 100, y: r() * 46, s: 0.8 + 1.1 * r(), o: 0.35 + 0.6 * r(), d: -r() * 7, t: 4 + 5 * r() })); };
export const CSS = `
@keyframes nd-pluie{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--dx),var(--dy),0)}}
@keyframes nd-balance{from{transform:translate3d(-9px,0,0)}to{transform:translate3d(9px,0,0)}}
@keyframes nd-brume{from{transform:translate3d(-7%,0,0)}to{transform:translate3d(7%,0,0)}}
@keyframes nd-etoile{0%,100%{opacity:var(--o)}50%{opacity:calc(var(--o)*.35)}}
@keyframes nd-eclair{0%,93.2%,100%{opacity:0}94.4%{opacity:.5}96%{opacity:.34}98.6%{opacity:0}}
.nd-halt *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.nd-ciel *{animation:none!important}}
`;
