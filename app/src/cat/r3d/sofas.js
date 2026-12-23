// Les canapés et fauteuils en volume. Chacun s'écrit dans le repère de models.js : [u, v, t], u le long du meuble, v vers le
// haut, t depuis son dos vers l'avant ; pieces.js le recentre sur son emprise. Module pur (des nombres).
import { arc, ball, BRASS, drum, grid, lathe, pillow, puff, rbox, rim, slab, ss, tube, turned } from './geo.js';

const WOOD = '#7A4B34', SISAL = '#CDB183', HIDE = '#A95A2E';
const VELVET = { fuzz: 1 }, LEATHER = { gloss: 0.4, fuzz: 0.12 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ring = (r, n = 24) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [r * Math.sin(a), r * Math.cos(a), 0]; });
// Un pied de bois tourné, un peu plus large en haut.
export const foot = (B, u, t, h = 0.34, r = 0.1, col = WOOD) => B.add(lathe([[0, 0], [r * 0.62, 0], [r * 0.74, 0.025], [r, h * 0.86], [r * 1.02, h], [0, h]], 14), { at: [u, 0, t], col, m: { gloss: 0.3 } });
// Un coussin d'assise de w × h × d, posé à [u, v (son dessus), t] ; il s'enfonce sous le chat.
function seat(B, w, h, d, at, o = {}) {
  const r = o.r || Math.min(0.19, h * 0.42);
  B.add(rbox(w, h, d, r, [Math.max(4, Math.round(w * 7)), 2, Math.max(4, Math.round(d * 7))], 4), { at: [at[0], at[1] - h / 2 - 0.02, at[2]], col: o.col || 'tint', shade: o.shade || 1.06, m: { ...(o.m || VELVET), soft: (p) => ss(at[1] - h * 0.66, at[1] - 0.06, p[1]) }, def: [puff(1, 0.05, [w, h, d], 1), puff(2, 0.05, [w, h, d], 1), ...(o.def || [])] });
}
// Un dossier de w × h × d dont le haut s'arrondit (drop : de combien il descend aux épaules), penché de lean.
const arched = (w, h, d, drop, lean = 0.1, bumps = 0) => (p) => {
  const x = p[0] / (w / 2), top = ss(-0.1, 0.5, p[1] / h);
  p[1] -= top * drop * Math.abs(x) ** 2.4; if (bumps) p[1] += top * 0.05 * (Math.abs(Math.cos((x * bumps * Math.PI) / 2)) - 0.6);
  p[2] += (1 - x * x) * (1 - (2 * p[1] / h) ** 2) * 0.05 * Math.sign(p[2]) - lean * ss(-0.15, 1, p[1] / h + 0.35);
};
// Un accoudoir roulé, de t0 à t1 : un rouleau de rayon r (centre à la hauteur v) sur un flanc ; k : le matériau.
function rolled(B, u, v, r, t0, t1, k) {
  const L = t1 - t0, e = r * 0.36, P = [[0, 0], [r * 0.5, 0], [r * 0.75, e * 0.16], [r * 0.92, e * 0.5], [r, e]]; for (let i = 1; i < 7; i++) P.push([r, e + ((L - 2 * e) * i) / 7]); P.push([r, L - e], [r * 0.92, L - e * 0.5], [r * 0.75, L - e * 0.16], [r * 0.5, L], [0, L]);
  B.add((k.pat ? turned : lathe)(P, 26), { at: [u, v, t0], rot: [90, 0, 0], ...k });
}

