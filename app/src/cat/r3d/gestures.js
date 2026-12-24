// Les gestes du chat, par-dessus sa pose (poses.js) : boire son café à deux pattes, écrire à sa table, gratter son
// poteau, s'étirer en bâillant, faire sa toilette, saluer, sauter de joie. Chacun déplace ses pattes, sa tête et son
// buste, d'une force w (0 à 1) : on entre et on sort de chaque geste en douceur. Module pur (testé dans scripts/r3d.test.mjs).
//
// Les points s'écrivent sur le chat au repos (catBody.js) : rig.where les suit, où que soient sa poitrine et sa tête.
import { BASE, riseOf } from '../grow.js';
import { PF, Q, V } from './rig.js';

const { sin, cos, PI, min, max, floor, abs } = Math, E = Q.euler;
export const ss = (a, b, v) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
// monte entre a et b, redescend entre c et d
export const hump = (a, b, c, d, v) => ss(a, b, v) * (1 - ss(c, d, v));
const to = (X, k, v, w) => { const i = PF[k]; for (let j = 0; j < 3; j++) X.n[i + j] += (v[j] - X.n[i + j]) * w; };
export const turn = (X, i, q, w = 1) => { X.q[i] = Q.mix(X.q[i], Q.mul(X.q[i], q), w); }; // 0 : le bassin, 1 : la poitrine, 2 : la tête, 3 et 4 : les pieds
export const hands = (X, rig, on, f, w, elbow) => { for (const [k, e, s] of [['hR', 'eR', 1], ['hL', 'eL', -1]]) { const p = f(s); if (p) { to(X, k, on ? rig.where(X, on, p) : p, w); if (elbow) to(X, e, [s * elbow[0], elbow[1], elbow[2]], w); } } };
const tailUp = (X, w) => { const h = X.n[PF.hip + 1]; to(X, 't1', [4, h - 4, -27], w); to(X, 't2', [5, h + 14, -38], w); to(X, 't3', [3, h + 40, -39], w); to(X, 't4', [6, h + 64, -32], w); };
export const ears = (X, back, out, w) => { for (const i of [0, 2]) { X.n[PF.ears + i] += (back - X.n[PF.ears + i]) * w; X.n[PF.ears + i + 1] += (out - X.n[PF.ears + i + 1]) * w; } };

