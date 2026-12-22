// Aménager au glisser (doigt ou souris) : on saisit un meuble ou un objet, il suit le point saisi,
// soulevé, avec son ombre ; sa future place est en pointillés sur la grille du sol ; au relâchement,
// il glisse à la place libre la plus proche avec un petit rebond (ou revient doucement, en disant pourquoi).
// Pendant le geste, seul le meuble saisi bouge (transform) ; la pièce n'est redessinée qu'au changement
// de case de la grille et au relâchement.
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { dropSpot, holds, specOf, tryHome } from './home';
import { placeFor } from './places';
import { anchors, drawOrder, footPt, ghostSvg, gridSvg, hitBoxes, itemSvg, objAt, pickAt, pieceSvg, toFloor } from './roomArt';

const Svg = React.memo(SvgXml);
const NATIVE = Platform.OS !== 'web';
const MIN = 44; // la plus petite cible au doigt, en pixels

// home, phase, w (largeur à l'écran), k (pixels par unité du dessin), calm (réduire les animations).
// onMove(id, spot) : le meuble ou l'objet est posé ; onPick(id) : toucher sans glisser ; onNote(why) : pourquoi pas pile là.
// children(view) : la pièce à dessiner dessous, sans ce qu'on tient (view.home).
export function useDrag({ home, phase, k, calm, onMove, onPick, onNote, on }) {
  const [drag, setDrag] = useState(null); // { kind, id, from, cell, spot, why, o }
  const pos = useRef(new Animated.ValueXY()).current, lift = useRef(new Animated.Value(0)).current;
  const live = useRef({}), g = useRef(null), shown = useRef(null), settle = useRef(null);
  const boxes = useMemo(() => (on ? hitBoxes(home) : []), [on, JSON.stringify(home.at), JSON.stringify(home.on)]);
  live.current = { home, k, calm, onMove, onPick, onNote, on, boxes, drag };

  // La pièce sans ce qu'on tient.
  const without = useMemo(() => {
    if (!drag) return home;
    const out = { ...home, at: { ...home.at }, on: { ...home.on } };
    if (drag.kind === 'on') delete out.on[drag.from]; else { delete out.at[drag.from]; if (drag.carry) delete out.on[drag.from]; }
    return out;
  }, [drag && drag.id, drag && drag.from, home]);

  const pick = (x, y) => pickAt(live.current.boxes, x, y, MIN / live.current.k);
  // Le point d'appui à l'écran (unités du dessin) de la case où le meuble est dessiné.
  const base = (d) => (d.kind === 'on' ? [d.o.x, d.o.y] : footPt(d.cell, specOf(d.id)));
  const follow = (d, ax, ay) => { const [bx, by] = base(d); pos.setValue({ x: (ax - bx) * live.current.k, y: (ay - by) * live.current.k }); };

  const step = (ax, ay) => { // le doigt a bougé : la case sous le meuble, et sa vraie place
    const L = live.current, d = shown.current;
    if (!d) return;
    if (d.kind === 'on') {
      const A = anchors(L.home);
      let best = null, bd = 70 / L.k;
      Object.keys(L.home.at).filter((z) => holds(L.home.at[z])).forEach((z) => { const o = objAt(A, z), dd = Math.hypot(o.x - ax, o.y - ay + 6); if (dd < bd) { bd = dd; best = z; } });
      if (best !== d.spot) { const n = { ...d, spot: best }; shown.current = n; setDrag(n); }
      follow(shown.current, ax, ay);
      return;
    }
    const fl = toFloor(ax, Math.max(ay, 170)), sp = specOf(d.id), cell = placeFor(sp, fl[0], fl[1]);
    if (cell !== d.cell) {
      const r = dropSpot(L.home, d.id, ...fl);
      const n = { ...d, cell, spot: r.spot, why: r.why };
      shown.current = n; setDrag(n);
      g.current.pending = [ax, ay]; // la nouvelle case n'est pas encore dessinée : on recale après
      return;
    }
    follow(d, ax, ay);
  };
  useLayoutEffect(() => { // la case vient d'être dessinée : le meuble reste sous le doigt, sans saut
    if (drag && g.current && g.current.pending) { follow(drag, ...g.current.pending); g.current.pending = null; }
  }, [drag && drag.cell]);

  const spring = (v, to, done) => {
    if (live.current.calm) { v.setValue(to); done && done(); return; }
    Animated.spring(v, { toValue: to, friction: 7, tension: 180, restDisplacementThreshold: 0.6, restSpeedThreshold: 3, useNativeDriver: NATIVE }).start(() => done && done());
  };
  const release = () => {
    const L = live.current, d = shown.current;
    if (!d) return;
    const [bx, by] = base(d), toPt = d.spot && d.kind === 'on' ? (() => { const o = objAt(anchors(L.home), d.spot); return [o.x, o.y]; })() : d.spot ? footPt(d.spot, specOf(d.id)) : d.kind === 'on' ? [d.o.x, d.o.y] : footPt(d.from, specOf(d.id));
    let over = false;
    const end = (forced) => {
      if (over) return; over = true;
      if (forced === true && d.spot && d.spot !== d.from) { const nh = tryHome(L.home, d.id, d.spot); live.current.home = nh; live.current.boxes = hitBoxes(nh); } // saisi pendant le rebond : on part de la pièce à jour
      settle.current = null; pos.stopAnimation(); lift.stopAnimation(); shown.current = null; if (d.spot && d.spot !== d.from) L.onMove(d.id, d.spot); setDrag(null); pos.setValue({ x: 0, y: 0 }); lift.setValue(0); };
    settle.current = end; // une nouvelle saisie pendant le rebond le termine aussitôt
    if (!d.spot) L.onNote && L.onNote(d.why || 'full'); else if (d.why) L.onNote && L.onNote(d.why);
    spring(lift, 0);
    spring(pos, { x: (toPt[0] - bx) * L.k, y: (toPt[1] - by) * L.k }, end);
  };

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: (e) => {
      const L = live.current;
      if (!L.on) return false;
      if (settle.current) settle.current(true);
      if (shown.current) return false;
      const x = e.nativeEvent.locationX / L.k, y = e.nativeEvent.locationY / L.k, hit = pick(x, y);
      if (!hit) return false;
      g.current = { hit, x, y, moved: false };
      return true;
    },
    onMoveShouldSetPanResponder: () => false,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (e, s) => {
      const L = live.current, G = g.current;
      if (!G) return;
      const ax0 = G.x + s.dx / L.k, ay0 = G.y + s.dy / L.k;
      if (!G.moved) {
        if (Math.hypot(s.dx, s.dy) < 6) return;
        G.moved = true;
        const h = G.hit, d = h.kind === 'on'
          ? { kind: 'on', id: h.id, from: h.key, spot: h.key, o: h.o }
          : { kind: 'at', id: h.id, from: h.key, cell: h.key, spot: h.key, carry: !!L.home.on[h.key], ob: L.home.on[h.key] };
        const [bx, by] = base(d);
        G.off = [G.x - bx, G.y - by]; // accroché au point saisi
        shown.current = d; setDrag(d); L.onNote && L.onNote(null);
        pos.setValue({ x: 0, y: 0 });
        spring(lift, 1);
        return;
      }
      step(ax0 - G.off[0], ay0 - G.off[1]);
    },
    onPanResponderRelease: () => {
      const G = g.current, L = live.current;
      g.current = null;
      if (G && !G.moved) { L.onPick && L.onPick(G.hit.id); return; }
      release();
    },
    onPanResponderTerminate: () => { g.current = null; release(); },
  })).current;

  return { drag, without, handlers: on ? responder.panHandlers : {}, pos, lift };
}

