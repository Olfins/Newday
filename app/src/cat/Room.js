// La pièce à l'écran. Chaque chose posée est une image à part (un calque) que le moteur (engine.js) déplace au
// doigt ; l'ordre des calques suit la profondeur (scene.js) et le chat (Life.js) passe entre les meubles.
// Sur le web, les calques sont des éléments du document : on les déplace sans les redessiner (transformations),
// et on ne redessine un meuble que lorsqu'il a assez tourné ou bougé pour que sa perspective change.
// still : sans geste ni vie (boutique, guide). Sinon on y saisit les meubles directement, sans mode à part.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { specialOf, WindowLife } from '../bonsai/Window';
import { painted, viewSvg, VH, VW, VY } from './views';
import { useReduceMotion } from '../motion';
import { t } from '../i18n';
import Life from './Life';
import { ambient, catScale, glassBox, H, itemSvg, overlaySvg, picArt, pieceArt, pr, rugArt, shellSvg, W, windowArt } from './roomArt';
import { colorsOf } from './catalog';
import { FRAMES, workSvg } from './work';
import { createEngine, picPoly, rugPoly } from './engine';
import { createCat, stillPose } from './catSim';
import { depthOrder, entriesOf, silhouette } from './scene';
import { idle, play, wake } from './sound';
import { isPic, serialize } from './free';
import { shapeOf } from './shapes';
import { itemOf, TINTS } from './home';
import { k as kz } from './view';
import { Coin, coinXml } from '../components/Coin';

