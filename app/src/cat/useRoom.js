// Le cœur commun des deux pièces à l'écran : en volume (Room.web.js) et en images (RoomFlat.js, sans carte graphique et
// hors du web). Le moteur et le chat, les gestes au doigt et à la souris, la réglette, les boutons de ce qui est choisi,
// et ce que l'essayage peut demander : les mêmes partout. Chacune des deux ne fait que dessiner.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, Platform } from 'react-native';
import { specialOf } from '../bonsai/Window';
import { t } from '../i18n';
import { createCat, stillPose } from './catSim';
import { growOf } from './grow';
import { placeTools, ringOf, slideOn, TOOL } from './edge';
import { createEngine, picPoly, rugPoly } from './engine';
import { isRug, kindOf } from './rugs';
import { createAir } from './bubble';
import { createFingers } from './fingers';
import { isBoard } from './board';
import { createVisits } from './boardVisit';
import { isPic, stampOf } from './free';
import { itemOf } from './home';
import { amountSaid } from './PriceTag';
import { colorsFor, hullOf, nameOf, tagHtml } from './RoomUi';
import { silhouette } from './scene';
import { shapeOf } from './shapes';
import { play, wake } from './sound';
import { doingOf } from './speech';
import { apart, tagWidth } from './tags';
import { BASE, CX, D, F, H, pr, setFormat, W } from './view';

const web = Platform.OS === 'web';
const f2 = (n) => Math.round(n * 100) / 100, clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
export const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

