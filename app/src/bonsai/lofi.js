// Le style lofi de l'univers du bonsaï : gouache mate, bords peints, trait d'encre décalé, grain.
// Ces fonctions sont pures : elles rendent des chemins SVG (chaînes) à partir d'une graine,
// toujours les mêmes pour la même graine, pour que rien ne bouge d'un affichage à l'autre.
// Les composants (Bonsai.js, Library.js, Window.js, Coin.js) les dessinent avec react-native-svg.

// Encre : posée sur sa propre plaque, un peu décalée de la couleur (comme une impression).
export const INK = { color: '#0A100E', dx: 1.3, dy: -0.9 };
export const LAMP = '#C9974C'; // ambre de la lampe
export const PAPER = '#F6EEDC'; // le clair du papier (grain, reflets)

const r1 = (n) => Math.round(n * 10) / 10;
const xy = ([x, y]) => `${r1(x)} ${r1(y)}`;

// Hasard déterministe. Une chaîne (identifiant d'objet, d'habitude…) donne une graine stable.
export function rng(seed = 1) {
  let s = typeof seed === 'string' ? [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 2166136261) : Math.floor(seed * 9973) >>> 0;
  s = (s ^ 0x9e3779b9) >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Contour peint : chaque bord est subdivisé et déplacé un peu (bruit lisse), les coins restent en place.
export function painted(pts, { amp = 0.7, step = 6, closed = true, seed = 1 } = {}) {
  const R = rng(seed);
  const n = pts.length, out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.max(1, Math.round(len / step));
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    const ph = R() * 6.28, fr = 0.6 + R() * 0.8;
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const d = j === 0 ? 0 : amp * (Math.sin(ph + t * 6.28 * fr) * 0.6 + (R() - 0.5) * 0.8);
      out.push([x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return 'M' + out.map(xy).join(' L') + (closed ? ' Z' : '');
}

// Forme organique (coussin de feuilles, galet, nuage…) : un contour par angles dont le rayon
// est modulé par quelques bosses, puis lissé. flatBottom écrase ce qui dépasse sous cy + ry × flatBottom.
export function blob(cx, cy, rx, ry, { lumps = 7, depth = 0.16, flatBottom = 0, seed = 1 } = {}) {
  const R = rng(seed);
  const N = 40, rot = R() * 6.28, p0 = R() * 6.28, p1 = R() * 6.28;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = rot + (i / N) * Math.PI * 2;
    const r = 1 + depth * (Math.sin(a * lumps + p0) * 0.55 + Math.sin(a * (lumps + 3) + p1) * 0.3) + (R() - 0.5) * 0.06;
    let y = cy + Math.sin(a) * ry * r;
    const lim = cy + ry * flatBottom;
    if (flatBottom && y > lim) y = lim + (y - lim) * 0.15;
    pts.push([cx + Math.cos(a) * rx * r, y]);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = 'M' + xy(mid(pts[N - 1], pts[0]));
  for (let i = 0; i < N; i++) d += ' Q' + xy(pts[i]) + ' ' + xy(mid(pts[i], pts[(i + 1) % N]));
  return d + ' Z';
}

// Forme effilée autour d'une colonne (tronc, branche, tige) : contour fermé, côté gauche puis côté droit.
// width(t) : largeur au point t (0 = premier point de la colonne, 1 = dernier).
export function taper(spine, width) {
  const L = [], Rt = [], n = spine.length;
  for (let i = 0; i < n; i++) {
    const p = spine[i], q = spine[Math.min(i + 1, n - 1)], o = spine[Math.max(i - 1, 0)];
    const dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1;
    const w = width(n > 1 ? i / (n - 1) : 0) / 2, nx = -dy / len, ny = dx / len;
    L.push([p[0] + nx * w, p[1] + ny * w]);
    Rt.push([p[0] - nx * w, p[1] - ny * w]);
  }
  return [...L, ...Rt.reverse()];
}

// Brosse sèche : des traits fins dans une zone, en un seul chemin (à tracer avec strokeDasharray,
// pour que les poils sautent le grain du papier).
export function dry(x, y, w, h, { n = 12, angle = 0, seed = 1 } = {}) {
  const R = rng(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const yy = y + R() * h, x0 = x + R() * w * 0.3, x1 = Math.min(x + w, x0 + w * (0.35 + R() * 0.45));
    const dy = Math.tan(angle) * (x1 - x0);
    d += `${i ? ' ' : ''}M${xy([x0, yy])} Q${xy([(x0 + x1) / 2, yy + dy / 2 + (R() - 0.5) * 2])} ${xy([x1, yy + dy])}`;
  }
  return d;
}

// Grain du papier : des points minuscules, clairs et sombres, en deux chemins seulement.
export function grain(w, h, { n = 1400, seed = 1 } = {}) {
  const R = rng(seed);
  const light = [], dark = [];
  for (let i = 0; i < n; i++) {
    const a = r1(0.4 + R() * 0.5);
    const x = R() * (w - a), y = R() * (h - a);
    (R() < 0.5 ? light : dark).push(`M${xy([x, y])} h${a} v${a} h${-a} Z`);
  }
  return { light: light.join(' '), dark: dark.join(' ') };
}

// Désature une couleur vers le gris de même luminance (k = 0 : inchangée, 1 : grise).
export function mute(hex, k = 0.18) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v + (Y - v) * k))).toString(16).padStart(2, '0')).join('');
}