// ---------- Ceux qui durent ----------
// f(X, rig, t (depuis quand), w, o) → { lid, mouth, look : [x, y], glad (ce que fait son visage : paupières, bouche, regard,
// yeux rieurs), head (de combien il tient sa tête : le regard la laisse), mug, pen, page (ce qu'il tient : { p, q, k }) }
export const HOLDS = {
  // Sa tasse à deux pattes ; de temps en temps, il souffle dessus, puis il boit, les yeux fermés.
  cup(X, rig, t, w) {
    const c = t % 9, blow = hump(1.4, 1.9, 2.9, 3.4, c), sip = hump(3.9, 4.7, 6.3, 7.1, c);
    turn(X, 1, E(3 - 5 * sip), w); turn(X, 2, E(4 + 7 * blow - 15 * sip), w);
    const p = V.mix(rig.where(X, 'chest', [0, 64 + sin(t * 1.9) * 0.4, 28]), rig.where(X, 'head', [0, 91.5, 42]), max(sip, blow * 0.42)), q = Q.mul(Q.mix([0, 0, 0, 1], X.q[1], 0.6), Q.axis(1, 0, 0, -4 - 44 * sip));
    hands(X, rig, null, (s) => V.add(p, Q.rot(q, [s * 11, -2.5, -7])), w, [0.9, -0.75, -0.2]);
    return { head: 0.75, lid: sip, mouth: blow * 0.35, look: [0, -0.7 * max(blow, 0.25)], mug: { p, q, k: w } };
  },
  // Il écrit : une ligne après l'autre, du haut de la page vers lui ; puis il relève la tête, cherche ses mots, et tourne la page.
  // o : { y : la hauteur de la table, z : la page, devant lui } (en unités du chat, depuis ce sur quoi il est assis)
  write(X, rig, t, w, o) {
    const cheek = rig.G.desk.cheek;
    const ROWS = 6, per = 1.7, C = ROWS * per + 3.6, c = t % C, row = min(ROWS - 1, floor(c / per)), u = c >= ROWS * per ? 1 : (c - row * per) / per, run = min(1, u / 0.84), back = row < ROWS - 1 ? ss(0.84, 1, u) : 0, think = hump(ROWS * per, ROWS * per + 0.6, C - 0.9, C - 0.3, c);
    const end = c - ROWS * per, anew = ss(0.7, 2.6, end), x = -8.5 + 17 * (end >= 0 ? 1 - anew : run * (1 - back)), z = o.z + 8.6 - (row + (end >= 0 ? 0 : back)) * (1 - anew) * 2.9, live = run < 1 && c < ROWS * per ? 1 : 0;
    turn(X, 1, E(13 - 9 * think, x * 0.25), w); turn(X, 2, E(17 - 25 * think, x * 0.7 + 10 * think, -7 * think), w);
    // la pointe du crayon ; la patte le tient un peu plus haut
    // (en cherchant ses mots, il pose le bout de son crayon contre sa joue ; petit, il le garde en l'air)
    const tip = V.mix([x + 1 + live * 0.5 * sin(t * 25), o.y + 0.7 + (back > 0 && c < ROWS * per ? 3.4 * sin(PI * back) : 0), z + live * 0.6 * sin(t * 33)], cheek ? rig.where(X, 'head', [25, 103, 40]) : [15 + sin(t * 2.4), o.y + 9 + 0.8 * sin(t * 3.1), o.z + 3], think), dir = V.unit(V.mix([0.62, 1, -0.34], cheek ? [-0.72, -0.66, -0.2] : [0.45, 1, -0.5], think));
    hands(X, rig, null, (s) => (s > 0 ? V.add(tip, V.add(V.mul(dir, 9), V.mix([3.4, 1.2, -5.5], cheek ? [2, -9, -4.5] : [3.4, 1.2, -5.5], think))) : [-13, o.y + 5.2, o.z - 3]), w, [0.95, -0.1, -0.5]);
    return { head: 1, lid: 0.6 * (1 - think), mouth: 0, look: think > 0.5 ? [-0.5, 0.65] : [x * 0.03, -0.85], pen: { p: tip, q: Q.mul(Q.frame(dir, [0, 0, 1]), Q.axis(0, 1, 0, 30)), k: w }, page: { z: o.z, k: w }, ink: { n: floor(t / C), rows: c >= ROWS * per ? ROWS : row + run } };
  },
  // Il gratte son poteau, une patte après l'autre, bien appuyé dessus ; puis il s'arrête et nous regarde, content. o : { d : la distance du
  // poteau, post : son épaisseur }
  scratch(X, rig, t, w, o) {
    const c = t % 7, on = hump(0.1, 0.7, 4.1, 4.7, c), k = w * on, f = (s) => { const u = (t * 2.3 + (s > 0 ? 0 : 0.5)) % 1; return u < 0.55 ? { y: 1 - u / 0.55, off: 0 } : { y: (u - 0.55) / 0.45, off: sin(PI * ((u - 0.55) / 0.45)) }; };
    const lean = max(0, o.d - 33), rise = riseOf(rig.G, 72) / rig.G.size - riseOf(BASE, 72); X.n[PF.hip + 2] += (lean * 0.45 + 1.4 * sin(t * 14.4)) * k; turn(X, 0, E(lean * 0.55), k); turn(X, 1, E(lean * 0.95 + 1.6 * sin(t * 14.4)), k); turn(X, 2, E(-lean * 1.05 - 5), k);
    hands(X, rig, null, (s) => { const { y, off } = f(s); return [s * 6.5 * rig.G.chest[0], 47 + rise + 19 * y, o.d - o.post - 7 * off]; }, k, [0.8, -0.6, -0.4]); ears(X, -9, 6, k); tailUp(X, k * 0.85);
    return { head: on * 0.9, lid: 0.66 * on, mouth: 0.5 * (1 - on), look: [0, -0.3 * on] };
  },
  // Le nez dans sa gamelle : il croque, relève la tête, se lèche les babines.
  eat(X, rig, t, w) {
    const c = t % 8.4, down = 1 - hump(5.2, 5.8, 7.6, 8.2, c); turn(X, 2, E(down * (15 + 4.5 * sin(t * 9.5)) - 4 * (1 - down), 2.5 * sin(t * 2.1) * down), w); X.n[PF.hip + 2] += 0; ears(X, -3 * down, 7 * down, w);
    return { head: down, lid: 0.7 * down, look: [0, -0.8 * down], mouth: down ? 0.35 + 0.35 * sin(t * 9.5) : 0.5 * abs(sin(t * 5)) };
  },
};

