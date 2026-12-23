// La pièce à l'écran, en volume : le chat, les meubles et la lumière dans le même espace (r3d/). Le moteur (engine.js)
// place les choses, le chat vit sa journée (catSim.js), la toile dessine le tout ; derrière la vitre, le paysage et ce
// qui y vit sont des éléments de la page (la fenêtre est un vrai trou dans l'image).
// La 3D (three.js et r3d/) est dans un morceau à part, chargé quand une pièce s'affiche ; en attendant, on montre la
// dernière image de la pièce. Sans carte graphique, la pièce en images (RoomFlat.js) prend le relais.
//
// home : homeOf (mur, tapis, linge, couleurs, paysage) ; L : la pièce (free.js layoutOf, ou tryLayout) ;
// cat : { look, state } ou null ; say : sa bulle ; onPet : une caresse ; still : sans geste ni vie ;
// onSave(L) : la pièce a changé (à garder) ; stored : les articles rangés ; onTint(id, k) : une couleur ;
// onNote(texte) : un mot à annoncer ; cheer : un compteur (une habitude cochée : il saute de joie).
// L'essayage de la boutique (TryRoom.js) : paused (la pièce cachée dort, sans rien perdre) ; api (une réf. : la pièce y met
// ses gestes, pour le catalogue) ; trial(id) : le prix d'un meuble à l'essai (0 : il est à toi) ; onChange() : un meuble
// est entré dans la pièce ou en est sorti. bare : pas de réglette (la page du chat) ; un meuble touché montre ses boutons
// en haut de la pièce, et ce qui est rangé se retrouve dans l'inventaire (Shop.js).
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { WindowLife } from '../bonsai/Window';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { stillPose } from './catSim';
import { createEngine } from './engine';
import { WIN } from './free';
import { WALLS } from './home';
import { EdgeTools, Sound, Tools, Tray } from './RoomUi';
import { shapeOf } from './shapes';
import { idle } from './sound';
import { hourNow, useRoom } from './useRoom';
import { EYE, H, k as sizeAt, pr, W } from './view';
import './lands';
import { painted, VH, viewSvg, VW, VY } from './views';

const RoomFlat = React.lazy(() => import('./RoomFlat').catch(() => ({ default: ({ home, phase, L, style }) => <View style={[{ width: '100%' }, style]}><Frame home={home}><Sketch home={home} phase={phase} /><Panes win={L.win} phase={phase} /></Frame></View> })));
let mod = null, broken = false, last = null; // mod : r3d/host.js, une fois chargé ; last : la dernière image de la pièce du chat
const load = () => (mod ? Promise.resolve(mod) : import('./r3d/host').then((m) => { mod = m; return m; }));
// Une vraie carte graphique ? (une 3D calculée par le processeur serait trop lente : les images font mieux)
let gpu = null;
const has3D = () => { if (gpu == null) { try { const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }), x = g && g.getExtension('WEBGL_lose_context'); gpu = !!g; if (x) x.loseContext(); } catch (e) { gpu = false; } } return gpu && !broken; };
// Dès que l'app est ouverte et au calme, le morceau 3D arrive, puis ce qu'il faut pour cette pièce et ce chat (foresee.js) :
// ils sont prêts quand on vient les voir.
let touched = 0;
if (typeof window !== 'undefined') for (const e of ['pointerdown', 'touchmove', 'wheel', 'keydown', 'scroll']) window.addEventListener(e, () => { touched = Date.now(); }, { passive: true, capture: true });
// Tenue quand la page est au calme : rien touché depuis une seconde, et le navigateur n'a rien d'autre à faire.
const calm = () => new Promise((ok) => { const f = () => { if (Date.now() - touched < 1000 || document.hidden) setTimeout(f, 400); else if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => (d.timeRemaining() > 8 ? ok() : setTimeout(f, 120))); else setTimeout(ok, 60); }; f(); });
export async function ahead(home, L, cat) {
  try {
    if (!has3D()) return; await calm(); const m = await load(), who = cat && catOf(cat); await m.cook({ ids: Object.keys(L.at), cat: who, rug: L.at.rug && home.rug });
    // (puis la toile, la carte graphique et une première image, que personne ne voit : par petits bouts, et seulement tant qu'aucune pièce n'est à l'écran)
    if ((navigator.deviceMemory || 4) < 3) return; const go = async () => { await calm(); return m.free(); };
    if (!(await go()) || m.known()) return; const { R } = m.open(); if (!(await go())) return;
    R.setHome(dressOf(home)); if (who) { R.setCat(who); R.setState(cat.state); } R.setHour(hourNow()); if (!(await go())) return;
    const E = createEngine(L, {}), w = Math.min(window.innerWidth, 560) - 62, c = who ? { left: false, moving: false, ...stillPose(L, null, hourNow()) } : null; R.resize(w, (w * H) / W); await R.ready(E, calm); if (!(await go())) return;
    R.adopt(E, c); R.lampNow(); R.frame(1 / 60, E, c, { still: true });
  } catch (e) { /* tant pis : elle se préparera en s'ouvrant */ }
}

