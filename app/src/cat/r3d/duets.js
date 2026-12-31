// Les gestes à deux, pendant une visite : le museau contre le museau, la patte dans la patte, la pelote qu'on se renvoie… Chacun se
// joue par-dessus la pose du chat (actor.js, env.duet), comme ceux de gestures.js, mais il répond à l'autre : le point où ils se touchent
// est dans la pièce, et chaque chat l'atteint avec ses propres mesures (le grand se penche, le petit se hausse). Module pur, testé dans
// scripts/duo.test.mjs. Qui joue quoi, où et quand : duo.js.
//
// DUETS[nom](X, rig, H, q) → ce que fait son visage (comme ACTS). H : actor.js. q : { t (secondes), w (la force du geste), sd (1 : l'autre est à sa
// droite sur l'image, -1 : à sa gauche), lead (c'est lui qui commence), st (son étape), other (celle de l'autre), brim (la visière de son
// chapeau), hat, M (le point où ils se touchent, dans la pièce), mate(v) (où est un point de la tête de l'autre, dans la pièce),
// at (où ils sont tous les deux : [lui, l'autre], { x, y, z }), plan (ce que duo.js a tiré au sort) }.
import { ears, hump, ss, turn } from './gestures.js';
import { clonePose, PF, Q, V } from './rig.js';

const { abs, cos, max, min, PI, sin } = Math, E = Q.euler, clamp = (v, a, b) => max(a, min(b, v));
export const NOSE = [0, 98, 36]; // le bout de son museau (catBody.js, au repos)
export const KIT = 1, BOSS = 6; // jusqu'à cette étape, il rate un peu tout ; le Mini-boss
const to = (X, k, v, w) => { const i = PF[k]; for (let j = 0; j < 3; j++) X.n[i + j] += (v[j] - X.n[i + j]) * w; };
const lift = (X, dy, dz, w) => { X.n[PF.hip + 1] += dy * w; X.n[PF.hip + 2] += dz * w; };
const tiptoe = (X, k) => { for (const [f, q] of [['fR', 4], ['fL', 3]]) { X.n[PF[f] + 1] += 4.4 * k; turn(X, q, E(26 * k)); } };
const tail = (X, P, w) => P.forEach((p, i) => to(X, 't' + (i + 1), p, w));
const giggle = (X, t, k) => { const s = sin(t * 21); lift(X, 0.9 * s, 0, k); turn(X, 1, E(2 + 1.6 * s), k); turn(X, 2, E(-7, 0, 3 * sin(t * 5)), k); return { glad: k > 0.4 ? 1 : 0, lid: 0.9 * k, mouth: (0.9 + 0.3 * s) * k, head: 0.5 * k }; };

// ---------- Aller au bon endroit ----------
// Se pencher (b > 0, jusqu'à 2) ou se hausser (b < 0, jusqu'à -1), le regard droit devant. sit : assis, il ne plie pas les genoux.
function stoop(X, b, sit) {
  if (b < 0) { const k = -b; if (!sit) { lift(X, 4.6, 0, k); tiptoe(X, k); } turn(X, 1, E(3), k); turn(X, 2, E(-22), k); return; }
  turn(X, 0, E(11 * b)); turn(X, 1, E(20 * b)); turn(X, 2, E(-15 * b)); if (sit) return; lift(X, -8 * b, -4.5 * b, 1);
}
// Amener un point de sa tête (v) au point L (dans ses unités) : la bonne hauteur en se penchant, le reste en avançant un peu tout le corps.
export function headTo(X, rig, v, L, w, sit = false, tip = 0) {
  const yOf = (b) => { const P = clonePose(X); stoop(P, b, sit); if (tip) turn(P, 2, E(tip)); return rig.where(P, 'head', v)[1]; };
  let lo = -1, hi = 3; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (yOf(m) > L[1]) lo = m; else hi = m; } // (plus il se penche, plus sa tête est basse)
  stoop(X, ((lo + hi) / 2) * w, sit); if (tip) turn(X, 2, E(tip), w);
  const d = V.sub(L, rig.where(X, 'head', v)), far = sit ? 7 : 13; for (let i = 0; i < 3; i++) X.n[PF.hip + i] += clamp(d[i], i === 1 ? (sit ? -2 : -11) : -far, i === 1 ? (sit ? 1 : 3) : far) * w;
}
// Poser une patte (sd : laquelle, 1 la droite de l'image) sur le point L, coude plié ; si elle est trop courte, il avance le corps.
const HAND = 7.5; // de son poignet au milieu de sa patte
export function pawTo(X, rig, H, sd, L, w, elbow = [0.8, -0.75, -0.2]) {
  const k = sd > 0 ? 'R' : 'L', sh = rig.where(X, 'chest', [sd * 14, 78, 0]), d = V.sub(L, sh), n = V.len(d), u = V.mul(d, 1 / (n || 1)), hand = HAND * H.G.hand, reach = 33 * H.G.arm[0] * min(H.G.soft, 1.16), miss = clamp(n - hand - reach, 0, 11);
  X.n[PF.hip] += u[0] * miss * w; X.n[PF.hip + 2] += u[2] * miss * w; if (u[1] < 0) { X.n[PF.hip + 1] += u[1] * miss * w; } turn(X, 1, E(0, 0, -sd * miss * 0.7), w);
  to(X, 'h' + k, V.sub(L, V.mul(u, hand)), w); to(X, 'e' + k, [sd * elbow[0], elbow[1], elbow[2]], w);
}
const freePaw = (X, rig, sd, v, w, elbow = [0.8, -0.4, -0.3]) => { const k = sd > 0 ? 'R' : 'L'; to(X, 'h' + k, rig.where(X, 'chest', v), w); to(X, 'e' + k, [sd * elbow[0], elbow[1], elbow[2]], w); };
const kid = (q) => q.st <= KIT, boss = (q) => q.st >= BOSS;