// Le canapé de velours : rond et moelleux. Deux places ; le dossier et les accoudoirs débordent un peu, comme gonflés.
function velours(B) {
  const W = 3.3, cu = W / 2, ct = 0.85;
  // le socle
  B.add(rbox(2.86, 0.42, 1.34, 0.13, [8, 2, 4]), { at: [cu, 0.51, ct + 0.02], col: 'tint', shade: 0.86, m: VELVET, def: [puff(2, 0.05, [2.86, 0.42, 1.34], 1)] });
  // le dossier : deux bosses, des épaules rondes
  const bw = 3.02, bh = 1.74, back = (p) => {
    const top = bh / 2, y0 = top - 0.72, t = clamp((p[1] - y0) / (top - y0), 0, 1), xm = bw / 2 - 0.62 * (1 - Math.sqrt(Math.max(0, 1 - t * t * 0.985)));
    const x = p[0]; p[0] *= xm / (bw / 2);
    const c = Math.abs(x) - 0.78; p[1] += ss(0, top, p[1]) * (0.07 * (1 - (c / 0.8) ** 2) - 0.05);
    p[2] += (1 - (2 * x / bw) ** 2) * (1 - (2 * p[1] / bh) ** 2) * 0.05 * Math.sign(p[2]) - 0.10 * ss(-0.2, 1, p[1]); // il penche un peu en arrière
  };
  B.add(rbox(bw, bh, 0.46, 0.21, [16, 9, 2], 4), { at: [cu, 0.33 + bh / 2, ct - 0.545], col: 'tint', shade: 0.95, m: VELVET, def: [back] });
  // les deux coussins du dossier
  for (const s of [-1, 1]) B.add(rbox(1.2, 1.12, 0.36, 0.17, [7, 7, 2], 4), { at: [cu + s * 0.6, 1.47, ct - 0.36], rot: [-7, s * -1.5, 0], col: 'tint', shade: 1.03, m: VELVET, def: [puff(2, 0.09, [1.2, 1.12, 0.36], 1), (p) => { const q = Math.max(0, p[1] / 0.56); p[0] *= 1 - 0.10 * q * q; }] });
  // les deux coussins de l'assise : ils s'enfoncent sous le chat
  for (const s of [-1, 1]) B.add(rbox(1.2, 0.47, 1.28, 0.19, [9, 2, 10], 4), { at: [cu + s * 0.6, 0.865, ct + 0.2], col: 'tint', shade: 1.06, m: { fuzz: 1, soft: (p) => ss(0.72, 1.02, p[1]) }, def: [puff(1, 0.055, [1.2, 0.47, 1.28], 1), puff(2, 0.05, [1.2, 0.47, 1.28], 1)] });
  // les accoudoirs roulés
  for (const s of [-1, 1]) {
    B.add(rbox(0.42, 0.95, 1.42, 0.12, [2, 4, 5]), { at: [cu + s * 1.37, 0.78, ct + 0.03], col: 'tint', shade: 0.93, m: VELVET });
    rolled(B, cu + s * 1.36, 1.25, 0.297, ct - 0.71, ct + 0.81, { col: 'tint', m: VELVET });
    B.add(tube(ring(0.205), 0.022, 6, true), { at: [cu + s * 1.36, 1.25, ct + 0.805], col: 'tint', shade: 0.8, m: VELVET });
    B.add(ball(0.045, 10, 1), { at: [cu + s * 1.36, 1.25, ct + 0.81], col: BRASS, m: { gloss: 0.7 } });
  }
  for (const u of [0.36, W - 0.36]) for (const t of [0.25, 1.4]) foot(B, u, t, 0.36, 0.13);
}

