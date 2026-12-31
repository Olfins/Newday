// Le moteur de la pièce : Planck (Box2D) vu d'en haut, plus une couche verticale. Module pur (sans écran),
// testé dans scripts/physics.test.mjs.
//
// Vu d'en haut, chaque article est un corps fait de ses prismes (shapes.js). Deux prismes ne se touchent
// que s'ils se croisent aussi en hauteur : la lampe posée sur la table ne la heurte pas, le coussin passe
// sous la table basse. La couche verticale fait le reste : tomber, rebondir, se poser sur ce qui est dessous,
// suivre son support par frottement (la table bouge : la lampe suit, ou glisse et tombe).
//
// Le geste : la pièce saisie suit exactement sa cible tant que rien ne la gêne ; contre un obstacle, sa force
// est bornée (rien ne passe au travers). Elle pousse ce qui pèse jusqu'à PUSH fois son poids ; le reste,
// immobile le temps du geste, la bloque. Un objet qu'on porte passe au-dessus de ce qui est plus bas que lui.
import { Box, Circle, Polygon, Settings, Vec2, World } from 'planck';
import { inPoly, prismsAt, shapeOf } from './shapes.js';
import { findSpot, keepIn, ROOM } from './free.js';
import { pushOut } from './geom.js';

export { ROOM };
export const G = 25; // la gravité, en unités de la pièce par s²
const SUB = 2; // deux sous-pas par image
const VMAX = 30; // la pièce saisie suit jusqu'à 30 unités/s (un geste très vif)
// Ce qui est poussé ne file pas : au plus 6 unités/s pour un meuble, 9 pour un petit objet (pas d'explosion) ; et la
// pièce tenue ralentit quand elle pousse (un canapé résiste) : elle rattrape le doigt dès qu'elle est libre.
const CAP = 9, CAP_HEAVY = 6, VPUSH = 6, VPUSH_LIGHT = 10;
// Le frottement au sol : un meuble s'arrête vite, un petit objet glisse un peu plus.
const DRAG = 1.3, DRAG_HEAVY = 2;
const heavy = (B) => B.mass > 8;
const VBACK = 14; // en tournant, il revient à sa place à 14 unités/s au plus
const ACC = 900; // la force d'appui contre un obstacle, en accélération
export const PUSH = 1.25;
// La pièce saisie rejoint le doigt en une image à 60 Hz ; sur un écran plus rapide, elle s'en approche en douceur
// (le doigt n'est pas lu à chaque image : sans cela, elle avancerait par à-coups).
const TAU = 1 / 60;
// Deux choses poussées l'une contre l'autre qui commencent à s'enfoncer (au-delà de CRUSH) : elles se bloquent
// le temps du geste, et la pièce tenue s'arrête contre elles (rien n'est écrasé dans rien).
const CRUSH = 0.03;
// Au bord d'un meuble, le centre dans le vide : il bascule et glisse dehors à cette vitesse (au plus), puis tombe droit.
const TIP = 5;
export const solverMass = (m) => 1 + 3 * Math.log(1 + m); // le solveur n'aime pas les grands écarts de masse
// Devant, la pièce s'arrête où l'écran s'arrête (les coins avant sont hors champ) : un pan coupé de chaque côté.
const CORNER = [[-6.047, 0], [-6.55, 0.661], [-7.6, 0.661], [-7.6, -1], [-6.047, -1]];