// P : les propriétés de la pièce (voir Room.web.js). o : { w (sa largeur, en pixels), calm (« réduire les animations »),
// react(e) (ce que le dessin fait d'un événement du moteur, d'une caresse, d'une joie), pick (ce qui est sous le doigt),
// square (la pièce en images : les meubles n'ont que quatre positions) }.
export function useRoom(P, { w, calm, react, pick, square }) {
  const { L, phase, still, onSave, cheer = 0, paused = false, api, format = BASE } = P; if (!paused) setFormat(format);
  const live = !still, u = w / format.W, h = format.H * u;
  const props = useRef({}); props.current = { ...P, u, react };
  const root = useRef(null), tray = useRef(null), nodes = useRef(new Map()), regs = useRef(new Map()), fns = useRef({}), tagsNow = useRef({});
  const trayApi = useRef({ set: null }); // les couleurs ont leur propre état (la pièce les prévient : elles seules se redessinent)
  const uiRef = useRef({ sel: null, drag: null }), place = useRef(null), knobs = useRef({ at: [] }), hand = useRef(null), carried = useRef(null), veil = useRef(null);
  if (!hand.current) hand.current = createFingers();
  // la boucle d'images appartient au dessin : il la met ici, et tout ce qui change la pièce la réveille
  const kickRef = useRef(null), kick = useCallback(() => { if (kickRef.current) kickRef.current(); }, []);
  const [burst, setBurst] = useState(null), burstKey = useRef(0), endBurst = useCallback(() => setBurst(null), []);
  const reg = (k) => { let f = regs.current.get(k); if (!f) { f = (n) => { if (n) nodes.current.set(k, n); else nodes.current.delete(k); }; regs.current.set(k, f); } return f; };
  const tell = (e) => { if (props.current.react) props.current.react(e); };

  // ---- Le moteur (pièce vivante) ----
  // (P.visit(images) : la mise en scène d'une visite, duo.js ; elle amène ses deux chats, et rien ne s'enregistre)
  const eng = useRef(null), sim = useRef(null), saved = useRef(null), duo = useRef(null), tours = useRef(null), slow = useRef(calm); slow.current = calm;
  if (live && !eng.current && P.visit) {
    const V = duo.current = P.visit(!!square), two = V.open(L); saved.current = stampOf(L); sim.current = { busy: V.busy };
    eng.current = createEngine(L, {
      cat: two.cat, pal: two.pal, pick, square, visit: true, rug: () => props.current.home.rug,
      onEvent: (e) => { const sh = e.id && shapeOf(e.id); if (e.type === 'land' || e.type === 'hit') play(e.type, e.v, sh ? sh.mass : 3, eng.current && eng.current.muted()); tell(e); },
    });
  }
  if (live && !eng.current) {
    const start = stillPose(L, phase, hourNow());
    // (P.visits : chez lui, il va voir son tableau de tâches de temps en temps)
    const V = tours.current = P.visits ? createVisits({ hour: hourNow, calm: () => slow.current, ask: () => { const Q = props.current; return Q.paused || !Q.visits ? null : { ...Q.visits, on: Q.visits.on && !!Q.notes, notes: Q.notes }; } }) : null;
    sim.current = createCat({ goal: V ? V.goal : null, x: start.x, z: start.z, y: start.y, on: start.on, pose: start.pose, pace: () => { const c = props.current.cat; return growOf(c && c.state && c.state.stage).walk; } });
    if (V) sim.current = V.around(sim.current);
    saved.current = stampOf(L);
    eng.current = createEngine(L, {
      cat: sim.current, pick, square, rug: () => props.current.home.rug,
      onSave: (L2, mine) => { saved.current = stampOf(L2); if (props.current.onSave) props.current.onSave(L2, mine); },
      onEvent: (e) => {
        const sh = e.id && shapeOf(e.id), m = sh ? sh.mass : 3, mute = eng.current && eng.current.muted();
        if (e.type === 'grab') play('grab', 1, m, mute);
        else if (e.type === 'land' || e.type === 'hit') play(e.type, e.v, m, mute);
        else if (e.type === 'store' || e.type === 'bring' || e.type === 'tick') play(e.type, 1, m, mute);
        else if (e.type === 'drop' && sim.current && sh && !sh.carry) sim.current.visit(e.id);
        tell(e);
        if ((e.type === 'bring' || e.type === 'store') && props.current.onChange) props.current.onChange(e);
      },
    });
  }
  const E = eng.current;
  // en développement, sur le web : la pièce se laisse piloter par les essais automatiques (window.__room)
  if (E && !paused && web && typeof __DEV__ !== 'undefined' && __DEV__ && typeof window !== 'undefined' && (window.__room || {}).E !== E) window.__room = { E, sim: sim.current, duo: duo.current, visits: tours.current };

  // La pièce a changé ailleurs (un achat, une autre fenêtre) : le moteur la reprend.
  const Lkey = stampOf(L);
  useEffect(() => { if (live && E && Lkey !== saved.current) { saved.current = Lkey; E.sync(L); kick(); } }, [Lkey]);
  // cachée sous l'essayage, elle enregistre ce qui ne l'est pas encore
  useEffect(() => { if (paused && E) E.flush(); if (paused && tours.current) tours.current.stop(); }, [paused]);
  // de même en quittant : l'onglet, la page, ou l'app qui passe en arrière-plan
  useEffect(() => {
    if (!E) return undefined;
    const out = () => E.flush();
    const vis = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') out(); };
    const st = AppState.addEventListener ? AppState.addEventListener('change', (s) => { if (s !== 'active') out(); }) : null;
    if (web && typeof window !== 'undefined') { window.addEventListener('pagehide', out); document.addEventListener('visibilitychange', vis); }
    return () => {
      out();
      if (st && st.remove) st.remove();
      if (web && typeof window !== 'undefined') { window.removeEventListener('pagehide', out); document.removeEventListener('visibilitychange', vis); }
    };
  }, [E]);
  useEffect(() => { if (cheer > 0) tell({ type: 'cheer' }); }, [cheer]);

  // ---- Un geste fini : une caresse, la fenêtre, ou rien ----
  const stroke = (i, side) => { const V = duo.current; wake(); if (V) V.pet(i); tell({ type: 'pet', side, pal: i === 1 }); play('purr', 1, 1, E.muted()); if (props.current.onPet) props.current.onPet(i); kick(); };
  const done = (r, side) => {
    const Q = props.current;
    if (duo.current) { if (r.tap && r.tap.kind === 'cat') stroke(r.tap.pal ? 1 : 0, side); return; }
    if (r.tap && r.tap.kind === 'cat' && Q.onPet) { tell({ type: 'pet', side }); play('purr', 1, 1, E.muted()); Q.onPet(); }
    if (r.tap && isBoard(r.tap.id) && Q.onBoard) { E.select(null); wake(); Q.onBoard(); } // (le tableau de tâches s'ouvre en grand)
    if (r.tap && r.tap.kind === 'win' && !calm) setBurst((b) => b || { key: ++burstKey.current, type: specialOf(Q.home.land, Q.phase) });
  };

  // ---- Les gestes (web) : toucher, souris ----
  useEffect(() => {
    if (!web || still || !w || !root.current || !E) return undefined;
    const el = root.current;
    // La place de la pièce : lue au début du geste, puis gardée jusqu'au bout. La relire à chaque
    // mouvement du doigt peut obliger le navigateur à refaire sa mise en page au milieu d'une image. Un défilement ou un
    // changement de taille de la fenêtre l'oublie.
    let box = null;
    const fresh = () => { box = null; };
    const local = (cx, cy) => { setFormat(props.current.format); const r = box || (box = el.getBoundingClientRect()), k2 = r.width / W; return [(cx - r.left) / k2, (cy - r.top) / k2]; };
    // Le bouton touché, s'il y en a un (tourner et retirer sont de vrais boutons : un appui, ils répondent eux-mêmes). Un doigt
    // est épais : tout près d'un bouton, le navigateur le croit dessus. Si le point touché (q) est hors du rond et sur ce qui
    // est choisi, c'est cela qu'on prend, pas le bouton.
    const toolOf = (ev, q) => {
      const n = ev.target && ev.target.closest && ev.target.closest('[data-tool]'); if (!n) return null;
      if (q) { const r = n.getBoundingClientRect(); if (Math.hypot(q.clientX - r.left - r.width / 2, q.clientY - r.top - r.height / 2) > r.width / 2) { fresh(); const hit = E.hitAt(...local(q.clientX, q.clientY)); if (hit && hit.id && hit.id === E.selected()) return null; } }
      return n.dataset.tool;
    };
    const F2 = hand.current;
    // Tant qu'un doigt tient quelque chose, un voile invisible couvre l'écran : un autre doigt, où qu'il se pose, tombe dessus ;
    // il tourne ce qu'on tient, et ne touche rien d'autre.
    const V = document.createElement('div'); veil.current = { node: V, set: () => { const v = carried.current || (cur && cur.grab && cur.id !== 'm') ? 'block' : 'none'; if (V.style.display !== v) V.style.display = v; } };
    V.setAttribute('aria-hidden', 'true'); Object.assign(V.style, { position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, zIndex: 2147483000, touchAction: 'none', display: 'none' }); document.body.appendChild(V);
    // les doigts posés sur la pièce ou sur le voile, dans le repère de la pièce
    const points = (ev) => [...ev.touches].filter((q) => el.contains(q.target) || q.target === V).map((q) => [q.identifier, ...local(q.clientX, q.clientY)]);
    // Le geste en cours : { id (le doigt, ou 'm' : la souris), grab (on tient quelque chose), knob (le bouton tourner : 0, le
    // doigt est dessus ; 1, il glisse), twist (deux doigts tournent cet article sans le tenir), moved, sx, sy }.
    let cur = null, touched = -1e9;
    function start(cx, cy, id) {
      fresh();
      const [sx, sy] = local(cx, cy);
      const hit = E.down(sx, sy);
      cur = { id, grab: !!hit && hit.kind !== 'cat', sx, sy, moved: false };
      F2.start(sx, sy); veil.current.set();
      kick();
      return cur.grab;
    }
    function moveTo(sx, sy) {
      if (!cur) return;
      if (Math.hypot(sx - cur.sx, sy - cur.sy) > 5) cur.moved = true;
      if (cur.grab) { E.move(sx, sy); kick(); }
    }
    function end(cx, cy) {
      if (!cur) return;
      wake(); // le son s'ouvre après le premier geste, au calme (jamais pendant : le doigt n'attend pas)
      const [sx, sy] = local(cx, cy), hit = duo.current && E.hitAt(sx, sy), c = hit && hit.pal ? E.pal() : E.cat();
      cur = null;
      done(E.up(sx, sy), c && sx < CX + (c.x * F) / (c.z + D) ? -1 : 1);
      kick();
    }
    // Le bouton tourner : le doigt s'y pose, son cercle apparaît ; il glisse, le meuble tourne avec lui ; il ne glisse pas,
    // c'est un appui (un quart de tour).
    function press(cx, cy, id) { fresh(); const g = fns.current.knobAt(), [sx, sy] = local(cx, cy); if (!g || E.square) return; cur = { id, knob: 0, sx, sy }; E.knob(g); kick(); }
    function slide(cx, cy) {
      const [sx, sy] = local(cx, cy);
      if (!cur.knob) { if (Math.hypot(sx - cur.sx, sy - cur.sy) < 5) return false; if (!E.rotStart(E.selected(), cur.sx, cur.sy)) { letGo(); return false; } cur.knob = 1; }
      E.move(sx, sy); kick(); return true;
    }
    function letGo() { const slid = cur.knob === 1; cur = null; if (slid) { wake(); E.up(0, 0); } E.knob(null); kick(); return slid; }
    // ce point est-il sur ce qui est choisi, ou tout près (m, en pixels) ? Le chat peut être devant.
    const around = (sx, sy, m) => { const b = place.current && place.current.id === E.selected() && place.current.box, k2 = props.current.u; return !!b && sx * k2 > b.x0 - m && sx * k2 < b.x1 + m && sy * k2 > b.y0 - m && sy * k2 < b.y1 + m; };
    // Un deuxième doigt : à deux, ils tournent ce qu'on tient ; sinon ce qui est choisi, s'ils l'entourent ; sinon ce qu'ils
    // touchent. Faux : ce geste n'est pas pour la pièce.
    function second(ev) {
      if (cur && cur.knob) return true; // le bouton glisse déjà : l'autre doigt ne compte pas
      if (cur && cur.grab) { F2.track(points(ev)); return true; }
      fresh();
      const P2 = points(ev), sel = E.selected(), can = sel && !isPic(sel); if (P2.length < 2) return false;
      if (cur) { if (cur.knob === 0) letGo(); cur = null; E.cancel(); }
      const m = [(P2[0][1] + P2[1][1]) / 2, (P2[0][2] + P2[1][2]) / 2], mine = can && around(...m, 24);
      const on = !mine && [m, P2[0].slice(1), P2[1].slice(1)].find(([x, y]) => { const q = E.hitAt(x, y, 14); return q && (q.kind === 'piece' || q.kind === 'rug'); });
      if (on) { E.down(...on); cur = { id: P2[0][0], grab: true, sx: on[0], sy: on[1], moved: false }; F2.start(...on); veil.current.set(); } else if (can && !E.square) { cur = { twist: sel }; F2.start(...m); } else return false;
      F2.track(P2); kick(); return true;
    }
    // le toucher : on ne bloque le défilement que si le doigt part d'un meuble
    const ts = (ev) => {
      touched = performance.now();
      if (carried.current) { if (ev.cancelable) ev.preventDefault(); return; } // un article glissé depuis les affaires : l'autre doigt le tourne
      if (points(ev).length > 1) { if (second(ev) && ev.cancelable) ev.preventDefault(); return; } // (un doigt qui repose ailleurs sur l'écran ne compte pas)
      const t0 = ev.changedTouches[0], tool = toolOf(ev, t0);
      if (tool) { if (tool === 'turn') press(t0.clientX, t0.clientY, t0.identifier); return; }
      if (start(t0.clientX, t0.clientY, t0.identifier)) ev.preventDefault();
    };
    const tm = (ev) => {
      if (carried.current) { if (ev.cancelable) ev.preventDefault(); carried.current(ev); return; }
      if (!cur) return;
      if (cur.knob != null) { const t0 = [...ev.changedTouches].find((x) => x.identifier === cur.id); if (t0 && slide(t0.clientX, t0.clientY) && ev.cancelable) ev.preventDefault(); return; }
      const P2 = points(ev); if (!P2.length) return;
      if ((cur.grab || cur.twist) && ev.cancelable) ev.preventDefault();
      const q = F2.track(P2);
      if (cur.twist) { if (q.da) { E.twist(q.da, cur.twist); kick(); } return; }
      if (cur.grab && q.da) { E.twist(q.da); kick(); }
      moveTo(q.x, q.y);
    };
    const te = (ev) => { touched = performance.now(); lift(ev); veil.current.set(); };
    const lift = (ev) => {
      if (carried.current || !cur) return;
      const off = ev.type === 'touchcancel';
      if (cur.knob != null) { if ([...ev.changedTouches].some((x) => x.identifier === cur.id) && letGo() && ev.cancelable) ev.preventDefault(); return; }
      const P2 = points(ev);
      if (cur.twist) { if (P2.length < 2) cur = null; return; }
      // il en reste un : il continue, sans que rien ne saute
      if (P2.length && cur.grab && !off) { F2.track(P2); cur.id = P2[0][0]; if (ev.cancelable) ev.preventDefault(); return; }
      const t0 = [...ev.changedTouches].find((x) => x.identifier === cur.id);
      if (!t0) return;
      if (cur.grab && ev.cancelable) ev.preventDefault();
      if (off || (!cur.grab && cur.moved)) { cur = null; E.cancel(); kick(); return; }
      end(t0.clientX, t0.clientY);
    };
    // la souris ; la molette tourne ce qu'on tient, ou ce qui est choisi quand elle est dessus (sinon, la page défile)
    const mm = (ev) => { if (cur && cur.knob != null) { slide(ev.clientX, ev.clientY); return; } if (cur) moveTo(...local(ev.clientX, ev.clientY)); el.style.cursor = E.dragging() ? 'grabbing' : el.style.cursor; };
    const mu = (ev) => {
      window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
      if (!cur || cur.knob == null) { end(ev.clientX, ev.clientY); return; }
      if (letGo()) { const stop = (e2) => { e2.stopPropagation(); e2.preventDefault(); }; window.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', stop, true), 0); } // (il a glissé : ce n'est pas un appui)
    };
    const md = (ev) => {
      if (ev.button !== 0) return; const tool = toolOf(ev);
      if (tool) { if (tool !== 'turn' || performance.now() - touched < 900) return; press(ev.clientX, ev.clientY, 'm'); if (!cur) return; } else if (start(ev.clientX, ev.clientY, 'm')) ev.preventDefault();
      window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };
    const wheel = (ev) => {
      const g = E.dragging(); if (E.square || ev.ctrlKey || !ev.deltaY || (g && g.kind === 'rot') || (!g && cur)) return;
      if (!g) { fresh(); const P1 = local(ev.clientX, ev.clientY), q = E.hitAt(...P1), sel = E.selected(); if (!sel || !q || !(q.kind === 'cat' ? around(...P1, 0) : q.id === sel)) return; } // (le chat est dessus, ou devant : c'est encore le meuble)
      if (E.twist(clampTo(ev.deltaY * (ev.deltaMode ? 33 : 1), -120, 120) * 0.0022, g ? g.id : E.selected())) { ev.preventDefault(); kick(); }
    };
    const hover = (ev) => { if (cur) return; fresh(); const [sx, sy] = local(ev.clientX, ev.clientY), hit = E.hitAt(sx, sy); el.style.cursor = hit && hit.kind !== 'cat' ? 'grab' : hit ? 'pointer' : 'default'; };
    for (const n of [el, V]) for (const [k2, f] of [['touchstart', ts], ['touchmove', tm], ['touchend', te], ['touchcancel', te]]) n.addEventListener(k2, f, { passive: false });
    el.addEventListener('mousedown', md);
    el.addEventListener('mousemove', hover);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('scroll', fresh, true); window.addEventListener('resize', fresh);
    Object.assign(el.style, { userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', webkitTapHighlightColor: 'transparent' });
    return () => {
      el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te);
      el.removeEventListener('mousedown', md); el.removeEventListener('mousemove', hover); el.removeEventListener('wheel', wheel);
      window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
      window.removeEventListener('scroll', fresh, true); window.removeEventListener('resize', fresh);
      V.remove(); veil.current = null;
    };
  }, [w, still, calm]);

  // ---- Les gestes (natif) : un seul répondeur pour toute la pièce ----
  const origin = useRef([0, 0]);
  const pan = useMemo(() => {
    if (web || still || !E) return null;
    const local = (e) => [(e.nativeEvent.pageX - origin.current[0]) / (props.current.u || 1), (e.nativeEvent.pageY - origin.current[1]) / (props.current.u || 1)];
    return PanResponder.create({
      onStartShouldSetPanResponder: (e) => { const [sx, sy] = local(e); return !!E.hitAt(sx, sy); },
      onPanResponderGrant: (e) => { const [sx, sy] = local(e); E.down(sx, sy); kick(); },
      onPanResponderMove: (e) => { const [sx, sy] = local(e); E.move(sx, sy); kick(); },
      onPanResponderRelease: (e) => { const [sx, sy] = local(e); done(E.up(sx, sy), 1); kick(); },
      onPanResponderTerminate: () => { E.cancel(); kick(); },
    });
  }, [still, w]);
  const measure = () => { if (!web && root.current && root.current.measureInWindow) root.current.measureInWindow((x, y) => { origin.current = [x, y]; }); };

  // ---- La réglette : les affaires rangées, ce qui est choisi, et « glisse-le ici pour le ranger » ----
  const bringIn = (id, cx, cy, drag) => {
    if (!E) return false;
    let ok;
    if (cx == null) ok = E.bringIn(id);
    else { setFormat(props.current.format); const r = root.current.getBoundingClientRect(), k2 = r.width / W; ok = E.bringIn(id, (cx - r.left) / k2, (cy - r.top) / k2, { drag }); }
    if (!ok && props.current.onNote) props.current.onNote(isBoard(id) ? t('Tes murs sont pleins. Range un cadre pour accrocher le tableau.') : E.full(id) ? t('Quatre tapis à la fois, c’est le maximum. Range-en un pour sortir celui-ci.') : t('Pas de place libre pour {x}.', { x: t(nameOf(id, props.current.home.rug)) }), true);
    kick();
    return ok;
  };
  // une vignette glissée vers le haut entre dans la pièce sous le doigt
  const fromTray = (id) => (ev) => {
    if (!E || carried.current) return;
    tell({ type: 'soon', id });
    const touch = ev.touches ? ev.changedTouches[0] : null, mine = (L2) => [...L2].find((x) => x.identifier === touch.identifier), cx0 = touch ? touch.clientX : ev.clientX, cy0 = touch ? touch.clientY : ev.clientY;
    let inside = false;
    // (la place de la pièce, lue une fois : seul un défilement la fait relire)
    let box = root.current.getBoundingClientRect();
    const where = () => box || (box = root.current.getBoundingClientRect()), fresh = () => { box = null; };
    const mv = (e2) => {
      const p = e2.touches ? mine(e2.touches) : e2; if (!p) return; const cx = p.clientX, cy = p.clientY;
      const r0 = where();
      if (!inside && cy < r0.bottom - 4 && cy > r0.top && cx > r0.left && cx < r0.right && Math.hypot(cx - cx0, cy - cy0) > 8) {
        inside = bringIn(id, cx, cy, true);
        if (inside) { hand.current.end(); if (touch) { carried.current = follow; if (veil.current) veil.current.set(); } }
      } else if (inside) follow(e2);
      if (e2.cancelable && inside) e2.preventDefault();
    };
    // (à deux doigts : leur milieu le déplace, leur angle le tourne)
    const follow = (e2) => {
      const r = where(), k2 = r.width / W, at = (q) => [(q.clientX - r.left) / k2, (q.clientY - r.top) / k2];
      const q = e2.touches ? hand.current.track([...e2.touches].filter((x) => x.identifier === touch.identifier || root.current.contains(x.target) || (veil.current && x.target === veil.current.node)).map((x) => [x.identifier, ...at(x)])) : { x: at(e2)[0], y: at(e2)[1], da: 0 };
      if (q.da) E.twist(q.da); E.move(q.x, q.y); kick();
    };
    // Au doigt, tout le geste va à l'élément touché, même quand il quitte la page (sa vignette disparaît dès que
    // l'article entre dans la pièce) : on l'écoute lui, pas la fenêtre, où rien n'arriverait plus.
    const tgt = touch ? ev.nativeEvent ? ev.nativeEvent.target : ev.target : window;
    const up = (e2) => {
      const p = e2.changedTouches ? mine(e2.changedTouches) : e2; if (!p) return; // (l'autre doigt se lève : on le tient toujours)
      wake(); carried.current = null; if (veil.current) veil.current.set();
      if (touch) { tgt.removeEventListener('touchmove', mv); tgt.removeEventListener('touchend', up); tgt.removeEventListener('touchcancel', up); }
      else { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }
      window.removeEventListener('scroll', fresh, true);
      if (inside) { const r = where(), k2 = r.width / W, trr = tray.current && tray.current.getBoundingClientRect(); E.up((p.clientX - r.left) / k2, (p.clientY - r.top) / k2, { tray: !!trr && p.clientY >= trr.top }); }
      else if (Math.hypot(p.clientX - cx0, p.clientY - cy0) < 8) bringIn(id);
      kick();
    };
    if (touch) { tgt.addEventListener('touchmove', mv, { passive: false }); tgt.addEventListener('touchend', up); tgt.addEventListener('touchcancel', up); }
    else { window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); ev.preventDefault(); }
    window.addEventListener('scroll', fresh, true);
  };
  const turnSel = () => { wake(); if (E && !E.turn() && props.current.onNote) props.current.onNote(t('Pas la place de tourner ici.')); kick(); };
  const removeSel = () => {
    const id = E && E.selected(), name = id && nameOf(id, props.current.home.rug);
    wake();
    if (id && E.putAway(id) && props.current.onNote) props.current.onNote(t('{x} est retiré.', { x: t(name) }));
    kick();
  };
  // le cercle du bouton tourner : autour de ce qui est choisi, le bouton à sa place du moment
  const poseSel = (id) => (!id || isPic(id) ? null : isRug(id) ? E.rug(id) : E.world.pose(id));
  const knobAt = () => { const id = E && E.selected(), P2 = poseSel(id), T = place.current; return P2 && T && T.id === id && T.turn ? { id, ...ringOf(id, P2, props.current.u), th: T.th } : null; };
  // les flèches du clavier, sur le bouton tourner : de quinze degrés
  const nudge = (n) => { if (E && E.twist((n * Math.PI) / 12)) kick(); };
  // ce dont la réglette a besoin, toujours à jour sans la redessiner
  fns.current = { kick, bringIn, fromTray, turnSel, removeSel, knobAt, nudge, onTint: (id, k2) => props.current.onTint && props.current.onTint(id, k2) };
  // ce que l'essayage peut faire dans la pièce (les mêmes gestes que la réglette)
  if (api) {
    api.current = {
      pet: (i) => { if (E && duo.current) stroke(i, 1); },
      flush: () => E && E.flush(),
      layout: () => (E ? E.layout() : L),
      has: (id) => { if (!E) return false; const L2 = E.layout(); return isPic(id) ? !!L2.wall[id] : !!L2.at[id]; },
      bringIn: (id) => bringIn(id),
      grab: (id) => fromTray(id),
      select: (id) => { if (E) { E.select(id); kick(); } },
      putAway: (id) => { const ok = !!E && E.putAway(id); kick(); return ok; },
    };
  }

  // ---- Ce qui est choisi : ses deux boutons (web), là où edge.js les place : tourner au sol, devant lui (il glisse sur son
  // cercle quand on fait tourner le meuble) ; la croix rouge à son coin, ou à côté de lui ----
  // (face : où est la tête du chat, en pixels, { x, y, r } ; null : on ne la voit pas)
  function drawUi(order, face = null) {
    if (!E || !web) return;
    knobs.current = { at: [] };
    const sel = E.selected(), g = E.dragging(), turning = !!g && g.kind === 'rot', o = nodes.current.get('outline');
    let d = '', pts = [];
    if (sel && isRug(sel)) { const r = E.rug(sel); if (r) pts = rugPoly(kindOf(sel, props.current.home.rug), r); }
    else if (sel) {
      const q = isPic(sel) && E.wall()[sel];
      pts = q ? picPoly(sel, q) : order.filter((e) => e.id === sel).flatMap((e) => silhouette(e));
      if (o && pts.length) d = 'M' + hullOf(pts).map(([x, y]) => `${f2(x * u)} ${f2(y * u)}`).join('L') + 'Z';
    }
    if (o && o._d !== d) { o.setAttribute('d', d); o._d = d; }
    const tn = nodes.current.get('turn'), rm = nodes.current.get('remove'), on = pts.length > 0 && !g;
    for (const [n, vis] of [[tn, turning || (on && !isPic(sel))], [rm, on]]) if (n) { const v = vis ? 'visible' : 'hidden'; if (n.style.visibility !== v) { n.style.visibility = v; n.style.transition = 'none'; n._new = vis; } }
    // (ils arrivent d'un petit bond ; ensuite, s'ils changent de place, ils glissent. En route, ils ne répondent pas : un doigt
    // posé là visait le meuble qu'ils traversent, et la croix le retirerait)
    const put = (n, [x, y], now) => {
      const s = `translate(${f2(x - TOOL / 2)}px,${f2(y - TOOL / 2)}px)`; if (n._new) n.style.transition = 'none'; else { const v = now ? 'none' : 'transform .18s ease-out'; if (n._v !== v) { n._v = v; n.style.transition = v; } }
      if (n._t !== s) {
        if (!n._new && !now && Math.hypot(x - n._at[0], y - n._at[1]) > 12) { n.style.pointerEvents = 'none'; clearTimeout(n._go); n._go = setTimeout(() => { n.style.pointerEvents = 'auto'; }, 230); }
        n.style.transform = s; n._t = s; n._at = [x, y];
      }
      if (n._new) { n._new = false; n._v = null; if (!calm && n.firstChild && n.firstChild.animate) n.firstChild.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)' }], { duration: 210, easing: 'ease-out' }); }
    };
    if (turning && tn) { const q = E.ring(); if (q) put(tn, slideOn(q, q.th, u, w, h), true); }
    else if (on && tn && rm) {
      const xs = pts.map((p) => p[0] * u), ys = pts.map((p) => p[1] * u), box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }, c = E.cat(), P2 = poseSel(sel);
      const T = placeTools({ id: sel, w, h, u, box, ring: P2 && ringOf(sel, P2, u), face, top: (props.current.roof || 0) + (colorsFor(sel) ? 82 : 0), was: place.current, hold: !!c && c.moving });
      place.current = { ...T, id: sel, box }; if (T.turn) put(tn, T.turn); put(rm, T.remove);
      knobs.current = { at: [T.turn, T.remove].filter(Boolean), high: colorsFor(sel) || props.current.roof ? (props.current.roof || 0) + (colorsFor(sel) ? 72 : 0) : undefined };
    }
    const next = { sel, drag: g ? g.kind : null };
    if (next.sel !== uiRef.current.sel || next.drag !== uiRef.current.drag) { uiRef.current = next; if (trayApi.current.set) trayApi.current.set(next); }
  }
  // Les meubles à l'essai : une petite étiquette à leur prix, au-dessus d'eux ; elle les suit pendant qu'on les déplace.
  // (refaite seulement quand la scène a bougé, car la liste order est la même tant que rien ne bouge, ou quand drawUi a changé
  // les boutons de place)
  function drawTags(order) {
    const Q = props.current, X = tagsNow.current, { at, high } = knobs.current, near = at.flat().map(Math.round).join();
    if (!Q.trial) return null;
    if (X.order === order && X.u === u && X.near === near) return X.tags;
    const top = new Map();
    for (const e of order) {
      if (e.key === 'cat' || e.key === 'pal' || !Q.trial(e.id)) continue;
      const pts = silhouette(e);
      let b = top.get(e.id);
      if (!b) { b = [Infinity, -Infinity, Infinity]; top.set(e.id, b); }
      for (const [x, y] of pts) { if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; }
    }
    // (un cadre à l'essai est au mur)
    for (const [id, q] of Object.entries(E ? E.wall() : {})) if (Q.trial(id)) { const p = picPoly(id, q), xs = p.map((a) => a[0]); top.set(id, [Math.min(...xs), Math.max(...xs), Math.min(...p.map((a) => a[1]))]); }
    // (un tapis à l'essai : à son bord du fond, là où il se voit le mieux)
    for (const { id, kind, p } of E ? E.pile() : []) if (Q.trial(id)) { const q = rugPoly(kind, p), xs = q.map((a) => a[0]); top.set(id, [Math.min(...xs), Math.max(...xs), Math.min(...q.map((a) => a[1])) + 12]); }
    const tags = apart([...top.entries()].map(([id, b]) => {
      const { price: n, was } = Q.trial(id), tw = tagWidth(n, was);
      return { id, n, was, tw, x: ((b[0] + b[1]) / 2) * u, y: b[2] * u - 3 };
    }), { w, h, knobs: at, top: high, last: E && E.dragging() ? E.dragging().id : null });
    X.order = order; X.u = u; X.near = near; X.tags = tags;
    const box = nodes.current.get('tags');
    if (web && box) {
      const key = tags.map((g) => g.id + ':' + g.n + ':' + g.was).join();
      if (box._k !== key) { box._k = key; box.innerHTML = tags.map((g) => tagHtml(g, t('À l’essai : {p}', { p: amountSaid(g.n, g.was) }))).join(''); }
      tags.forEach((g, i) => { const el = box.children[i]; if (el) el.style.transform = `translate(${f2(g.x)}px,${f2(g.y)}px) translate(-50%,-100%)`; });
    }
    return tags;
  }

  // ---- Sa voix (useVoice.js) ----
  // Ce qu'il est en train de faire, dit à sa carte quand ça change.
  const lifeNow = useRef(''), air = useRef(null);
  function tellLife(c) {
    const f = props.current.onLife; if (!f || !c || c.air || c.waking) return;
    const doing = doingOf(c), key = doing + (c.moving ? '+' : ''); if (lifeNow.current === key) return;
    lifeNow.current = key; f({ doing, moving: !!c.moving });
  }
  // Sa bulle peut-elle se montrer ? on : il est posé, et rien ne la cache. Au bout de quelques secondes, elle s'efface, puis sa carte l'oublie.
  function aloud(on) {
    const { onSaid, sayId } = props.current; if (!onSaid) return on;
    if (!air.current) air.current = createAir(); const r = air.current.tick(sayId, on, performance.now()); if (r.over) setTimeout(() => onSaid(sayId), 300);
    return r.on;
  }

  return { live, tellLife, aloud, E, sim: sim.current, duo: duo.current, u, h, props, root, tray, nodes, reg, fns, trayApi, uiRef, kickRef, kick, pan, measure, burst, endBurst, Lkey, drawUi, drawTags };
}