// Ce qu'on dessine pendant le glisser, au-dessus de la pièce : la grille, la future place, le meuble soulevé,
// puis ce qui est devant lui (redessiné à chaque changement de case seulement).
export function DragLayer({ drag, without, home, phase, w, h, pos, lift }) {
  const id = drag.id, sp = specOf(id), isObj = drag.kind === 'on';
  const cellHome = useMemo(() => (isObj ? null : { ...without, at: { ...without.at, [drag.cell]: id }, on: drag.ob ? { ...without.on, [drag.cell]: drag.ob } : without.on }), [drag.cell, without]);
  const pieceXml = useMemo(() => (isObj ? null : pieceSvg(cellHome, phase, [drag.cell])), [cellHome, phase]);
  const front = useMemo(() => { if (isObj) return []; const o = drawOrder(cellHome); return o.slice(o.indexOf(drag.cell) + 1); }, [cellHome]);
  const frontXml = useMemo(() => (front.length ? pieceSvg(cellHome, phase, front) : null), [front.join(), phase, cellHome && JSON.stringify(cellHome.at)]);
  const ghost = useMemo(() => (isObj ? null : drag.spot ? ghostSvg(drag.spot, sp, true) : ghostSvg(drag.cell, sp, false)), [drag.spot, drag.cell]);
  const shadow = useMemo(() => (isObj ? null : ghostSvg(drag.cell, sp, true).replace(/#F0D69A/g, '#0A0806').replace('fill-opacity="0.22"', 'fill-opacity="0.28"').replace(/stroke-width="2"/, 'stroke-width="0"')), [drag.cell]);
  const objXml = useMemo(() => (isObj ? itemSvg(id) : null), [id]);
  const full = { position: 'absolute', left: 0, top: 0, width: w, height: h };
  const up = { transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) }] };
  const k = w / 560;
  let target = null;
  if (isObj && drag.spot) { const o = objAt(anchors(home), drag.spot); target = { left: (o.x - 20 * o.s) * k, top: (o.y - 6 * o.s) * k, width: 40 * o.s * k, height: 12 * o.s * k }; }
  return (
    <>
      <View style={full} pointerEvents="none"><Svg xml={gridSvg()} width={w} height={h} /></View>
      {ghost ? <View style={full} pointerEvents="none"><Svg xml={ghost} width={w} height={h} /></View> : null}
      {target ? <View pointerEvents="none" style={{ position: 'absolute', ...target, borderRadius: 99, borderWidth: 2, borderStyle: 'dashed', borderColor: '#F0D69A', backgroundColor: 'rgba(240,214,154,0.22)' }} /> : null}
      <Animated.View pointerEvents="none" style={[full, { transform: pos.getTranslateTransform() }]}>
        {shadow ? <View style={full}><Svg xml={shadow} width={w} height={h} /></View> : null}
        <Animated.View style={[full, up]}>
          {pieceXml ? <Svg xml={pieceXml} width={w} height={h} /> : null}
          {objXml ? <View style={{ position: 'absolute', left: (drag.o.x - 24 * drag.o.s) * k, top: (drag.o.y - 38 * drag.o.s) * k }}><Svg xml={objXml} width={48 * drag.o.s * k} height={42 * drag.o.s * k} /></View> : null}
        </Animated.View>
      </Animated.View>
      {frontXml ? <View style={full} pointerEvents="none"><Svg xml={frontXml} width={w} height={h} /></View> : null}
    </>
  );
}
