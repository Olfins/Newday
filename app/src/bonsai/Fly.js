// Un petit mouvement qui se répète (ou une seule fois, puis onDone). Sur le web : Fly.web.js. Les réglages : frames.js.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

const EASE = { linear: Easing.linear, out: Easing.out(Easing.quad), inout: Easing.inOut(Easing.sin) };

export default function Fly({ style, move, dur, delay = 0, ease = 'linear', loop = true, back = false, onDone, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0); const to = (toValue) => Animated.timing(v, { toValue, duration: dur, easing: EASE[ease], useNativeDriver: true });
    const seq = Animated.sequence([Animated.delay(delay), to(1), ...(back ? [Animated.delay(delay), to(0)] : [])]), a = loop ? Animated.loop(seq) : seq;
    a.start(({ finished }) => { if (!loop && finished && onDone) onDone(); }); return () => a.stop();
  }, []);
  const of = (p, unit) => (Array.isArray(p) ? v.interpolate({ inputRange: p[0], outputRange: unit ? p[1].map((x) => x + unit) : p[1] }) : unit ? p + unit : p);
  const transform = [['x', 'translateX'], ['y', 'translateY'], ['rotate', 'rotate', 'deg'], ['scaleX', 'scaleX'], ['scaleY', 'scaleY']].filter(([k]) => move[k] != null).map(([k, name, unit]) => ({ [name]: of(move[k], unit) }));
  return <Animated.View pointerEvents="none" style={[style, { transform }, move.opacity != null ? { opacity: of(move.opacity) } : null]}>{children}</Animated.View>;
}
