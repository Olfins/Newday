// Le cœur commun des deux pièces à l'écran : en volume (Room.web.js) et en images (RoomFlat.js, sans carte graphique et
// hors du web). Le moteur et le chat, les gestes au doigt et à la souris, la réglette, les boutons de ce qui est choisi,
// et ce que l'essayage peut demander : les mêmes partout. Chacune des deux ne fait que dessiner.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, Platform } from 'react-native';
import { specialOf } from '../bonsai/Window';
import { t } from '../i18n';
import { createCat, stillPose } from './catSim';
import { createEngine, picPoly, rugPoly } from './engine';
import { isPic, serialize } from './free';
import { itemOf } from './home';
import { colorsFor, hullOf, nameOf, tagHtml, TOOL } from './RoomUi';
import { silhouette } from './scene';
import { shapeOf } from './shapes';
import { play, wake } from './sound';
import { CX, D, F, H, pr, W } from './view';

const web = Platform.OS === 'web';
const f2 = (n) => Math.round(n * 100) / 100, clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
export const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

// P : les propriétés de la pièce (voir Room.web.js). o : { w (sa largeur, en pixels), calm (« réduire les animations »),
// react(e) (ce que le dessin fait d'un événement du moteur, d'une caresse, d'une joie), pick (ce qui est sous le doigt) }.
export function useRoom(P, { w, calm, react, pick }) {
  const { L, phase, still, onSave, cheer = 0, paused = false, api } = P, live = !still, u = w / W, h = H * u;
  const props = useRef({}); props.current = { ...P, u, react };
  const root = useRef(null), tray = useRef(null), nodes = useRef(new Map()), regs = useRef(new Map()), fns = useRef({}), tagsNow = useRef({});
  const trayApi = useRef({ set: null }); // les couleurs ont leur propre état (la pièce les prévient : elles seules se redessinent)
  const uiRef = useRef({ sel: null, drag: null }), place = useRef({ key: '', p: null });
  // la boucle d'images appartient au dessin : il la met ici, et tout ce qui change la pièce la réveille
  const kickRef = useRef(null), kick = useCallback(() => { if (kickRef.current) kickRef.current(); }, []);
  const [burst, setBurst] = useState(null), burstKey = useRef(0), endBurst = useCallback(() => setBurst(null), []);
  const reg = (k) => { let f = regs.current.get(k); if (!f) { f = (n) => { if (n) nodes.current.set(k, n); else nodes.current.delete(k); }; regs.current.set(k, f); } return f; };
  const tell = (e) => { if (props.current.react) props.current.react(e); };

  // ---- Le moteur (pièce vivante) ----
  const eng = useRef(null), sim = useRef(null), saved = useRef(null);
  if (live && !eng.current) {
    const start = stillPose(L, phase, hourNow());
    sim.current = createCat({ x: start.x, z: start.z, y: start.y, on: start.on, pose: start.pose });
    saved.current = JSON.stringify(serialize(L));
    eng.current = createEngine(L, {
      cat: sim.current, pick,
      onSave: (L2) => { saved.current = JSON.stringify(serialize(L2)); if (props.current.onSave) props.current.onSave(L2); },
      onEvent: (e) => {
        const sh = e.id && shapeOf(e.id), m = sh ? sh.mass : 3, mute = eng.current && eng.current.muted();
        if (e.type === 'grab') play('grab', 1, m, mute);
        else if (e.type === 'land' || e.type === 'hit') play(e.type, e.v, m, mute);
        else if (e.type === 'store' || e.type === 'bring') play(e.type, 1, m, mute);
        else if (e.type === 'drop' && sim.current && sh && !sh.carry) sim.current.visit(e.id);
        tell(e);
        if ((e.type === 'bring' || e.type === 'store') && props.current.onChange) props.current.onChange(e);
      },
    });
  }
  const E = eng.current;
  // en développement, sur le web : la pièce se laisse piloter par les essais automatiques (window.__room)
  if (E && !paused && web && typeof __DEV__ !== 'undefined' && __DEV__ && typeof window !== 'undefined' && (window.__room || {}).E !== E) window.__room = { E, sim: sim.current };

  // La pièce a changé ailleurs (un achat, une autre fenêtre) : le moteur la reprend.
  const Lkey = JSON.stringify(serialize(L));
  useEffect(() => { if (live && E && Lkey !== saved.current) { saved.current = Lkey; E.sync(L); kick(); } }, [Lkey]);
  // cachée sous l'essayage, elle enregistre ce qui ne l'est pas encore
  useEffect(() => { if (paused && E) E.flush(); }, [paused]);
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
  const done = (r, side) => {
    const Q = props.current;
    if (r.tap && r.tap.kind === 'cat' && Q.onPet) { tell({ type: 'pet', side }); play('purr', 1, 1, E.muted()); Q.onPet(); }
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
    const local = (cx, cy) => { const r = box || (box = el.getBoundingClientRect()), k2 = r.width / W; return [(cx - r.left) / k2, (cy - r.top) / k2]; };
    // tourner et retirer sont de vrais boutons : ils répondent eux-mêmes
    const onTool = (ev) => !!(ev.target && ev.target.closest && ev.target.closest('[data-tool]'));
    let cur = null; // { id (le doigt), grab (on tient quelque chose), moved, sx, sy }
    function start(cx, cy, id) {
      fresh();
      const [sx, sy] = local(cx, cy);
      const hit = E.down(sx, sy);
      cur = { id, grab: !!hit && hit.kind !== 'cat', sx, sy, moved: false };
      kick();
      return cur.grab;
    }
    function moveTo(cx, cy) {
      if (!cur) return;
      const [sx, sy] = local(cx, cy);
      if (Math.hypot(sx - cur.sx, sy - cur.sy) > 5) cur.moved = true;
      if (cur.grab) { E.move(sx, sy); kick(); }
    }
    function end(cx, cy) {
      if (!cur) return;
      wake(); // le son s'ouvre après le premier geste, au calme (jamais pendant : le doigt n'attend pas)
      const [sx, sy] = local(cx, cy), c = E.cat();
      cur = null;
      done(E.up(sx, sy), c && sx < CX + (c.x * F) / (c.z + D) ? -1 : 1);
      kick();
    }
    // le toucher : on ne bloque le défilement que si le doigt part d'un meuble
    const ts = (ev) => {
      if (onTool(ev)) return;
      if (ev.touches.length > 1) return;
      const t0 = ev.changedTouches[0];
      if (start(t0.clientX, t0.clientY, t0.identifier)) ev.preventDefault();
    };
    const tm = (ev) => {
      if (!cur) return;
      const t0 = [...ev.changedTouches].find((x) => x.identifier === cur.id);
      if (!t0) return;
      if (cur.grab && ev.cancelable) ev.preventDefault();
      moveTo(t0.clientX, t0.clientY);
    };
    const te = (ev) => {
      if (!cur) return;
      const t0 = [...ev.changedTouches].find((x) => x.identifier === cur.id);
      if (!t0) return;
      if (cur.grab && ev.cancelable) ev.preventDefault();
      if (ev.type === 'touchcancel' || (!cur.grab && cur.moved)) { cur = null; E.cancel(); kick(); return; }
      end(t0.clientX, t0.clientY);
    };
    // la souris
    const mm = (ev) => { moveTo(ev.clientX, ev.clientY); el.style.cursor = E.dragging() ? 'grabbing' : el.style.cursor; };
    const mu = (ev) => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); end(ev.clientX, ev.clientY); };
    const md = (ev) => { if (ev.button !== 0 || onTool(ev)) return; if (start(ev.clientX, ev.clientY, 'm')) ev.preventDefault(); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); };
    const hover = (ev) => { if (cur) return; fresh(); const [sx, sy] = local(ev.clientX, ev.clientY), hit = E.hitAt(sx, sy); el.style.cursor = hit && hit.kind !== 'cat' ? 'grab' : hit ? 'pointer' : 'default'; };
    el.addEventListener('touchstart', ts, { passive: false });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te, { passive: false });
    el.addEventListener('touchcancel', te, { passive: false });
    el.addEventListener('mousedown', md);
    el.addEventListener('mousemove', hover);
    window.addEventListener('scroll', fresh, true); window.addEventListener('resize', fresh);
    Object.assign(el.style, { userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', webkitTapHighlightColor: 'transparent' });
    return () => {
      el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te);
      el.removeEventListener('mousedown', md); el.removeEventListener('mousemove', hover);
      window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
      window.removeEventListener('scroll', fresh, true); window.removeEventListener('resize', fresh);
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
    else { const r = root.current.getBoundingClientRect(), k2 = r.width / W; ok = E.bringIn(id, (cx - r.left) / k2, (cy - r.top) / k2, { drag }); }
    if (!ok && props.current.onNote) props.current.onNote(t('Pas de place libre pour {x}.', { x: t(itemOf(id) ? itemOf(id).label : 'Le tapis') }));
    kick();
    return ok;
  };
  // une vignette glissée vers le haut entre dans la pièce sous le doigt
  const fromTray = (id) => (ev) => {
    if (!E) return;
    tell({ type: 'soon', id });
    const touch = ev.touches ? ev.touches[0] : null, cx0 = touch ? touch.clientX : ev.clientX, cy0 = touch ? touch.clientY : ev.clientY;
    let inside = false;
    // (la place de la pièce, lue une fois : seul un défilement la fait relire)
    let box = root.current.getBoundingClientRect();
    const where = () => box || (box = root.current.getBoundingClientRect()), fresh = () => { box = null; };
    const mv = (e2) => {
      const p = e2.touches ? e2.touches[0] : e2, cx = p.clientX, cy = p.clientY;
      const r0 = where();
      if (!inside && cy < r0.bottom - 4 && cy > r0.top && cx > r0.left && cx < r0.right && Math.hypot(cx - cx0, cy - cy0) > 8) inside = bringIn(id, cx, cy, true);
      else if (inside) { const r = where(), k2 = r.width / W; E.move((cx - r.left) / k2, (cy - r.top) / k2); kick(); }
      if (e2.cancelable && inside) e2.preventDefault();
    };
    // Au doigt, tout le geste va à l'élément touché, même quand il quitte la page (sa vignette disparaît dès que
    // l'article entre dans la pièce) : on l'écoute lui, pas la fenêtre, où rien n'arriverait plus.
    const tgt = touch ? ev.nativeEvent ? ev.nativeEvent.target : ev.target : window;
    const up = (e2) => {
      wake();
      if (touch) { tgt.removeEventListener('touchmove', mv); tgt.removeEventListener('touchend', up); tgt.removeEventListener('touchcancel', up); }
      else { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }
      window.removeEventListener('scroll', fresh, true);
      const p = e2.changedTouches ? e2.changedTouches[0] : e2;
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
    const id = E && E.selected();
    wake();
    if (id && E.putAway(id) && props.current.onNote) props.current.onNote(t('{x} est retiré.', { x: t(nameOf(id)) }));
    kick();
  };
  // ce dont la réglette a besoin, toujours à jour sans la redessiner
  fns.current = { kick, bringIn, fromTray, turnSel, removeSel, onTint: (id, k2) => props.current.onTint && props.current.onTint(id, k2) };
  // ce que l'essayage peut faire dans la pièce (les mêmes gestes que la réglette)
  if (api) {
    api.current = {
      flush: () => E && E.flush(),
      layout: () => (E ? E.layout() : L),
      has: (id) => { if (!E) return false; const L2 = E.layout(); return id === 'rug' ? !!L2.at.rug : isPic(id) ? !!L2.wall[id] : !!L2.at[id]; },
      bringIn: (id) => bringIn(id),
      grab: (id) => fromTray(id),
      select: (id) => { if (E) { E.select(id); kick(); } },
      putAway: (id) => { const ok = !!E && E.putAway(id); kick(); return ok; },
    };
  }

  // ---- Ce qui est choisi : ses deux boutons (tourner à gauche, la croix rouge à droite), en haut de lui (web) ----
  // Ils ne couvrent jamais la tête du chat (face : { x, y, r }, en pixels) : le plus petit écart qui la dégage. Tant qu'il
  // marche, ils ne bougent pas.
  function beside(x0, x1, y, face, c, id) {
    const P = place.current, key = id + '|' + [x0, x1, y].map(Math.round).join(), base = [x0, x1, y]; if (!face) return base;
    const R0 = TOOL / 2, r = face.r + 16, gap = TOOL + 6, hits = ([a, b, q], m) => [a, b].some((x) => Math.hypot(x - face.x, q - face.y) < r + m);
    if (P.key === key && ((c && c.moving) || (!hits(P.p, 0) && (!P.moved || hits(base, 8))))) return P.p;
    let best = base, cost = hits(base, 0) ? Infinity : 0; const left = face.x - r - 1, right = face.x + r + 1;
    if (cost) for (const y2 of [y, face.y + r + 1, face.y - r - 1]) for (const b of [x1, left, right]) for (const a of [x0, left, right, b - gap]) {
      if (a < R0 + 2 || b > w - R0 - 2 || b - a < gap || y2 < R0 + 2 || y2 > h - R0 - 2 || hits([a, b, y2], 0)) continue;
      // (rester sur le meuble : vers son milieu ou vers le bas, plutôt que hors de lui)
      const k2 = Math.abs(a - x0) * (a < x0 ? 3 : 1) + Math.abs(b - x1) * (b > x1 ? 3 : 1) + Math.abs(y2 - y) * (y2 > y ? 1.2 : 2); if (k2 < cost) { cost = k2; best = [a, b, y2]; }
    }
    place.current = { key, p: best, moved: best !== base }; return best;
  }
  function drawUi(order, face) {
    if (!E || !web) return;
    const sel = E.selected(), g = E.dragging(), o = nodes.current.get('outline');
    let d = '', pts = [];
    if (sel === 'rug') { const r = E.rug(); if (r) pts = rugPoly(r).map(([x, z]) => pr(x, 0, z)); }
    else if (sel) {
      const q = isPic(sel) && E.wall()[sel];
      pts = q ? picPoly(sel, q) : order.filter((e) => e.id === sel).flatMap((e) => silhouette(e));
      if (o && pts.length) d = 'M' + hullOf(pts).map(([x, y]) => `${f2(x * u)} ${f2(y * u)}`).join('L') + 'Z';
    }
    if (o && o._d !== d) { o.setAttribute('d', d); o._d = d; }
    const tn = nodes.current.get('turn'), rm = nodes.current.get('remove'), on = pts.length > 0 && !g;
    for (const [n, vis] of [[tn, on && !isPic(sel)], [rm, on]]) if (n) { const v = vis ? 'visible' : 'hidden'; if (n.style.visibility !== v) { n.style.visibility = v; n.style.transition = 'none'; n._new = vis; } }
    if (on && tn && rm) {
      const xs = pts.map((p) => p[0] * u), R0 = TOOL / 2, c = E.cat();
      const top = colorsFor(sel) ? 82 : R0 + 2, y = clampTo(Math.min(...pts.map((p) => p[1])) * u, top, h - R0 - 2);
      let x0 = Math.min(...xs), x1 = Math.max(...xs);
      if (c && c.on === sel && !face) { const k2 = (F / (c.z + D)) * u, m = CX * u + c.x * k2; x0 = Math.min(x0, m - 0.9 * k2 - 16); x1 = Math.max(x1, m + 0.9 * k2 + 16); } // jamais sur le visage du chat
      if (x1 - x0 < TOOL + 6) { const m = (x0 + x1) / 2; x0 = m - TOOL / 2 - 3; x1 = m + TOOL / 2 + 3; } // un petit objet : côte à côte
      x0 = clampTo(x0, R0 + 2, w - 1.5 * TOOL - 8); x1 = clampTo(x1, x0 + TOOL + 6, w - R0 - 2);
      const q = isPic(sel) ? [x0, x1, y] : beside(x0, x1, y, face, c, sel);
      // (ils arrivent d'un petit bond ; ensuite, s'ils changent de place, ils glissent)
      const at = (n, x) => {
        const s = `translate(${f2(x - R0)}px,${f2(q[2] - R0)}px)`; if (n._t !== s) { n.style.transform = s; n._t = s; }
        if (n._new) { n._new = false; if (!calm && n.firstChild && n.firstChild.animate) n.firstChild.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)' }], { duration: 210, easing: 'ease-out' }); } else if (n.style.transition === 'none') n.style.transition = 'transform .18s ease-out';
      };
      at(tn, q[0]); at(rm, isPic(sel) ? (x0 + x1) / 2 : q[1]);
    }
    const next = { sel, drag: g ? g.kind : null };
    if (next.sel !== uiRef.current.sel || next.drag !== uiRef.current.drag) { uiRef.current = next; if (trayApi.current.set) trayApi.current.set(next); }
  }
  // Les meubles à l'essai : une petite étiquette à leur prix, au-dessus d'eux ; elle les suit pendant qu'on les déplace.
  // (refaite seulement quand la scène a bougé : la liste order est la même tant que rien ne bouge)
  function drawTags(order) {
    const Q = props.current, X = tagsNow.current;
    if (!Q.trial) return null;
    if (X.order === order && X.u === u) return X.tags;
    const top = new Map();
    for (const e of order) {
      if (e.key === 'cat' || !Q.trial(e.id)) continue;
      const pts = silhouette(e);
      let b = top.get(e.id);
      if (!b) { b = [Infinity, -Infinity, Infinity]; top.set(e.id, b); }
      for (const [x, y] of pts) { if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; }
    }
    // (un cadre à l'essai est au mur)
    for (const [id, q] of Object.entries(E ? E.wall() : {})) if (Q.trial(id)) { const p = picPoly(id, q), xs = p.map((a) => a[0]); top.set(id, [Math.min(...xs), Math.max(...xs), Math.min(...p.map((a) => a[1]))]); }
    const tags = [...top.entries()].map(([id, b]) => {
      const n = Q.trial(id), tw = 26 + 7 * String(n).length;
      return { id, n, x: Math.min(w - tw / 2 - 4, Math.max(tw / 2 + 4, ((b[0] + b[1]) / 2) * u)), y: Math.max(22, b[2] * u - 3) };
    });
    X.order = order; X.u = u; X.tags = tags;
    const box = nodes.current.get('tags');
    if (web && box) {
      const key = tags.map((g) => g.id + ':' + g.n).join();
      if (box._k !== key) { box._k = key; box.innerHTML = tags.map((g) => tagHtml(g.n, t('À l’essai : {n} pièces', { n: g.n }))).join(''); }
      tags.forEach((g, i) => { const el = box.children[i]; if (el) el.style.transform = `translate(${f2(g.x)}px,${f2(g.y)}px) translate(-50%,-100%)`; });
    }
    return tags;
  }

  return { live, E, sim: sim.current, u, h, props, root, tray, nodes, reg, fns, trayApi, uiRef, kickRef, kick, pan, measure, burst, endBurst, Lkey, drawUi, drawTags };
}