const f1 = (n) => Math.round(n * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FULL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' };
const HOURS = { day: 13, dusk: 19.4, night: 22.5 };
const dressOf = (home) => ({ wall: home.wall, rug: home.rug, duvet: home.duvet, land: home.land, tint: home.tint || {} });
const catOf = (cat) => ({ look: cat.look, weight: (cat.state || {}).weight || 0, wear: (cat.state || {}).wear || null });

export default function Room(P) {
  const [flat, setFlat] = useState(() => !has3D());
  const fail = () => { broken = true; setFlat(true); };
  if (flat) return <Suspense fallback={<View style={[{ width: '100%' }, P.style]}><Frame home={P.home} /></View>}><RoomFlat {...P} /></Suspense>;
  return P.still ? <Still {...P} onFail={fail} /> : <Live {...P} onFail={fail} />;
}

// Le cadre, et la pièce esquissée (les murs, le sol, la fenêtre, à plat) le temps que l'image arrive.
const Frame = React.forwardRef(function Frame({ home, onLayout, label, children }, ref) {
  return <View ref={ref} onLayout={onLayout} accessibilityLabel={label} style={{ width: '100%', aspectRatio: W / H, borderRadius: 16, overflow: 'hidden', backgroundColor: (WALLS[home.wall] || WALLS.base).c }}>{children}</View>;
});
const P2 = (...pts) => pts.map((p) => pr(...p).map(f1).join(',')).join(' ');
// (la lumière moyenne de chaque face selon le moment, mesurée sur la vraie pièce : au fond, à gauche, à droite, au plafond, au sol)
const LIT = {
  day: [[1.22, 1.12, 1.08], [0.97, 1.04, 0.96], [0.96, 1.04, 0.95], [1.15, 0.93, 0.81], [0.92, 0.95, 1]],
  dusk: [[1.18, 0.88, 0.74], [0.82, 0.7, 0.58], [1.4, 1.07, 0.8], [1.08, 0.75, 0.56], [0.83, 0.67, 0.63]],
  night: [[1.2, 0.84, 0.66], [0.75, 0.64, 0.58], [1.38, 1.07, 0.8], [1.01, 0.73, 0.57], [0.79, 0.68, 0.71]],
};
const FACES = [[[-6.6, 0, 8], [6.6, 0, 8], [6.6, 10, 8], [-6.6, 10, 8]], [[-6.6, 0, 8], [-6.6, 10, 8], [-6.6, 10, -4], [-6.6, 0, -4]], [[6.6, 0, 8], [6.6, 10, 8], [6.6, 10, -4], [6.6, 0, -4]], [[-6.6, 10, 8], [6.6, 10, 8], [6.6, 10, -4], [-6.6, 10, -4]], [[-6.6, 0, 8], [6.6, 0, 8], [6.6, 0, -4], [-6.6, 0, -4]]].map((f) => P2(...f));
const sketch = (wall, phase) => FACES.map((pts, i) => { const c = i === 4 ? '#A9794C' : wall, l = (LIT[phase] || LIT.day)[i], f = `rgb(${[1, 3, 5].map((j, n) => Math.min(255, Math.round(parseInt(c.slice(j, j + 2), 16) * l[n]))).join()})`; return `<polygon points="${pts}" fill="${f}" stroke="${f}"/>`; }).join('');
const PLINTH = `<polygon points="${P2([-6.6, 0, 8], [-6.6, 0.42, 8], [6.6, 0.42, 8], [6.6, 0, 8])}" fill="#fff" opacity=".28"/><polygon points="${P2([-6.6, 0, 8], [-6.6, 0.42, 8], [-6.6, 0.42, -4], [-6.6, 0, -4])}" fill="#fff" opacity=".22"/><polygon points="${P2([6.6, 0, 8], [6.6, 0.42, 8], [6.6, 0.42, -4], [6.6, 0, -4])}" fill="#fff" opacity=".22"/>`;
const DIM = { night: 'brightness(.62) sepia(.35)', dusk: 'brightness(.8) sepia(.3)' };
const Sketch = React.memo(({ home, phase }) => <svg viewBox={`0 0 ${W} ${H}`} style={FULL} dangerouslySetInnerHTML={{ __html: sketch((WALLS[home.wall] || WALLS.base).c, phase) + PLINTH }} />, (p, q) => p.phase === q.phase && p.home.wall === q.home.wall);
// (devant le paysage : le cadre de la fenêtre et ses rideaux)
const Panes = React.memo(function Panes({ win, phase }) {
  const { x, y, w, h } = boxOf(win), k = 5, fold = (x0, x1, s) => `<path d="M${f1(x0)} ${f1(y - 13)}H${f1(x1)}L${f1(x1 + s)} ${f1(y + h + 17)}H${f1(x0 + s)}Z" fill="#EFE6CD"/>`;
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ ...FULL, zIndex: 2, filter: DIM[phase] }} dangerouslySetInnerHTML={{ __html: `<path d="M${f1(x - 2)} ${f1(y - 2)}h${f1(w + 4)}v${f1(h + 4)}h${f1(-w - 4)}ZM${f1(x + w / 2)} ${f1(y)}v${f1(h)}M${f1(x)} ${f1(y + h * 0.42)}h${f1(w)}" fill="none" stroke="#EDE3D6" stroke-width="${k}"/>${fold(x - 26, x + 1, -1)}${fold(x + w - 1, x + w + 26, 1)}<path d="M${f1(x - 30)} ${f1(y - 14)}h${f1(w + 60)}" stroke="#9A6A3C" stroke-width="4" stroke-linecap="round"/>` }} />;
});