const web = Platform.OS === 'web';
const BW = 152, BH = 196, FEET = 186, HIGH = { sleep: 62, sit: 146, front: 168, walk: 164 };
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const f2 = (n) => Math.round(n * 100) / 100;
// Un dessin qui remplit son calque.
const fill = (svg) => svg.replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="none" style="display:block;overflow:visible" ');
const full = (inner) => fill(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${inner}</svg>`);
const Drawing = React.memo(SvgXml);

// Un calque fixe, de la taille de la pièce.
const Flat = React.memo(({ xml, w, h, z }) => (web
  ? <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: z, pointerEvents: 'none' }} dangerouslySetInnerHTML={{ __html: xml }} />
  : <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: z }}><Drawing xml={xml} width={w} height={h} /></View>));

// La transformation d'un calque : de la pose où il a été dessiné à la pose du moment, avec l'écrasement
// (autour de son pied) et le balancement (autour du doigt). u : pixels par unité de dessin.
function placeOf(A, v, u) {
  const P = v.pose, a = pr(P.x, P.y || 0, P.z), s = kz(P.z) / A.k0, q = v.squash || 0, th = v.sway || 0;
  const sx = s * (1 + q * 0.5), sy = s * (1 - q), ux = u * a[0], uy = u * a[1];
  const bx = u * (A.box[0] - A.a0[0]) * sx, by = u * (A.box[1] - A.a0[1]) * sy;
  let tx = ux + bx, ty = uy + by;
  if (th) { const G = v.pivot ? [v.pivot[0] * u, v.pivot[1] * u] : [ux, uy], c = Math.cos(th), n = Math.sin(th), rx = tx - G[0], ry = ty - G[1]; tx = G[0] + c * rx - n * ry; ty = G[1] + n * rx + c * ry; }
  return { tx, ty, th, sx, sy };
}
const css = (m) => `translate(${m.tx.toFixed(1)}px,${m.ty.toFixed(1)}px) rotate(${m.th.toFixed(4)}rad) scale(${m.sx.toFixed(4)},${m.sy.toFixed(4)})`;
const rn = (m) => [{ translateX: m.tx }, { translateY: m.ty }, { rotate: m.th + 'rad' }, { scaleX: m.sx }, { scaleY: m.sy }];

// home : homeOf (mur, tapis, linge, couleurs, paysage) ; L : la pièce (free.js layoutOf, ou tryLayout) ;
// cat : { look, state } ou null ; say : sa bulle ; onPet : une caresse ; still : sans geste ni vie ;
// onSave(L) : la pièce a changé (à garder) ; stored : les articles rangés ; onTint(id, k) : une couleur ;
// onNote(texte) : un mot à annoncer ; cheer : un compteur (une habitude cochée : il saute de joie).
// L'essayage de la boutique (TryRoom.js) : paused (la pièce cachée dort, sans rien perdre) ; api (une réf. : la pièce y met
// ses gestes, pour le catalogue) ; trial(id) : le prix d'un meuble à l'essai (0 : il est à toi) ; onChange() : un meuble
// est entré dans la pièce ou en est sorti. bare : pas de réglette (la page du chat) ; un meuble touché montre ses boutons
// en haut de la pièce, et ce qui est rangé se retrouve dans l'inventaire (Shop.js).
export default function Room({ home, L, phase, cat, say, petLabel, onPet, still, onSave, stored = [], owned, onTint, onNote, cheer = 0, style, paused = false, api, trial, onChange, bare = false }) {
  const [w, setW] = useState(0);
  const calm = useReduceMotion(), live = !still;
  const u = w / W, h = H * u;
  const [burst, setBurst] = useState(null);
  const [pets, setPets] = useState(0);
  const [keys, setKeys] = useState([]); // les calques des meubles, dans l'ordre de la scène
  const trayApi = useRef({ set: null }); // la réglette a son propre état (Room la prévient : elle seule se redessine)
  const [act, setAct] = useState(null); // ce que fait le chat (pour Life), changé seulement quand ça change
  const [s0, setS0] = useState(0.8); // l'échelle où Life est dessiné ; le calque du chat s'agrandit autour
  const [, setTick] = useState(0); // natif : on redessine à chaque image
  const [wf, setWf] = useState(0); // l'image du travail à la table
  const props = useRef({}); props.current = { onSave, onPet, onNote, home, phase, onTint, u, trial, onChange };
  const root = useRef(null), tray = useRef(null), burstKey = useRef(0);
  const nodes = useRef(new Map()), arts = useRef(new Map()), extra = useRef({});
  const loop = useRef({ raf: 0, timer: 0, last: 0, on: true });
  // la boucle d'images passe par ce relais : chaque image prend la fonction du dernier rendu (sinon, tant qu'elle
  // tourne, elle garderait les valeurs du rendu qui l'a lancée : l'échelle du chat, la taille de la pièce…)
  const tick = useRef(null);
  if (!tick.current) tick.current = (now) => tick.frame && tick.frame(now);
  const saved = useRef(null), keysRef = useRef([]), uiRef = useRef({ sel: null, drag: null, over: false });
  const frameRef = useRef({ list: [] }); // natif : ce qu'on dessine

  // ---- Le moteur (pièce vivante) ----
  const eng = useRef(null), sim = useRef(null), regs = useRef(new Map()), fns = useRef({});
  if (live && !eng.current) {
    const start = stillPose(L, phase, hourNow());
    sim.current = createCat({ x: start.x, z: start.z, y: start.y, on: start.on, pose: start.pose });
    saved.current = JSON.stringify(serialize(L));
    eng.current = createEngine(L, {
      cat: sim.current,
      onSave: (L2) => { saved.current = JSON.stringify(serialize(L2)); if (props.current.onSave) props.current.onSave(L2); },
      onEvent: (e) => {
        const m = e.id && shapeOf(e.id) ? shapeOf(e.id).mass : 3, mute = eng.current && eng.current.muted();
        if (e.type === 'grab') play('grab', 1, m, mute);
        else if (e.type === 'land') play('land', e.v, m, mute);
        else if (e.type === 'hit') play('hit', e.v, m, mute);
        else if (e.type === 'store') play('store', 1, m, mute);
        else if (e.type === 'bring') play('bring', 1, m, mute);
        else if (e.type === 'drop' && sim.current && shapeOf(e.id) && !shapeOf(e.id).carry) sim.current.visit(e.id);
        if ((e.type === 'bring' || e.type === 'store') && props.current.onChange) props.current.onChange(e);
      },
    });
  }
  const E = eng.current;
  // en développement, sur le web : la pièce se laisse piloter par les essais automatiques (window.__room)
  if (E && !paused && web && typeof __DEV__ !== 'undefined' && __DEV__ && typeof window !== 'undefined') window.__room = { E, sim: sim.current };
  // La pièce figée : les poses de L, le chat à sa place du moment.
  const Ljson = JSON.stringify(L);
  const still0 = useMemo(() => {
    if (live) return null;
    const c = cat ? stillPose(L, phase) : null, at = { ...L.at };
    delete at.rug;
    const order = depthOrder(entriesOf(at, c));
    return { order, cat: c, view: (id) => (L.at[id] ? { pose: L.at[id], sway: 0, squash: 0 } : null) };
  }, [live, Ljson, phase, !!cat]);
  const src = live ? { order: () => E.order(), view: (id) => E.viewOf(id), rug: () => E.rug(), wall: () => E.wall(), win: () => E.win(), cat: () => E.cat() }
    : { order: () => still0.order, view: still0.view, rug: () => L.at.rug || null, wall: () => L.wall, win: () => L.win, cat: () => still0.cat };

  // La pièce a changé ailleurs (un achat, une autre fenêtre) : le moteur la reprend.
  const Lkey = JSON.stringify(serialize(L));
  useEffect(() => { if (live && E && Lkey !== saved.current) { saved.current = Lkey; E.sync(L); kick(); } }, [Lkey]);

  // ---- Les dessins fixes ----
  const tints = JSON.stringify(home.tint || {});
  const shell = useMemo(() => full(shellSvg(home.wall, phase)), [home.wall, phase]);
  // tout ce qui change le dessin d'un meuble : on oublie les dessins faits
  useEffect(() => { arts.current.clear(); extra.current = {}; for (const n of nodes.current.values()) { n._svg = null; n._tr = null; n._z = null; n._u = null; } kick(); }, [phase, tints, home.duvet, home.rug, w, Ljson && still ? Ljson : 0]);

  // ---- Une image : le moteur avance, les calques suivent ----
  function kick() {
    const lp = loop.current;
    if (!lp.on || lp.raf) return;
    if (lp.timer) { clearTimeout(lp.timer); lp.timer = 0; }
    lp.last = 0;
    lp.raf = requestAnimationFrame(tick.current);
  }
  tick.frame = frame;
  function frame(now) {
    const lp = loop.current;
    lp.raf = 0;
    if (!lp.on) return;
    const dt = lp.last ? Math.min(0.5, (now - lp.last) / 1000) : 1 / 60;
    lp.last = now;
    if (E) E.step(dt);
    const busy = draw();
    const moving = E && (E.awake() || (sim.current && sim.current.busy()));
    if (moving || busy) lp.raf = requestAnimationFrame(tick.current);
    else if (live && E && !E.dragging()) idle(E.muted(), () => !E.dragging() && !E.awake());
    if (!(moving || busy) && live) lp.timer = setTimeout(() => { lp.timer = 0; lp.last = performance.now() - 250; lp.raf = requestAnimationFrame(tick.current); }, 250); // au repos : il réfléchit, quatre fois par seconde
  }

  // Redessine un meuble à sa pose du moment (sans son ombre s'il est soulevé : son ombre est à part).
  function artOf(key, pose, lifted) {
    const [id, part] = key.split('#'), P = props.current;
    const a = pieceArt(id, pose, { phase: P.phase, part: part || 'main', tint: (P.home.tint || {})[id], duvet: P.home.duvet, shadow: !lifted });
    if (!a) return null;
    return { p: { ...pose }, a0: a.anchor, k0: a.k, box: a.box, svg: fill(a.svg), lifted };
  }
  // Tous les calques à leur place ; renvoie vrai s'il reste des dessins à refaire.
  function draw() {
    if (!w) return false;
    const order = src.order(), list = [], seen = new Set();
    let redraws = 0, pending = false;
    const g = E ? E.dragging() : null, heldId = g ? g.id : null;
    order.forEach((e, i) => {
      if (e.key === 'cat') return;
      seen.add(e.key);
      const v = src.view(e.id);
      if (!v) return;
      const lifted = !!v.held || (v.pose.y > 0.001 && !!v.squash && shapeOf(e.id).carry);
      let A = arts.current.get(e.key);
      const P = v.pose, d = A ? Math.abs(P.x - A.p.x) + Math.abs(P.z - A.p.z) : 9, da = A ? Math.abs(wrapA(P.a - A.p.a)) : 9, rest = !v.held && !v.squash && !v.sway;
      const want = !A || A.lifted !== lifted || da > 0.03 || d > 0.45 || (rest && (d > 0.002 || da > 0.002 || Math.abs((P.y || 0) - (A.p.y || 0)) > 0.01));
      if (want) {
        if (!A || redraws < (e.id === heldId ? 3 : 2)) { const B = artOf(e.key, P, lifted); if (B) { A = B; arts.current.set(e.key, A); redraws++; } }
        else pending = true;
      }
      if (!A) return;
      const m = placeOf(A, v, u), z = 20 + 2 * i;
      list.push({ key: e.key, A, m, z });
      if (web) {
        const n = nodes.current.get(e.key);
        if (!n) { pending = true; return; }
        if (n._svg !== A.svg) { n.innerHTML = A.svg; n._svg = A.svg; }
        if (n._u !== u || n._box !== A.box) { n.style.width = (A.box[2] - A.box[0]) * u + 'px'; n.style.height = (A.box[3] - A.box[1]) * u + 'px'; n._u = u; n._box = A.box; }
        const tr = css(m);
        if (n._tr !== tr) { n.style.transform = tr; n._tr = tr; }
        if (n._z !== z) { n.style.zIndex = z; n._z = z; }
      }
    });
    // les calques suivent la liste des meubles
    const ks = order.filter((e) => e.key !== 'cat').map((e) => e.key);
    if (ks.length !== keysRef.current.length || ks.some((k2) => !keysRef.current.includes(k2))) { keysRef.current = ks; setKeys(ks); pending = true; }
    for (const k2 of [...arts.current.keys()]) if (!seen.has(k2)) arts.current.delete(k2);
    drawWall(); drawCat(order); drawUi(order);
    const tags = drawTags(order);
    if (!web) { frameRef.current = { list, tags }; setTick((n) => (n + 1) % 1e6); }
    return pending;
  }

  // Le tapis, les cadres, la fenêtre (et le paysage derrière), redessinés quand ils bougent.
  function drawWall() {
    const X = extra.current, P = props.current, rug = src.rug(), wall = src.wall(), win = src.win();
    const rk = rug ? JSON.stringify([rug.x, rug.z, rug.a]) + P.home.rug : '';
    if (X.rug !== rk) { X.rug = rk; X.rugSvg = rug ? full(rugArt(P.home.rug, rug, P.phase).inner) : ''; }
    setNode('rug', X.rugSvg);
    const wk = JSON.stringify(wall);
    if (X.wall !== wk) { X.wall = wk; X.wallSvg = full(Object.entries(wall).map(([id, at]) => picArt(id, at, P.phase).inner).join('')); }
    setNode('pics', X.wallSvg);
    const nk = JSON.stringify(win);
    if (X.win !== nk) { X.win = nk; X.winSvg = full(windowArt(win, P.phase).inner); X.overSvg = full(overlaySvg(win, P.phase)); X.glass = glassBox(win); }
    setNode('win', X.winSvg); setNode('over', X.overSvg);
    const n = nodes.current.get('glass'), gb = X.glass;
    if (n && web && gb && n._gb !== nk + u) { n._gb = nk + u; n.style.left = gb.x * u + 'px'; n.style.top = gb.y * u + 'px'; }
  }
  function setNode(k2, svg) { const n = nodes.current.get(k2); if (n && web && n._svg !== svg) { n.innerHTML = svg || ''; n._svg = svg; } }

  // Le chat : son calque à sa place, à sa profondeur ; Life ne change que si sa pose change.
  function drawCat(order) {
    const c = src.cat();
    if (!c || !cat) return;
    const i = order.findIndex((e) => e.key === 'cat'), z = 20 + 2 * Math.max(0, i), cz = i >= 0 ? order[i].pose.z : c.z, s = catScale(cz), [cx, cy] = pr(c.x, c.y, cz);
    const f = s / s0, tx = (cx - 76 * s) * u, ty = (cy - 186 * s) * u;
    const X = extra.current;
    X.cat = { tx, ty, f, z, s, c };
    if (web) {
      const n = nodes.current.get('cat');
      if (n) { const tr = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${f.toFixed(4)})`; if (n._tr !== tr) { n.style.transform = tr; n._tr = tr; } if (n._z !== z) { n.style.zIndex = z; n._z = z; } }
      const b = nodes.current.get('bubble');
      if (b) { const hy = ty + (FEET - (HIGH[c.pose] || 160)) * s * u; b.style.transform = `translate(${f2(cx * u)}px,${f2(hy - 9)}px)`; }
      const wk = nodes.current.get('work');
      if (wk) { wk.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${f.toFixed(4)})`; const ti = order.findIndex((e) => e.key === (c.behind || '') + '#main' || e.key === c.behind); wk.style.zIndex = ti >= 0 ? 21 + 2 * ti : z + 1; }
    }
    if (f < 0.86 || f > 1.16) setS0(s);
    const key = [c.pose, c.moving, c.left, c.do, !!c.cup, !!c.wave, c.work || '', c.behind || ''].join();
    if (!X.act || X.actKey !== key) { X.actKey = key; X.act = { do: c.do, pose: c.pose, cup: !!c.cup, wave: !!c.wave, work: c.work, behind: c.behind, desk: c.desk, moving: !!c.moving, left: !!c.left }; setAct(X.act); }
  }
  // Ce qui est choisi : son contour, et ses deux boutons (tourner à gauche, la croix rouge à droite), en haut de lui.
  function drawUi(order) {
    if (!E || !web) return;
    const sel = E.selected(), g = E.dragging(), o = nodes.current.get('outline');
    let d = '', pts = [];
    if (sel === 'rug') { const r = E.rug(); if (r) pts = rugPoly(r).map(([x, z]) => pr(x, 0, z)); }
    else if (sel) {
      const q = isPic(sel) && E.wall()[sel];
      pts = q ? picPoly(sel, q) : order.filter((e) => e.id === sel).flatMap((e) => silhouette(e));
      if (pts.length) d = 'M' + hullOf(pts).map(([x, y]) => `${f2(x * u)} ${f2(y * u)}`).join('L') + 'Z';
    }
    if (o && o._d !== d) { o.setAttribute('d', d); o._d = d; }
    const tn = nodes.current.get('turn'), rm = nodes.current.get('remove'), on = pts.length > 0 && !g;
    for (const [n, vis] of [[tn, on && !isPic(sel)], [rm, on]]) if (n) { const v = vis ? 'visible' : 'hidden'; if (n.style.visibility !== v) n.style.visibility = v; }
    if (on && tn && rm) {
      const xs = pts.map((p) => p[0] * u), R0 = TOOL / 2, clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
      const top = colorsFor(sel) ? 82 : R0 + 2, y = clampTo(Math.min(...pts.map((p) => p[1])) * u, top, h - R0 - 2);
      let x0 = Math.min(...xs), x1 = Math.max(...xs);
      if (x1 - x0 < TOOL + 6) { const m = (x0 + x1) / 2; x0 = m - TOOL / 2 - 3; x1 = m + TOOL / 2 + 3; } // un petit objet : côte à côte
      x0 = clampTo(x0, R0 + 2, w - 1.5 * TOOL - 8); x1 = clampTo(x1, x0 + TOOL + 6, w - R0 - 2);
      const at = (n, x) => { const s = `translate(${f2(x - R0)}px,${f2(y - R0)}px)`; if (n._t !== s) { n.style.transform = s; n._t = s; } };
      at(tn, x0); at(rm, isPic(sel) ? (x0 + x1) / 2 : x1);
    }
    const next = { sel, drag: g ? g.kind : null };
    if (next.sel !== uiRef.current.sel || next.drag !== uiRef.current.drag) { uiRef.current = { ...uiRef.current, ...next }; if (trayApi.current.set) trayApi.current.set(uiRef.current); }
  }

  // Les meubles à l'essai : une petite étiquette à leur prix, au-dessus d'eux ; elle les suit pendant qu'on les déplace.
  // (refaite seulement quand la scène a bougé : la liste order est la même tant que rien ne bouge)
  function drawTags(order) {
    const P = props.current, X = extra.current;
    if (!P.trial) return null;
    if (X.tagOrder === order && X.tagU === u) return X.tags;
    const top = new Map();
    for (const e of order) {
      if (e.key === 'cat' || !P.trial(e.id)) continue;
      const pts = silhouette(e);
      let b = top.get(e.id);
      if (!b) { b = [Infinity, -Infinity, Infinity]; top.set(e.id, b); }
      for (const [x, y] of pts) { if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; }
    }
    const tags = [...top.entries()].map(([id, b]) => {
      const n = P.trial(id), tw = 26 + 7 * String(n).length;
      return { id, n, x: Math.min(w - tw / 2 - 4, Math.max(tw / 2 + 4, ((b[0] + b[1]) / 2) * u)), y: Math.max(22, b[2] * u - 3) };
    });
    X.tagOrder = order; X.tagU = u; X.tags = tags;
    const box = nodes.current.get('tags');
    if (web && box) {
      const key = tags.map((g) => g.id + ':' + g.n).join();
      if (box._k !== key) { box._k = key; box.innerHTML = tags.map((g) => tagHtml(g.n, t('À l’essai : {n} pièces', { n: g.n }))).join(''); }
      tags.forEach((g, i) => { const el = box.children[i]; if (el) el.style.transform = `translate(${f2(g.x)}px,${f2(g.y)}px) translate(-50%,-100%)`; });
    }
    return tags;
  }

  // La boucle : elle tourne tant que quelque chose bouge, puis s'endort (quatre coups par seconde pour le chat).
  // (en pause, cachée sous l'essayage : elle enregistre ce qui ne l'est pas encore, puis ne dessine plus rien)
  useEffect(() => {
    const lp = loop.current;
    if (paused) { if (E) E.flush(); return undefined; }
    lp.on = true;
    kick();
    return () => { lp.on = false; if (lp.raf) cancelAnimationFrame(lp.raf); if (lp.timer) clearTimeout(lp.timer); lp.raf = 0; lp.timer = 0; };
  }, [w, still, paused]);
  useEffect(() => { kick(); }, [keys, act, s0, Lkey, say]);
  // ce qui n'est pas encore enregistré l'est en quittant : l'onglet, la page, ou l'app qui passe en arrière-plan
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
  useEffect(() => { if (cheer > 0) setPets((n) => n + 1); }, [cheer]);
  // à sa table, il écrit : la feuille, ses pattes, son stylo
  const working = !!(act && act.work && act.desk && cat);
  useEffect(() => { if (!working || still || calm) return undefined; const id = setInterval(() => setWf((x) => (x + 1) % FRAMES), 450); return () => clearInterval(id); }, [working, still, calm]);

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
      const [sx, sy] = local(cx, cy);
      cur = null;
      const r = E.up(sx, sy);
      if (r.tap && r.tap.kind === 'cat' && props.current.onPet) { setPets((n) => n + 1); props.current.onPet(); }
      if (r.tap && r.tap.kind === 'win' && !calm) setBurst((b) => b || { key: ++burstKey.current, type: specialOf(props.current.home.land, props.current.phase) });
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
      onPanResponderRelease: (e) => {
        const [sx, sy] = local(e), r = E.up(sx, sy);
        if (r.tap && r.tap.kind === 'cat' && props.current.onPet) { setPets((n) => n + 1); props.current.onPet(); }
        if (r.tap && r.tap.kind === 'win') setBurst((b) => b || { key: ++burstKey.current, type: specialOf(props.current.home.land, props.current.phase) });
        kick();
      },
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

  // ---- Le dessin ----
  const view = useMemo(() => (home.land ? viewSvg(home.land, phase) : null), [home.land, phase]);
  const X = extra.current;
  if (w && !X.win) drawWall(); // le premier dessin, avant la boucle
  const gb = X.glass || glassBox(src.win()), g = Math.max(gb.h / VH, gb.w / VW) * u;
  const reg = (k2) => { let f = regs.current.get(k2); if (!f) { f = (n) => { if (n) nodes.current.set(k2, n); else nodes.current.delete(k2); }; regs.current.set(k2, f); } return f; };
  const c = X.cat, a = act;
  const endBurst = useCallback(() => setBurst(null), []);
  const winLife = useMemo(() => (still || calm || !home.land ? null : <WindowLife id={home.land} painted={painted(home.land)} phase={phase} s={g} burst={burst} onBurstEnd={endBurst} />), [still, calm, home.land, phase, g, burst, endBurst]);
  const walkOn = !!(a && a.moving) && !calm, walkLeft = !!(a && a.left), petFn = !web && onPet ? onPet : null;
  const lifeEl = useMemo(() => {
    if (!cat || !a) return null;
    const lifeAct = { do: a.do === 'walk' ? 'day' : a.do, pose: a.pose === 'walk' ? (a.moving ? 'walk' : 'front') : a.pose, cup: a.cup, wave: a.wave };
    return <Life look={cat.look} state={{ ...cat.state, amb: ambient(phase) }} act={lifeAct} s={s0 * u} still={still} room={w} at={ORIGIN} px={same}
      walk={{ moving: walkOn, left: walkLeft }} noBubble pets={pets} petLabel={petLabel} onPet={petFn ? () => { setPets((n) => n + 1); petFn(); } : null} />;
  }, [cat && cat.look, cat && cat.state, phase, a, s0, u, still, w, walkOn, walkLeft, pets, petLabel, petFn]);
  const nat = frameRef.current;
  const turnSel = () => { wake(); if (E && !E.turn()) props.current.onNote && props.current.onNote(t('Pas la place de tourner ici.')); kick(); };
  const removeSel = () => {
    const id = E && E.selected();
    wake();
    if (id && E.putAway(id) && props.current.onNote) props.current.onNote(t('{x} est retiré.', { x: t(nameOf(id)) }));
    kick();
  };
  // ce dont la réglette a besoin, toujours à jour sans la redessiner
  fns.current = { kick, bringIn, fromTray, turnSel, removeSel, onTint: (id, k2) => props.current.onTint && props.current.onTint(id, k2), onNote: (m) => props.current.onNote && props.current.onNote(m) };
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
  const deskY = working && c ? (pr(c.c.x, act.desk[1], act.desk[2])[1] - pr(c.c.x, c.c.y, c.c.z)[1]) / c.s + 36 : 0;
  const workXml = useMemo(() => (working && cat ? fill(workSvg(act.work, still || calm ? 1 : wf, colorsOf(cat.look).base, { desk: false, dy: deskY })) : null), [working, act && act.work, wf, Math.round(deskY), cat && JSON.stringify(cat.look)]);

  return (
    <View style={[{ width: '100%' }, style]}>
      <View ref={root} onLayout={(e) => { setW(e.nativeEvent.layout.width); measure(); }} {...(pan ? pan.panHandlers : null)} accessibilityLabel={live ? t('La pièce : fais glisser un meuble du doigt pour le déplacer.') : undefined}
        style={{ width: '100%', aspectRatio: W / H, borderRadius: 16, overflow: 'hidden', backgroundColor: '#2B4438' }}>
        {w ? <>
          <Flat xml={shell} w={w} h={h} z={0} />
          <View ref={reg('glass')} pointerEvents="none" style={{ position: 'absolute', left: gb.x * u, top: gb.y * u, width: gb.w * u, height: gb.h * u, overflow: 'hidden', zIndex: 1 }}>
            <View style={{ position: 'absolute', left: (gb.w * u - 86 * g) / 2, top: (gb.h * u - VH * g) / 2 - VY * g, width: VW * g, height: 165 * g }}>
              {view ? <View style={{ position: 'absolute', left: 0, top: VY * g }}><Drawing xml={view} width={VW * g} height={VH * g} /></View> : null}
              {winLife}
            </View>
          </View>
          {web ? <>
            <div ref={reg('win')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 2, pointerEvents: 'none' }} />
            <div ref={reg('pics')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 3, pointerEvents: 'none' }} />
            <div ref={reg('rug')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 4, pointerEvents: 'none' }} />
            {keys.map((k2) => <div key={k2} ref={reg(k2)} style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', pointerEvents: 'none', willChange: 'transform' }} />)}
          </> : <>
            {X.winSvg ? <Flat xml={X.winSvg} w={w} h={h} z={2} /> : null}
            {X.wallSvg ? <Flat xml={X.wallSvg} w={w} h={h} z={3} /> : null}
            {X.rugSvg ? <Flat xml={X.rugSvg} w={w} h={h} z={4} /> : null}
            {(nat.list || []).map((p) => (
              <View key={p.key} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: p.z, transformOrigin: 'left top', transform: rn(p.m) }}>
                <Drawing xml={p.A.svg} width={(p.A.box[2] - p.A.box[0]) * u} height={(p.A.box[3] - p.A.box[1]) * u} />
              </View>
            ))}
          </>}
          {cat && a && c ? (
            <View ref={reg('cat')} pointerEvents={web ? 'none' : 'box-none'}
              style={{ position: 'absolute', left: 0, top: 0, width: BW * s0 * u, height: BH * s0 * u, zIndex: c.z, transformOrigin: 'left top', ...(web ? {} : { transform: [{ translateX: c.tx }, { translateY: c.ty }, { scale: c.f }] }) }}>
              {lifeEl}
            </View>
          ) : null}
          {workXml && c ? (web
            ? <div ref={reg('work')} style={{ position: 'absolute', left: 0, top: 0, width: BW * s0 * u, height: BH * s0 * u, transformOrigin: '0 0', pointerEvents: 'none', zIndex: c.z + 1 }} dangerouslySetInnerHTML={{ __html: workXml }} />
            : <View pointerEvents="none" style={{ position: 'absolute', left: c.tx, top: c.ty, zIndex: c.z + 1 }}><Drawing xml={workXml} width={BW * c.s * u} height={BH * c.s * u} /></View>) : null}
          {web ? <div ref={reg('over')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 900, pointerEvents: 'none' }} /> : X.overSvg ? <Flat xml={X.overSvg} w={w} h={h} z={900} /> : null}
          {web && live ? <>
            <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, zIndex: 950, pointerEvents: 'none', overflow: 'visible' }}>
              <path ref={reg('outline')} d="" fill="none" stroke="#F6EEDC" strokeOpacity="0.85" strokeWidth="2" strokeDasharray="6 5" strokeLinejoin="round" />
            </svg>
            <div ref={reg('tags')} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 940, pointerEvents: 'none' }} />
            {[['turn', 'Tourner', TURN, turnSel], ['remove', 'Retirer', CROSS, removeSel]].map(([k2, label, svg, act2]) => (
              <button key={k2} ref={reg(k2)} type="button" data-tool={k2} aria-label={t(label)} onClick={act2}
                style={{ position: 'absolute', left: 0, top: 0, width: TOOL, height: TOOL, zIndex: 985, visibility: 'hidden', padding: 0, border: 0, background: 'none', cursor: 'pointer', touchAction: 'manipulation' }}
                dangerouslySetInnerHTML={{ __html: svg }} />
            ))}
          </> : null}
          {!web && live && nat.tags ? nat.tags.map((g) => (
            <View key={'tag' + g.id} pointerEvents="none" style={{ position: 'absolute', left: g.x - (13 + 3.5 * String(g.n).length), top: g.y - 18, zIndex: 940, height: 18, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, borderRadius: 9, backgroundColor: 'rgba(246,238,220,0.92)' }}>
              <Coin size={12} />
              <Text style={{ color: '#2A2320', fontSize: 11, fontWeight: '700' }}>{g.n}</Text>
            </View>
          )) : null}
          {say && c && a && !a.moving ? (
            <View ref={reg('bubble')} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: 980, ...(web ? {} : { transform: [{ translateX: c.tx + 76 * c.s * u }, { translateY: c.ty + (FEET - (HIGH[a.pose] || 160)) * c.s * u - 9 }] }) }}>
              <Bubble text={say} w={w} x={c.tx + 76 * c.s * u} />
            </View>
          ) : null}
        </> : null}
        {live && w ? <Tools api={trayApi} uiRef={uiRef} fns={fns} tints={home.tint} /> : null}
        {live && w && bare ? <Sound E={E} fns={fns} corner /> : null}
      </View>
      {live && w && !bare ? <Tray trayRef={tray} fns={fns} E={E} tints={home.tint} duvet={home.duvet} stored={stored} owned={owned} /> : null}
    </View>
  );
}

// Le bouton du son : dans le coin de la pièce (corner), ou au bout de la réglette.
function Sound({ E, fns, corner }) {
  const [, setTick] = useState(0), muted = E.muted();
  return (
    <View {...(web ? { dataSet: { tool: 'sound' } } : {})} style={corner ? { position: 'absolute', right: 6, bottom: 6, zIndex: 930 } : null}>
      <Pressable onPress={() => { E.setMute(!muted); fns.current.kick(); setTick((n) => n + 1); }} accessibilityRole="button" accessibilityLabel={muted ? t('Remettre le son') : t('Couper le son')} hitSlop={6}
        style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1, backgroundColor: corner ? 'rgba(20,32,26,0.45)' : 'transparent' })}>
        <SoundIcon muted={muted} />
      </Pressable>
    </View>
  );
}
// Les couleurs de ce qui est choisi, en haut de la pièce. Elles ont leur propre état, que Room leur donne par
// api.current.set : choisir un meuble ne redessine qu'elles (pas la pièce, ni le chat). Hors du web, tourner et retirer
// sont ici aussi.
const Tools = React.memo(function Tools({ api, uiRef, fns, tints }) {
  const [ui, setUi] = useState(uiRef.current);
  useEffect(() => { api.current.set = setUi; setUi(uiRef.current); return () => { api.current.set = null; }; }, []);
  const set = colorsFor(ui.sel);
  if (!ui.sel || ui.drag || (web && !set)) return null;
  const now = set ? ((tints || {})[ui.sel] && set[tints[ui.sel]] ? tints[ui.sel] : Object.keys(set)[0]) : null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 8, zIndex: 970, alignItems: 'center' }}>
      <View {...(web ? { dataSet: { tool: 'colors' } } : {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 21, backgroundColor: 'rgba(34,57,47,0.92)' }}>
        {set ? Object.entries(set).map(([k2, x]) => (
          <Pressable key={k2} onPress={() => fns.current.onTint(ui.sel, k2)} accessibilityRole="button" accessibilityState={{ selected: k2 === now }} accessibilityLabel={t(x.label)} hitSlop={5}
            style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: x.c, borderWidth: k2 === now ? 3 : 1, borderColor: k2 === now ? '#F6EEDC' : 'rgba(246,238,220,0.35)' }} />
        )) : null}
        {web ? null : [['Tourner', TURN, 'turnSel'], ['Retirer', CROSS, 'removeSel']].filter(([, , f]) => f !== 'turnSel' || !isPic(ui.sel)).map(([label, svg, f]) => (
          <Pressable key={f} onPress={() => fns.current[f]()} accessibilityRole="button" accessibilityLabel={t(label)}><SvgXml xml={svg} width={TOOL} height={TOOL} /></Pressable>
        ))}
      </View>
    </View>
  );
});
// La réglette de l'essayage, sous la pièce : ce qui est rangé.
function Tray({ trayRef, fns, E, tints, duvet, stored: saved, owned }) {
  // ce qui est rangé : ce qu'on a et qui n'est pas dans la pièce vivante (sans attendre qu'elle soit enregistrée)
  const now = owned ? E.layout() : null, stored = now ? owned.filter((id) => !(isPic(id) ? now.wall[id] : now.at[id])) : saved;
  return (
    <View ref={trayRef} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, marginTop: 8, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, gap: 8, backgroundColor: '#22392F' }}>
      {stored.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
          {stored.map((id) => <Thumb key={id} id={id} tint={(tints || {})[id]} duvet={duvet} fns={fns} />)}
        </ScrollView>
      ) : (
        <Text style={{ flex: 1, color: 'rgba(246,238,220,0.75)', fontSize: 13 }}>{t('Fais glisser un meuble du doigt pour le déplacer ; touche-le pour le tourner ou le retirer.')}</Text>
      )}
      <Sound E={E} fns={fns} />
    </View>
  );
}

const SoundIcon = React.memo(function SoundIcon({ muted }) { return <SvgXml xml={muted ? MUTED : SOUND} width={22} height={22} />; });
// Une vignette des affaires : touche pour la sortir ; sur le web, glisse-la vers la pièce.
const Thumb = React.memo(function Thumb({ id, tint, duvet, fns }) {
  const xml = thumbXml(id, tint, duvet);
  const label = t(nameOf(id));
  const onTap = () => fns.current.bringIn(id), onGrab = (ev) => fns.current.fromTray(id)(ev);
  if (web) {
    return (
      <div role="button" aria-label={t('Placer {x}', { x: label })} onTouchStart={onGrab} onMouseDown={onGrab}
        style={{ width: 52, height: 46, borderRadius: 10, background: 'rgba(246,238,220,0.08)', cursor: 'grab', flexShrink: 0 }} dangerouslySetInnerHTML={{ __html: xml }} />
    );
  }
  return (
    <Pressable onPress={onTap} accessibilityRole="button" accessibilityLabel={t('Placer {x}', { x: label })} style={{ width: 52, height: 46, borderRadius: 10, backgroundColor: 'rgba(246,238,220,0.08)' }}>
      <SvgXml xml={xml} width={52} height={46} />
    </Pressable>
  );
});
const thumbs = new Map();
function thumbXml(id, tint, duvet) {
  const k = id + '|' + (tint || '') + '|' + (duvet || '');
  if (!thumbs.has(k)) thumbs.set(k, thumbOf(id, tint, duvet));
  return thumbs.get(k);
}
function thumbOf(id, tint, duvet) {
  if (itemOf(id)) return fill(itemSvg(id, tint, duvet)).replace('preserveAspectRatio="none"', 'preserveAspectRatio="xMidYMid meet"');
  if (id === 'rug') return fill('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 46"><path d="M8 30 L44 30 L40 18 L12 18 Z" fill="#EADFC4" stroke="#2A1F1A" stroke-width="1.4"/><path d="M14 26 h24 M16 22 h20" stroke="#BF9558" stroke-width="2"/></svg>');
  return fill('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 46"><rect x="16" y="8" width="20" height="30" fill="#F3E3D3" stroke="#2A1F1A" stroke-width="1.4"/><rect x="18.5" y="10.5" width="15" height="25" fill="#8FB4C4"/><path d="M18.5 30 l5-7 4 4 6-8 v16 h-15Z" fill="#5C7F6C"/></svg>');
}

// La bulle du chat, au-dessus de sa tête (x : le milieu du chat, en pixels ; son calque est posé là).
function Bubble({ text, w, x }) {
  const bw = Math.min(w * 0.62, 260), left = Math.max(8 - x, Math.min(w - 8 - x - bw, -bw / 2)), tail = Math.max(10, Math.min(bw - 20, -left - 5.5));
  return (
    <View style={{ position: 'absolute', left, bottom: 0, width: bw, alignItems: 'flex-start' }}>
      <View style={{ maxWidth: bw }}>
        <View style={{ position: 'absolute', bottom: -4, left: tail, width: 11, height: 11, backgroundColor: '#F6EEDC', transform: [{ rotate: '45deg' }] }} />
        <View style={{ backgroundColor: '#F6EEDC', borderRadius: 14, paddingVertical: 7, paddingHorizontal: 11 }}>
          <Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{text}</Text>
        </View>
      </View>
    </View>
  );
}

const ORIGIN = [0, 0], same = (x) => x;

// L'étiquette d'un meuble à l'essai : une pièce et son prix, sur un petit fond crème (discrète, mais lisible sur tout).
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const tagHtml = (n, label) => `<div role="note" aria-label="${esc(label)}" style="position:absolute;left:0;top:0;display:flex;align-items:center;gap:3px;height:18px;padding:0 6px 0 3px;`
  + `border-radius:9px;background:rgba(246,238,220,.93);box-shadow:0 1px 3px rgba(0,0,0,.3);font:700 11px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2A2320;`
  + `white-space:nowrap;font-variant-numeric:tabular-nums;will-change:transform">${coinXml(13)}${n}</div>`;