// Le pouf géant : un gros matelas capitonné, bas, et un boudin pour s'adosser.
function pouf(B) {
  const w = 2.7, h = 0.76, d = 1.5, cu = 1.4, ct = 0.87, dots = []; for (const [z, n, o] of [[-0.28, 4, 0], [0.12, 3, 0.31], [0.5, 4, 0]]) for (let i = 0; i < n; i++) dots.push([-0.93 + o + i * 0.62, z]);
  const dip = (p) => { if (p[1] < 0.1) return; const k = ss(0.1, 0.34, p[1]); let q = 0; for (const [x, z] of dots) q += Math.exp(-((p[0] - x) ** 2 + (p[2] - z) ** 2) / 0.018); p[1] -= 0.085 * k * Math.min(1, q); };
  B.add(rbox(w, h, d, 0.27, [26, 3, 16], 5), { at: [cu, h / 2, ct], col: 'tint', m: { fuzz: 1, soft: (p) => 0.8 * ss(0.5, 0.72, p[1]) }, def: [puff(1, 0.06, [w, h, d], 1), puff(2, 0.05, [w, h, d]), puff(0, 0.05, [w, h, d]), dip] });
  for (const [x, z] of dots) B.add(ball(0.042, 8, 0.6), { at: [cu + x, h - 0.045 + 0.055 * (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2), ct + z], col: 'tint', shade: 0.72, m: VELVET });
  // la couture, à mi-hauteur
  const seam = []; for (const [x, z, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= 5; i++) { const b = ((a + i * 18) * Math.PI) / 180; seam.push([cu + x * (w / 2 - 0.27) + 0.297 * Math.cos(b), 0.35, ct + z * (d / 2 - 0.27) + 0.297 * Math.sin(b)]); }
  B.add(tube(seam.map(([x, y, z]) => [x + 0.03 * Math.sign(x - cu) * (1 - Math.abs((2 * (z - ct)) / d) ** 2), y, z]), 0.024, 6, true), { col: 'tint', shade: 0.8, m: VELVET });
  // le boudin
  const L = 2.56, r = 0.285, P = [[0, 0]]; for (let i = 0; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); P.push([r - 0.15 + 0.15 * Math.sin(a), 0.15 - 0.15 * Math.cos(a)]); } for (let i = 1; i < 9; i++) P.push([r * (1 + 0.035 * Math.sin((i / 9) * Math.PI)), 0.15 + ((L - 0.3) * i) / 9]); for (let i = 5; i >= 0; i--) { const a = (i / 5) * (Math.PI / 2); P.push([r - 0.15 + 0.15 * Math.sin(a), L - 0.15 + 0.15 * Math.cos(a)]); } P.push([0, L]);
  B.add(lathe(P, 24), { at: [cu - L / 2, 0.86, 0.31], rot: [0, 0, -90], col: 'tint', shade: 0.97, m: VELVET });
  for (const s of [-1, 1]) { B.add(tube(ring(0.19, 20), 0.02, 6, true), { at: [cu + s * (L / 2 - 0.02), 0.86, 0.31], rot: [0, 90, 0], col: 'tint', shade: 0.78, m: VELVET }); B.add(ball(0.05, 10, 1), { at: [cu + s * (L / 2 + 0.005), 0.86, 0.31], col: 'tint', shade: 0.72, m: VELVET }); }
}

