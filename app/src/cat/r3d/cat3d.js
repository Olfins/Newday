// Le chat sur une scène (stage.js), le même partout : dans sa pièce (room3d.js) et sur les autres écrans (studio.js).
// Son corps et sa tenue, son humeur et son poil, ce qu'il tient, ce qui flotte autour de lui, ses gestes de joie.
// Il ne décide de rien : c (où il est, ce qu'il fait) et env (ce qui l'entoure) lui sont donnés à chaque image (actor.js).
import * as THREE from 'three';
import { colorsOf } from '../catalog.js';
import { BASE, growOf } from '../grow.js';
import { createActor, U } from './actor.js';
import { fabricsOf, makeCat } from './catMesh.js';
import { linOf } from './light.js';
import { drawn, makePiece } from './matter.js';
import { cushion, CUSHIONS, ink, mug, page, pen } from './props.js';
import { createPuffs } from './puffs.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Ce qu'il peut tenir.
const PROPS = { mug: (sh) => makePiece(mug(), sh, { line: 0.9 }), pen: (sh) => makePiece(pen(), sh, { line: 0.75 }), page: (sh) => makePiece(page(), sh, { line: 0.8, pic: drawn(256, 216, (g, w, h) => ink(g, w, h)) }), ...Object.fromEntries(Array.from({ length: CUSHIONS }, (_, i) => ['cushion' + i, (sh) => makePiece(cushion(i), sh, { line: 0.8 })])) };