// ---------- La pelote ----------
export const BALL = 0.25; // son rayon
// Où elle est à l'instant t : elle va d'un pied à l'autre. plan : { hits : [[t, vers qui (0 ou 1)]…], end }, P : ses deux arrêts dans la pièce ([x, z]).
export function ballAt(t, plan, P) {
  const { hits, end } = plan; let i = -1; while (i + 1 < hits.length && t >= hits[i + 1][0]) i++;
  const from = i < 0 ? 1 - hits[0][1] : 1 - hits[i][1], a = P[from], b = P[1 - from], u = i < 0 ? 0 : min(1, (t - hits[i][0]) / plan.fly), e = 1 - (1 - u) ** 1.7;
  const k = hump(0, 0.35, end - 0.35, end, t), pop = i >= 0 && hits[i][2] ? 1 : 0, y = BALL + (pop ? 1.15 * 4 * u * (1 - u) : 0.22 * abs(sin(u * PI * 2)) * (1 - u));
  return { x: a[0] + (b[0] - a[0]) * e, z: a[1] + (b[1] - a[1]) * e, y, k, roll: ((from ? -1 : 1) * e * Math.hypot(b[0] - a[0], b[1] - a[1])) / BALL + i * 1.3 };
}

// La tasse à deux pattes contre sa poitrine, puis aux lèvres (comme HOLDS.cup).
function sipping(X, rig, sip, w) {
  turn(X, 1, E(3 - 5 * sip), w); turn(X, 2, E(4 - 15 * sip), w);
  return { p: V.mix(rig.where(X, 'chest', [0, 64, 28]), rig.where(X, 'head', [0, 91.5, 42]), sip), q: Q.mul(Q.mix([0, 0, 0, 1], X.q[1], 0.6), Q.axis(1, 0, 0, -4 - 44 * sip)) };
}
const both = (X, m, w) => { for (const s of [1, -1]) { const k = s > 0 ? 'R' : 'L'; to(X, 'h' + k, V.add(m.p, Q.rot(m.q, [s * 11, -2.5, -7])), w); to(X, 'e' + k, [s * 0.9, -0.75, -0.2], w); } };