// Le canapé banane des années 70 : un croissant de velours aux côtes rondes, sur des pieds dorés.
function banane(B) {
  const w = 3.6, x = (u) => (2 * u) / w - 1, tb = (u) => 0.06 + 0.56 * x(u) ** 2, th = 0.36, hb = (u) => 1.92 - 0.55 * Math.abs(x(u)) ** 2.2, tf = (u) => tb(u) + th + 1.02 - 0.48 * x(u) ** 2;
  const end = (u, e) => { const q = clamp((Math.abs(x(u)) / 0.9888 - (1 - e)) / e, 0, 1); return Math.sqrt(Math.max(0, 1 - q * q)); }, spread = (s) => 0.02 + (w - 0.04) * (0.5 + 0.5 * Math.sin((s - 0.5) * Math.PI) * 0.62 + (s - 0.5) * 0.38), N = 13; // plus de tranches aux deux bouts, qui sont ronds
  // une bande le long du croissant : sec(u, k) → [t, v] fait le tour de sa coupe
  const band = (nu, nv, sec, o) => B.add(grid(nu, nv, (s, k) => { const u = spread(s), [t, v] = sec(u, k); return [u, v, t]; }, { flip: true }), o);
  const loop = (k, t0, t1, v0, v1, r) => { // un rectangle arrondi, parcouru du dos vers l'avant, par le dessus
    const R = Math.min(r, (t1 - t0) / 2 - 0.002, (v1 - v0) / 2), a = clamp((k - 0.28) / 0.2, 0, 1) * Math.PI / 2, b = clamp((k - 0.52) / 0.2, 0, 1) * Math.PI / 2; let t, v;
    if (k < 0.28) { t = t0; v = v0 + ((v1 - R - v0) * k) / 0.28; } else if (k <= 0.5) { t = t0 + R - R * Math.cos(a); v = v1 - R + R * Math.sin(a); } else if (k < 0.72) { t = t1 - R + R * Math.sin(b); v = v1 - R + R * Math.cos(b); } else { t = t1; v = v1 - R - ((v1 - R - v0) * (k - 0.72)) / 0.28; } return [t, v]; };
  band(104, 22, (u, k) => { const e = end(u, 0.13), c = tb(u) + th / 2 + 0.1 * (1 - e), h = 0.3 + (hb(u) - 0.3) * (0.55 + 0.45 * e), rib = 0.05 * (Math.abs(Math.sin((u / w) * N * Math.PI)) ** 0.7 - 0.5) * ss(0.30, 0.5, k) * e; const [t, v] = loop(k, c - (th / 2) * e - 0.002, c + (th / 2 + 0.03) * e + 0.002, 0.3, h, 0.19); return [t + (k > 0.4 ? rib : 0), v + rib * ss(0.36, 0.5, k) * ss(0.7, 0.5, k)]; }, { col: 'tint', m: VELVET });
  band(48, 18, (u, k) => { const e = end(u, 0.12), a = tb(u) + th - 0.06 + 0.08 * (1 - e), b = tf(u) - 0.09, m = (a + b) / 2; return loop(k, m - ((b - a) / 2) * e - 0.002, m + ((b - a) / 2) * e + 0.002, 0.28, 0.7, 0.09); }, { col: 'tint', shade: 0.84, m: VELVET });
  band(60, 26, (u, k) => { const e = end(u, 0.12), a = tb(u) + th - 0.05 + 0.08 * (1 - e), b = tf(u), m = (a + b) / 2, [t, v] = loop(k, m - ((b - a) / 2) * e - 0.002, m + ((b - a) / 2) * e + 0.002, 0.64, 1.0, 0.16); return [t, v + (v > 0.9 ? 0.04 * (1 - x(u) ** 2) * (1 - ((t - m) / ((b - a) / 2 + 0.01)) ** 2) : 0)]; }, { col: 'tint', shade: 1.05, m: { fuzz: 1, soft: (p) => ss(0.8, 0.98, p[1]) } });
  for (const [u, f] of [[0.24, 1], [0.5, 1], [0.76, 1], [0.3, 0], [0.7, 0]]) { const U = u * w, t = f ? tf(U) - 0.3 : tb(U) + 0.3; B.add(lathe([[0, 0], [0.05, 0], [0.06, 0.02], [0.062, 0.24], [0.1, 0.27], [0.1, 0.3], [0, 0.3]], 14), { at: [U, 0, t], col: BRASS, m: { gloss: 0.75 } }); }
}

