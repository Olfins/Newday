// Le chat joue sa scène : de ce que décide sa journée (catSim.js : où il est, ce qu'il fait) à un corps qui bouge. Il
// se tourne vers où il va, pose ses pieds sans glisser, se ramasse et pivote en sautant, s'assoit le dos au dossier,
// s'enfonce dans le coussin, regarde ce qui bouge, cligne, respire. Module pur (testé dans scripts/r3d.test.mjs).
// update(dt, c, env) → { x, y, z (de la pièce), yaw, squash, dent, lid, cool, smirk, gaze, mouth, held (ce qu'il tient) } ; rig.skin : les
// matrices des os. o.grow : ses proportions et son rythme, à son étape (grow.js).
import { BASE } from '../grow.js';
import { blendInto, clonePose, createRig, PF, PN, Q, V } from './rig.js';
import { ALERT, CROUCH, detour, fatten, heavier, LEAP, opened, POSES, raised, SEAT, SIT, splayed, STAND, TUCK, walkInto } from './poses.js';
import { CRAFTS, deskFor, edgeOf, fitted } from './crafts.js';
import { floorOf } from './skirt.js';
import { ACTS, HOLDS } from './gestures.js';
import { LOOKING } from './looks.js';

export const U = 0.02; // une unité du chat de toujours, dans la pièce (à une autre étape, la sienne : U fois sa taille)
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const near = (dt, r) => 1 - Math.exp(-dt * r);
// Un ressort (x, sa vitesse v) vers to, par petits pas : le même mouvement, que les images arrivent vite ou lentement.
const spring = (x, v, to, k, c, dt) => { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += (k * (to - x) - c * v) * h; x += v * h; } return [x, v]; };
const mirrorPose = (p) => { // la même pose de l'autre côté
  const q = clonePose(p), n = q.n, sw = (a, b) => { for (let i = 0; i < 3; i++) { const t = n[PF[a] + i]; n[PF[a] + i] = n[PF[b] + i]; n[PF[b] + i] = t; } n[PF[a]] *= -1; n[PF[b]] *= -1; };
  n[0] *= -1; sw('hL', 'hR'); sw('eL', 'eR'); sw('fL', 'fR'); sw('kL', 'kR'); for (const k of ['t1', 't2', 't3', 't4']) n[PF[k]] *= -1;
  const m = ([x, y, z, w]) => [x, -y, -z, w]; q.q = [m(p.q[0]), m(p.q[1]), m(p.q[2]), m(p.q[4]), m(p.q[3])];
  return q;
};
// la pose de ce nom ; de l'autre côté si side < 0
const FLIPPED = {}; const poseOf = (name, side) => (side < 0 ? FLIPPED[name] || (FLIPPED[name] = mirrorPose(POSES[name])) : POSES[name]);

// Ses coussins (props.js), empilés sous lui jusqu'à up, un peu de travers ; sur une chaise, de plus petits.
const pile = (held, up, w, chair) => { const n = Math.ceil(up / 13), k = chair ? 0.68 : 1; for (let i = 0; i < n; i++) held['cushion' + i] = { p: [i % 2 ? 1.4 : -1, (up / n) * (i - n) * w, (chair ? 2 : 7) + (i % 2)], q: Q.axis(0, 1, 0, [-5, 8, -3, 6][i % 4]), k: 1, s: [k * w, (up / n / 11) * w, k * w] }; };

const SWISH = { to: 'hips', gain: 0.8, k: 70, c: 6 }; // une jupe traîne derrière lui (wear.js, mount)
const RARE = 22; // (s) entre deux poses du boss, au moins : ses yeux plissés passent, ils ne restent pas (posed : depuis la dernière)