export const DUETS = {
  // Bonjour : ils se font face et agitent la patte (le geste est celui de gestures.js, hello).
  coucou: () => ({ mouth: 0.8 }),
  // Nez à nez : ils se touchent le museau, les yeux fermés. plan.sneeze : l'un des deux éternue.
  nez(X, rig, H, q) {
    const k = hump(0.3, 1.2, 3.1, 4, q.t) * q.w, on = hump(1.1, 1.5, 2.9, 3.4, q.t), rub = sin(q.t * 5.2) * on, L = H.local(q.M), tip = q.brim ? -4 - q.brim * 0.55 : 0; let s = 0;
    L[0] += rub * 1.3; L[1] += rub * 0.5; headTo(X, rig, NOSE, L, k, false, tip); ears(X, -3, 5, k); turn(X, 2, E(0, 0, q.sd * 4 * rub), k);
    if (q.plan.sneeze && q.lead) { const a = hump(3.3, 3.8, 3.95, 4.05, q.t), b = hump(3.95, 4.05, 4.2, 4.7, q.t); turn(X, 2, E(-20 * a + 24 * b), q.w); turn(X, 1, E(-5 * a + 12 * b), q.w); s = a; return { head: max(k, a, b), lid: max(on, a, b), mouth: 1.5 * a + 0.4 * on }; }
    return { head: k, lid: on * q.w, mouth: 0.8 * k + (q.plan.sneeze ? 0.9 * ss(4.2, 4.6, q.t) : 0), glad: q.plan.sneeze && q.t > 4.4 ? 1 : 0, hush: s };
  },
  // Tape dans la patte. plan : { hit (quand elles se touchent), miss (la première fois, raté : quand, ou rien), end }. Le petit s'élance et bat l'air ;
  // le Mini-boss la donne sans se presser.
  tape(X, rig, H, q) {
    const { hit, miss, end } = q.plan, t = q.t, L = H.local(q.M), clumsy = miss && kid(q), cool = boss(q);
    const up = hump(0.25, 0.8, end - 1.1, end - 0.6, t), back = (T) => hump(T - 0.55, T - 0.22, T - 0.16, T, t), push = hump(hit - 0.12, hit, hit + 0.22, hit + 0.6, t), rest = V.add(L, [-q.sd * 9, cool ? -3 : 2, -3]), w = up * q.w;
    let P = V.mix(rest, L, clumsy || !miss ? max(push, 0) : max(push, 0.35 * up)); const wind = back(hit); P = V.add(P, [-q.sd * 9 * wind, 6 * wind, -5 * wind]);
    if (clumsy) { const b = back(miss), f = hump(miss - 0.16, miss + 0.05, miss + 0.15, miss + 0.55, t); P = V.add(P, [q.sd * (-9 * b + 7 * f), 7 * b - 17 * f, 9 * f]); turn(X, 1, E(9 * f, q.sd * 9 * f, -q.sd * 11 * f), q.w); }
    pawTo(X, rig, H, q.sd, P, w);
    const wob = clumsy ? hump(miss + 0.1, miss + 0.3, miss + 0.8, miss + 1.1, t) : 0; if (wob) { turn(X, 0, E(0, 0, q.sd * 6 * sin(t * 13)), wob); freePaw(X, rig, -q.sd, [-q.sd * 40, 86 + 7 * sin(t * 26), 10], wob * q.w); ears(X, -11, 9, wob); }
    const joy = hump(hit + 0.25, hit + 0.45, end - 0.8, end - 0.3, t), s = ((t - hit) % 0.5) / 0.5;
    if (cool) { turn(X, 2, E(-5, 0, q.sd * 4), joy); return { head: 0.3 * joy, cool: joy, lid: 0.5 * joy, smirk: joy, hush: joy }; }
    return { mouth: 0.9 * max(joy, 0.5 * up) + 0.7 * wob, dy: joy && t > hit + 0.3 && t < hit + 1.3 ? 9 * 4 * s * (1 - s) * q.w : 0, glad: joy > 0.6 ? 1 : 0, lid: joy * 0.6 };
  },
  // La toilette : le plus grand lèche la tête de l'autre, qui ferme les yeux. (Sous un chapeau : la joue.)
  toilette(X, rig, H, q) {
    const k = hump(0.4, 1.4, 6.2, 7.1, q.t) * q.w, l = sin(q.t * 8.2);
    if (q.lead) {
      const v = q.plan.cheek ? [-q.sd * 29, 101, 15] : [-q.sd * 24, 121, 13], L = H.local(q.mate(v)); L[1] += 1.6 + 2.6 * l; L[2] -= 1; headTo(X, rig, [0, 92, 36], L, k, true, 6); ears(X, -2, 5, k);
      return { head: k, lid: 0.62 * k, mouth: (0.35 + 0.45 * max(0, l)) * k };
    }
    turn(X, 2, E(9, 0, -q.sd * (7 + 1.5 * l)), k); turn(X, 1, E(2, 0, -q.sd * 3), k); ears(X, -7, 9, k);
    return { head: k, lid: ss(1, 1.8, q.t) * k, mouth: 0.75 * k, open: 0 };
  },
  // La pelote : ils se la renvoient du pied. plan : ballAt ; kick : { quand il tape ([t, vraiment touchée])… }.
  pelote(X, rig, H, q) {
    const t = q.t, f = q.sd > 0 ? 'fL' : 'fR', i = q.sd > 0 ? 3 : 4, /* (du pied qui est de notre côté) */ out = {}; let head = 0, oops = 0, joy = 0;
    for (const [T, ok] of q.plan.kicks[q.lead ? 0 : 1]) {
      const b = hump(T - 0.42, T - 0.2, T - 0.14, T, t), k = hump(T - 0.14, T + 0.02, T + 0.12, T + 0.42, t), z = -13 * b + 17 * k, y = 5 * b + (ok ? 5 : 13) * k; if (b + k < 0.01) continue;
      X.n[PF[f] + 2] += z * q.w; X.n[PF[f] + 1] += y * q.w; turn(X, i, E(18 * b - 24 * k), q.w); turn(X, 1, E(6 * b - 7 * k, q.sd * -6 * k), q.w); lift(X, 0, -2.5 * k, q.w);
      for (const s of [1, -1]) freePaw(X, rig, s, [s * 36, 74 + 8 * k, s === q.sd ? 10 : -6], (b + k) * 0.7 * q.w);
      if (!ok) oops = max(oops, hump(T, T + 0.15, T + 0.6, T + 0.95, t));
    }
    if (oops) { turn(X, 0, E(-5 * oops, 0, 6 * sin(t * 15) * oops), q.w); for (const s of [1, -1]) freePaw(X, rig, s, [s * 41, 88 + 8 * sin(t * 30 + s), 12], oops * q.w); ears(X, -12, 9, oops); }
    if (q.plan.bonk && q.plan.bonk.who === (q.lead ? 0 : 1)) { const B = q.plan.bonk.t; head = hump(B - 0.25, B - 0.05, B + 0.05, B + 0.4, t); turn(X, 2, E(-18 * head), q.w); }
    joy = hump(q.plan.end - 1.3, q.plan.end - 1, q.plan.end - 0.3, q.plan.end, t);
    if (q.ball) { const b = ballAt(t, q.plan, q.ball), s = 1 / H.G.size, a = (-H.yaw * 180) / PI; out.held = { pelote: { p: H.local([b.x, b.y, b.z]), q: Q.mul(Q.axis(0, 1, 0, a), Q.axis(0, 0, 1, (-b.roll * 180) / PI)), k: b.k * q.w * 0.7, s: [s, s, s] } }; }
    return { ...out, head: head + 0.5 * oops, mouth: 0.6 + 0.6 * max(joy, oops), glad: joy > 0.5 ? 1 : 0 };
  },
  // La danse : quelques pas en rythme, l'un en miroir de l'autre, puis ils se saluent. Le petit est en retard d'un rien ; le Mini-boss bouge à peine.
  danse(X, rig, H, q) {
    const t = q.t - (kid(q) ? 0.13 : 0), k = hump(0.3, 0.8, 5, 5.5, t) * q.w, big = boss(q) ? 0.5 : kid(q) ? 1.2 : 1, b = t * 2 * PI, s = sin(b / 2) * q.sd, up = abs(sin(b / 2)), bow = hump(5.5, 6.1, 6.7, 7.3, t) * q.w, part = t < 2.8 ? 0 : 1;
    X.n[PF.hip] += 5 * s * k * big; lift(X, -3 * (1 - up) * big, 0, k); turn(X, 0, E(0, 9 * s, -5 * s), k * big); turn(X, 1, E(0, -7 * s, 7 * s), k * big); turn(X, 2, E(-3, 0, -6 * s), k * big);
    for (const [f, i, a] of [['fR', 4, 1], ['fL', 3, -1]]) { const h = max(0, -s * a) * k * big; X.n[PF[f] + 1] += 5.5 * h; turn(X, i, E(16 * h)); }
    for (const a of [1, -1]) freePaw(X, rig, a, part ? [a * (32 + 7 * up), 92 + 11 * sin(b / 2 + a * 0.4), 10] : [a * 30 + 9 * s, 70 + 9 * a * s, 18], k * (boss(q) ? 0.7 : 1));
    if (bow) { turn(X, 1, E(30), bow); turn(X, 2, E(8), bow); lift(X, -2, -5, bow); freePaw(X, rig, q.sd, [q.sd * 8, 66, 27], bow); freePaw(X, rig, -q.sd, [-q.sd * 34, 58, -8], bow, [1, 0, -0.6]); }
    return { head: 0.45 * k + 0.8 * bow, mouth: 0.9 * k + 0.3 * bow, glad: k > 0.8 && part && !boss(q) ? 1 : 0, lid: boss(q) ? 0.45 * k : bow * 0.9, cool: boss(q) ? k : 0, dy: boss(q) ? 0 : 2.6 * up * k };
  },
  // Bouh ! : l'un arrive par derrière à pas de loup, l'autre sursaute, puis ils rient.
  bouh(X, rig, H, q) {
    const t = q.t, laugh = hump(2.7, 3, 4.6, 5.1, t) * q.w;
    if (q.lead) {
      const sly = hump(0, 0.35, 1.3, 1.5, t) * q.w, boo = hump(1.38, 1.55, 2.3, 2.7, t) * q.w, s = clamp((t - 1.4) / 0.42, 0, 1); lift(X, -9 + 1.3 * sin(t * 9), -2, sly); turn(X, 1, E(17), sly); turn(X, 2, E(-9), sly); ears(X, -9, 7, sly);
      for (const a of [1, -1]) { freePaw(X, rig, a, [a * 13, 82, 25], sly); freePaw(X, rig, a, [a * 42, 108, 14], boo, [0.7, 0.3, -0.5]); } turn(X, 1, E(-5), boo);
      const g = laugh ? giggle(X, t, laugh) : {}; return { ...g, head: max(0.4 * sly, 0.4 * boo, g.head || 0), mouth: max(1.6 * boo, g.mouth || 0), lid: max(0.3 * sly, g.lid || 0), dy: 10 * 4 * s * (1 - s) * q.w };
    }
    const jump = clamp((t - 1.56) / 0.5, 0, 1), scared = hump(1.52, 1.62, 2.3, 2.75, t) * q.w; for (const a of [1, -1]) freePaw(X, rig, a, [a * 39, 97, 14], scared); turn(X, 1, E(-8), scared); turn(X, 2, E(-9), scared); ears(X, -18, 14, scared); tail(X, [[2, 40, -28], [3, 62, -36], [3, 88, -38], [4, 110, -34]], scared);
    const g = laugh ? giggle(X, t + 0.07, laugh) : {}; return { ...g, head: max(scared, g.head || 0), mouth: max(1.3 * scared, g.mouth || 0), dy: 17 * 4 * jump * (1 - jump) * q.w };
  },
  // Le café à deux : ils trinquent, puis chacun boit, les yeux fermés.
  cafe(X, rig, H, q) {
    const t = q.t, w = hump(0, 0.6, 5.3, 6, t) * q.w, toast = hump(0.8, 1.4, 1.75, 2.35, t), sip = hump(2.7, 3.3, 4.4, 5, t), L = V.add(H.local(q.M), [-q.sd * 6.8 / H.G.size, 0, 0]), m = sipping(X, rig, sip, w);
    if (toast > 0.01) { const nudge = V.sub(L, rig.where(X, 'chest', [q.sd * 14, 78, 0])), far = max(0, V.len(nudge) - 33 * H.G.arm[0] - 9), u = V.unit(nudge); X.n[PF.hip] += u[0] * min(far, 10) * toast * w; X.n[PF.hip + 2] += u[2] * min(far, 10) * toast * w; }
    both(X, m, w * (1 - toast)); m.p = V.mix(m.p, L, toast); const g = V.add(m.p, [-q.sd * 6.5, -2.5, -6]), k = q.sd > 0 ? 'R' : 'L'; to(X, 'h' + k, g, w * toast); to(X, 'e' + k, [q.sd * 0.7, -0.8, -0.2], w * toast);
    const ah = hump(4.9, 5.1, 5.5, 5.8, t); return { head: max(0.75 * sip, 0.2) * w, lid: max(sip, ah * 0.9) * w, mouth: 0.7 * toast + 0.9 * ah, mug: { p: m.p, q: Q.mix(m.q, [0, 0, 0, 1], toast), k: w, s: [1 / H.G.size, 1 / H.G.size, 1 / H.G.size] } };
  },
  // À la fenêtre : assis côte à côte, de dos, la queue de l'un sur l'autre ; il pose sa tête contre lui.
  fenetre(X, rig, H, q) {
    const k = hump(0.6, 2, 7.4, 8.4, q.t) * q.w, a = q.sd, s = 2.2 * sin(q.t * 1.5), n = 1 / H.G.size;
    if (q.lead) tail(X, [[a * 10, 9, -19], [a * 27, 13, -28 * n], [a * 43 * n, 24 + s, -29 * n], [a * 55 * n, 37 + s, -24 * n]], k); else { turn(X, 2, E(0, 0, -a * 9), k); turn(X, 1, E(0, 0, -a * 3), k); }
    ears(X, 2, -1 + 2 * sin(q.t * 2.3), k); return { mouth: 0.6 * k };
  },
  // La sieste : en boule l'un contre l'autre, les têtes qui se penchent.
  sieste(X, rig, H, q) { const k = ss(q.lead ? 0.6 : 2, q.lead ? 2 : 3.6, q.t) * q.w; turn(X, 2, E(1.5, 0, -q.sd * 8), k); turn(X, 1, E(0, 0, -q.sd * 2.5), k); return { mouth: 0.6 * k }; },
  // L'étirement contagieux : l'un bâille et s'étire (gestures.js, stretch) ; l'autre se retient, secoue la tête, et c'est plus fort que lui.
  etirement(X, rig, H, q) {
    if (q.lead) return { mouth: q.t > 4.4 ? 0.9 : 0, glad: q.t > 5 && q.t < 6.2 ? 1 : 0 };
    const no = hump(1.6, 1.9, 2.5, 2.8, q.t) * q.w; turn(X, 2, E(2, 11 * sin(q.t * 14)), no); return { head: 0.9 * no, lid: 0.8 * no, hush: no };
  },
  // La poignée de patte : très sérieux, trois secousses, puis chacun prend la pose.
  poignee(X, rig, H, q) {
    const t = q.t, k = hump(0.4, 1.1, 3.3, 3.9, t) * q.w, L = H.local(q.M); L[1] += 3.2 * sin((t - 1.3) * 11) * hump(1.25, 1.4, 3, 3.2, t); pawTo(X, rig, H, q.sd, L, k, [0.75, -0.8, -0.1]);
    turn(X, 1, E(4), k); const nod = hump(3.1, 3.4, 3.5, 3.8, t); turn(X, 2, E(12 * nod), q.w); return { head: 0.6 * nod, lid: 0.45 * q.w, cool: q.w, hush: q.w, smirk: ss(3.4, 3.9, t) * q.w };
  },
  // La photo : ils se serrent, un sourire, une patte en l'air. plan.blink : l'un des deux ferme les yeux juste à ce moment-là.
  photo(X, rig, H, q) {
    const t = q.t, k = hump(0.3, 1.1, 4.3, 5, t) * q.w, wave = hump(0.9, 1.5, 3.9, 4.4, t) * q.w, shut = q.plan.blink && !q.lead ? hump(2.35, 2.5, 3, 3.3, t) : 0; turn(X, 2, E(-3 + 6 * shut, 0, -q.sd * 7), k); turn(X, 1, E(-2, 0, -q.sd * 4), k);
    if (boss(q)) turn(X, 2, E(-4), k); else freePaw(X, rig, -q.sd, [-q.sd * (41 + 2 * sin(t * 6)), 99, 12], wave, [0.9, -0.5, -0.2]); ears(X, 4, -2, k);
    const laugh = q.plan.blink && q.lead ? hump(3.2, 3.5, 4.4, 4.9, t) : 0, g = laugh ? giggle(X, t, laugh * q.w) : {}; return { head: max(0.7 * k, g.head || 0), lid: max(shut, g.lid || 0, boss(q) ? 0.5 * k : 0), mouth: max((1 - shut) * 1.05 * k, g.mouth || 0), cool: boss(q) ? k : 0, smirk: boss(q) ? k : 0, glad: g.glad || 0 };
  },
  // « Réduire les animations » : assis ensemble, tout tranquilles.
  ensemble(X, rig, H, q) { turn(X, 2, E(-1, 0, -q.sd * 6)); turn(X, 1, E(0, 0, -q.sd * 3)); return { head: 0.6, mouth: 0.9 }; },
};