// Le canapé d'angle : trois dossiers ronds, deux places et une longue assise pour s'allonger.
function angle(B) {
  const w = 4.2, d = 2.5;
  B.add(rbox(w - 0.3, 0.4, 1.4, 0.12, [10, 2, 4]), { at: [w / 2, 0.5, 0.86], col: 'tint', shade: 0.86, m: VELVET }); B.add(rbox(1.44, 0.4, 1.4, 0.12, [4, 2, 5]), { at: [w - 0.79, 0.5, d - 0.76], col: 'tint', shade: 0.86, m: VELVET, def: [puff(2, 0.04, [1.44, 0.4, 1.4], 1)] });
  B.add(rbox(w - 0.36, 1.42, 0.42, 0.19, [18, 7, 2], 4), { at: [w / 2, 1.0, 0.23], col: 'tint', shade: 0.93, m: VELVET, def: [arched(w - 0.36, 1.42, 0.42, 0.12, 0.05)] });
  const C = [[1.0, 1.12], [2.1, 1.1], [3.22, 1.12]];
  for (const [u, cw] of C) B.add(rbox(cw, 1.12, 0.44, 0.2, [7, 7, 2], 4), { at: [u, 1.43, 0.46], rot: [-8, 0, 0], col: 'tint', shade: 1.02, m: VELVET, def: [puff(2, 0.08, [cw, 1.12, 0.44], 1), (p) => { const q = Math.max(0, p[1] / 0.56); p[0] *= 1 - 0.07 * q * q; p[1] += q * 0.05 * (1 - (2 * p[0] / cw) ** 2); }] });
  seat(B, 1.12, 0.48, 1.12, [1.0, 1.12, 1.1]); seat(B, 1.12, 0.48, 1.12, [2.12, 1.12, 1.1]);
  // la longue assise passe devant l'accoudoir de droite
  const L = 1.86, W = 1.1; B.add(rbox(W, 0.48, L, 0.19, [8, 2, 14], 4), { at: [3.24, 0.86, 0.6 + L / 2], col: 'tint', shade: 1.06, m: { fuzz: 1, soft: (p) => ss(0.8, 1.05, p[1]) }, def: [puff(1, 0.05, [W, 0.48, L], 1), puff(2, 0.04, [W, 0.48, L], 1), (p) => { if (p[0] > 0) p[0] += (p[0] / (W / 2)) * 0.32 * ss(-0.32, -0.12, p[2]); }] });
  for (const [u, t1] of [[0.24, 1.62], [w - 0.24, 1.2]]) {
    B.add(rbox(0.4, 0.95, t1 - 0.16, 0.12, [2, 4, 5]), { at: [u, 0.78, 0.1 + (t1 - 0.1) / 2], col: 'tint', shade: 0.93, m: VELVET }); rolled(B, u, 1.21, 0.235, 0.12, t1, { col: 'tint', m: VELVET });
    B.add(tube(ring(0.16, 20), 0.018, 6, true), { at: [u, 1.21, t1], col: 'tint', shade: 0.8, m: VELVET });
  }
  // un coussin clair, dans le coin
  B.group({ at: [0.72, 1.36, 0.86], rot: [-22, 24, 8] }, () => { B.add(pillow(0.62, 0.56, 0.24, 8), { col: '#E9D9B4', m: { fuzz: 0.5 } }); B.add(tube(rim(0.62, 0.56), 0.013, 5, true), { col: '#C9A97A', m: { fuzz: 0.4 } }); });
  for (const [u, t] of [[0.3, 0.3], [0.3, 1.42], [w - 0.32, 0.3], [w - 1.32, d - 0.24], [w - 0.28, d - 0.24]]) foot(B, u, t, 0.33, 0.1);
}

