// Le geste et la vie de la pièce, sans écran (testé dans scripts/engine.test.mjs).
//
// On touche la pièce en (sx, sy), en unités du dessin (W × H) : down, move, up. Un toucher qui bouge saisit ce
// qu'il touche ; un toucher immobile le choisit (pour le tourner ou le ranger). Ce qui est saisi suit le doigt au
// point près et se pose là où on le lâche. Le moteur (physics.js) fait le reste : rien ne passe au travers, ce qui
// est léger est poussé, ce qui est posé dessus suit ou tombe. Un objet qu'on porte passe au-dessus des meubles et
// se pose sur celui qu'on vise. Le tapis glisse sous les meubles ; les cadres et la fenêtre glissent sur les murs.
// Les petits effets (soulever, balancer, rebondir, s'écraser un peu) ne touchent que l'image.
import { createWorld, G } from './physics.js';
import { PICS, placePic, placeRug, placeWindow, squared, WIN } from './free.js';
import { depthOrder, entriesOf, pickAt } from './scene.js';
import { RUG, shapeOf } from './shapes.js';
import { CX, D, EYE, F, HY, k, onPlane, onWall, pr, wallPt, XW } from './view.js';

export const LIFT = 0.18; // un meuble saisi se soulève un peu (à l'écran)
export const HOVER = 0.32; // un objet porté passe au-dessus de ce qu'il survole
const SLOP = 5; // au-delà de 5 unités de dessin, toucher devient glisser
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const signedArea = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length]; s += x0 * z1 - x1 * z0; } return s / 2; };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };

// Le point du plan y = h sous (sx, sy), gardé dans une profondeur utile (au-delà de l'horizon : tout au fond).
export function planeAt(sx, sy, h) {
  const e = EYE - h, lo = HY + (F / (10 + D)) * e, hi = HY + (F / (D - 3)) * e;
  return onPlane(sx, clamp(sy, lo, hi), h) || [0, 4];
}

// Où le rayon de l'œil par (sx, sy) entre dans ces volumes : { x, y, z, top, y0, n } (top : par le dessus ; sinon
// par un flanc, de normale n, d'un volume qui part de la hauteur y0), ou null.
export function rayEntry(prisms, sx, sy) {
  const a = (sx - CX) / F, b = (sy - HY) / F; // X(t) = a·t, Y(t) = EYE − b·t, Z(t) = t − D
  let best = null;
  for (const p of prisms) {
    let t0 = 1e-4, t1 = Infinity, top = false, n = null;
    if (Math.abs(b) < 1e-9) { if (EYE < p.y0 || EYE > p.y1) continue; } else {
      let lo = (EYE - p.y1) / b, hi = (EYE - p.y0) / b, fromTop = true;
      if (lo > hi) { [lo, hi] = [hi, lo]; fromTop = false; }
      if (lo > t0) { t0 = lo; top = fromTop; }
      t1 = Math.min(t1, hi);
    }
    const P = p.poly, s = signedArea(P) > 0 ? 1 : -1;
    for (let i = 0; i < P.length && t0 <= t1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length];
      const nx = s * (z1 - z0), nz = -s * (x1 - x0), al = nx * a + nz, be = nx * x0 + nz * z0 + nz * D;
      if (Math.abs(al) < 1e-12) { if (be < 0) t0 = Infinity; continue; }
      const tt = be / al;
      if (al > 0) t1 = Math.min(t1, tt); else if (tt > t0) { t0 = tt; top = false; const L = Math.hypot(nx, nz) || 1; n = [nx / L, nz / L]; }
    }
    if (t0 <= t1 && t0 < Infinity && (!best || t0 < best.t)) best = { t: t0, x: a * t0, y: EYE - b * t0, z: t0 - D, top, y0: p.y0, n };
  }
  return best;
}

