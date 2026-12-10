// La neige du thème « Noël » : des flocons qui tombent doucement sur toute l'app,
// en se balançant un peu. Posée par-dessus l'écran, elle ne bloque jamais les touches.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, View, useWindowDimensions } from 'react-native';
import { useReduceMotion } from '../motion';
import { C } from '../theme';

const native = Platform.OS !== 'web';

function Flake({ x, size, dur, phase, sway, opacity, h }) {
  const v = useRef(new Animated.Value(phase)).current;
  useEffect(() => {
    let alive = true;
    // Le premier passage part du milieu de l'écran (phase), puis chaque flocon recommence en haut.
    const fall = (from) => {
      v.setValue(from);
      Animated.timing(v, { toValue: 1, duration: dur * (1 - from), easing: Easing.linear, useNativeDriver: native })
        .start(({ finished }) => { if (alive && finished) fall(0); });
    };
    fall(phase);
    return () => { alive = false; v.stopAnimation(); };
  }, []);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [-20, h + 20] });
  const translateX = v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] });
  return (
    <Animated.View style={{
      position: 'absolute', left: x, top: 0, width: size, height: size, borderRadius: size / 2,
      backgroundColor: C.snowFlake, opacity, transform: [{ translateY }, { translateX }],
    }} />
  );
}

export default function Snow({ count = 34 }) {
  const { width, height } = useWindowDimensions();
  const still = useReduceMotion();
  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => {
    const near = Math.random() < 0.3; // quelques flocons plus gros, plus proches, plus rapides
    return {
      id: i,
      x: Math.random() * width,
      size: near ? 4 + Math.random() * 2.5 : 1.8 + Math.random() * 2,
      dur: (near ? 9000 : 14000) + Math.random() * 7000,
      phase: Math.random(),
      sway: 8 + Math.random() * 18,
      opacity: near ? 0.75 : 0.4 + Math.random() * 0.3,
    };
  }), [width, count]);
  // « Réduire les animations » activé : pas de neige qui tombe (la neige posée sur les cartes reste).
  if (still) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 40, overflow: 'hidden' }}>
      {flakes.map((f) => <Flake key={f.id + '-' + width} {...f} h={height} />)}
    </View>
  );
}

// Un peu de neige posée sur le haut d'une carte : une bande blanche aux bords arrondis.
export function SnowCap() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 10 }}>
      <View style={{ height: 3, backgroundColor: C.snowCap }} />
      <View style={{ flexDirection: 'row', marginTop: -1, paddingHorizontal: 6 }}>
        {BUMPS.map((b, i) => (
          <View key={i} style={{ flex: b, height: 2 + b * 4, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, backgroundColor: C.snowCap }} />
        ))}
      </View>
    </View>
  );
}
const BUMPS = [1.2, 0.7, 1, 1.4, 0.8, 1.1, 0.6, 1.3, 0.9, 1.2];
