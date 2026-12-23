// L'heure dans la pièce : où est le soleil (ou la lune), la couleur du ciel, ce que renvoient les murs, et les lampes.
// Des nombres, sans Three.js ; testé dans scripts/r3d.test.mjs. Toutes les couleurs sont en lumière (linéaires).
export const linOf = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const add = (...L) => L.reduce((a, b) => a.map((v, i) => v + b[i]));
const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;

// Les heures repères ; entre deux, tout glisse doucement. sky : le ciel par la fenêtre ; amb : le niveau du rebond ;
// tint : sa couleur ; sun : la force du soleil ; expo : l'œil s'habitue ; view : l'image du dehors [jour, soir, nuit].
const H = [
  [0, { sky: ['#3A568C', 1.3], amb: ['#6E86C4', 0.36], sun: 0, moon: 1, expo: 1.22, lamp: 1, view: [0, 0, 1] }],
  [5.2, { sky: ['#3A568C', 1.3], amb: ['#6E86C4', 0.36], sun: 0, moon: 1, expo: 1.22, lamp: 1, view: [0, 0, 1] }],
  [6.6, { sky: ['#D3A6AC', 2.6], amb: ['#D9BAB2', 0.72], sun: 0.3, moon: 0, expo: 1.1, lamp: 1, view: [0, 1, 0] }],
  [8.2, { sky: ['#D6E4EE', 5.0], amb: ['#FFF1DC', 1.12], sun: 1, moon: 0, expo: 1.0, lamp: 0, view: [1, 0, 0] }],
  [13, { sky: ['#DCEBF8', 6.6], amb: ['#FFF9EC', 1.34], sun: 1, moon: 0, expo: 1.0, lamp: 0, view: [1, 0, 0] }],
  [17, { sky: ['#E6E4E0', 5.4], amb: ['#FFEFD8', 1.18], sun: 1, moon: 0, expo: 1.0, lamp: 0, view: [1, 0, 0] }],
  [18.6, { sky: ['#EBB095', 3.2], amb: ['#EEC09C', 0.80], sun: 0.95, moon: 0, expo: 1.06, lamp: 1, view: [0, 1, 0] }],
  [19.6, { sky: ['#C48EA0', 2.2], amb: ['#D2A2A4', 0.62], sun: 0.7, moon: 0, expo: 1.12, lamp: 1, view: [0, 1, 0] }],
  [21, { sky: ['#40599A', 1.5], amb: ['#7C8FC8', 0.46], sun: 0, moon: 0.8, expo: 1.2, lamp: 1, view: [0, 0, 1] }],
  [24, { sky: ['#3A568C', 1.3], amb: ['#6E86C4', 0.36], sun: 0, moon: 1, expo: 1.22, lamp: 1, view: [0, 0, 1] }],
];
const col = ([h, k]) => mul(linOf(h), k);
export function skyOf(hour) {
  let i = 0; while (i < H.length - 2 && hour >= H[i + 1][0]) i++;
  const [h0, a] = H[i], [h1, b] = H[i + 1], t = ss(0, 1, (hour - h0) / (h1 - h0)), n = (k) => a[k] + (b[k] - a[k]) * t;
  return { sky: mix(col(a.sky), col(b.sky), t), amb: mix(col(a.amb), col(b.amb), t), sun: n('sun'), moon: n('moon'), expo: n('expo'), lamp: n('lamp'), view: mix(a.view, b.view, t) };
}
// Vers le soleil : il se lève à droite de la fenêtre et se couche à gauche ; la nuit, la lune est haute, un peu à droite.
export function sunDir(hour, moon) {
  const t = (hour - 6) / 14.4, az = (moon ? 20 : 52 - 104 * Math.max(0, Math.min(1, t))) * RAD, el = (moon ? 38 : 5 + 47 * Math.sin(Math.PI * Math.max(0, Math.min(1, t)))) * RAD;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
}

// Tout ce qu'il faut à une image. o : { hour, wall, floor (couleurs des murs et du sol), lamps: [{ p, c, k, up, down, side, on }] }.
export function lightAt({ hour, wall = '#5F8A76', floor = '#9C6B45', lamps = [] }) {
  const S = skyOf(hour), night = S.moon > 0.02 && S.sun < 0.02, dir = sunDir(hour, night), w = linOf(wall), f = linOf(floor);
  const low = 1 - ss(8, 34, Math.asin(dir[1]) / RAD); // le soleil bas est orange
  const sun = night ? mul(linOf('#8FB0F0'), 1.1 * S.moon) : mul(mix(linOf('#FFF1D6'), linOf('#FF9B4E'), low), 7.2 * S.sun * (1 - 0.35 * low));
  // ce que renvoient les murs et le sol, chacun à sa couleur (jamais tout à fait : il reste du blanc)
  const calm = (c) => c.map((v) => Math.max(0.4, Math.min(1.45, v))); // (un mur très rouge ne rougit pas toute la pièce)
  const wc = mix([1, 1, 1], calm(mul(w, 1 / Math.max(0.05, lum(w)))), 0.42), fc = mix([1, 1, 1], mul(f, 1 / Math.max(0.05, lum(f))), 0.4);
  let glow = [0, 0, 0];
  for (const l of lamps) if (l.on) glow = add(glow, mul(l.c, 0.012 * (l.k || 1)));
  // la guirlande, en haut du mur du fond : le soir, ses quinze ampoules réchauffent la pièce, d'en haut et du fond surtout
  const string = mul([1.0, 0.6, 0.27], 0.062 * ss(0.25, 1, S.lamp)), sunB = mul(sun, 0.035 * Math.max(0.3, dir[1])), base = add(S.amb, glow, mul(S.sky, 0.02), mul(string, 0.55));
  const amb = [
    mul(base, mul(wc, 0.86)), mul(base, mul(wc, 0.86)), // les murs de côté
    add(mul(base, mix([1, 1, 1], wc, 0.4)), string), // d'en haut
    mul(add(base, sunB), mul(fc, 0.62)), // le sol renvoie une lumière chaude
    mul(base, mul(mix([1, 1, 1], wc, 0.25), 1.06)), // de notre côté : la pièce continue derrière nous
    add(mul(base, mul(wc, 0.78)), string), // du mur du fond
  ];
  return { sky: S.sky, sunDir: dir, sun, amb, expo: S.expo, view: S.view, lampAuto: S.lamp, night };
}