// ---------- Ceux qui passent ----------
// { dur (secondes), run(X, rig, u (0 à 1), o) → { lid, mouth, head, dy (il décolle : unités du chat), cool (la paupière plate),
// smirk (le sourire en coin), hush (la bouche fermée) } } ; o : { sit, side, lie }
export const ACTS = {
  // Un grand étirement : sur la pointe des pieds, les bras au ciel, un bâillement, et tout retombe.
  stretch: { dur: 3.1, run(X, rig, u, o) {
    const up = hump(0.02, 0.32, 0.70, 0.90, u), top = hump(0.3, 0.42, 0.62, 0.72, u), tr = top * sin(u * 210) * 0.45;
    if (!o.sit) { X.n[PF.hip + 1] += 3.2 * up; for (const [f, q, s] of [['fR', 4, 1], ['fL', 3, -1]]) { X.n[PF[f] + 1] += 4.2 * up; turn(X, q, E(27 * up)); } } tailUp(X, up * (o.sit ? 0 : 0.9));
    turn(X, 0, E(-3), up); turn(X, 1, E(-9), up); turn(X, 2, E(-13, 0, 4 * sin(u * 9)), up); hands(X, rig, 'chest', (s) => [s * (43 + tr), 104 + tr, -3], up, [0.6, 0.5, -0.6]); ears(X, -14, 8, up);
    return { head: up, lid: up, mouth: 1.75 * hump(0.24, 0.4, 0.58, 0.72, u) };
  } },
  // Au réveil, encore assis : un bâillement, les yeux qui s'ouvrent petit à petit.
  yawn: { dur: 2.2, run(X, rig, u) {
    const k = hump(0.08, 0.4, 0.62, 0.88, u); turn(X, 2, E(-15, 0, 5), k); turn(X, 1, E(-4), k); ears(X, -14, 8, k); return { head: k, lid: max(k, 0.55 * (1 - ss(0.6, 1, u))), mouth: 1.75 * hump(0.14, 0.42, 0.6, 0.82, u) };
  } },
  // De joie : deux petits sauts, les bras en l'air.
  cheer: { dur: 1.5, run(X, rig, u, o) {
    if (o.lie) { const k = hump(0, 0.25, 0.65, 1, u); turn(X, 2, E(-14), k); ears(X, 6, -2, k); return { head: k, open: k, mouth: k }; }
    const up = hump(0, 0.14, 0.78, 1, u), s = (u % 0.42) / 0.42, air = u < 0.84 ? 4 * s * (1 - s) : 0, H = o.sit ? 3.5 : 15; hands(X, rig, 'chest', (q) => [q * 45, 96 + 7 * air, 10], up, [0.8, 0.2, -0.5]); turn(X, 1, E(-5), up); turn(X, 2, E(-7, 0, 7 * sin(u * 15)), up);
    if (!o.sit) { for (const [f, q] of [['fR', 4], ['fL', 3]]) { X.n[PF[f] + 1] -= 2 * air; turn(X, q, E(22 * air)); } tailUp(X, up); } ears(X, 5, -3, up);
    return { head: up, lid: ss(0.03, 0.14, u) * (1 - ss(0.8, 0.95, u)), glad: 1, mouth: 1.25 * up, dy: H * air };
  } },
  // Une caresse : il penche la tête dans la main, les yeux fermés, et ronronne. side : de quel côté on le touche.
  pet: { dur: 1.9, run(X, rig, u, o) {
    const k = hump(0, 0.16, 0.74, 1, u), s = o.side || 1, r = sin(u * 13) * 0.55 + 0.45; turn(X, 2, E(o.lie ? -5 : 5, s * 7 * r, -s * 12 * r), k); if (!o.lie) turn(X, 1, E(0, s * 3 * r, -s * 4 * r), k); ears(X, -8, 9, k);
    const s2 = min(1, u / 0.2), dy = !o.lie && !o.sit ? 11 * 4 * s2 * (1 - s2) : 0; return { head: k * 0.9, lid: k, mouth: 0.8 * k, dy };
  } },
  // Un coucou de la patte.
  hello: { dur: 1.9, run(X, rig, u) {
    const k = hump(0, 0.2, 0.76, 1, u); const s = sin(u * 24); turn(X, 1, E(-1, 5, 7), k); turn(X, 2, E(-3, -3, 7 + 1.5 * s), k); to(X, 'hR', rig.where(X, 'chest', [46 + 5 * s, 92 + 4 * cos(u * 24), 14]), k); to(X, 'eR', [0.9, -0.5, -0.2], k); return { head: k * 0.6, lid: 0, mouth: 0.9 * k };
  } },
  // Le Mini-boss prend la pose : il plisse les yeux et il sourit, le menton levé, puis un petit oui de la tête. C'est une
  // mine qui passe : au repos, son visage est celui que le joueur a choisi.
  poise: { dur: 2.9, run(X, rig, u, o) {
    const k = hump(0.02, 0.2, 0.8, 0.97, u), nod = hump(0.5, 0.58, 0.6, 0.72, u), s = o.side || 1; if (!o.lie) turn(X, 1, E(-2.5, s * 2), k); turn(X, 2, E(-6 * k + 9 * nod, -s * 5 * k, s * 4 * k)); ears(X, 3, -2, k);
    return { head: 0.55 * k, lid: 0.54 * k, cool: k, smirk: hump(0.12, 0.27, 0.8, 0.95, u), hush: k };
  } },
  // Le chaton perd l'équilibre : il penche, bat des pattes, se rattrape, tout étonné.
  oops: { dur: 2.1, run(X, rig, u, o) {
    const s = o.side || 1, tip = hump(0.04, 0.3, 0.4, 0.56, u), wob = hump(0.5, 0.6, 0.7, 0.94, u) * sin(u * 34), a = s * (15 * tip + 3.2 * wob), f = hump(0.12, 0.26, 0.5, 0.66, u), t = u * 40; if (o.lie) { turn(X, 2, E(-6 * tip), 1); return { head: tip, open: tip, mouth: 0 }; }
    turn(X, 0, E(0, 0, -0.45 * a)); turn(X, 1, E(-3 * f, 0, -0.55 * a)); turn(X, 2, E(-5 * f, 0, 0.7 * a)); X.n[PF.hip] += 0.24 * a;
    hands(X, rig, 'chest', (q) => [q * 41, 84 + 8 * sin(t + (q > 0 ? 0 : 2.2)), 13], f, [0.8, -0.3, -0.4]); ears(X, -12, 9, f); return { head: 0.85 * max(f, tip), lid: 0, mouth: 1.1 * f, dy: 0 };
  } },
  // Sa toilette : il se lèche la patte, puis la passe derrière l'oreille.
  groom: { dur: 5.4, run(X, rig, u, o) {
    const s = o.side || 1, H = s > 0 ? 'hR' : 'hL', L = s > 0 ? 'eR' : 'eL', w = hump(0, 0.1, 0.9, 1, u), rub = hump(0.46, 0.56, 0.84, 0.92, u), lick = 1 - rub, l = sin(u * 5.4 * 14), r = 0.5 + 0.5 * sin(u * 5.4 * 7);
    turn(X, 2, E(12 * lick + 3 * l * lick + 14 * rub, s * (12 * lick - 6 * rub), -s * 15 * rub), w); turn(X, 1, E(6, s * 3), w);
    to(X, H, V.mix(rig.where(X, 'head', [s * 9, 90 + 1.6 * l, 41]), rig.where(X, 'head', [s * (30 - 5 * r), 107 + 11 * r, 33]), rub), w); to(X, L, [s * 0.9, -0.5, -0.2], w); return { head: w, lid: w * (0.66 + 0.34 * rub), mouth: 0.55 * lick * w * (0.5 + 0.5 * l) };
  } },
};