function hullOf(pts) {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

const TOOL = 44; // la taille au doigt ; le rond dessiné est plus petit
const TURN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" width="44" height="44" style="display:block"><circle cx="22" cy="22" r="15" fill="#22392F" stroke="#F6EEDC" stroke-width="2"/><path d="M28.6 19.2a7.4 7.4 0 1 0 .6 5" fill="none" stroke="#F6EEDC" stroke-width="2.3" stroke-linecap="round"/><path d="M29.4 14.4v5.4h-5.4" fill="none" stroke="#F6EEDC" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" width="44" height="44" style="display:block"><circle cx="22" cy="22" r="15" fill="#C8382E" stroke="#F6EEDC" stroke-width="2"/><path d="M17 17l10 10M27 17l-10 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const nameOf = (id) => (itemOf(id) ? itemOf(id).label : id === 'rug' ? 'Le tapis' : 'Un cadre');
const colorsFor = (id) => { const it = id && itemOf(id); return (it && it.tints && TINTS[it.tints]) || null; };
const SOUND = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#F6EEDC"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="#F6EEDC" stroke-width="1.8" stroke-linecap="round"/></svg>';
const MUTED = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#F6EEDC" fill-opacity=".6"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="#F6EEDC" stroke-width="1.8" stroke-linecap="round"/></svg>';