// Éveillé là où il dormait : la même place, mais redressé.
const UPRIGHT = { doze: 'nest', loaf: 'rest', curl: 'peek', sleep: 'seat' };
export function createActor(look, o = {}) {
  const rand = o.rand || Math.random, G = o.grow || BASE, u1 = U * G.size, tall = G.hip - BASE.hip, UP = POSES[G.stand], GO = raised(STAND, tall), AT = splayed(POSES.desk, G.desk.big), ALARM = raised(ALERT, tall), pace = Math.sqrt(G.tempo), pep = clamp(1 + 2 * (G.tempo - 1), 0.5, 1.5);
  const rig = createRig(look, G), LONG = { ...HOLDS }, P = clonePose(UP), vel = new Float64Array(PN), X = clonePose(UP), R3 = clonePose(UP), hang = {}; let W = 0, wide = 0, big = 0, apart = 0, worn = {};
  const S = { yaw: null, yv: 0, ph: 0, walk: 0, t: rand() * 10, sink: 0, sv: 0, sq: 0, qv: 0, x: null, z: null, vx: 0, vz: 0, air: false, y0: 0, took: 0, look: 0, ly: 0, lp: 0, gx: 0, gy: 0, blink: 2, lid: 0, bt: 9, ear: 3, et: 9, es: 0, glance: 0, gl: null, notice: null, fright: 0, pet: 0, seat: null, mouth: 0, tw: 0, act: null, hold: {}, face: {}, glad: 0, low: 0, hop: 0, cool: 0, smirk: 0, near: 0, nv: 0, idle: 6 + rand() * 9, own: 2 + rand() * 2, posed: 99 };

  for (const [k, f] of Object.entries({ write: HOLDS.write, ...CRAFTS })) LONG[k] = fitted(f, rig); // (les gestes qui durent ; à une table, à la mesure de ses pattes)

  // Ce qu'il porte et pèse : { mount, skirt, stance, toe, open, fold, twist } (wear.js), weight. Son geste en cours continue.
  function dress({ mount = {}, skirt = null, stance = 0, toe = 0, open = 0, fold = 0, twist = 0, weight = 0 } = {}) { W = weight; wide = stance; big = toe; apart = open; S.own = Math.min(S.own, G.own === 'poise' ? (S.posed > RARE ? 0.7 : 99) : 9); worn = skirt ? { ...mount, skirt: SWISH } : mount; rig.mount(mount, { fold, twist }, skirt); for (const k of Object.keys(hang)) delete hang[k]; for (const k of Object.keys(worn)) hang[k] = { f: 0, fv: 0, s: 0, sv: 0, k: 1, kv: 0, w: k === 'skirt' ? 0 : 1, p: null, v: [0, 0, 0], a: [0, 0, 0], out: k === 'skirt' ? [0, 0, 0] : [0, 0, 1, 1] }; }
  // Ce qui se balance : chaque pièce traîne derrière son geste, puis revient. Le sac et le casque se rangent quand il s'installe
  // (stow : « lie », couché ; « seat », sur un siège aussi ; « back », une planche : et quand il se penche pour manger, elle toucherait sa tête ; « sit », une cape : dès qu'il s'assoit ou se penche pour manger ; lap : aussi quand il s'assoit ; desk : aussi à sa table).
  function swing(dt, c, y, lying, onSeat, air, sitting) {
    const sway = {}; if (dt <= 0) { for (const k of Object.keys(hang)) sway[k] = hang[k].out; return sway; }
    for (const k of Object.keys(hang)) {
      const h = hang[k], m = worn[k], q = rig.at[k === 'skirt' ? 'hips' : k]; if (!q) continue; const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), p = [c.x / u1 + q[0] * cy + q[2] * sy, y / u1 + q[1], -c.z / u1 - q[0] * sy + q[2] * cy], n = near(dt, 22); let jump = !h.p;
      if (h.p) { const d = p.map((v, i) => v - h.p[i]); if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) > 40) jump = true; else for (let i = 0; i < 3; i++) { const v = d[i] / dt, a = (v - h.v[i]) / dt; h.v[i] = v; h.a[i] += (clamp(a, -2600, 2600) - h.a[i]) * n; } }
      h.p = p; if (jump) { h.v = [0, 0, 0]; h.a = [0, 0, 0]; }
      const lx = h.a[0] * cy - h.a[2] * sy, lz = h.a[0] * sy + h.a[2] * cy, T = rig.turn[m.to], lean = (Math.atan2(T[7], T[4]) * 180) / PI, g = (m.gain || 0) * 0.063, eq = m.fall ? clamp(-lean, 0, 30) : g > 0 && k !== 'x1' && k !== 'skirt' ? clamp(-lean, -70, 0) : 0; // (une cape tombe droit quand il bombe le torse ; penché, elle reste sur son dos)
      [h.f, h.fv] = spring(h.f, h.fv, eq + clamp(g * (lz + 0.22 * h.a[1]), -34, 34), m.k || 80, m.c || 6, dt); [h.s, h.sv] = spring(h.s, h.sv, clamp(-g * lx, -30, 30), m.k || 80, m.c || 6, dt);
      const away = (m.stow && lying) || (m.stow === 'seat' && onSeat) || (m.stow === 'back' && (onSeat || lean > 38)) || (m.stow === 'sit' && (onSeat || sitting || lean > 38)) || (m.lap && sitting) || (m.desk && c.work); [h.k, h.kv] = spring(h.k, h.kv, away ? 0 : 1, away ? 320 : 190, away ? 34 : 15, dt); if (away && h.k < 0.03) { h.k = 0; h.kv = 0; }
      if (m.flap) { const fast = air ? 1 : S.walk > 0.2 ? 0.45 : 0.06; h.ph = (h.ph || 0) + dt * (air ? 62 : 24) * (0.4 + fast); h.w += (1 - 0.42 * fast * (0.5 + 0.5 * Math.sin(h.ph)) - (onSeat || lying ? 0.45 : 0) - h.w) * near(dt, 40); }
      if (k === 'skirt') { h.w += (clamp(Math.abs(S.yv) * 2.4, 0, 15) + clamp(-0.08 * h.v[1], 0, 16) - h.w) * near(dt, 12); h.out = [h.f, h.s, h.w]; } // (elle s'ouvre quand il tourne, et quand il retombe)
      else h.out = [h.f, h.s, Math.max(0, h.k), h.w]; sway[k] = h.out;
    }
    return sway;
  }

  // Le ressort : chaque nombre de la pose rejoint le sien avec un peu d'élan.
  function toward(T, dt, w0, z = 0.86) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let s = 0; s < n; s++) for (let i = 0; i < PN; i++) { vel[i] += (w0 * w0 * (T.n[i] - P.n[i]) - 2 * z * w0 * vel[i]) * h; P.n[i] += vel[i] * h; }
    const k = near(dt, w0 * 0.72); for (let i = 0; i < 5; i++) P.q[i] = Q.mix(P.q[i], T.q[i], k);
  }
  const heavy = (name, p) => { const k = name === G.sit || name === 'seat' ? apart : 0, e = name === 'sleep' ? big : 0; if (!k && !e && (!W || !heavier(name))) return p; R3.n.set(p.n); for (let i = 0; i < 5; i++) R3.q[i] = p.q[i]; return detour(opened(fatten(R3, name, W), G, k, name === 'seat' ? 1 : 0), e); };
  // Un geste qui passe (gestures.js, ACTS). side : de quel côté.
  const play = (name, side) => { if (ACTS[name]) S.act = { name, t: 0, side: side || (rand() < 0.5 ? -1 : 1) }; };
  // Ce qu'il fait là où il est : { cup, write, scratch, eat } : de quoi le faire, ou rien.
  function doing(c, down) {
    if (c.moving || c.air) return {}; const o = {};
    if (c.cup) o.cup = {};
    if (c.work && c.desk) { // (lean : tout rond, il se penche davantage)
      const D = G.desk, y = (c.desk[1] - c.y + down) / u1, z = Math.hypot(c.desk[0] - c.x, c.desk[2] - c.z) / u1; if (c.own) o[CRAFTS[c.work] ? c.work : 'write'] = { ...deskFor(G, W, y, z), lean: 2.2 * W };
      // une table de sa pièce : sa feuille y reste à la même place ; petit, il s'avance (near) et s'assoit sur des coussins (up)
      else { const page = clamp(z * G.size, 24, 38) / G.size, near = Math.max(0, page - D.page), up = Math.max(0, y - D.top); o.write = { ...deskFor(G, W, y - up, page - near), near, up }; }
    }
    // (trop loin : un meuble l'a gêné, il s'assoit juste à côté ; petit, il s'approche : le même geste, à la distance de ses pattes)
    const d = c.act && c.watch ? Math.hypot(c.watch[0] - c.x, c.watch[2] - c.z) / U : 0, near = Math.max(0, d / G.size - d);
    if (c.act === 'scratch' && d > 34 && d < 62) o.scratch = { d, near, post: 13.5 / G.size };
    if (c.act === 'eat' && d < 70) o.eat = { near };
    return o;
  }
  // c.board : il regarde le tableau de tâches ({ k, u, t, side, at } : boardVisit.js) ; ses mimiques : looks.js.
  // env.duet(X, rig, H) : son geste dans une scène à deux (duets.js), par-dessus sa pose ; H : { G, yaw, local (un point de la pièce, dans ses unités) }.
  // env : { look: [x, y, z (de la pièce)] ce qu'il regarde, eye: [x, y, z] (nous), drowsy (0 à 1), happy (0 à 1), low (0 à 1 : un petit creux), still (sans geste) }
  function update(dt, c, env = {}) {
    dt = Math.min(dt, 0.1); S.t += dt; S.posed += dt; const over = env.duet || (c.board && !env.still ? (X2, r2, H) => LOOKING[c.board.k](X2, r2, c.board, H) : null); // (le geste de la scène en cours)
    if (S.x == null) { S.x = c.x; S.z = c.z; }
    if (c.waking && !S.woke && !env.still) play('yawn'); S.woke = !!c.waking; // il se réveille : un bâillement avant de se lever
    const jx = c.x - S.x, jz = c.z - S.z, far = Math.hypot(jx, jz) > 1.2; S.x = c.x; S.z = c.z;
    if (dt > 0 && !far) { const k = near(dt, 14); S.vx += (jx / dt - S.vx) * k; S.vz += (jz / dt - S.vz) * k; }
    const sp = Math.hypot(S.vx, S.vz), J = c.jump, onSeat = !!c.on && !c.air, seat = c.seat || null, go = c.moving && !c.air;

    // ---- Vers où il se tourne ----
    const head = go && sp > 0.25 ? Math.atan2(S.vx, -S.vz) : null; let want = S.yaw == null ? c.face ?? 0 : S.yaw, w0 = 9;
    if (c.air && J) {
      if (!S.air) { S.y0 = S.yaw ?? 0; const dx = J.to[0] - J.from[0], dz = J.to[2] - J.from[2]; S.y1 = J.face != null ? J.face : Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, -dz) : S.y0; }
      S.yaw = S.y0 + wrap(S.y1 - S.y0) * ease((J.s - 0.10) / 0.72); S.yv = 0; want = S.yaw;
    } else if (head != null) { want = head; w0 = 11; } else if (c.face != null) want = c.face;
    if (S.yaw == null || far) S.yaw = want;
    if (!c.air) { const [d, v] = spring(0, S.yv, wrap(want - S.yaw), w0 * w0, 1.9 * w0, dt); S.yaw = wrap(S.yaw + clamp(d, -9 * dt, 9 * dt)); S.yv = clamp(v, -9, 9); }

    // ---- La pose voulue ----
    let T = UP, w = 11, z = 0.86; const kind = c.pose === 'sleep' ? 'lie' : c.pose === 'sit' ? 'sit' : 'up';
    const name = kind === 'lie' ? (seat && seat.pose) || 'sleep' : S.hold.eat && S.hold.eat.w > 0.02 && !go && !c.air ? 'eat' : kind === 'sit' ? (seat ? UPRIGHT[seat.pose] || seat.pose || 'seat' : c.work ? 'desk' : G.sit) : G.stand, rest = heavy(name, name === 'desk' && c.own ? AT : poseOf(name, seat ? seat.side : c.side));
    if (c.air && J) {
      const s = J.s; w = 24;
      if (s < 0.12) { T = CROUCH; w = 30; } else if (s < 0.46) T = LEAP; else { T = J.land === 'sit' ? SEAT : J.land === 'lie' ? SIT : TUCK; w = 15; if (s > 0.8 && J.land === 'up') { T = GO; w = 20; } }
    } else if (S.fright > 0) { T = ALARM; w = 26; z = 0.6; } else if (kind === 'lie') { T = rest; w = onSeat || c.y < 0.05 ? 4.6 : 6; z = 0.95; } else if (kind === 'sit') { T = rest; w = 8.5; } else { T = rest; w = 10; }
    if (go) { T = GO; w = 13; }
    if (o.first !== false && !S.init) { S.init = true; P.n.set(T.n); P.q = T.q.map((q) => [...q]); }
    toward(T, dt, w * pace, clamp(z + 0.4 * (1 - G.tempo), 0.5, 1)); // (petit, il rebondit un peu ; grand, il se pose sans hésiter)

    // ---- Marcher : le pas suit la distance parcourue ; il piétine aussi pour se tourner sur place, ou s'approcher (near) ----
    const creep = !go && !c.air && kind === 'up' && S.nv > 0.15 ? S.nv : 0, turning = !go && !c.air && kind === 'up' ? clamp(Math.abs(S.yv) / 3, 0, 0.75) : 0, wk = go ? clamp(sp / 0.9, 0, 1) : Math.max(turning, clamp(creep / 0.9, 0, 0.9));
    S.walk += (wk - S.walk) * near(dt, go ? 14 : 9);
    const stride = (26 * G.hip) / BASE.hip, cyc = stride / 0.56; if (S.walk > 0.02) S.ph = (S.ph + ((go ? sp / u1 : creep ? creep / u1 : Math.abs(S.yv) * 14) * dt) / cyc) % 1; else S.ph = 0.25;
    X.n.set(P.n); for (let i = 0; i < 5; i++) X.q[i] = P.q[i];
    if (S.walk > 0.02) walkInto(X, S.ph, S.walk, go || creep ? stride : 9, tall);
    // il se penche un peu dans les virages
    if (S.walk > 0.1 && go) { const b = clamp(-S.yv * 1.5, -9, 9) * S.walk; X.q[1] = Q.mul(X.q[1], Q.axis(0, 0, 1, b)); }

    // ---- Le poids : le coussin cède, rebondit, puis tient ----
    const weigh = onSeat && seat ? 1 : 0; [S.sink, S.sv] = spring(S.sink, S.sv, weigh, 210, 15, dt);
    if (S.air && !c.air) { S.qv += c.on ? 1.2 : 2.3; if (weigh) S.sv += 5; } // il se reçoit
    [S.sq, S.qv] = spring(S.sq, S.qv, 0, 260, 19, dt); S.air = !!c.air;
    if (seat) S.seat = seat;
    const depth = S.seat ? S.seat.sink : 0, down = depth * S.sink;

    // ---- Regarder ----
    const asleep = kind === 'lie' && !go && !c.air; S.glance -= dt;
    if (S.glance <= 0) { S.glance = (1.8 + rand() * 3.6) / G.tempo; const r = rand(); S.gl = asleep ? null : r < 0.42 ? 'eye' : r < 0.62 ? null : [(rand() - 0.5) * 1.5, (rand() - 0.55) * 0.5]; }
    if (S.notice && (S.notice.until -= dt) <= 0) S.notice = null;
    const tgt = asleep ? null : env.look || (S.notice && S.notice.at) || (go || c.air ? null : c.watch) || (go || c.air ? null : S.gl === 'eye' ? env.eye : null);
    let gy = 0, gp = 0; const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
    if (tgt) { const hx = c.x, hy = c.y - down + rig.at.head?.[1] * u1 + 0.3 * G.size || c.y + 2.2, hz = c.z, B = c.board && tgt === c.watch ? c.board.mid : null, [ax, ay, az] = B ? tgt.map((v, i) => B[i] + 1.8 * (v - B[i])) : tgt, dx = ax - hx, dy = ay - hy, dz = -(az - hz), lx = dx * cy - dz * sy, lz = dx * sy + dz * cy; gy = Math.atan2(lx, lz); gp = -Math.atan2(dy, Math.hypot(lx, lz)); if (B) gp *= 0.55; if (Math.abs(gy) > 2.3) { gy = 0; gp = 0; } } // (B : d'un post-it à l'autre, sa tête bouge assez pour qu'on le voie, sans se renverser)
    else if (Array.isArray(S.gl) && !go && !c.air) [gy, gp] = S.gl;
    if (go) gy += clamp(wrap(want - S.yaw), -0.7, 0.7); // la tête tourne avant le corps
    const my = 1.22, kl = near(dt, env.look ? 9 : 5.5); S.ly += (clamp(gy, -my, my) - S.ly) * kl; S.lp += (clamp(gp, -0.55, 0.42) - S.lp) * kl;
    // (un geste qui demande sa tête la prend au regard)
    const busyHead = Math.min(1, (S.face.head || 0)), lw = asleep ? 0 : 1 - busyHead; S.look += (lw - S.look) * near(dt, busyHead > 0.1 ? 9 : 4);
    if (S.look > 0.01) {
      const ch = S.ly * 0.22 * S.look; X.q[1] = Q.mix(X.q[1], Q.mul(Q.axis(0, 1, 0, (ch * 180) / PI), X.q[1]), 1);
      const base = X.q[2], q = Q.euler((S.lp * 0.82 * 180) / PI, (S.ly * 0.86 * 180) / PI, clamp((-S.ly * 180) / PI, -40, 40) * 0.10 + 1.6 * Math.sin(S.t * 0.7)); X.q[2] = Q.mix(base, Q.mul(q, base), S.look);
    }
    S.gx += (clamp((gy - S.ly * 0.86) * 1.5, -0.9, 0.9) - S.gx) * near(dt, 18); S.gy += (clamp(-(gp - S.lp * 0.82) * 1.5, -0.7, 0.7) - S.gy) * near(dt, 18);

    // ---- Ses gestes : ce qu'il tient, ce qui lui prend ----
    const F = { head: 0, lid: 0, mouth: 0, open: 0, dy: 0, glad: 0, cool: 0, smirk: 0, hush: 0, look: null }, held = {}, want2 = doing(c, down), calm2 = !go && !c.air && !asleep && !over && !Object.keys(want2).length;
    for (const k of Object.keys(LONG)) {
      const h = S.hold[k] || (S.hold[k] = { w: 0, t: 0, o: null }), on = want2[k]; if (on) { if (h.w < 0.01) h.t = 0; h.o = on; } h.w += ((on ? 1 : 0) - h.w) * near(dt, on ? 4.2 : 9); if (h.w < 0.012 && !on) { h.w = 0; continue; }
      if (!env.still) h.t += dt * G.tempo; const w1 = ease(h.w), r = LONG[k](X, rig, h.t, w1, h.o); F.head = Math.max(F.head, r.head * w1); F.lid = Math.max(F.lid, (r.lid || 0) * w1); F.mouth = Math.max(F.mouth, (r.mouth || 0) * w1); if (r.look) F.look = r.look; if (h.o.near && on) F.near = h.o.near * u1; if (h.o.up) { F.up = h.o.up * w1; pile(held, h.o.up, w1, onSeat); } for (const q of ['mug', 'pen', 'page', 'ink']) if (r[q]) held[q] = r[q]; if (r.held) Object.assign(held, r.held); if (r.emit) F.emit = r.emit; for (const q of ['glad', 'cool', 'smirk']) F[q] = Math.max(F[q], (r[q] || 0) * w1); if (r.eye) { S.gl = 'eye'; S.glance = 0.4; }
    }
    // l'envie de s'étirer, de faire sa toilette, de bâiller : de temps en temps, quand rien ne presse
    if (!env.still && calm2 && !S.act && S.fright <= 0) { S.idle -= dt; if (S.idle <= 0) { const st = c.do === 'stretch'; S.idle = st ? 4.5 + rand() * 2.5 : 16 + rand() * 22; if (st) play('stretch'); else if (S.low < 0.5 && (kind === 'sit' && (name === 'sit' || name === 'seat' || name === 'nest'))) play((env.drowsy || 0) > 0.4 && rand() < 0.6 ? 'yawn' : 'groom'); else if (kind === 'up' && rand() < 0.35) play('stretch'); } }
    // le petit geste de son âge : le chaton perd l'équilibre, le Mini-boss prend la pose (aussi après une caresse, ou dans un nouvel habit)
    if (G.own && !env.still && calm2 && !S.act && S.fright <= 0 && S.low < 0.3 && (env.drowsy || 0) < 0.4 && (S.own -= dt) <= 0) { S.own = G.own === 'poise' ? RARE + rand() * 16 : 17 + rand() * 13; if (G.own === 'poise') S.posed = 0; if (G.own === 'poise' || !onSeat) play(G.own); }
    if (S.act && (go || c.air || S.fright > 0) && S.act.name !== 'cheer' && S.act.name !== 'pet') S.act = null;
    if (S.act) {
      const A = ACTS[S.act.name]; S.act.t += dt * G.tempo; const u = S.act.t / A.dur, k = go || c.air ? 0 : 1; if (u >= 1) { if (S.act.name === 'pet' && G.own === 'poise' && S.posed > 8) S.own = Math.min(S.own, 0.5); S.act = null; }
      else if (k || S.act.name === 'cheer') { const r = A.run(X, rig, u, { sit: kind === 'sit', lie: asleep, side: S.act.side }); F.head = Math.max(F.head, r.head || 0); F.lid = Math.max(F.lid, r.lid || 0); F.mouth = Math.max(F.mouth, r.mouth || 0); F.open = r.open || 0; F.glad = Math.max(F.glad, r.glad || 0); F.cool = r.cool || 0; F.smirk = r.smirk || 0; F.hush = r.hush || 0; const was = S.hop; F.dy = (r.dy || 0) * pep; if (was > 0.5 && F.dy < was && F.dy < 1.2 && !S.fell) { S.qv += onSeat ? 0.7 : 1.5; if (weigh) S.sv += 2.5; S.fell = true; } if (F.dy > 3) S.fell = false; }
    }
    if (over && !go && !c.air) {
      const r = over(X, rig, { G, yaw: S.yaw, u: u1, local: ([x, y, z]) => { const dx = (x - c.x) / u1, dz = (c.z - z) / u1, a = Math.cos(S.yaw), b = Math.sin(S.yaw); return [dx * a - dz * b, (y - c.y + down) / u1, dx * b + dz * a]; } });
      if (r) { for (const q of ['head', 'lid', 'mouth', 'glad', 'cool', 'smirk', 'hush', 'open']) F[q] = Math.max(F[q], r[q] || 0); F.dy += r.dy || 0; if (r.look) F.look = r.look; if (r.mug) held.mug = r.mug; if (r.held) Object.assign(held, r.held); if (r.emit) F.emit = r.emit; }
    }
    S.hop = F.dy; S.face = F; if (F.look) { const k = near(dt, 14); S.gx += (F.look[0] - S.gx) * k; S.gy += (F.look[1] - S.gy) * k; } S.glad += (F.glad - S.glad) * near(dt, F.glad ? 40 : 14);
    // un petit creux : le dos rond, les oreilles basses, la queue par terre
    S.low += ((env.low && !asleep ? env.low : 0) - S.low) * near(dt, 2.5);
    if (S.low > 0.01) { const k = S.low; X.q[1] = Q.mul(X.q[1], Q.euler(7 * k)); X.q[2] = Q.mul(X.q[2], Q.euler(6 * k)); X.n[PF.ears] -= 5 * k; X.n[PF.ears + 2] -= 5 * k; X.n[PF.ears + 1] += 17 * k; X.n[PF.ears + 3] += 17 * k; if (!go) for (const t of ['t2', 't3', 't4']) X.n[PF[t] + 1] += (7 - X.n[PF[t] + 1]) * 0.8 * k * (kind === 'up' ? 1 : 0.4); }

    // ---- Les petites choses : respirer, cligner, les oreilles, la queue ----
    const slow = asleep ? 4.4 : 3.1, breath = Math.sin((S.t * 2 * PI) / slow) * (asleep ? 1.35 : 0.9);
    S.blink -= dt; if (S.blink <= 0) { S.blink = 2.2 + rand() * 4.2; S.bt = 0; if (rand() < 0.18) S.blink = 0.32; }
    S.bt += dt; const bl = S.bt < 0.2 ? Math.sin((Math.min(1, S.bt / 0.2) * PI)) : 0, tired = env.drowsy || 0;
    S.pet = Math.max(0, S.pet - dt); const lidT = asleep ? 1 - 0.75 * F.open : S.pet > 0 ? 0.96 : Math.max(tired * 0.68, S.low * 0.71, F.lid); S.lid += (lidT - S.lid) * near(dt, asleep && !F.open ? 2.6 : F.lid > 0.05 ? 16 : 9);
    S.ear -= dt; if (S.ear <= 0) { S.ear = 2.5 + rand() * 6; S.et = 0; S.es = rand() < 0.5 ? 0 : 2; }
    S.et += dt; const tw = S.et < 0.42 ? Math.sin((S.et / 0.42) * PI * 3) * (1 - S.et / 0.42) * 17 : 0; X.n[PF.ears + S.es] += tw; X.n[PF.ears + S.es + 1] += tw * 0.4;
    S.fright = Math.max(0, S.fright - dt);
    const mood = asleep ? F.mouth : S.pet > 0 ? 0.75 : Math.max(F.mouth, (env.happy || 0) * 0.8 * (1 - F.head * 0.7) * (1 - F.hush)) - 0.9 * S.low * (1 - Math.min(1, F.mouth * 2)); S.cool = F.cool; S.smirk = F.smirk; S.mouth += (mood - S.mouth) * near(dt, F.mouth > 0.05 ? 14 : 6);
    const amp = asleep ? 0.8 : go ? 1.5 : c.air ? 1 : kind === 'sit' ? 4.2 : 5.5, spd = asleep ? 0.5 : S.fright > 0 ? 9 : 1.25;
    S.tw += dt * spd; const wave = (u) => { const a = S.tw * 2 - u * 2.6, k = u * u * amp; return [Math.sin(a) * k * 1.5, Math.sin(a * 0.7 + 1) * k * 0.5, Math.cos(a * 0.8) * k * 0.6]; };
    if (wide && kind !== 'lie') { X.n[PF.fR] = Math.max(X.n[PF.fR], wide); X.n[PF.fL] = Math.min(X.n[PF.fL], -wide); } // (un pantalon très large : les pieds un peu écartés, ses jambes ne se touchent pas)
    if (asleep) X.n[PF.hip + 1] += 0; X.n[PF.hR + 1] += breath * 0.35; X.n[PF.hL + 1] += breath * 0.35;

    const sway = swing(dt, c, c.y - down, asleep, onSeat, !!c.air, kind === 'sit' && !go && !c.air), table = c.work && c.desk ? (c.desk[1] - c.y + down) / u1 - F.dy - (F.up || 0) : null; // (table : son dessus, en ses unités)
    rig.solve(X, { breath, wave, sway, table, minY: c.air || name === 'perch' ? null : (seat ? -1 : 0), minZ: seat && (name === 'seat' || name === 'doze' || name === 'nest') ? -17 : null, skirt: worn.skirt ? { ...floorOf(name, { seat: !!seat, air: !!c.air }), dt: far || env.still ? 0 : dt, sway: sway.skirt } : null });
    // il s'approche de ce qu'il va toucher (sa table, sa gamelle), et recule quand il s'en va : jamais d'un coup
    const to = F.near || 0, was = S.near; S.near = far ? to : was + clamp(to - was, -1, 1) * Math.min(1, (dt * Math.min(1.2, 0.25 + 7 * Math.abs(to - was))) / Math.max(1e-6, Math.min(1, Math.abs(to - was)))); S.nv = dt > 0 && !far ? Math.abs(S.near - was) / dt : 0;
    const y = c.y - down + (F.dy + (F.up || 0)) * u1, on = S.near, dent = S.seat && S.sink > 0.002 ? { x: S.seat.x, z: S.seat.z, depth: down * 1.12, r: kind === 'lie' ? S.seat.soft * 1.5 : S.seat.soft } : null;
    if (S.sink < 0.002 && !weigh && Math.abs(S.sv) < 0.01) S.seat = null;
    return { x: c.x + on * Math.sin(S.yaw), y, z: c.z - on * Math.cos(S.yaw), yaw: S.yaw, squash: clamp(S.sq + 0.025 * S.low, -0.09, 0.11), dent, held, rest: table != null && c.own ? [table + 0.6, edgeOf(W)] : null, emit: F.emit || null, lid: Math.max(S.lid, bl), cool: S.cool, smirk: S.smirk, gaze: [S.gx + (asleep ? 0 : G.gaze[0]), S.gy + (asleep ? 0 : G.gaze[1])], mouth: S.mouth, glad: S.glad, pupil: (S.fright > 0 ? 0.62 : env.look ? 1.12 : 1) * G.pupil, off: [hang.x1 && hang.x1.k < 0.5 ? 0 : 1, asleep && S.lid > 0.7 ? 0 : 1] };
  }
  if (o.mount || o.weight) dress(o);
  return {
    rig, update, dress, play, state: S,
    notice: (at, sec = 1.6) => { S.notice = { at, until: sec }; }, frighten: (sec = 0.45) => { S.fright = Math.max(S.fright, sec); }, pet: (side) => { play('pet', side); },
    wake: () => { S.near = S.nv = 0; S.x = null; S.yaw = null; S.init = false; vel.fill(0); },
  };
}
