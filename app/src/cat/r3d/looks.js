// Ce que fait le chat devant le tableau de tâches (boardVisit.js), vu de trois quarts dos : il lit, il réfléchit, il inspecte, ou il
// s'étonne. Chacun se joue par-dessus sa pose, comme les gestes de gestures.js et de duets.js. Module pur, testé dans scripts/visits.test.mjs.
//
// LOOKING[nom](X, rig, b, H) → ce que fait son visage (comme ACTS). b : { u (0 à 1 : où il en est), t (secondes), side (1 ou -1 : la patte qui est
// de notre côté), at (le post-it qu'il regarde, dans la pièce) } ; H : actor.js (local : ce point, dans ses unités).
import { ears, hump, turn } from './gestures.js';
import { PF, Q, V } from './rig.js';

const { abs, max, min, sin } = Math, E = Q.euler;
const to = (X, k, v, w) => { const i = PF[k]; for (let j = 0; j < 3; j++) X.n[i + j] += (v[j] - X.n[i + j]) * w; };
const lift = (X, dy, dz, w) => { X.n[PF.hip + 1] += dy * w; X.n[PF.hip + 2] += dz * w; };
const tiptoe = (X, k) => { for (const [f, q] of [['fR', 4], ['fL', 3]]) { X.n[PF[f] + 1] += 4.4 * k; turn(X, q, E(26 * k)); } };
// une patte (s : laquelle) en v, et de quel côté va le coude
const paw = (X, s, v, w, elbow = [0.9, -0.6, -0.3]) => { const k = s > 0 ? 'R' : 'L'; to(X, 'h' + k, v, w); to(X, 'e' + k, [s * elbow[0], elbow[1], elbow[2]], w); };
// la tête levée vers les post-it, le dos un peu en arrière (le regard, lui, suit b.at : actor.js)
const up = (X, k, more = 0) => { turn(X, 1, E(-3 - more * 0.3), k); turn(X, 2, E(-3 - more), k); };
// une oreille qui bouge, à l'instant a
const twitch = (X, s, t, a) => { const u = (t - a) / 0.5; if (u <= 0 || u >= 1) return; const i = PF.ears + (s > 0 ? 2 : 0), k = sin(u * 9.4) * (1 - u); X.n[i] += 16 * k; X.n[i + 1] += 7 * k; };
// la queue, relevée en point d'interrogation
const tail = (X, w, t) => { const h = X.n[PF.hip + 1], s = 2.5 * sin(t * 1.7); to(X, 't1', [4, h - 4, -25], w); to(X, 't2', [7 + s, h + 12, -36], w); to(X, 't3', [5 + 2 * s, h + 36, -38], w); to(X, 't4', [13 + 2 * s, h + 56, -31], w); };

export const LOOKING = {
  // Il lit tout bas, une note après l'autre ; un petit oui de la tête de temps en temps.
  lecture(X, rig, b) {
    const k = hump(0, 0.1, 0.9, 1, b.u), nod = max(0, sin(b.t * 2.4 - 1)) ** 6; up(X, k); turn(X, 2, E(6 * nod), k); turn(X, 1, E(0, 0, 1.6 * sin(b.t * 1.3)), k); twitch(X, b.side, b.t, 1.2); twitch(X, -b.side, b.t, 3.6);
    return { mouth: 0.28 * k * max(0, sin(b.t * 7.5)) * (1 - nod), head: 0 };
  },
  // Il se gratte le menton, la tête penchée.
  reflexion(X, rig, b) {
    const k = hump(0, 0.14, 0.86, 1, b.u), rub = sin(b.t * 9) * hump(0.16, 0.24, 0.7, 0.8, b.u), c = rig.G.desk.chin; up(X, k); turn(X, 2, E(0, 0, b.side * (7 + 1.2 * rub)), k); tail(X, 0.8 * k, b.t);
    paw(X, b.side, rig.where(X, 'head', [b.side * (c[0] + 4), c[1] + 1.6 * rub, c[2] - 2]), k, [1, -0.5, -0.1]); paw(X, -b.side, rig.where(X, 'chest', [b.side * 5, 60, 19]), k, [0.8, -0.8, 0.1]); twitch(X, b.side, b.t, 2.4);
    return { lid: 0.42 * k, head: 0.15 * k };
  },
  // Sur la pointe des pieds, il montre un post-it du bout de la patte, puis le suivant.
  inspection(X, rig, b, H) {
    const k = hump(0.02, 0.16, 0.88, 1, b.u), p = (b.u - 0.12) / 0.8 * 3, tap = max(0, sin(min(0.999, max(0, p % 1)) * Math.PI * 2)) * 2.4; lift(X, 3.6, 0, k); tiptoe(X, k); up(X, k, 2); tail(X, 0.9 * k, b.t);
    const sh = rig.where(X, 'chest', [b.side * 15, 78, 0]), a = V.unit(V.sub(H.local(b.at), sh)), big = (H.G.head[0] - 0.9) / 0.4, d = V.unit([a[0] + (0.55 + 0.6 * big) * b.side, min(a[1], 0.42 - 0.5 * big), a[2]]); // (le bras un peu de côté, pas trop haut : sa tête le cacherait, surtout celle d'un chaton)
    paw(X, b.side, V.add(sh, V.mul(d, (32 + tap) * H.G.arm[0] * min(1.16, H.G.soft))), k, [0.9, -0.5, -0.3]); paw(X, -b.side, rig.where(X, 'chest', [-b.side * 24, 46, -4]), k, [1, 0, -0.6]); ears(X, 5, -2, 0.8 * k);
    return { head: 0.1 * k, mouth: 0.25 * k };
  },
  // Oh ! Il recule d'un coup, les oreilles droites ; puis il s'approche, la tête penchée, pour voir de plus près.
  surprise(X, rig, b) {
    const oh = hump(0.02, 0.07, 0.24, 0.42, b.u), k = hump(0.34, 0.5, 0.88, 1, b.u), hop = hump(0.02, 0.05, 0.06, 0.1, b.u); up(X, max(oh, k)); turn(X, 1, E(-8), oh); turn(X, 1, E(10), k); turn(X, 2, E(-5), k); turn(X, 2, E(0, 0, b.side * 9 * sin(b.t * 1.9)), k); lift(X, 0, -4 * oh + 3.5 * k, 1);
    for (const s of [1, -1]) paw(X, s, rig.where(X, 'chest', [s * 40, 84 + 3 * sin(b.t * 30 + s), 12]), oh, [0.9, -0.2, -0.4]); ears(X, 7, -3, max(oh, 0.5 * k)); twitch(X, b.side, b.t, 3); tail(X, max(oh, 0.7 * k), b.t);
    return { mouth: 0.9 * oh, head: 0.1 * abs(oh), dy: 7 * hop };
  },
};