// o : { rand, props (d'autres choses à tenir, comme PROPS ; paint(g, w, h, pic) : comment se peint leur image ; soft(patron, points, form) :
// comment se plie une chose souple ; scenes.js) }
export function createCat3D(st, o = {}) {
  const { shared } = st, props = { ...PROPS, ...o.props }, V = new THREE.Vector3(), M = new THREE.Matrix4();
  let cat = null, actor = null, last = null, who = '', body = '', whole = null, fur = '#D9874A', gone = null, wait = 0, G = BASE, u1 = U; // gone : son corps d'avant ; G : ses proportions (grow.js) ; u1 : une de ses unités, dans la pièce
  const keyOf = ({ look, weight, wear, stage }) => JSON.stringify(look) + (weight || 0) + JSON.stringify(wear || 0) + (stage ?? 3);
  // Le corps d'avant part quand le nouveau a été dessiné : ils partagent les mêmes programmes de la carte graphique, qu'il
  // faudrait sinon refaire.
  const clear = () => { if (gone) gone.dispose(); gone = null; };
  // a : { look, weight, wear (wearOf, home.js), stage (son étape) } ; rien n'est refait si rien n'a changé. Une autre tenue ne coupe
  // pas son geste. F : ce qu'a rendu la forge (forge.js), s'il est prêt.
  function set(a, F) {
    const { look, weight = 0, wear = null, stage = null } = a, b = JSON.stringify([look.hair, look.ears, look.tail, stage ?? 3]), key = keyOf(a); if (key === who) return false; who = key; G = growOf(stage); u1 = U * G.size;
    const next = makeCat(look, weight, shared, wear, stage, F || undefined); clear(); if (cat) { st.remove(cat); gone = cat; wait = 3; } cat = next; st.add(cat); cat.node.matrixAutoUpdate = true; fur = colorsOf(look).base; care.now = null;
    if (!actor || b !== body) { const was = actor && actor.state; actor = createActor(look, { rand: o.rand, grow: G }); if (was) actor.state.yaw = was.yaw; body = b; }
    whole = { look, mount: cat.mount, skirt: cat.skirt, stance: cat.stance, toe: cat.toe, open: cat.open, fold: cat.fold, twist: cat.twist, weight }; actor.dress(whole); return true;
  }

  // Ses tissus, prêts avant qu'il les porte (F : ce qu'a rendu la forge) : sinon, la page se figerait le temps de les préparer.
  const fit = (F) => (F && F.worn ? st.learn(fabricsOf(F.worn.geo)) : Promise.resolve());

  // ---- Son état : l'humeur (repas), le poil (soins) ----
  const care = { want: 1, now: null, mood: 'happy' };
  function setState({ mood = 'happy', care: k = 1 } = {}) { care.mood = mood; care.want = k; }
  // son poil retrouve (ou perd) son éclat en une seconde, sous nos yeux
  function coatNow(dt) {
    const c = care.now = care.now == null ? care.want : care.now + clamp(care.want - care.now, -dt * 0.9, dt * 0.9), u = cat.u, bad = clamp((0.5 - c) / 0.05, 0, 1); u.uCare.value.set(clamp(1 - c, 0, 1), bad); u.uRough.value = bad;
  }

  // ---- Ce qu'il tient, ce qui flotte autour de lui ----
  const held = {}, signs = createPuffs(shared, o.rand); st.add(signs); const Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), beat = { z: 0.6, steam: 0, smell: 1, emit: 0 };
  function hold(name, on) { let h = held[name]; if (!h && on) { const m = props[name](shared); h = held[name] = { parts: m.glass ? [m, m.glass] : [m], ...m, m, was: '' }; st.add(h); h.node.matrixAutoUpdate = false; } if (h) st.show(h, !!on); return h; }
  // un point du chat au repos, porté par sa tête : où il est dans la pièce [x, y, z]
  function atHead(v) { V.set(...actor.rig.on('head', v)).applyMatrix4(cat.node.matrixWorld); return [V.x, V.y, -V.z]; }
  const repaint = (h, paint, o) => { const t = h.m.u.uPic.value; paint(t.image.getContext('2d'), t.image.width, t.image.height, o); t.needsUpdate = true; };
  // Une chose souple change de forme : ses points, et leur sens (rest : son patron, gardé).
  const reform = (h, soft, form) => { const { position: P, normal: N } = h.m.geo.attributes; h.rest ||= { pos: P.array.slice(), nor: N.array.slice() }; soft(h.rest, { pos: P.array, nor: N.array }, form); P.needsUpdate = N.needsUpdate = true; };
  function carry(a, c) {
    const H = a.held, n = cat.node; n.updateMatrixWorld();
    for (const k of Object.keys(props)) {
      if (k === 'page') continue; const e = H[k], h = hold(k, e && e.k > 0.02); if (!h || !e) continue; const s = Math.max(0.01, e.k) / U; if (e.s) S3.set(e.s[0] * s, e.s[1] * s, e.s[2] * s); else S3.setScalar(s);
      h.node.matrix.compose(V.set(...e.p), Q4.set(...e.q), S3).premultiply(n.matrixWorld); h.node.matrixWorldNeedsUpdate = true;
      if (e.tint && e.tint !== h.tint) { h.tint = e.tint; h.m.u.uTint.value.set(...linOf(e.tint === 'fur' ? fur : e.tint)); } if (e.pic && e.pic.key !== h.was) { h.was = e.pic.key; repaint(h, props[k].paint, e.pic); } if (e.form && e.form.key !== h.form) { h.form = e.form.key; reform(h, props[k].soft, e.form.f); }
    }
    const h = hold('page', H.page && H.page.k > 0.02 && c.desk); if (!h || !H.page || !c.desk) return;
    const d = H.page.z * u1, s = Math.min(1, H.page.k * 1.6) * G.size * (H.page.s || 1); M.makeRotationY(a.yaw).scale(V.set(s, 1, s)); M.setPosition(a.x + d * Math.sin(a.yaw), c.desk[1] + 0.003, -a.z + d * Math.cos(a.yaw)); h.node.matrix.copy(M); h.node.matrixWorldNeedsUpdate = true;
    if (H.ink) { const key = H.ink.n + ':' + Math.floor(H.ink.rows * 8); if (key !== h.was) { h.was = key; repaint(h, ink, H.ink); } }
  }
  function float(dt, a, c, still) {
    if (still) return; const asleep = c.pose === 'sleep' && !c.moving && !c.air && a.lid > 0.9, naps = asleep || !!a.emit && a.emit.k === 'z';
    if (asleep && (beat.z -= dt) <= 0) { beat.z = 1.25; signs.spawn('z', atHead([16, 146, 14])); } if (beat.slept && !naps) signs.hush('z'); beat.slept = naps;
    if (a.held.mug && a.held.mug.k > 0.7 && (beat.steam -= dt) <= 0) { beat.steam = 0.42; V.set(...a.held.mug.p).applyMatrix4(cat.node.matrixWorld); signs.spawn('steam', [V.x, V.y + 0.13, -V.z - 0.1]); } // (devant son museau : elle monte en venant vers nous)
    const e = a.emit; if (!e) beat.emit = 0; else if ((beat.emit -= dt) <= 0) { beat.emit = e.every; V.set(...e.p).applyMatrix4(cat.node.matrixWorld); signs.spawn(e.k, [V.x, V.y, -V.z], { v: e.v }); } // (l'eau de l'arrosoir, un cœur fini)
    if (care.now < 0.45 && !asleep && (beat.smell -= dt) <= 0) { beat.smell = 1.5; signs.spawn('smell', atHead([26, 100, 34])); }
  }
  // Une caresse (side : de quel côté), une habitude cochée.
  const seen = () => !!cat && !!cat.node, hearts = (n) => { for (let i = 0; i < n; i++) signs.spawn('heart', atHead([(i % 2 ? -1 : 1) * (10 + 16 * i), 158 + 4 * i, 20]), { d: i * 0.17, s: 1 - 0.2 * i, v: [(i % 2 ? -1 : 1) * 0.1 * i, 0, 0] }); };
  function pet(side) { if (!seen()) return; actor.pet(side); hearts(2); }
  function cheer() { if (!seen()) return; actor.play('cheer'); hearts(1); for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.28 + 0.3; signs.spawn('spark', atHead([34 * Math.sin(q), 128 + 26 * Math.cos(q), 10]), { v: [1.1 * Math.sin(q), 0.9 * Math.cos(q) + 0.3, 0], d: 0.05 * (i % 3), s: 0.8 + 0.5 * ((i * 7) % 3) / 2 }); } }

  // Une image. lift : l'épaisseur de ce qu'il a sous les pieds ; dim : la pièce est sombre, ses pupilles s'ouvrent.
  function step(dt, c, env, { lift = 0, dim = false } = {}) {
    if (gone && --wait <= 0) clear();
    const a = actor.update(dt, c, { happy: care.mood === 'happy' ? 1 : 0, low: care.mood === 'low' ? 1 : 0, ...env }), n = cat.node; last = a; coatNow(dt);
    n.position.set(a.x, a.y + lift * (c.air ? 0 : 1), -a.z); n.rotation.y = a.yaw; n.scale.set(u1 * (1 + a.squash * 0.5), u1 * (1 - a.squash), u1 * (1 + a.squash * 0.5)); st.show(cat, true);
    const u = cat.u; u.uBones.value.set(actor.rig.skin); u.uLid.value.set(a.lid, a.lid); u.uGaze.value.set(a.gaze[0], a.gaze[1], 0, 0); u.uMouth.value = a.mouth; u.uGlad.value = a.glad; u.uCool.value = a.cool; u.uSmirk.value = a.smirk; u.uOff.value.set(a.off[0], a.off[1]); u.uRest.value.set(actor.rig.id.x0, ...(a.rest || [-999, 0])); u.uPupil.value = a.pupil * (dim ? 1.06 : 0.98);
    const h = actor.rig.turn.head, cy = Math.cos(a.yaw), sy = Math.sin(a.yaw); u.uSide.value.set(h[0] * cy + h[6] * sy, h[3], -h[0] * sy + h[6] * cy);
    return a;
  }
  // Après la pose : ce qu'il tient, ce qui flotte. (La lumière et les meubles sont à leur place.)
  function finish(dt, c, env = {}) { carry(last, c); float(dt, last, c, env.still); }
  function hide() { if (cat) st.show(cat, false); for (const k of Object.keys(held)) hold(k, false); }
  // Le faire sortir de la scène le temps d'une image (le studio en montre un à la fois), ou l'y laisser.
  function away(on) { if (on) hide(); if (signs.node) signs.node.visible = !on; }

  return {
    set, fit, setState, step, finish, hide, away, atHead, pet, cheer, signs, props,
    has: () => !!cat, seen: () => seen() && cat.node.visible && !!last, last: () => last, forget: () => { last = null; }, actor: () => actor, node: () => cat && cat.node, uniforms: () => cat && cat.u, crown: () => (cat ? cat.top : 165), fur: () => fur, care, whole: () => whole,
    wears: (a) => who === keyOf(a), grow: () => G,
    // il est déjà installé là où c le met, sans qu'on l'ait vu venir
    settle(c, env) { if (!actor) return; actor.wake(); if (c) for (let i = 0; i < 40; i++) actor.update(1 / 30, c, { ...env, still: true }); },
    // un autre comédien le temps d'une image ; rend de quoi reprendre le premier là où il en était
    understudy(rand) { const was = [actor, last]; if (cat) { actor = createActor(whole.look, { rand, grow: G }); actor.dress(whole); } return () => { [actor, last] = was; }; },
    dispose() { clear(); if (cat) { st.remove(cat); cat.dispose(); } for (const h of Object.values(held)) { if (h.m.u.uPic.value) h.m.u.uPic.value.dispose(); st.remove(h); for (const p of h.parts) { p.geo.dispose(); Object.values(p.mats).forEach((x) => x.dispose()); } } st.remove(signs); signs.dispose(); },
  };
}