// Le canapé du chat : des accoudoirs de sisal à griffer, un perchoir rond, une balle.
function griffe(B) {
  const w = 3.6, cu = w / 2, rope = { col: SISAL, pat: 'corde', m: { fuzz: 0.4 } }, bw = 2.62;
  B.add(rbox(2.5, 0.46, 1.34, 0.12, [8, 2, 4]), { at: [cu, 0.5, 0.94], col: 'tint', shade: 0.86, m: VELVET, def: [puff(2, 0.05, [2.5, 0.46, 1.34], 1)] });
  B.add(rbox(bw, 1.76, 0.46, 0.21, [16, 9, 2], 4), { at: [cu, 0.28 + 0.88, 0.3], col: 'tint', shade: 0.97, m: VELVET, def: [(p) => { const y0 = 0.02, t = clamp((p[1] - y0) / (0.88 - y0), 0, 1); p[0] *= 1 - 0.42 * (1 - Math.sqrt(Math.max(0, 1 - t * t * 0.97))); p[2] += (1 - (2 * p[0] / bw) ** 2) * 0.05 * Math.sign(p[2]) - 0.08 * ss(-0.2, 1, p[1]); }] });
  for (const s of [-1, 1]) seat(B, 1.14, 0.46, 1.12, [cu + s * 0.57, 1.12, 1.06]);
  for (const s of [-1, 1]) {
    const u = cu + s * 1.46;
    B.add(rbox(0.26, 0.9, 1.26, 0.09, [1, 4, 5]), { at: [cu + s * 1.4, 0.72, 0.82], col: 'tint', shade: 0.9, m: VELVET });
    rolled(B, u, 1.28, 0.262, 0.24, 1.66, rope);
    for (const t of [0.22, 1.66]) B.add(lathe([[0, -0.03], [0.24, -0.03], [0.262, -0.012], [0.262, 0.012], [0.24, 0.032], [0, 0.045]], 26), { at: [u, 1.28, t], rot: [t < 1 ? -90 : 90, 0, 0], col: 'tint', shade: 1.02, m: VELVET });
    B.add(turned(drum(0.17, 1.02, 0.02, 3), 20), { at: [u, 0.1, 1.44], ...rope }); foot(B, u, 1.44, 0.13, 0.17); foot(B, cu + s * 1.15, 0.28, 0.3, 0.1); foot(B, u - s * 0.02, 0.36, 0.3, 0.1);
  }
  // le perchoir
  const pu = w - 0.5; B.add(turned(drum(0.13, 1.06, 0.02, 3), 18), { at: [pu, 1.46, 0.82], ...rope }); B.add(lathe([[0, 0], [0.2, 0], [0.2, 0.04], [0, 0.04]], 20), { at: [pu, 1.5, 0.82], col: WOOD, m: { gloss: 0.3 } });
  B.add(lathe([[0, 0], [0.44, 0], [0.47, 0.02], [0.47, 0.06], [0.44, 0.075], [0, 0.075]], 32), { at: [pu, 2.46, 0.82], col: '#EADBC0', m: { fuzz: 0.5 } }); B.add(lathe([[0, 0], [0.4, 0], [0.445, 0.03], [0.46, 0.07], [0.44, 0.115], [0.36, 0.14], [0.2, 0.125], [0, 0.12]], 32), { at: [pu, 2.53, 0.82], col: 'tint', shade: 1.04, m: VELVET });
  const bu = pu - 0.36; B.add(tube([[bu, 2.48, 1.02], [bu, 2.02, 1.02]], 0.009, 4), { col: '#8A6A45' }); B.add(ball(0.1, 14), { at: [bu, 1.93, 1.02], col: '#E9DCC4', m: { fuzz: 1 } });
}

// Le fauteuil club : du cuir fauve, de gros accoudoirs ronds, une assise bien pleine.
function club(B) {
  const cu = 1, o = { col: HIDE, m: LEATHER };
  B.add(rbox(1.3, 0.5, 1.24, 0.1, [5, 2, 4]), { at: [cu, 0.46, 0.98], ...o, shade: 0.88, def: [puff(2, 0.03, [1.3, 0.5, 1.24], 1)] });
  // le dossier, un grand arrondi qui descend vers les accoudoirs
  const bw = 1.86, shape = (d2) => (p) => { const y0 = 0.05, t = clamp((p[1] - y0) / (0.9 - y0), 0, 1); const x = (2 * p[0]) / bw; p[0] *= 1 - 0.30 * (1 - Math.sqrt(Math.max(0, 1 - t * t * 0.96))); p[2] += (1 - x * x) * d2 * Math.sign(p[2]) - 0.16 * ss(-0.2, 0.95, p[1]); p[1] -= 0.36 * t * Math.abs(x) ** 2.3; };
  B.add(rbox(bw, 1.8, 0.44, 0.2, [14, 9, 2], 4), { at: [cu, 0.27 + 0.9, 0.36], ...o, shade: 0.95, def: [shape(0.05)] });
  B.add(rbox(1.22, 1.14, 0.34, 0.16, [8, 7, 2], 4), { at: [cu, 1.43, 0.58], rot: [-9, 0, 0], ...o, shade: 1.05, def: [puff(2, 0.09, [1.22, 1.14, 0.34], 1), (p) => { const q = Math.max(0, p[1] / 0.57); const x = p[0] / 0.61; p[0] *= 1 - 0.12 * q ** 2.4; p[1] -= 0.22 * q * Math.abs(x) ** 2.3; }] });
  B.add(rbox(1.18, 0.46, 1.1, 0.2, [9, 2, 9], 4), { at: [cu, 0.85, 1.07], ...o, shade: 1.08, m: { ...LEATHER, soft: (p) => ss(0.76, 1.02, p[1]) }, def: [puff(1, 0.06, [1.18, 0.46, 1.1], 1), puff(2, 0.05, [1.18, 0.46, 1.1], 1)] });
  for (const s of [-1, 1]) {
    const u = cu + s * 0.75;
    B.add(rbox(0.42, 1.05, 1.36, 0.12, [2, 4, 6]), { at: [u, 0.72, 0.88], ...o, shade: 0.93, def: [(p) => { p[0] += s * 0.03 * ss(-0.5, 0.4, p[1]); }] });
    rolled(B, u + s * 0.02, 1.27, 0.25, 0.3, 1.6, o);
    // le devant : une joue découpée, bordée d'un cordon
    const face = [[-0.17, -0.98], [0.17, -0.98], [0.175, -0.3], ...arc(0, 0, 0.25, -40, 220, 14), [-0.175, -0.3]];
    B.add(slab(face, 0.09, 0.035), { at: [u + s * 0.02, 1.27, 1.6], ...o, shade: 1.02 }); B.add(tube([[-0.13, -0.92, 0], [-0.135, -0.3, 0], ...arc(0, 0, 0.2, 218, -38, 16).map(([a, b]) => [a, b, 0]), [0.135, -0.3, 0], [0.13, -0.92, 0]], 0.013, 5), { at: [u + s * 0.02, 1.27, 1.65], ...o, shade: 0.66 });
  }
  B.add(tube([[0.42, 0.61, 1.62], [cu, 0.61, 1.655], [1.58, 0.61, 1.62]], 0.014, 5), { ...o, shade: 0.66 });
  for (const u of [0.3, 1.7]) for (const t of [0.32, 1.45]) foot(B, u, t, 0.24, 0.1, '#4A2C1E');
}