// Les cadres, la fenêtre et le tapis, à l'écran (pour le toucher).
const picPoly = (id, q) => { const p = PICS[id]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => pr(...wallPt(q.w, q.u + (i * p.w) / 2, q.v + (j * p.h) / 2))); };
const winPoly = (win) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, j]) => pr(...wallPt('b', win.u + i * (WIN.w / 2 + 0.25), win.v - 0.3 + j * (WIN.h + 0.5))));
// Le rayon de la base d'un objet (pour le poser juste devant un flanc).
const baseR = (id) => { const sh = shapeOf(id); return sh ? Math.max(0.15, ...sh.prisms.filter((q) => q.y0 < 0.05).flatMap((q) => q.poly.map(([u, t]) => Math.hypot(u, t)))) : 0.3; };
export const rugPoly = (r) => { const c = Math.cos(r.a || 0), s = Math.sin(r.a || 0); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * RUG.w) / 2, t = (j * RUG.d) / 2; return [r.x + u * c + t * s, r.z + u * s - t * c]; }); };

// L : la pièce (free.js layoutOf) ; opt : { cat: { x, z } (sa place), onSave(L), onEvent(e) }.
// Le calme (secondes) avant d'enregistrer la pièce.
const SAVE = 1;
export function createEngine(L, opt = {}) {
  const items = Object.entries(L.at).filter(([id]) => id !== 'rug').map(([id, pose]) => ({ id, pose }));
  const world = createWorld(items, { cat: opt.cat || null });
  const st = {
    rug: L.at.rug ? { ...L.at.rug } : null,
    wall: Object.fromEntries(Object.entries(L.wall || {}).map(([id, p]) => [id, { ...p }])),
    win: { ...L.win }, mute: !!L.mute,
  };
  let sel = null, press = null, drag = null, spin = null, dirty = false, calm = 0, checked = false, now = 0, rev = 0, cached = null, catPose = null, unstuck = 0;
  const fx = new Map(); // l'image seulement : lift (hauteur en plus), sw (balancement), sq (écrasement)
  const fxOf = (id) => { let f = fx.get(id); if (!f) { f = { lift: 0, vl: 0, sw: 0, vw: 0, sq: 0, vq: 0, ax: null, vx: 0 }; fx.set(id, f); } return f; };
  const emit = (e) => { if (opt.onEvent) opt.onEvent(e); };

  // ---- La pièce, telle qu'elle est ----
  function layout() {
    const at = world.poses();
    if (st.rug) at.rug = { ...st.rug };
    return { at, wall: Object.fromEntries(Object.entries(st.wall).map(([id, p]) => [id, { ...p }])), win: { ...st.win }, mute: st.mute };
  }
  // L'ordre de la scène (du fond vers nous), recalculé seulement quand quelque chose a bougé.
  function order() {
    const key = rev + ':' + (catPose ? [catPose.x, catPose.y, catPose.z, catPose.pose].join() : '');
    if (cached && cached.key === key) return cached.list;
    const list = depthOrder(entriesOf(visPoses(), catPose));
    cached = { key, list };
    return list;
  }
  // Les poses à l'image : la pose du moteur, plus ce qu'un meuble saisi est soulevé (et ce qui est posé dessus avec lui).
  function visPoses() {
    const at = world.poses();
    for (const [id, p] of Object.entries(at)) { const up = liftOf(id); if (up) at[id] = { ...p, y: p.y + up }; }
    return at;
  }
  // ce dont il est soulevé à l'image : son lift, et celui de ce qui le porte, de proche en proche
  function liftOf(id) {
    let y = 0;
    for (let s = id, n = 0; s && n < 13; s = world.support(s), n++) { const f = fx.get(s); if (f && f.lift) y += f.lift; }
    return y;
  }

  // ---- Ce qui est sous le doigt ----
  function hitAt(sx, sy, slop = 6) {
    const e = pickAt(order(), sx, sy, slop);
    if (e) return e.id === 'cat' ? { kind: 'cat' } : { kind: 'piece', id: e.id };
    for (const [id, q] of Object.entries(st.wall)) if (inside(picPoly(id, q), sx, sy)) return { kind: 'pic', id };
    if (inside(winPoly(st.win), sx, sy)) return { kind: 'win', id: 'win' };
    if (st.rug && inside(rugPoly(st.rug).map(([x, z]) => pr(x, 0, z)), sx, sy)) return { kind: 'rug', id: 'rug' };
    return null;
  }
  // Le dessus visible sous (vx, vy), sans compter skip ni ce qui est posé dessus : { x, z, y }.
  function surfaceUnder(vx, vy, skip) {
    const S = new Set(skip ? [skip, ...world.onTop(skip)] : []);
    const e = rayEntry(world.ids().filter((id) => !S.has(id)).flatMap((id) => world.prisms(id)), vx, vy);
    if (e && e.top) return { x: e.x, z: e.z, y: e.y };
    if (e && e.n) {
      // le flanc de quelque chose : juste devant lui, sur ce qui le porte (la radio sur la commode : sur la commode)
      const r = skip ? baseR(skip) + 0.04 : 0.3, x = e.x + e.n[0] * r, z = e.z + e.n[1] * r;
      return { x, z, y: world.surfaceAt(x, z, skip, e.y0 + 0.05).y };
    }
    const q = planeAt(vx, vy, 0);
    return { x: q[0], z: q[1], y: 0 };
  }

  // ---- Le geste ----
  function down(sx, sy) {
    const hit = hitAt(sx, sy);
    press = { sx, sy, hit };
    return hit;
  }
  function move(sx, sy) {
    if (drag) { dragTo(sx, sy); return true; }
    if (!press || Math.hypot(sx - press.sx, sy - press.sy) < SLOP) return false;
    const h = press.hit;
    if (!h || h.kind === 'cat') { press = null; return false; }
    begin(h, press.sx, press.sy);
    dragTo(sx, sy);
    return true;
  }
  // o.tray : lâché sur les affaires (il est rangé).
  function up(sx, sy, o = {}) {
    const was = drag, tap = !drag && press ? press.hit : undefined;
    press = null;
    if (was) { end(o); return { drop: was.id || was.kind }; }
    if (tap === undefined) return {};
    if (!tap || tap.kind === 'cat') { sel = null; rev++; return { tap }; }
    sel = tap.kind === 'piece' || tap.kind === 'rug' ? tap.id : null;
    rev++;
    return { tap };
  }
  function cancel() { if (drag) end({}); press = null; }

  function begin(h, sx, sy) {
    if (spin) endSpin();
    if (h.kind === 'piece') {
      const id = h.id, sh = shapeOf(id), P = world.pose(id);
      if (!P || !world.grab(id)) return;
      sel = id;
      const f = fxOf(id);
      f.ax = null; f.vx = 0;
      if (sh.carry) {
        const [bx, by] = pr(P.x, P.y, P.z);
        drag = { kind: 'carry', id, dx: bx - sx, dy: by - sy };
        world.drive({ x: P.x, z: P.z, y: P.y + HOVER });
      } else {
        const e = rayEntry(world.prisms(id), sx, sy), yg = clamp(e ? e.y : sh.h / 2, 0.05, EYE - 1.6), q = planeAt(sx, sy, yg);
        drag = { kind: 'piece', id, yg, ox: P.x - q[0], oz: P.z - q[1] };
      }
      emit({ type: 'grab', id, v: sh.mass });
    } else if (h.kind === 'rug') {
      const q = planeAt(sx, sy, 0);
      drag = { kind: 'rug', id: 'rug', ox: st.rug.x - q[0], oz: st.rug.z - q[1] };
      sel = 'rug';
      emit({ type: 'grab', id: 'rug', v: 3 });
    } else if (h.kind === 'pic') {
      const q = st.wall[h.id], w = q.w, p = onWall(w, sx, sy);
      drag = { kind: 'pic', id: h.id, w, du: p ? q.u - p.u : 0, dv: p ? q.v - p.v : 0 };
      emit({ type: 'grab', id: h.id, v: 1 });
    } else if (h.kind === 'win') {
      const p = onWall('b', sx, sy);
      drag = { kind: 'win', id: 'win', du: st.win.u - p.u, dv: st.win.v - p.v };
      emit({ type: 'grab', id: 'win', v: 2 });
    }
    drag && (drag.sx = sx, drag.sy = sy);
    rev++;
  }
  function dragTo(sx, sy) {
    const g = drag;
    g.sx = sx; g.sy = sy;
    if (g.kind === 'piece') { const q = planeAt(sx, sy, g.yg); world.drive({ x: q[0] + g.ox, z: q[1] + g.oz }); }
    else if (g.kind === 'carry') {
      // un autre dessus (du sol au dessus d'un meuble, ou l'inverse) ou un saut de profondeur : il y passe d'un
      // coup, si la place est libre ; sinon il y va pour de vrai (il pousse, il passe au-dessus de ce qui est plus bas)
      const s = surfaceUnder(sx + g.dx, sy + g.dy, g.id), P = world.pose(g.id), t = { x: s.x, z: s.z, y: s.y + HOVER };
      if (!((Math.hypot(t.x - P.x, t.z - P.z) > 0.8 || Math.abs(t.y - P.y) > 0.25) && world.hop(t))) world.drive(t);
    }
    else if (g.kind === 'rug') { const q = planeAt(sx, sy, 0); st.rug = placeRug({ ...st.rug, x: q[0] + g.ox, z: q[1] + g.oz }); dirty = true; rev++; }
    else if (g.kind === 'pic') {
      // il passe d'un mur à l'autre : sur le mur que montre le doigt
      const w = wallUnder(sx, sy, g.w);
      if (w !== g.w) { g.w = w; g.du = 0; g.dv = 0; }
      const p = onWall(w, sx, sy);
      if (p) { const q = placePic(layout(), g.id, w, p.u + g.du, p.v + g.dv); if (q) { st.wall[g.id] = q; dirty = true; rev++; } }
    } else if (g.kind === 'win') {
      const p = onWall('b', sx, sy), q = placeWindow(layout(), p.u + g.du, p.v + g.dv);
      if (q) { st.win = q; dirty = true; rev++; }
    } else if (g.kind === 'rot' || g.kind === 'rugrot') {
      const P = g.kind === 'rot' ? world.pose(g.id) : st.rug, q = planeAt(sx, sy, P.y || 0), ang = Math.atan2(q[1] - P.z, q[0] - P.x);
      g.acc += wrapA(ang - g.last); g.last = ang;
      if (g.kind === 'rot') world.drive({ a: g.a0 + g.acc, free: true });
      else { st.rug = placeRug({ ...st.rug, a: g.a0 + g.acc }); dirty = true; rev++; }
    }
  }
  function end(o) {
    const g = drag;
    drag = null;
    if (!o.tray && settle(g.id)) { emit({ type: 'drop', id: g.id }); rev++; return; }
    if (g.kind === 'piece' || g.kind === 'carry' || g.kind === 'rot') {
      world.release();
      if (o.tray) { putAway(g.id); return; }
      emit({ type: 'drop', id: g.id });
    } else if (o.tray && (g.kind === 'rug' || g.kind === 'pic')) { putAway(g.id); return; }
    dirty = true; rev++;
  }
  function wallUnder(sx, sy, was) {
    const b = onWall('b', sx, sy);
    if (b && Math.abs(b.u) <= XW) return 'b';
    return sx < CX ? 'l' : 'r';
  }

  // ---- Tourner ----
  // La poignée de la pièce choisie : au pied de son coin avant droit, à l'écran.
  function handleOf(id) {
    const P = id === 'rug' ? st.rug : world.pose(id);
    if (!P) return null;
    const pts = id === 'rug' ? rugPoly(P).map(([x, z]) => pr(x, 0, z)) : world.prisms(id).flatMap((p) => p.poly.map(([x, z]) => pr(x, P.y, z)));
    const c = pr(P.x, P.y, P.z);
    let best = pts[0];
    for (const p of pts) if (p[0] + 0.6 * p[1] > best[0] + 0.6 * best[1]) best = p;
    const dx = best[0] - c[0], dy = best[1] - c[1], n = Math.hypot(dx, dy) || 1;
    return [best[0] + (dx / n) * 16, best[1] + (dy / n) * 16];
  }
  function rotStart(id, sx, sy) {
    if (id === 'rug') { const q = planeAt(sx, sy, 0); drag = { kind: 'rugrot', id, a0: st.rug.a || 0, last: Math.atan2(q[1] - st.rug.z, q[0] - st.rug.x), acc: 0, sx, sy }; return true; }
    if (!world.pose(id) || !world.grab(id)) return false;
    const P = world.pose(id), q = planeAt(sx, sy, P.y), ang = Math.atan2(q[1] - P.z, q[0] - P.x);
    drag = { kind: 'rot', id, a0: P.a, last: ang, acc: 0, sx, sy };
    sel = id;
    emit({ type: 'grab', id, v: 1 });
    return true;
  }
  // Tourner de da (deux doigts, molette) : ce qu'on tient, sinon ce qui est choisi.
  function twist(da, id0) {
    const id = drag && (drag.kind === 'piece' || drag.kind === 'carry') ? drag.id : id0 || sel;
    if (!id || !da) return false;
    if (id === 'rug') { st.rug = placeRug({ ...st.rug, a: (st.rug.a || 0) + da }); dirty = true; rev++; return true; }
    if (drag && drag.id === id) { const t = world.target(); world.drive({ a: (t ? t.a : world.pose(id).a) + da }); return true; }
    if (!spin || spin.id !== id) { if (spin) endSpin(); if (!world.grab(id)) return false; spin = { id, a: world.pose(id).a }; sel = id; rev++; }
    spin.a += da; spin.until = now + 0.35; spin.last = false;
    world.drive({ a: spin.a, free: true });
    return true;
  }
  // Un meuble peint lâché de travers finit son mouvement jusqu'au quart de tour le plus proche.
  function settle(id) {
    const P = id && id !== 'rug' && world.pose(id);
    if (!P) return false;
    const a = squared(id, P.a);
    if (Math.abs(a - P.a) < 0.01) return false;
    spin = { id, a, until: now + 0.6, last: true };
    world.drive({ a, free: true });
    return true;
  }
  function endSpin() { if (!spin) return; spin = null; world.release(); dirty = true; rev++; }

  // ---- Entrer, sortir ----
  // Un article arrive dans la pièce : près du point (sx, sy) de l'écran s'il est donné, sinon au milieu ;
  // o.drag : on le tient déjà (glissé depuis les affaires).
  function bringIn(id, sx, sy, o = {}) {
    if (id === 'rug') {
      const q = sx == null ? [-0.75, 2.775] : planeAt(sx, sy, 0);
      st.rug = placeRug({ x: q[0], z: q[1], a: 0, y: 0 });
      dirty = true; rev++;
      if (o.drag) begin({ kind: 'rug' }, sx, sy);
      emit({ type: 'bring', id });
      return true;
    }
    if (PICS[id]) {
      const w = sx == null ? PICS[id].at[0] : wallUnder(sx, sy), p = sx == null ? { u: PICS[id].at[1], v: PICS[id].at[2] } : onWall(w, sx, sy) || { u: 4, v: 6 };
      const q = placePic(layout(), id, w, p.u, p.v);
      if (!q) return false;
      st.wall[id] = q; dirty = true; rev++;
      if (o.drag) begin({ kind: 'pic', id }, sx, sy);
      emit({ type: 'bring', id });
      return true;
    }
    const sh = shapeOf(id);
    if (!sh || world.has(id)) return false;
    const near = sx == null ? { x: 0, z: 2.6 } : (([x, z]) => ({ x, z }))(planeAt(sx, sy, 0));
    // un petit objet arrive d'en haut et tombe : sa place est libre là où il tombera (jamais sur ce qui est déjà posé)
    const drop = sh.carry && !o.drag ? 1.4 : 0;
    const p = world.freeSpot(id, { x: clamp(near.x, -5.8, 5.8), z: clamp(near.z, 0.8, 7.2) }, 0, drop ? { from: drop } : undefined);
    if (!p) return false;
    world.add(id, { ...p, y: drop ? Math.max(drop, p.y) : 0 }, { awake: true, drop: true });
    if (!sh.carry && !o.drag) { const f = fxOf(id); f.lift = 0.7; f.vl = 0; }
    dirty = true; rev++;
    emit({ type: 'bring', id });
    if (o.drag) {
      // on le tient par son milieu, là où est le doigt
      const [cx, cy] = pr(p.x, sh.h * 0.4, p.z);
      begin({ kind: 'piece', id }, cx, cy);
      dragTo(sx, sy);
    }
    return true;
  }
  function putAway(id) {
    if (drag && drag.id === id) { drag = null; world.release(); }
    if (spin && spin.id === id) endSpin();
    if (id === 'rug') st.rug = null;
    else if (PICS[id]) delete st.wall[id];
    else { if (!world.has(id)) return false; world.remove(id); fx.delete(id); }
    if (sel === id) sel = null;
    dirty = true; rev++;
    emit({ type: 'store', id });
    return true;
  }
  // La pièce a changé ailleurs (un achat, une autre fenêtre) : on reprend ce qui diffère.
  function sync(L2) {
    if (drag) return;
    const want = Object.entries(L2.at).filter(([id]) => id !== 'rug');
    for (const id of world.ids()) if (!L2.at[id]) { world.remove(id); fx.delete(id); }
    for (const [id, p] of want) {
      const q = world.pose(id);
      if (!q) world.add(id, p);
      else if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) + Math.abs(wrapA(q.a - p.a)) + Math.abs(q.y - p.y) > 0.01) { world.remove(id); world.add(id, p); }
    }
    st.rug = L2.at.rug ? { ...L2.at.rug } : null;
    st.wall = Object.fromEntries(Object.entries(L2.wall || {}).map(([id, p]) => [id, { ...p }]));
    st.win = { ...L2.win }; st.mute = !!L2.mute;
    rev++;
  }

  // ---- Le temps ----
  // dt : le temps écoulé ; la physique avance d'au plus 1/30 s, le chat du temps vrai (il réfléchit même au ralenti).
  function step(dt = 1 / 60) {
    const real = Math.min(dt, 0.5);
    dt = Math.min(dt, 1 / 30);
    now += dt;
    if (spin && now > spin.until && (spin.last || !settle(spin.id))) endSpin();
    const events = world.step(dt);
    const held = world.held();
    let busy = false;
    for (const e of events) {
      if (e.type === 'land') { const f = fxOf(e.id); f.vq += Math.min(1.6, e.v * 0.22); emit(e); }
      else if (e.type === 'hit') emit(e);
    }
    for (const id of world.ids()) {
      const f = fxOf(id), sh = shapeOf(id), isHeld = id === held && drag && drag.kind !== 'rot';
      // soulever (un meuble ; un objet porté monte pour de vrai)
      if (!sh.carry) {
        if (isHeld) { f.vl += (140 * (LIFT - f.lift) - 18 * f.vl) * dt; f.lift += f.vl * dt; }
        else if (f.lift > 0 || f.vl !== 0) {
          f.vl -= G * dt; f.lift += f.vl * dt;
          if (f.lift <= 0) {
            const v = -f.vl; f.lift = 0;
            if (v > 0.9) { f.vl = v * 0.3; } else f.vl = 0;
            if (v > 0.4) { f.vq += Math.min(1.2, v * 0.35); emit({ type: 'land', id, v: v * 2.2 }); }
          }
        }
      }
      // se balancer : il traîne un peu derrière le doigt, puis revient
      const P = world.pose(id), ax = pr(P.x, P.y, P.z)[0];
      if (f.ax != null) f.vx += ((ax - f.ax) / dt - f.vx) * Math.min(1, dt * 18);
      f.ax = ax;
      const amp = sh.carry ? 0.11 : 0.045, want = isHeld ? clamp(-f.vx * (sh.carry ? 0.0007 : 0.0003), -amp, amp) : 0;
      f.vw += (90 * (want - f.sw) - 9 * f.vw) * dt; f.sw += f.vw * dt;
      // s'écraser un peu en touchant le sol, puis reprendre sa forme
      f.vq += (-320 * f.sq - 16 * f.vq) * dt; f.sq += f.vq * dt;
      if (Math.abs(f.sw) < 1e-4 && Math.abs(f.vw) < 1e-3) { f.sw = 0; f.vw = 0; } else busy = true;
      if (Math.abs(f.sq) < 1e-4 && Math.abs(f.vq) < 1e-3) { f.sq = 0; f.vq = 0; } else busy = true;
      if (f.lift || f.vl) busy = true;
    }
    if (opt.cat && opt.cat.step) { const c = opt.cat.step(real, api); if (c) catPose = c; }
    const mv = world.moving();
    if (mv.length || busy) rev++;
    if (mv.some((id) => id !== held)) dirty = true;
    // tout est posé, rien ne bouge (l'image peut encore se balancer : peu importe pour ce qu'on garde) : on enregistre,
    // une seconde plus tard (l'enregistrement redessine toute l'app : jamais pendant qu'un meuble tombe, ni au moment
    // où l'on attrape le suivant ; flush() l'avance quand on quitte la pièce)
    if (dirty && !drag && !spin && !mv.length) {
      calm += real; // le vrai temps : au repos, la boucle ne passe que quatre fois par seconde
      // (le filet d'abord : si deux choses s'étaient enfoncées l'une dans l'autre, on les écarte, puis on attend)
      if (calm > 0.2 && !checked) { checked = true; if (unstuck < 3 && world.unstick()) { unstuck++; rev++; calm = 0; checked = false; } }
      if (calm > SAVE) save();
    } else { calm = 0; checked = false; }
    return events;
  }
  function save() { calm = 0; checked = false; unstuck = 0; dirty = false; if (opt.onSave) opt.onSave(layout()); }
  const awake = () => !!drag || !!spin || world.moving().length > 0 || [...fx.values()].some((f) => f.lift || f.vl || f.sw || f.vw || f.sq || f.vq);

  // L'image de chaque chose : sa pose (soulevée), son balancement autour du doigt, son écrasement.
  function viewOf(id) {
    const P = world.pose(id);
    if (!P) return null;
    const f = fx.get(id) || {}, g = drag && drag.id === id ? drag : null, up = liftOf(id);
    // posé sur ce qu'on tient : il se balance avec lui, autour du même doigt
    let sway = f.sw || 0, pivot = g ? [g.sx, g.sy] : null;
    if (!g && drag && drag.id) for (let s = world.support(id), n = 0; s && n < 12; s = world.support(s), n++) if (s === drag.id) { sway = (fx.get(s) || {}).sw || 0; pivot = [drag.sx, drag.sy]; break; }
    return { pose: up ? { ...P, y: P.y + up } : P, sway, squash: f.sq || 0, pivot, held: !!g };
  }

  const api = {
    world, layout, order, hitAt, down, move, up, cancel, twist, rotStart, handleOf, bringIn, putAway, sync, step, awake, viewOf, surfaceUnder,
    rug: () => st.rug, wall: () => st.wall, win: () => st.win,
    selected: () => sel, select: (id) => { sel = id; rev++; },
    dragging: () => (drag ? { kind: drag.kind, id: drag.id, sx: drag.sx, sy: drag.sy } : null),
    rev: () => rev, setCat: (c) => { catPose = c; }, cat: () => catPose,
    setMute: (m) => { st.mute = !!m; dirty = true; },
    // enregistrer tout de suite ce qui ne l'est pas encore (on quitte la pièce, l'app passe en arrière-plan)
    flush: () => { if (dirty) save(); },
    muted: () => st.mute,
    scale: (z) => k(z),
  };
  return api;
}