// ---- Ce qu'on voit par la fenêtre ----
// Le paysage passe du jour au soir et à la nuit par un fondu (mix : la part de chacun), et ce qui y vit bouge par-dessus.
const boxOf = (win) => { const [a, b] = pr(win.u - WIN.w / 2, win.v + WIN.h, 8), [c, d] = pr(win.u + WIN.w / 2, win.v, 8); return { x: a, y: b, w: c - a, h: d - b }; };
// Ce que le cadre laisse voir du dehors : un mur a une épaisseur, et l'œil est au-dessus de l'appui. Dans boxOf(win).
const DEEP = sizeAt(8) - sizeAt(8.51);
const openOf = (win) => { const b = boxOf(win), l = Math.max(0, WIN.w / 2 - win.u) * DEEP + 1, r = Math.max(0, WIN.w / 2 + win.u) * DEEP + 1, t = Math.max(0, win.v + WIN.h - EYE) * DEEP + 0.5, d = Math.max(0, EYE - win.v) * DEEP + 0.5; return { x: l, y: t, w: b.w - l - r, h: b.h - t - d }; };
const Land = React.memo(function Land({ id, phase, k }) {
  const svg = useMemo(() => viewSvg(id, phase).replace(/ preserveAspectRatio="[^"]*"/, '').replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="none" style="display:block" '), [id, phase]);
  return <div style={{ ...FULL, opacity: k, willChange: 'opacity' }} dangerouslySetInnerHTML={{ __html: svg }} />;
});
function Outside({ reg, home, win, u, mix, children }) {
  const b = boxOf(win), o = openOf(win), g = Math.max(o.h / VH, o.w / VW) * 1.02 * u, [j, c, n] = mix;
  return (
    <div ref={reg ? reg('glass') : null} style={{ position: 'absolute', left: b.x * u, top: b.y * u, width: b.w * u, height: b.h * u, zIndex: 1, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: o.x * u + (o.w * u - VW * g) / 2, top: o.y * u + (o.h * u - VH * g) / 2, width: VW * g, height: VH * g, overflow: 'hidden' }}>
        {home.land ? <>
          {j > 0 ? <Land id={home.land} phase="day" k={1} /> : null}
          {c > 0 ? <Land id={home.land} phase="dusk" k={j > 0 ? c / (j + c) : 1} /> : null}
          {n > 0 ? <Land id={home.land} phase="night" k={n} /> : null}
        </> : null}
        <div style={{ position: 'absolute', left: 0, top: -VY * g, width: VW * g, height: 165 * g }}>{children ? children(g) : null}</div>
      </div>
    </div>
  );
}

// ---- La dernière image de la pièce, gardée pour la prochaine ouverture ----
// Une par moment de la journée (à défaut, celle d'un autre moment).
const SHOT = 'newday-piece', KEY = (phase) => `/__piece-${phase}.webp`;
const recall = async (phase) => { try { const c = await caches.open(SHOT); for (const k of [phase, 'day', 'dusk', 'night']) { const r = await c.match(KEY(k)); if (r) return URL.createObjectURL(await r.blob()); } } catch (e) { /* tant pis */ } return null; };
const keep = async (b, phase) => { try { if (b) await (await caches.open(SHOT)).put(KEY(phase), new Response(b, { headers: { 'content-type': b.type } })); } catch (e) { /* tant pis */ } };
const remember = (canvas, phase) => { try { canvas.toBlob((b) => keep(b, phase), 'image/webp', 0.72); } catch (e) { /* tant pis */ } };

// Au calme, l'app garde aussi les vignettes des meubles et les paysages, pour s'en servir sans internet (public/sw.js).
let kept = false;
const keepPieces = async () => { if (kept) return; kept = true; try { const w = navigator.serviceWorker, r = w && !(navigator.connection || {}).saveData && (await w.ready); if (r && r.active) r.active.postMessage('pieces'); } catch (e) { /* tant pis */ } };

function Live(P) {
  const { home, L, phase, cat, say, petLabel, onPet, stored = [], owned, style, paused = false, bare = false, onFail } = P;
  const [w, setW] = useState(0), [ready, setReady] = useState(false), [again, setAgain] = useState(0), [mix, setMix] = useState(phase === 'night' ? [0, 0, 1] : phase === 'dusk' ? [0, 1, 0] : [1, 0, 0]);
  const [old, setOld] = useState(null); // la dernière image de la fois d'avant
  const calm = useReduceMotion(), me = useRef(null), lp = useRef({ raf: 0, last: 0, warm: 0, on: false, seen: true, hour: 0, shot: 0, was: false, js: 0 }).current;
  if (!me.current) me.current = { R: null, m: null, node: null, born: performance.now(), quick: false };
  const M = me.current;

  // ---- Ce que l'image fait des événements : la poussière, son regard, ses joies ----
  const react = (e) => {
    const R = M.R; lp.warm = performance.now() + 1500; if (e.type === 'land' || e.type === 'store') lp.shot = Math.min(lp.shot, lp.warm + 800); if (!R || !R.actor()) return;
    if (e.type === 'pet') R.pet(e.side);
    else if (e.type === 'cheer') R.cheer();
    else if (e.type === 'soon') R.prepare(e.id);
    else if (e.type === 'land') {
      const sh = shapeOf(e.id), p = E.world.pose(e.id), c = E.cat(); if (!sh || !p) return;
      if (!sh.carry && e.v > 0.9) R.dust(E, e.id, clamp(e.v / 4, 0.35, 1.2));
      if (c && c.on !== e.id && e.v > 1.2) { const near = Math.hypot(p.x - c.x, p.z - c.z) < 2.4; R.actor().notice([p.x, (p.y || 0) + 0.8, p.z], 1.3); if (near && sh.mass > 12 && e.v > 2) R.actor().frighten(0.3); }
    }
  };
  const core = useRoom(P, { w, calm, react, pick: (sx, sy, slop) => (M.R ? M.R.pick(M.E, sx, sy, slop) : null) });
  const { E, sim, u, h, props, root, tray, nodes, reg, fns, trayApi, uiRef, kickRef, burst, endBurst } = core;
  M.E = E; M.calm = calm;

  // ---- Une image ----
  const tick = useRef(null); if (!tick.current) tick.current = (now) => tick.frame(now);
  kickRef.current = () => { lp.warm = performance.now() + 1500; wakeLoop(); };
  function wakeLoop() { if (lp.on && lp.seen && !lp.raf) { lp.last = 0; lp.raf = requestAnimationFrame(tick.current); } }
  const env = () => {
    const g = E.dragging(), p = g && g.id !== 'win' ? (g.id === 'rug' ? E.rug() : E.world.pose(g.id)) : null, hr = lp.hour;
    return { look: p ? [p.x, (p.y || 0) + 1.1, p.z] : null, drowsy: hr >= 21.5 || hr < 6 ? 1 : 0, still: M.calm && !sim.busy() };
  };
  function look(now) {
    // le paysage suit l'heure ; la fenêtre, le doigt
    const v = M.R.view().map((x) => (x < 0.01 ? 0 : x > 0.99 ? 1 : Math.round(x * 50) / 50)), key = v.join(); if (key !== lp.mix) { lp.mix = key; setMix(v); }
    const q = E.win(), glass = nodes.current.get('glass'), b = boxOf(q), gk = b.x * u + ',' + b.y * u; if (glass && glass._k !== gk) { glass._k = gk; glass.style.left = b.x * u + 'px'; glass.style.top = b.y * u + 'px'; }
    const order = E.order(), f = M.R.faceAt(); core.drawUi(order, f && { x: f.x * u, y: f.y * u, r: f.r * u }); core.drawTags(order); bubble();
    lp.now = now;
  }
  // Sa bulle suit sa tête ; elle attend qu'il soit posé, et s'efface pendant qu'on arrange la pièce.
  function bubble() {
    const n = nodes.current.get('bubble'); if (!n) return; const c = E.cat(), at = M.R.headAt(), on = !!at && !!c && !c.moving && !c.air && !c.waking && !E.selected() && !E.dragging(), body = n.firstChild, tail = n.lastChild;
    if (n._on !== on) { n._on = on; n.style.opacity = on ? 1 : 0; } if (!at) return;
    const bw = body.offsetWidth, bh = body.offsetHeight, x = at[0] * u, y = Math.max(bh + 10, at[1] * u - 9), left = clamp(x - bw / 2, 8, Math.max(8, w - 8 - bw)), k = `${f1(left)},${f1(y)},${f1(x)}`; if (n._k === k) return; n._k = k;
    body.style.transform = `translate(${f1(left)}px,${f1(y - bh)}px)`; tail.style.transform = `translate(${f1(clamp(x, left + 14, left + bw - 14) - 5.5)}px,${f1(y - 7)}px) rotate(45deg)`;
  }
  tick.frame = frame;
  function frame(now) {
    lp.raf = 0; if (!lp.on || !lp.seen || !M.R) return; lp.raf = requestAnimationFrame(tick.current);
    // dès que ça bouge, toutes les images (au plus 90 par seconde) ; au repos, trente ; quand il dort, vingt
    const g = E.dragging(), c0 = E.cat(), busy = !!g || E.awake() || sim.busy() || M.R.busy() || now < lp.warm, gap = busy ? 10 : c0 && c0.pose === 'sleep' ? 46 : 30;
    const ms = lp.last ? now - lp.last : 16.7; if (lp.last && ms < gap) return; lp.last = now;
    if (busy && lp.was) M.pace.tick(ms, lp.js); lp.was = busy; const t0 = performance.now();
    if (now - (lp.clock || -1e9) > 5000) { lp.clock = now; lp.hour = hourNow(); M.R.setHour(lp.hour); }
    E.step(Math.min(0.5, ms / 1000)); M.R.frame(Math.min(0.1, ms / 1000), E, E.cat(), env()); look(now); lp.js = performance.now() - t0;
    if (!busy) { idle(E.muted(), () => !E.dragging() && !E.awake()); if (bare && now > lp.shot) { lp.shot = now + 45000; remember(M.m.shot(M), props.current.phase); keepPieces(); } }
  }
  M.paint = () => { if (M.R && E.cat()) M.R.frame(1 / 240, E, E.cat(), env()); };
  const dress = (R) => { const Q = props.current; R.setHome(dressOf(Q.home)); if (Q.cat) { R.setCat(catOf(Q.cat)); R.setState(Q.cat.state); } R.setHour(lp.hour = hourNow()); R.resize(w, h); };
  M.again = (R) => { dress(R); M.paint(); };
  // on nous prend la toile (l'essayage s'ouvre) : il reste la dernière image
  M.left = (img) => { stop(); if (img && M.keep) { Object.assign(img.style, FULL); M.keep.replaceChildren(img); } };
  M.lost = (n) => { stop(); if (n > 3) onFail(); else setAgain((x) => x + 1); };
  function stop() { lp.on = false; if (lp.raf) cancelAnimationFrame(lp.raf); lp.raf = 0; M.R = null; }

  // ---- Prendre la toile, la rendre ----
  useEffect(() => { M.gone = false; return () => { M.gone = true; }; }, []);
  useEffect(() => { if (bare && last && M.keep) { Object.assign(last.style, FULL); M.keep.replaceChildren(last); } }, [!!w]); // (elle est déjà là quand on revient)
  useEffect(() => {
    if (paused || !w) return undefined;
    let dead = false;
    let wait = 0; const retry = () => { if (!dead) setAgain((x) => x + 1); };
    (async () => {
      try {
        const m = await load().catch(() => null); if (dead) return;
        if (!m) { wait = setTimeout(retry, 5000); window.addEventListener('online', retry, { once: true }); return; }
        const who = props.current.cat && catOf(props.current.cat); await m.cook({ ids: E.world.ids(), rug: E.rug() && home.rug, cat: who && !(m.known() && m.known().R.wears(who)) ? who : null }); if (dead) return;
        const { R, pace } = m.take(M); M.m = m; M.pace = pace; dress(R); E.step(1 / 60); R.setLamp('auto'); R.adopt(E, E.cat(), env());
        await R.ready(E); if (dead || !m.mine(M)) return;
        M.R = R; if (typeof __DEV__ !== 'undefined' && __DEV__ && window.__room) Object.assign(window.__room, { R, pace }); R.adopt(E, E.cat(), env()); R.lampNow(); M.paint(); look(performance.now());
        lp.on = true; lp.last = 0; lp.was = false; lp.warm = performance.now() + 2500; lp.shot = performance.now() + 4000; wakeLoop(); M.quick = performance.now() - M.born < 400; setReady(true);
        requestAnimationFrame(() => { if (M.keep) M.keep.replaceChildren(); });
      } catch (e) { if (!dead) { if (typeof __DEV__ !== 'undefined' && __DEV__) console.error(e); onFail(); } }
    })();
    return () => { dead = true; clearTimeout(wait); window.removeEventListener('online', retry); if (M.R && M.m.mine(M)) { const img = M.m.shot(M); if (!M.gone) M.left(img); else if (bare) last = img; } stop(); if (M.m) M.m.leave(M); };
  }, [paused, !!w, again]);
  useEffect(() => { if (M.R) { M.R.resize(w, h); M.paint(); look(performance.now()); } }, [w]);
  // ce qui change la pièce : la maison, le chat
  const homeKey = JSON.stringify(dressOf(home)), catKey = cat ? JSON.stringify(catOf(cat)) : '', stateKey = cat ? JSON.stringify([cat.state.mood, cat.state.care]) : '';
  useEffect(() => { if (M.R) { M.R.setHome(dressOf(home)); kickRef.current(); } }, [homeKey]);
  useEffect(() => {
    if (!M.R || !cat) return undefined; let dead = false; const a = catOf(cat); // une autre tenue : elle se coud à part, puis il la porte
    (M.R.wears(a) ? Promise.resolve() : M.m.cook({ cat: a })).then(() => { if (!dead && M.R) { M.R.setCat(a); kickRef.current(); } }); return () => { dead = true; };
  }, [catKey]);
  useEffect(() => { if (M.R && cat) M.R.setState(cat.state); }, [stateKey]);
  // hors de l'écran, ou l'app derrière une autre : elle dort (et garde ce qui ne l'était pas encore)
  useEffect(() => {
    const el = root.current; if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((es) => { const on = es[es.length - 1].isIntersecting; if (on === lp.seen) return; lp.seen = on; if (on) wakeLoop(); else { E.flush(); if (lp.raf) cancelAnimationFrame(lp.raf); lp.raf = 0; } }, { rootMargin: '40px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  // la densité de l'écran change (une fenêtre qui passe d'un écran à l'autre, un zoom) : même taille, autre finesse
  useEffect(() => { let d = window.devicePixelRatio; const f = () => { if (window.devicePixelRatio !== d) { d = window.devicePixelRatio; if (M.R) { M.R.resize(w, h); M.paint(); } } }; window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [w]);
  // la dernière image, en attendant la première
  useEffect(() => { if (!bare) return undefined; let url = null, dead = false; if (last) return undefined; recall(phase).then((x) => { url = x; if (x && !dead) setOld(x); }); return () => { dead = true; if (url) URL.revokeObjectURL(url); }; }, []);

  const pet = () => { react({ type: 'pet', side: 1 }); if (onPet) onPet(); };
  return (
    <View style={[{ width: '100%' }, style]}>
      <Frame ref={root} home={home} onLayout={(e) => setW(e.nativeEvent.layout.width)} label={t('La pièce : fais glisser un meuble du doigt pour le déplacer.')}>
        <Sketch home={home} phase={phase} />
        {w ? <>
          <Outside reg={reg} home={home} win={E.win()} u={u} mix={mix}>
            {(g) => (calm || !home.land ? null : <WindowLife id={home.land} painted={painted(home.land)} phase={phase} s={g} burst={burst} onBurstEnd={endBurst} />)}
          </Outside>
          {ready || last ? null : old ? <img src={old} alt="" style={{ ...FULL, zIndex: 2 }} /> : <Panes win={E.win()} phase={phase} />}
          <div ref={(n) => { M.keep = n; }} style={{ ...FULL, zIndex: 2 }} />
          <div ref={(n) => { M.node = n; }} style={{ ...FULL, zIndex: 3, opacity: ready ? 1 : 0, transition: M.quick ? 'none' : 'opacity .32s ease-out' }} />
          <div ref={reg('tags')} style={{ ...FULL, zIndex: 940 }} />
          <EdgeTools reg={reg} fns={fns} />
          {say ? <div ref={reg('bubble')} style={{ ...FULL, zIndex: 980, opacity: 0, transition: 'opacity .25s ease-out' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 'max-content', maxWidth: Math.min(w * 0.62, 260), boxSizing: 'border-box', background: '#F6EEDC', borderRadius: 14, padding: '7px 11px', zIndex: 1 }}><Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{say}</Text></div>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 11, height: 11, background: '#F6EEDC' }} />
          </div> : null}
          {onPet && cat ? <button type="button" data-tool="pet" aria-label={petLabel} onClick={pet} style={{ position: 'absolute', left: '50%', top: '60%', width: 1, height: 1, padding: 0, border: 0, opacity: 0, overflow: 'hidden', pointerEvents: 'none' }} /> : null}
        </> : null}
        {w ? <Tools api={trayApi} uiRef={uiRef} fns={fns} tints={home.tint} /> : null}
        {w && bare ? <Sound E={E} fns={fns} corner /> : null}
      </Frame>
      {w && !bare ? <Tray trayRef={tray} fns={fns} E={E} home={home} stored={stored} owned={owned} /> : null}
    </View>
  );
}

// ---- La pièce figée (le guide) : une seule image, à l'heure de sa phase ----
function Still({ home, L, phase, cat, style, onFail }) {
  const [w, setW] = useState(0), [ready, setReady] = useState(false), box = useRef(null), key = JSON.stringify([dressOf(home), L.at, L.wall, L.win, cat && catOf(cat), phase]);
  useEffect(() => {
    if (!w) return undefined; let dead = false;
    (async () => {
      try {
        const m = await load(), E = createEngine(L, {}), c = cat ? { left: false, moving: false, face: 0, ...stillPose(L, phase) } : null; if (dead) return;
        await m.cook({ ids: E.world.ids(), cat: cat && !(m.known() && m.known().R.wears(catOf(cat))) ? catOf(cat) : null }); if (dead) return;
        const dress = (R) => { R.setHome(dressOf(home)); if (cat) { R.setCat(catOf(cat)); R.setState(cat.state); } }; if (!m.known()) { dress(m.open().R); await m.open().R.ready(E); if (dead) return; }
        const img = m.picture(E, c, { hour: HOURS[phase], w, height: (w * H) / W, dpr: 2 }, dress); Object.assign(img.style, FULL); if (box.current) box.current.replaceChildren(img); setReady(true);
      } catch (e) { if (!dead) onFail(); }
    })();
    return () => { dead = true; };
  }, [w, key]);
  return (
    <View style={[{ width: '100%' }, style]}>
      <Frame home={home} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Sketch home={home} phase={phase} />
        {w ? <Outside home={home} win={L.win} u={w / W} mix={phase === 'night' ? [0, 0, 1] : phase === 'dusk' ? [0, 1, 0] : [1, 0, 0]} /> : null}
        {w && !ready ? <Panes win={L.win} phase={phase} /> : null}
        <div ref={box} style={{ ...FULL, zIndex: 2, opacity: ready ? 1 : 0, transition: 'opacity .25s ease-out' }} />
      </Frame>
    </View>
  );
}