// items : [{ id, pose: { x, z, a, y } }]. opt.cat : la place du chat { x, z } ; opt.pal : celle d'un deuxième chat, en visite.
export function createWorld(items = [], opt = {}) {
  Settings.maxPolygonVertices = 12;
  const world = new World({ gravity: new Vec2(0, 0) });
  const walls = world.createBody({ type: 'static' });
  const wallFix = (shape) => walls.createFixture({ shape, friction: 0.3, userData: { wall: true } });
  wallFix(new Box(1, 7, new Vec2(ROOM.x0 - 1, 4)));
  wallFix(new Box(1, 7, new Vec2(ROOM.x1 + 1, 4)));
  wallFix(new Box(9, 1, new Vec2(0, ROOM.z1 + 1)));
  wallFix(new Box(9, 1, new Vec2(0, ROOM.z0 - 1)));
  wallFix(new Polygon(CORNER.map(([x, z]) => new Vec2(x, z))));
  wallFix(new Polygon(CORNER.map(([x, z]) => new Vec2(-x, z))));

  const list = new Map(); // id → corps
  let held = null, target = null, events = [], version = 0;

  // ---- Les corps ----
  function add(id, pose, o = {}) {
    const sh = shapeOf(id);
    if (!sh || sh.kind === 'rug' || list.has(id)) return null;
    const p = clean(pose);
    const body = world.createBody({ type: 'dynamic', position: new Vec2(p.x, p.z), angle: p.a, linearDamping: 0.05, angularDamping: 0.3, allowSleep: true, awake: !!o.awake || (p.y || 0) > 0.001 && !!o.drop, fixedRotation: sh.fixed });
    const area = sh.prisms.reduce((a, q) => a + polyArea(q.poly), 0) || 1, density = solverMass(sh.mass) / area;
    const r = Math.max(0.2, ...sh.prisms.flatMap((q) => q.poly.map(([u, t]) => Math.hypot(u, t))));
    const B = { id, sh, body, y: p.y || 0, vy: 0, held: false, ty: 0, support: null, rest: false, mass: sh.mass, frozen: false, cache: null, edgeT: 0, r };
    for (const q of sh.prisms) body.createFixture({ shape: new Polygon(q.poly.map(([u, t]) => new Vec2(u, -t))), density, friction: 0.3, restitution: 0.05, userData: { b: B, y0: q.y0, y1: q.y1 } });
    list.set(id, B);
    version++;
    return B;
  }
  function remove(id) {
    const B = list.get(id);
    if (!B) return;
    if (held === B) release();
    world.destroyBody(B.body);
    list.delete(id);
    for (const o of list.values()) if (o.support === B) { o.support = null; o.rest = false; o.body.setAwake(true); }
    version++;
  }
  items.forEach((it) => add(it.id, it.pose));

  // Les prismes d'un corps, à sa place du moment (gardés tant qu'il ne bouge pas).
  function prisms(B) {
    const p = B.body.getPosition(), a = B.body.getAngle();
    const c = B.cache;
    if (c && c.x === p.x && c.z === p.y && c.a === a && c.y === B.y) return c.P;
    const P = prismsAt(B.sh, { x: p.x, z: p.y, a, y: B.y });
    B.cache = { x: p.x, z: p.y, a, y: B.y, P };
    return P;
  }
  const poseOf = (B) => { const p = B.body.getPosition(); return { x: p.x, z: p.y, a: B.body.getAngle(), y: B.y }; };

  // ---- Le chat : un corps léger, qui pousse les petits objets ; les meubles, il les contourne (cat.js) ----
  // (deux chats : chacun le sien ; ils se contournent, sauf pendant une scène à deux : close)
  const cats = [opt.cat, opt.pal].filter((p, i) => !i || p).map((at) => {
    const cat = { x: 0, z: 2, y: 0, h: 1.6, air: false, vx: 0, vz: 0, body: null, on: null, close: false }; if (!at) return cat;
    cat.x = at.x; cat.z = at.z;
    cat.body = world.createBody({ type: 'dynamic', position: new Vec2(cat.x, cat.z), fixedRotation: true, allowSleep: true });
    cat.body.createFixture({ shape: new Circle(0.5), density: solverMass(4) / (Math.PI * 0.25), friction: 0.2, userData: { cat } });
    return cat;
  });

  // Ce qui se touche : en hauteur aussi, et selon les règles du geste et du chat.
  world.on('pre-solve', (c) => {
    const ua = c.getFixtureA().getUserData(), ub = c.getFixtureB().getUserData();
    if (!ua || !ub || ua.wall || ub.wall) { const cat = (ua && ua.cat) || (ub && ub.cat); if (cat && cat.air) c.setEnabled(false); return; }
    if (ua.cat && ub.cat) { if ([ua.cat, ub.cat].some((q) => q.air || q.close) || Math.abs(ua.cat.y - ub.cat.y) > 0.5) c.setEnabled(false); return; }
    if (ua.cat || ub.cat) {
      const cat = ua.cat || ub.cat, o = ua.cat ? ub : ua, ob = o.b;
      // (ni ce qui le porte : dans son panier, il est plus bas que le bord, et ne le pousse pas pour autant)
      if (cat.air || ob.mass > 8 || ob.held || ob.id === cat.on || ob.y + o.y0 >= cat.y + cat.h - 0.02 || cat.y >= ob.y + o.y1 - 0.05) c.setEnabled(false);
      return;
    }
    const A = ua.b, B = ub.b;
    const a0 = A.y + ua.y0, a1 = A.y + ua.y1, b0 = B.y + ub.y0, b1 = B.y + ub.y1;
    if (a0 >= b1 - 0.01 || b0 >= a1 - 0.01) { c.setEnabled(false); return; }
    // l'objet qu'on porte passe au-dessus de ce qui est plus bas que lui
    if ((A.held && A.sh.carry && b1 <= A.ty + 0.05) || (B.held && B.sh.carry && a1 <= B.ty + 0.05)) c.setEnabled(false);
  });
  world.on('post-solve', (c, imp) => {
    const n = imp && imp.normalImpulses ? Math.max(...imp.normalImpulses) : 0;
    if (n < 2.5) return;
    const ua = c.getFixtureA().getUserData(), ub = c.getFixtureB().getUserData(), A = ua && ua.b, B = ub && ub.b;
    const who = (A && A.held) || (B && B.held) ? null : A || B;
    if (who && who.lastHit !== stepNo) { who.lastHit = stepNo; events.push({ type: 'hit', id: who.id, v: n }); }
  });

  // ---- La couche verticale ----
  // Le dessus le plus haut sous (x, z), sans dépasser y (+ tol) ; son support d'avant peut l'emporter vers le haut.
  // edge : le dessus le plus haut que sa base chevauche sans que son centre y soit (il est au bord) : { top, who, m },
  // m étant le plus court chemin pour en sortir.
  function supportUnder(B, x, z, y, was) {
    let top = 0, who = null, edge = null, base = null, bb = null;
    for (const O of list.values()) {
      if (O === B || dependsOn(O, B)) continue;
      const tol = O === was ? 0.6 : 0.03;
      for (const p of prisms(O)) {
        if (p.y1 > y + tol) continue;
        if (inPoly(p.poly, x, z)) { if (p.y1 > top) { top = p.y1; who = O; } continue; }
        if (edge && p.y1 <= edge.top) continue;
        if (!base) { base = prisms(B).filter((q) => q.y0 <= B.y + 0.05); bb = boxOf(base); }
        const pb = boxOf([p]);
        if (pb[0] >= bb[1] || pb[1] <= bb[0] || pb[2] >= bb[3] || pb[3] <= bb[2]) continue;
        for (const q of base) { const m = pushOut(q.poly, p.poly); if (m && Math.hypot(m[0], m[1]) > 0.004) { edge = { top: p.y1, who: O, m }; break; } }
      }
    }
    return { top, who, edge: edge && edge.top > top + 0.002 ? edge : null };
  }
  // O est-il posé (directement ou non) sur B ?
  function dependsOn(O, B) { for (let s = O.support, n = 0; s && n < 12; s = s.support, n++) if (s === B) return true; return false; }
  let stepNo = 0;
  function vertical(dt) {
    for (const B of list.values()) {
      const body = B.body;
      if (B.held) { const k = Math.min(1, dt * 20); B.y += (B.ty - B.y) * k; B.vy = 0; B.support = null; continue; }
      const sup0 = B.support, supMoving = sup0 && (sup0.held || (sup0.body.isAwake() && speed(sup0) > 0.002));
      // au repos, endormi, sur un support immobile : rien à faire
      if (!body.isAwake() && B.vy === 0 && B.rest && !supMoving) continue;
      const p = body.getPosition(), sup = supportUnder(B, p.x, p.y, B.y, B.support), edge = sup.edge, top = edge ? edge.top : sup.top;
      let who = sup.who;
      if (B.y > top + 0.002 || B.vy > 0) {
        body.setAwake(true);
        B.vy -= G * dt; B.y += B.vy * dt;
        if (B.y <= top) {
          const v = -B.vy; B.y = top;
          if (v > 2.2) { B.vy = v * B.sh.bounce; events.push({ type: 'land', id: B.id, v }); } else { B.vy = 0; if (v > 1) events.push({ type: 'land', id: B.id, v }); }
        }
        B.support = null; B.rest = false;
        continue;
      }
      B.y = top; B.vy = 0;
      if (edge) {
        // au bord, le centre dans le vide : il bascule dehors (jamais à travers ce qu'il quitte), puis tombe ;
        // si quelque chose l'en empêche, il reste appuyé là
        B.edgeT += dt;
        if (B.edgeT < 0.6) {
          // il glisse juste ce qu'il faut pour quitter le bord (sans élan : il tombera droit, juste à côté)
          const n = Math.hypot(edge.m[0], edge.m[1]), d = Math.min(n + 0.01, TIP * dt);
          body.setTransform(new Vec2(p.x + (edge.m[0] / n) * d, p.y + (edge.m[1] / n) * d), body.getAngle());
          body.setLinearVelocity(new Vec2(0, 0)); body.setAngularVelocity(0); body.setAwake(true);
          B.support = null; B.rest = false;
          continue;
        }
        who = edge.who;
      } else B.edgeT = 0;
      B.support = who; B.rest = true;
      // Le frottement : sa vitesse rejoint celle de ce qui le porte (le sol est immobile).
      const v = body.getLinearVelocity(), w = body.getAngularVelocity();
      let sx = 0, sz = 0, sw = 0;
      if (who) { const q = who.body.getLinearVelocityFromWorldPoint(p); sx = q.x; sz = q.y; sw = who.body.getAngularVelocity(); }
      const mu = B.sh.mu * (heavy(B) ? DRAG_HEAVY : DRAG);
      const rx = v.x - sx, rz = v.y - sz, rw = w - sw, m = Math.hypot(rx, rz), dv = mu * G * dt, f = m > dv ? dv / m : 1;
      const dw = (mu * G * dt) / 0.5, fw = Math.abs(rw) > dw ? dw / Math.abs(rw) : 1;
      if (m > 0 || rw !== 0) { body.setLinearVelocity(new Vec2(v.x - rx * f, v.y - rz * f)); body.setAngularVelocity(w - rw * fw); }
      if (who && Math.hypot(sx, sz) > 0.01) body.setAwake(true);
    }
  }
  const speed = (B) => { const v = B.body.getLinearVelocity(); return Math.hypot(v.x, v.y) + Math.abs(B.body.getAngularVelocity()); };

  // ---- Le geste ----
  function touching(B) {
    for (let e = B.body.getContactList(); e; e = e.next) if (e.contact.isTouching() && e.contact.isEnabled()) return true;
    return false;
  }
  // La vitesse permise à la pièce tenue qui pousse quelque chose de libre (0 : elle ne pousse rien).
  function pushing(B) {
    let lim = 0;
    for (let e = B.body.getContactList(); e; e = e.next) {
      if (!e.contact.isTouching() || !e.contact.isEnabled()) continue;
      const f = e.contact.getFixtureA().getBody() === B.body ? e.contact.getFixtureB() : e.contact.getFixtureA(), u = f.getUserData(), O = u && u.b;
      if (!O || O.frozen) continue;
      if (heavy(O)) return VPUSH;
      lim = VPUSH_LIGHT;
    }
    return lim;
  }
  function grab(id) {
    const B = list.get(id);
    if (!B) return false;
    if (held) release();
    held = B; B.held = true; B.ty = B.sh.carry ? B.y : 0; B.vy = 0; B.edgeT = 0;
    B.body.setBullet(true); B.body.setAwake(true);
    target = { ...poseOf(B) };
    // ce qui est trop lourd pour être poussé par elle ne bouge pas le temps du geste
    for (const O of list.values()) if (O !== B && O.mass > PUSH * B.mass && !dependsOn(O, B)) { O.frozen = true; O.body.setType('static'); }
    version++;
    return true;
  }
  // La cible : { x, z, a, y } — y : la hauteur visée pour un objet porté (sinon ignorée).
  // t.free : on ne fait que tourner : contre un mur, il s'en écarte juste ce qu'il faut ; il revient à sa place (x, z) dès
  // qu'il y tient. t.firm : on le déplace en le tournant (jusqu'à ce qu'on le lâche) : l'angle l'emporte sur la place, un mur
  // ne le redresse pas.
  function drive(t) {
    if (!held) return;
    target.free = !!t.free; if (t.firm) target.firm = true;
    for (const k of ['x', 'z', 'a']) if (Number.isFinite(t[k])) target[k] = t[k];
    if (held.sh.carry && Number.isFinite(t.y)) held.ty = Math.max(0, t.y);
  }
  // L'objet porté passe d'un coup à sa cible (le doigt est passé du sol du fond au dessus d'un meuble : à l'écran,
  // il reste sous le doigt) — si la place est libre à cette hauteur ; renvoie vrai s'il y est.
  function hop(t0) {
    let t = t0;
    const B = held;
    if (!B || !B.sh.carry) return false;
    let pose = { x: t.x, z: t.z, a: B.body.getAngle(), y: t.y };
    const inside = keepIn(B.sh, pose); // jamais hors de la pièce
    if (inside) pose = { ...pose, x: inside.x, z: inside.z };
    const mine = prismsAt(B.sh, pose);
    t = pose;
    for (const O of list.values()) {
      if (O === B || dependsOn(O, B)) continue;
      for (const p of prisms(O)) for (const q of mine) if (p.y1 > q.y0 + 0.05 && q.y1 > p.y0 + 0.05 && pushOut(q.poly, p.poly)) return false;
    }
    for (const O of list.values()) if (dependsOn(O, B)) { const o = O.body.getPosition(), p = B.body.getPosition(); O.body.setTransform(new Vec2(o.x + t.x - p.x, o.y + t.z - p.y), O.body.getAngle()); O.y += t.y - B.y; }
    B.body.setTransform(new Vec2(t.x, t.z), B.body.getAngle()); B.body.setLinearVelocity(new Vec2(0, 0));
    B.y = B.ty = t.y; target.x = t.x; target.z = t.z;
    version++;
    return true;
  }
  // a : l'angle qu'il devait atteindre ; il y est à deux degrés près (ce contre quoi il s'appuie le retient un peu) : il y est
  // pile, écarté d'un rien s'il le faut.
  function release(a) {
    const B = held;
    if (!B) return;
    if (a != null && Math.cos(a - B.body.getAngle()) > 0.9994) { const m = clearOf(B, a), p = B.body.getPosition(); if (Math.hypot(m[0], m[1]) < 0.08) B.body.setTransform(new Vec2(p.x + m[0], p.y + m[1]), a); }
    held = null; target = null; B.held = false; B.body.setBullet(false);
    B.body.setLinearVelocity(new Vec2(0, 0)); B.body.setAngularVelocity(0); // il se pose là où on le lâche
    for (const O of list.values()) if (O.frozen) { O.frozen = false; O.jam = false; O.body.setType('dynamic'); O.body.setAwake(true); }
    version++;
  }
  // h : le sous-pas ; left : le temps qui reste jusqu'à la fin de l'image (la vitesse reste la même sur toute l'image :
  // ce qui est posé dessus la voit, et suit).
  let aim = null;
  function steer(h, left) {
    const B = held, body = B.body, p = body.getPosition(), v = body.getLinearVelocity();
    let wx = (aim.x - p.x) / left, wz = (aim.z - p.y) / left;
    const m = Math.hypot(wx, wz), vmax = pushing(B) || VMAX;
    if (m > vmax) { wx *= vmax / m; wz *= vmax / m; }
    let dx = wx - v.x, dz = wz - v.y;
    const busy = touching(B), cap = ACC * h;
    if (busy) { const n = Math.hypot(dx, dz); if (n > cap) { dx *= cap / n; dz *= cap / n; } }
    const turns = target.free || target.firm;
    if (!turns || B.sh.fixed) body.setLinearVelocity(new Vec2(v.x + dx, v.y + dz));
    if (!B.sh.fixed) {
      let da = aim.a - body.getAngle();
      da = Math.atan2(Math.sin(da), Math.cos(da));
      let ww = Math.max(-14, Math.min(14, da / left)), dw = ww - body.getAngularVelocity();
      if (busy && !turns) dw = Math.max(-60 * h, Math.min(60 * h, dw));
      body.setAngularVelocity(body.getAngularVelocity() + dw);
      // il tourne au doigt près, et ce qui l'en empêche (un mur, un meuble trop lourd pour être poussé) le fait pivoter : il
      // s'en écarte dans le même pas. Où il va dans ce pas : là où est le doigt, ou, s'il ne fait que tourner, vers sa place.
      if (turns) {
        const a0 = body.getAngle(), a1 = a0 + body.getAngularVelocity() * h, bx = target.x - p.x, bz = target.z - p.y, s = Math.min(1, (VBACK * h) / (Math.hypot(bx, bz) || 1)), m = target.free ? clearOf(B, a1, bx * s, bz * s) : clearOf(B, a1, wx * h, wz * h);
        // (planck tourne autour du centre de masse : c'est lui qu'on déplace, pour que le meuble, lui, tourne sur place)
        const l = body.getLocalCenter(), c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        body.setLinearVelocity(new Vec2((m[0] + l.x * (c1 - c0) - l.y * (s1 - s0)) / h, (m[1] + l.x * (s1 - s0) + l.y * (c1 - c0)) / h));
      }
    } else if (target.a != null && target.a !== body.getAngle()) body.setTransform(body.getPosition(), target.a);
    body.setAwake(true);
  }
  // Le déplacement qui sort B (tourné à l'angle a, décalé de dx, dz) des murs et de ce qui est immobile le temps du geste.
  function clearOf(B, a, dx = 0, dz = 0) {
    const p = B.body.getPosition();
    let pose = { x: p.x + dx, z: p.y + dz, a, y: B.y };
    const q = keepIn(B.sh, pose);
    if (q) pose = { ...pose, x: q.x, z: q.z };
    for (let n = 0; n < 3; n++) {
      let push = null;
      const mine = prismsAt(B.sh, pose);
      for (const O of list.values()) {
        if (O === B || !O.frozen) continue;
        for (const o of prisms(O)) for (const m of mine) {
          if (!(o.y0 < m.y1 - 0.05 && m.y0 < o.y1 - 0.05)) continue;
          const d = pushOut(m.poly, o.poly);
          if (d && (!push || Math.hypot(d[0], d[1]) > Math.hypot(push[0], push[1]))) push = d;
        }
      }
      if (!push) break;
      pose = { ...pose, x: pose.x + push[0] * 1.02, z: pose.z + push[1] * 1.02 };
      const q2 = keepIn(B.sh, pose);
      if (q2) pose = { ...pose, x: q2.x, z: q2.z };
    }
    return [pose.x - p.x, pose.z - p.y];
  }
  function steerCat(cat, h) {
    if (!cat.body) return;
    const body = cat.body;
    if (cat.air) { body.setTransform(new Vec2(cat.x, cat.z), 0); body.setLinearVelocity(new Vec2(0, 0)); return; }
    const v = body.getLinearVelocity(), m = body.getMass();
    let dx = cat.vx - v.x, dz = cat.vz - v.y;
    const n = Math.hypot(dx, dz), cap = (80 / m) * h; // assez pour pousser une souris ou une pelote, pas un meuble
    if (n > cap) { dx *= cap / n; dz *= cap / n; }
    if (n > 1e-4) { body.setAwake(true); body.setLinearVelocity(new Vec2(v.x + dx, v.y + dz)); }
  }

  // Ce qui est posé sur un meuble qui bouge part avec lui : il garde sa place sur son dessus (vitesse du meuble
  // d'après le dernier sous-pas, plus ce qu'il faut pour rattraper l'écart) et s'arrête avec lui. S'il heurte
  // quelque chose, il lâche prise : il reste en arrière, glisse au bord et tombe.
  function ride(R, h) {
    for (const B of R) {
      const S = B.support;
      if (!S || B.held || !B.rest || B.frozen) { B.anchor = null; continue; }
      if (!(S.held || S.riding || (S.body.isAwake() && speed(S) > 0.002))) {
        if (B.riding) { B.body.setLinearVelocity(new Vec2(0, 0)); B.body.setAngularVelocity(0); }
        B.riding = false; B.anchor = null; continue;
      }
      const sp = S.body.getPosition(), sa = S.body.getAngle(), p = B.body.getPosition(), c = Math.cos(sa), n = Math.sin(sa);
      const local = () => { const dx = p.x - sp.x, dz = p.y - sp.y; return { S, u: dx * c + dz * n, t: -dx * n + dz * c, a: B.body.getAngle() - sa }; };
      if (!B.anchor || B.anchor.S !== S) B.anchor = local();
      let ax = sp.x + B.anchor.u * c - B.anchor.t * n, az = sp.y + B.anchor.u * n + B.anchor.t * c;
      if (Math.hypot(ax - p.x, az - p.y) > 0.15) { B.anchor = local(); ax = p.x; az = p.y; } // heurté : il lâche prise
      const v = S.body.getLinearVelocityFromWorldPoint(new Vec2(ax, az));
      B.body.setLinearVelocity(new Vec2(v.x + (ax - p.x) / h, v.y + (az - p.y) / h));
      if (!B.sh.fixed) { let da = sa + B.anchor.a - B.body.getAngle(); da = Math.atan2(Math.sin(da), Math.cos(da)); B.body.setAngularVelocity(S.body.getAngularVelocity() + da / h); } else if (Math.abs(sa + B.anchor.a - B.body.getAngle()) > 1e-4) B.body.setTransform(p, sa + B.anchor.a); // (il tourne avec le meuble qui le porte)
      B.body.setAwake(true);
      B.riding = true;
    }
  }
  let wm = null;
  function crushGuard() {
    for (let c = world.getContactList(); c; c = c.getNext()) {
      if (!c.isTouching() || !c.isEnabled()) continue;
      const ua = c.getFixtureA().getUserData(), ub = c.getFixtureB().getUserData();
      if (!ua || !ub || ua.cat || ub.cat) continue;
      const A = ua.b, B = ub.b;
      if ((A && A.held) || (B && B.held) || ((!A || A.frozen) && (!B || B.frozen))) continue;
      const n = c.getManifold().pointCount;
      if (!n) continue;
      wm = c.getWorldManifold(wm);
      let pen = 0;
      for (let i = 0; i < n; i++) pen = Math.max(pen, -wm.separations[i]);
      if (pen > CRUSH) for (const X of [A, B]) if (X && !X.frozen) { X.frozen = true; X.jam = stepNo; X.body.setType('static'); }
    }
  }
  // ni la pièce tenue ni ce qu'elle pousse ne touchent plus ce qui s'était bloqué : tout redevient libre
  // (bloquer efface ses contacts jusqu'au pas suivant : on attend quelques pas avant de juger)
  function unjam() {
    const J = [...list.values()].filter((B) => B.jam);
    if (!J.length || J.some((B) => stepNo - B.jam < 3)) return;
    const seen = new Set([held]), todo = [held];
    while (todo.length) {
      const X = todo.pop();
      for (let e = X.body.getContactList(); e; e = e.next) {
        if (!e.contact.isTouching() || !e.contact.isEnabled()) continue;
        const f = e.contact.getFixtureA().getBody() === X.body ? e.contact.getFixtureB() : e.contact.getFixtureA(), u = f.getUserData(), O = u && u.b;
        if (!O || seen.has(O)) continue;
        if (O.jam) return; // encore poussé contre eux : ils restent bloqués
        if (!O.frozen) { seen.add(O); todo.push(O); }
      }
    }
    for (const B of list.values()) if (B.jam) { B.jam = false; B.frozen = false; B.body.setType('dynamic'); B.body.setAwake(true); }
  }
  const depth = (B) => { let n = 0; for (let s = B.support; s && n < 12; s = s.support) n++; return n; };
  function step(dt = 1 / 60) {
    dt = Math.min(dt, 1 / 30);
    events = [];
    stepNo++;
    vertical(dt);
    if (held) {
      const f = Math.min(1, dt / TAU), p = held.body.getPosition(), a = held.body.getAngle();
      let da = target.a - a; da = Math.atan2(Math.sin(da), Math.cos(da));
      aim = { x: p.x + (target.x - p.x) * f, z: p.y + (target.z - p.y) * f, a: a + da * f };
    }
    const R = [...list.values()].filter((B) => B.support && B.rest && !B.held).sort((a, b) => depth(a) - depth(b));
    for (const B of list.values()) if (!R.includes(B)) B.riding = false;
    const h = dt / SUB;
    if (held) unjam();
    for (let i = 0; i < SUB; i++) {
      ride(R, h);
      if (held) steer(h, (SUB - i) * h);
      for (const q of cats) steerCat(q, h);
      world.step(h, 10, 8);
      if (held) crushGuard();
      for (const B of list.values()) {
        if (B.held || B.riding || B.frozen) continue;
        const v = B.body.getLinearVelocity(), m = Math.hypot(v.x, v.y), cap = heavy(B) ? CAP_HEAVY : CAP, w = B.body.getAngularVelocity(), wc = cap / B.r;
        if (m > cap) B.body.setLinearVelocity(new Vec2((v.x * cap) / m, (v.y * cap) / m));
        if (Math.abs(w) > wc) B.body.setAngularVelocity(Math.sign(w) * wc); // le bout d'un long meuble non plus
      }
    }
    for (const B of list.values()) {
      const p = B.body.getPosition();
      if (!Number.isFinite(p.x + p.y + B.y)) { B.body.setTransform(new Vec2(0, 3), 0); B.body.setLinearVelocity(new Vec2(0, 0)); B.y = 0; B.vy = 0; }
    }
    for (const cat of cats) if (cat.body && !cat.air) { const p = cat.body.getPosition(); cat.x = p.x; cat.z = p.y; }
    return events;
  }

  // Le filet : au repos, deux choses enfoncées l'une dans l'autre (au-delà de 0,03) sont écartées du plus court
  // chemin : la plus légère bouge, sinon l'autre, sinon la plus légère va à la place libre la plus proche ; rien ne
  // sort de la pièce, et ce qui est posé dessus suit. Renvoie vrai si quelque chose a bougé.
  const DEEP = 0.03;
  function depthBetween(PA, PB) {
    let push = null, d0 = 0;
    for (const a of PA) for (const b of PB) {
      if (!(a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05)) continue;
      const d = pushOut(a.poly, b.poly), n = d ? Math.hypot(d[0], d[1]) : 0;
      if (n > d0) { d0 = n; push = d; }
    }
    return { d: d0, push };
  }
  function moveTo(X, pose) {
    const p = X.body.getPosition(), dx = pose.x - p.x, dz = pose.z - p.y;
    for (const O of list.values()) if (dependsOn(O, X)) { const o = O.body.getPosition(); O.body.setTransform(new Vec2(o.x + dx, o.y + dz), O.body.getAngle()); O.body.setAwake(true); }
    X.body.setTransform(new Vec2(pose.x, pose.z), X.body.getAngle()); X.body.setLinearVelocity(new Vec2(0, 0)); X.body.setAngularVelocity(0); X.body.setAwake(true);
  }
  // Tourner d'un coup à l'angle a : sur place, sinon à la place libre la plus proche (à deux pas au plus, et sur le même
  // dessus). Ce qui est posé dessus tourne avec lui. Faux si rien n'est libre : il n'a pas bougé.
  function turn(id, a) {
    const B = list.get(id);
    if (!B || B.held) return false;
    const p0 = poseOf(B), others = [...list.values()].filter((O) => O !== B && !dependsOn(O, B)).map(prisms);
    const fits = (x, z) => {
      let pose = { x, z, a, y: B.y };
      const q = keepIn(B.sh, pose);
      if (q) pose = { ...pose, x: q.x, z: q.z };
      if (B.support && Math.abs(surfaceAt(pose.x, pose.z, id, B.y + 0.05).y - B.y) > 0.05) return null;
      const mine = prismsAt(B.sh, pose);
      return others.some((O) => depthBetween(mine, O).d > 0.02) ? null : pose;
    };
    let to = fits(p0.x, p0.z);
    for (let r = 0.2; !to && r < 2.1; r += 0.2) for (let i = 0; !to && i < 16; i++) to = fits(p0.x + r * Math.cos((i * Math.PI) / 8), p0.z + r * Math.sin((i * Math.PI) / 8));
    if (!to) return false;
    const c = Math.cos(a - p0.a), s = Math.sin(a - p0.a);
    for (const O of list.values()) {
      if (!dependsOn(O, B)) continue;
      const o = O.body.getPosition(), dx = o.x - p0.x, dz = o.y - p0.z;
      O.body.setTransform(new Vec2(to.x + dx * c - dz * s, to.z + dx * s + dz * c), O.body.getAngle() + a - p0.a);
      O.anchor = null; O.body.setAwake(true);
    }
    B.body.setTransform(new Vec2(to.x, to.z), a);
    B.body.setLinearVelocity(new Vec2(0, 0)); B.body.setAngularVelocity(0); B.body.setAwake(true);
    B.anchor = null;
    version++;
    return true;
  }
  function tryShift(X, dx, dz, Y) {
    const p = X.body.getPosition(), n = Math.hypot(dx, dz) || 1, k = 1 + 0.02 / n;
    let pose = { x: p.x + dx * k, z: p.y + dz * k, a: X.body.getAngle(), y: X.y };
    const q = keepIn(X.sh, pose);
    if (q) pose = q;
    if (depthBetween(prismsAt(X.sh, pose), prisms(Y)).d > DEEP) return false;
    moveTo(X, pose);
    return true;
  }
  function unstick() {
    let any = false;
    const L = [...list.values()].filter((B) => !B.held);
    for (let n = 0; n < 8; n++) {
      let moved = false;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const A = L[i], B = L[j];
        if (dependsOn(A, B) || dependsOn(B, A)) continue;
        const { d, push } = depthBetween(prisms(A), prisms(B));
        if (d <= DEEP) continue;
        const [X, Y, sg] = A.mass <= B.mass ? [A, B, 1] : [B, A, -1];
        if (!tryShift(X, push[0] * sg, push[1] * sg, Y) && !tryShift(Y, -push[0] * sg, -push[1] * sg, X)) {
          const at = Object.fromEntries([...list.values()].filter((O) => O !== X && !dependsOn(O, X)).map((O) => [O.id, poseOf(O)]));
          const p = X.body.getPosition(), spot = findSpot(at, X.id, { x: p.x, z: p.y }, X.body.getAngle());
          if (!spot) continue;
          moveTo(X, spot);
          X.y = 0;
        }
        moved = any = true;
      }
      if (!moved) break;
    }
    if (any) version++;
    return any;
  }

  // ---- Questions ----
  const moving = () => [...list.values()].filter((B) => B.held || B.vy !== 0 || (B.body.isAwake() && speed(B) > 0.002)).map((B) => B.id);
  // Le dessus le plus haut sous (x, z), sans dépasser yMax — pour porter un objet par-dessus les meubles ; sans
  // compter skip ni ce qui est posé dessus.
  function surfaceAt(x, z, skip, yMax = Infinity) {
    const S = skip && list.get(skip);
    let top = 0, who = null;
    for (const O of list.values()) {
      if (O === S || (S && dependsOn(O, S))) continue;
      for (const p of prisms(O)) if (p.y1 > top && p.y1 <= yMax && inPoly(p.poly, x, z)) { top = p.y1; who = O.id; }
    }
    return { y: top, id: who };
  }
  return {
    world, add, remove, has: (id) => list.has(id), ids: () => [...list.keys()],
    pose: (id) => (list.has(id) ? poseOf(list.get(id)) : null),
    poses: () => Object.fromEntries([...list.values()].map((B) => [B.id, poseOf(B)])),
    prisms: (id) => (list.has(id) ? prisms(list.get(id)) : []),
    support: (id) => { const B = list.get(id); return B && B.support ? B.support.id : null; },
    onTop: (id) => { const B = list.get(id); return B ? [...list.values()].filter((O) => dependsOn(O, B)).map((O) => O.id) : []; },
    grab, drive, hop, turn, release, held: () => (held ? held.id : null), touching: () => !!held && touching(held),
    target: () => target,
    step, unstick, moving, awake: () => moving().length > 0 || cats.some((cat) => cat.body && cat.body.isAwake() && !cat.air && Math.hypot(cat.vx, cat.vz) > 0), version: () => version,
    surfaceAt,
    // une place libre pour id près de near, sans rien chevaucher (voir free.js)
    freeSpot: (id, near, a, o) => findSpot(Object.fromEntries([...list.values()].map((B) => [B.id, poseOf(B)])), id, near, a, o),
    cat: reins(cats[0]), pal: cats[1] ? reins(cats[1]) : null,
  };
}
// Ce que catSim.js fait du corps de son chat.
const reins = (cat) => ({
  get: () => ({ x: cat.x, z: cat.z, y: cat.y }),
  set(x, z) { cat.x = x; cat.z = z; if (cat.body) { cat.body.setTransform(new Vec2(x, z), 0); cat.body.setLinearVelocity(new Vec2(0, 0)); } },
  drive(vx, vz) { cat.vx = vx; cat.vz = vz; },
  lift(y, h) { cat.y = y; if (h) cat.h = h; },
  air(on) { cat.air = !!on; if (cat.body && on) cat.body.setLinearVelocity(new Vec2(0, 0)); },
  on(id) { cat.on = id || null; }, // ce qui le porte
  close(on) { cat.close = !!on; }, // l'autre chat ne le gêne plus (ils se blottissent)
});
const boxOf = (P) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const q of P) for (const [x, z] of q.poly) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, x1, z0, z1]; };
const polyArea = (p) => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0)) / 2;
const clean = (p) => ({ x: num(p.x, 0), z: num(p.z, 3), a: num(p.a, 0), y: p.y == null ? undefined : num(p.y, 0) });
const num = (v, d) => (Number.isFinite(+v) ? +v : d);
