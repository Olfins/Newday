// Animation du bonsaï pendant un pomodoro.
// - Temps de travail : des feuilles (ou des pétales, selon le feuillage) tombent doucement de l'arbre.
// - Pause : de petites lueurs montent du feuillage, le bonsaï se repose.
// C'est une couche posée par-dessus le dessin (Views animées), pour ne pas redessiner tout le SVG.
// Si le téléphone demande de réduire les animations, rien ne bouge.
// Style lofi : tout va lentement (durées ×1,5), les feuilles sont de petites formes peintes, rien ne brille.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';
import { useReduceMotion } from '../motion';
import { artBox, canopyBox, leafColors, TreeArt } from './Bonsai';
import { blob } from './lofi';

// Trois formes de feuille peintes (viewBox 10 × 6), toujours les mêmes.
const LEAF = [0, 1, 2].map((k) => blob(5, 3, 4.4, 2.2, { lumps: 2, depth: 0.12, seed: 'feuille' + k }));

const native = Platform.OS !== 'web';

// Petit générateur stable : les mêmes positions à chaque rendu.
const rnd = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};


function Particle({ i, mode, start, fall, color, scale }) {
  const v = useRef(new Animated.Value(0)).current;
  const work = mode === 'work';
  const dur = (work ? 7800 : 4800) + rnd(i, 3) * (work ? 4800 : 2400);
  const delay = rnd(i, 4) * (work ? 7500 : 3900);
  useEffect(() => {
    v.setValue(0);
    const a = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: dur, easing: work ? Easing.linear : Easing.out(Easing.quad), useNativeDriver: native }),
    ]));
    a.start();
    return () => a.stop();
  }, [mode]);

  if (work) {
    const drift = (6 + rnd(i, 5) * 10) * scale * (rnd(i, 6) > 0.5 ? 1 : -1);
    const spin = rnd(i, 7) > 0.5 ? 1 : -1;
    const w = (5 + rnd(i, 8) * 3) * scale, h = w * 0.55;
    return (
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: start.x - w / 2, top: start.y - h / 2, width: w, height: h,
        opacity: v.interpolate({ inputRange: [0, 0.08, 0.8, 1], outputRange: [0, 0.95, 0.85, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, fall] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, drift, drift * 0.2, -drift * 0.6, drift * 0.4] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', spin * (80 + rnd(i, 9) * 100) + 'deg'] }) },
        ],
      }}>
        <Svg width={w} height={h} viewBox="0 0 10 6"><Path d={LEAF[i % 3]} fill={color} /></Svg>
      </Animated.View>
    );
  }
  const s = (2.6 + rnd(i, 8) * 2) * scale;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: start.x - s / 2, top: start.y - s / 2, width: s, height: s, borderRadius: s,
      backgroundColor: '#F1D9A0',
      opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.8, 0] }),
      transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(18 + rnd(i, 10) * 18) * scale] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (rnd(i, 11) - 0.5) * 10 * scale, (rnd(i, 12) - 0.5) * 6 * scale] }) },
        { scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 1, 0.6] }) },
      ],
    }} />
  );
}

// vb : le viewBox du dessin en dessous ({ x, y, w }) ; box : la zone du feuillage, dans les mêmes unités ;
// yEnd : où les feuilles finissent leur chute. colors : couleurs des feuilles qui tombent.
export function PomoAnim({ mode, vb, box, yEnd, colors, n = 9 }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const scale = width / vb.w;
  const parts = useMemo(() => [...Array(n)].map((_, i) => ({
    x: box.x0 + rnd(i, 1) * (box.x1 - box.x0),
    y: box.y0 + rnd(i, 2) * (box.y1 - box.y0),
  })), [n, box.x0, box.x1, box.y0, box.y1]);
  if (!mode || reduce) return null;
  return (
    <View pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {width ? parts.map((p, i) => (
        <Particle key={mode + i} i={i} mode={mode} scale={scale}
          start={{ x: (p.x - vb.x) * scale, y: (p.y - vb.y) * scale }}
          fall={Math.max(10, (yEnd - p.y) * scale)}
          color={colors[i % colors.length]} />
      )) : null}
    </View>
  );
}

// Le bonsaï seul, animé, dans la carte du pomodoro (on le voit même en bas de l'écran).
export function PomoScene({ g, health, setup, pomo, bud, size = 150 }) {
  const { H, W } = artBox(g, setup.stand, setup.deco, bud);
  const b = canopyBox(g, setup.stand);
  const col = leafColors(setup.leaf, health);
  return (
    <View style={{ width: size, marginTop: 8 }}>
      <TreeArt g={g} health={health} pot={setup.pot} stand={setup.stand} leaf={setup.leaf} deco={setup.deco} bud={bud} size={size} dark={C.dark} enso />
      <PomoAnim mode={pomo} vb={{ x: -W / 2, y: -H, w: W }} box={b} yEnd={0} colors={[col.petals, col.light, col.main]} n={7} />
    </View>
  );
}