// Le chesterfield : un seul rouleau capitonné qui fait le tour, deux coussins, des clous dorés.
function chesterfield(B) {
  const w = 4, cu = w / 2, o = { col: HIDE, m: LEATHER }, R = 0.2, T1 = 1.66, UL = 0.6, TB = 0.6;
  // le tour, vu d'en haut : de l'avant de l'accoudoir gauche au dossier, puis à l'accoudoir droit ; n : vers l'extérieur
  const L1 = T1 - TB - R, L2 = (Math.PI / 2) * R, L3 = w - 2 * UL - 2 * R, S = 2 * L1 + 2 * L2 + L3;
  const path = (s) => { if (s > S / 2) { const [u, t, a, b] = path(S - s); return [w - u, t, -a, b]; } if (s < L1) return [UL, T1 - s, -1, 0]; if (s < L1 + L2) { const a = (s - L1) / R; return [UL + R - R * Math.cos(a), TB + R - R * Math.sin(a), -Math.cos(a), -Math.sin(a)]; } return [UL + R + (s - L1 - L2), TB, 0, -1]; };
  // la coupe : la face intérieure monte, passe par-dessus le rouleau, redescend dehors
  const rc = [0.285, 1.66], rr = 0.27, q1 = 0.52, q2 = q1 + rr * (Math.PI * 1.36), cut = (q) => { if (q < q1) { const k = q / q1; return [0.015 * k, 0.94 + k * 0.72, -1, 0.02]; } const a = Math.PI - (q - q1) / rr; return [rc[0] + rr * Math.cos(a), rc[1] + rr * Math.sin(a), Math.cos(a), Math.sin(a)]; };
  const A = S / Math.round(S / 0.37), C = 0.29, nu = 118, nv = 30;
  const tuft = (s, q) => { const a = s / A + q / (2 * C) + 0.12, b = s / A - q / (2 * C) - 0.12, fa = Math.abs(Math.sin(Math.PI * a)), fb = Math.abs(Math.sin(Math.PI * b)); return 0.075 * Math.sqrt(fa * fb) - 0.03 * Math.exp(-(fa * fa + fb * fb) * 9); };
  B.add(grid(nu, nv, (x, y) => { const s = x * S, q = y * q2, [u, t, nx, nz] = path(s), [n, v, a, b] = cut(q), e = ss(0, 0.12, s) * ss(0, 0.12, S - s), h = (tuft(s, q) - 0.012) * (0.25 + 0.75 * e), m = n + a * h; return [u + nx * m, v + b * h, t + nz * m]; }, { flip: false }), { ...o, shade: 1.0 });
  const N = Math.round(S / A); for (let i = 0; i <= 2 * N; i++) for (let j = 0; j < 9; j++) { const a = i, b = i - j, s = ((a + b) / 2) * A, q = (a - b - 0.24) * C; if (s < 0.14 || s > S - 0.14 || q < 0.1 || q > q2 - 0.12) continue; const [u, t, nx, nz] = path(s), [n, v, ca, cb] = cut(q), m = n + ca * -0.012; B.add(ball(0.026, 6, 1), { at: [u + nx * m, v + cb * -0.012, t + nz * m], ...o, shade: 0.7 }); }
  // les flancs et le dos, lisses, sous le rouleau
  const outer = 0.4; B.add(grid(56, 5, (x, y) => { const [u, t, nx, nz] = path(x * S), v = 0.26 + 1.26 * y, m = outer - 0.03 + 0.03 * Math.sin(y * Math.PI); return [u + nx * m, v, t + nz * m]; }, { flip: true }), { ...o, shade: 0.92 });
  B.add(rbox(w - 1.1, 0.72, 1.2, 0.08, [8, 2, 4]), { at: [cu, 0.6, 1.04], ...o, shade: 0.86 });
  // le devant : un bandeau capitonné, un rang de clous
  B.add(grid(66, 8, (x, y) => { const u = 0.62 + (w - 1.24) * x, a = (x * 9) % 1, h = 0.03 * Math.sqrt(Math.max(0, 1 - (2 * a - 1) ** 2)) * Math.sin(y * Math.PI) ** 0.5; return [u, 0.3 + 0.36 * y, 1.655 + h]; }), { ...o, shade: 0.98 });
  for (let i = 1; i < 9; i++) B.add(ball(0.022, 6), { at: [0.62 + ((w - 1.24) * i) / 9, 0.48, 1.66], ...o, shade: 0.7 });
  const nail = (u, v, t) => B.add(ball(0.02, 6, 1), { at: [u, v, t], col: '#D9B565', m: { gloss: 0.8, glow: 0.3 } }); for (let i = 0; i <= 30; i++) nail(0.66 + ((w - 1.32) * i) / 30, 0.3, 1.685);
  for (const s of [-1, 1]) seat(B, 1.38, 0.42, 1.06, [cu + s * 0.695, 1.15, 1.16], { col: HIDE, m: LEATHER, shade: 1.08, r: 0.15 });
  for (const s of [-1, 1]) {
    // le bout de l'accoudoir : droit côté assise, il s'enroule vers l'extérieur (e : de combien on rentre)
    const u = s < 0 ? UL - rc[0] : w - UL + rc[0], roll = (e) => [[-0.115 + e, -1.4 + e], [0.29 - e, -1.4 + e], [0.29 - e, -0.02], ...arc(0, 0, 0.29 - e, 4, 236, 18), [-0.115 + e, -0.36 - e * 0.4]].map(([a, b]) => [-s * a, b]), turn = (p) => (s < 0 ? p : p.reverse());
    B.add(slab(turn(roll(0)), 0.12, 0.04), { at: [u, rc[1], T1 + 0.02], ...o, shade: 0.96 }); B.add(slab(turn(roll(0.075)), 0.05, 0.022), { at: [u, rc[1], T1 + 0.075], ...o, shade: 1.06 });
    const edge = roll(0.038).slice(1), path = [...edge, roll(0.038)[0]], step = 0.062; let run = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let p = step - run; while (p <= l) { nail(u + a[0] + ((b[0] - a[0]) * p) / l, rc[1] + a[1] + ((b[1] - a[1]) * p) / l, T1 + 0.083); p += step; } run = l - (p - step); }
  }
  for (const s of [-1, 1]) { foot(B, cu + s * 1.66, 1.54, 0.3, 0.11, '#4A2C1E'); foot(B, cu + s * 1.52, 0.46, 0.3, 0.11, '#4A2C1E'); }
}

export const SOFAS = { velours, pouf, banane, angle, griffe, club, chesterfield };
