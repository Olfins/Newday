// La neige du thème « Noël ».
// - Snow : les flocons qui tombent, en deux plans. Le plan « loin » passe derrière les cartes
//   (on le voit entre elles), le plan « près » passe devant, avec quelques gros flocons doux
//   et de rares cristaux qui tournent. Aucun des deux ne passe sur la barre d'onglets.
// - SnowCap : la neige posée en haut d'une carte. Chaque carte a sa propre congère.
// - TabSnow : la neige posée sur la barre d'onglets.
// Rien de tout cela ne bloque les touches.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Line, Path, Stop } from 'react-native-svg';
import { useReduceMotion } from '../motion';
import { C } from '../theme';

const native = Platform.OS !== 'web';

// Petit générateur pseudo-aléatoire : une même graine donne toujours la même congère.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Les flocons qui tombent ----------

function Flake({ x, size, dur, phase, sway, opacity, h, soft, crystal, spin }) {
  const v = useRef(new Animated.Value(phase)).current;
  useEffect(() => {
    let alive = true;
    // Le premier passage part de là où le flocon se trouve (phase), puis chaque flocon recommence en haut.
    const fall = (from) => {
      v.setValue(from);
      Animated.timing(v, { toValue: 1, duration: dur * (1 - from), easing: Easing.linear, useNativeDriver: native })
        .start(({ finished }) => { if (alive && finished) fall(0); });
    };
    fall(phase);
    return () => { alive = false; v.stopAnimation(); };
  }, []);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [-24, h + 24] });
  const translateX = v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] });
  if (crystal) {
    const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', spin + 'deg'] });
    return (
      <Animated.View style={{ position: 'absolute', left: x, top: 0, width: size, height: size, opacity, transform: [{ translateY }, { translateX }, { rotate }] }}>
        <Crystal size={size} />
      </Animated.View>
    );
  }
  return (
    <Animated.View style={{
      position: 'absolute', left: x, top: 0, width: size, height: size, borderRadius: size / 2,
      backgroundColor: C.snowFlake, opacity, transform: [{ translateY }, { translateX }],
      // Les gros flocons proches sont flous sur les bords, comme hors de la mise au point.
      ...(soft ? (native
        ? { shadowColor: '#FFFFFF', shadowOpacity: 0.8, shadowRadius: size * 0.7, shadowOffset: { width: 0, height: 0 } }
        : { boxShadow: `0 0 ${size * 0.9}px ${size * 0.25}px rgba(255,255,255,0.45)` }) : null),
    }} />
  );
}

// Un cristal de neige à six branches.
function Crystal({ size }) {
  const r = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`}>
      {[0, 60, 120].map((a) => {
        const rad = (a * Math.PI) / 180, dx = Math.cos(rad) * r * 0.92, dy = Math.sin(rad) * r * 0.92;
        return <Line key={a} x1={-dx} y1={-dy} x2={dx} y2={dy} stroke="#FFFFFF" strokeWidth={size * 0.08} strokeLinecap="round" />;
      })}
      {[0, 60, 120, 180, 240, 300].map((a) => {
        const rad = (a * Math.PI) / 180, k = r * 0.55, b = r * 0.28;
        const cx = Math.cos(rad) * k, cy = Math.sin(rad) * k;
        const p1 = rad + 0.9, p2 = rad - 0.9;
        return (
          <Path key={'b' + a} d={`M${cx + Math.cos(p1) * b} ${cy + Math.sin(p1) * b} L${cx} ${cy} L${cx + Math.cos(p2) * b} ${cy + Math.sin(p2) * b}`}
            stroke="#FFFFFF" strokeWidth={size * 0.06} strokeLinecap="round" fill="none" />
        );
      })}
    </Svg>
  );
}

// layer : 'far' (petits flocons lents, derrière les cartes) ou 'near' (gros flocons et cristaux, devant).
// bottomGap : la hauteur gardée libre en bas (la barre d'onglets), où la neige ne tombe pas.
export default function Snow({ layer = 'near', bottomGap = 0 }) {
  const { width, height } = useWindowDimensions();
  const still = useReduceMotion();
  const flakes = useMemo(() => {
    const far = layer === 'far';
    const count = far ? Math.round(Math.min(46, 24 + width / 30)) : Math.round(Math.min(16, 8 + width / 120));
    return Array.from({ length: count }, (_, i) => {
      if (far) {
        return {
          id: i, x: Math.random() * width, size: 1.4 + Math.random() * 1.8,
          dur: 16000 + Math.random() * 10000, phase: Math.random(), sway: 6 + Math.random() * 12,
          opacity: 0.25 + Math.random() * 0.3,
        };
      }
      // Devant : environ un flocon sur quatre est un cristal, les autres sont de gros flocons doux.
      const crystal = i % 4 === 1;
      return {
        id: i, x: Math.random() * width,
        size: crystal ? 9 + Math.random() * 5 : 3.5 + Math.random() * 2.5,
        dur: (crystal ? 13000 : 9000) + Math.random() * 6000, phase: Math.random(),
        sway: 14 + Math.random() * 22, opacity: crystal ? 0.5 + Math.random() * 0.2 : 0.55 + Math.random() * 0.25,
        soft: !crystal, crystal, spin: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 180),
      };
    });
  }, [width, layer]);
  // « Réduire les animations » activé : pas de neige qui tombe (la neige posée reste).
  if (still) return null;
  const h = Math.max(0, height - bottomGap);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h, overflow: 'hidden', ...(layer === 'near' ? { zIndex: 40 } : null) }}>
      {flakes.map((f) => <Flake key={f.id + '-' + width} {...f} h={h} />)}
    </View>
  );
}

// ---------- La neige posée ----------

// Le profil d'une congère : épaisseur de la neige en chaque point (0 à 1 en largeur).
// Une fine couche partout, quelques bosses de tailles différentes, plus mince vers les bords.
function drift(seed, n, { base, lumps, height, edge, max }) {
  const r = rng(seed);
  const bumps = Array.from({ length: lumps }, () => ({
    c: 0.06 + r() * 0.88, w: 0.035 + r() * 0.1, h: height * (0.35 + r() * 0.65),
  }));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    let y = base;
    for (const b of bumps) y += b.h * Math.exp(-((x - b.c) ** 2) / (2 * b.w * b.w));
    // Plus mince vers les bords, là où la carte s'arrondit.
    const e = Math.min(1, Math.min(x, 1 - x) / edge);
    pts.push([x, Math.min(max, y * (0.25 + 0.75 * Math.sin((e * Math.PI) / 2)))]);
  }
  return pts;
}

// Un tracé lisse à partir des points (courbes de Bézier par les milieux).
// flip : la neige monte au lieu de pendre (le bas est alors la ligne y = top).
function smooth(pts, w, flip, top) {
  const P = pts.map(([x, y]) => [x * w, flip ? top - y : y]);
  const f = (v) => v.toFixed(1);
  let d = ` L${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1];
    d += ` Q${f(x0)} ${f(y0)} ${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}`;
  }
  const [xl, yl] = P[P.length - 1];
  return d + ` L${f(xl)} ${f(yl)}`;
}

const W = 200; // largeur du dessin ; il s'étire sur toute la carte

// La neige posée en haut d'une carte : une congère qui pend un peu, avec son ombre bleutée
// et un reflet sur le dessus. hero : plus de neige, et parfois deux petits glaçons.
export function SnowCap({ hero }) {
  const seed = useMemo(() => (Math.random() * 1e9) | 0, []);
  const art = useMemo(() => {
    const H = hero ? 18 : 13;
    const pts = drift(seed, 40, { base: hero ? 3.4 : 2.6, lumps: hero ? 7 : 4 + (seed % 3), height: hero ? 10 : 7, edge: 0.12, max: H });
    const body = `M0 0${smooth(pts, W, false)} L${W} 0 Z`;
    const shade = `M0 0${smooth(pts.map(([x, y]) => [x, y + 1.6]), W, false)} L${W} 0 Z`;
    const r = rng(seed + 7);
    const icicles = [];
    if (hero) {
      // Des glaçons sous les endroits où la neige est la plus épaisse.
      const thick = pts.map((p, i) => [p[1], i]).filter(([, i]) => i > 4 && i < 36).sort((a, b) => b[0] - a[0]);
      for (const [y, i] of thick.slice(0, 8)) {
        if (icicles.length >= 2 || r() < 0.3) continue;
        if (icicles.some((k) => Math.abs(k.i - i) < 6)) continue;
        icicles.push({ i, x: (i / 40) * W, y: y - 0.4, len: 4 + r() * 4, w: 1.4 + r() * 1 });
      }
    }
    return { H: H + 9, body, shade, icicles };
  }, [seed, hero]);
  const g = 'snowcap' + seed;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: art.H }}>
      <Svg width="100%" height={art.H} viewBox={`0 0 ${W} ${art.H}`} preserveAspectRatio="none">
        <Defs>
          <SvgGradient id={g} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.97" />
            <Stop offset="0.6" stopColor="#F1F6FB" stopOpacity="0.94" />
            <Stop offset="1" stopColor="#D3E0EC" stopOpacity="0.9" />
          </SvgGradient>
        </Defs>
        {/* L'ombre bleutée sous le bord de la neige. */}
        <Path d={art.shade} fill="rgba(150,185,215,0.26)" />
        {art.icicles.map((k) => (
          <Path key={k.i} d={`M${k.x - k.w} ${k.y} Q${k.x - k.w * 0.3} ${k.y + k.len * 0.6} ${k.x} ${k.y + k.len} Q${k.x + k.w * 0.3} ${k.y + k.len * 0.6} ${k.x + k.w} ${k.y} Z`}
            fill="rgba(225,240,252,0.8)" />
        ))}
        <Path d={art.body} fill={`url(#${g})`} />
      </Svg>
    </View>
  );
}

// La neige posée sur le dessus de la barre d'onglets : une congère qui dépasse vers le haut,
// sur la partie droite de la barre, et s'amincit avant les bords arrondis.
export function TabSnow({ inset = 30 }) {
  const seed = useMemo(() => (Math.random() * 1e9) | 0, []);
  const art = useMemo(() => {
    const H = 13;
    const pts = drift(seed, 48, { base: 2, lumps: 7, height: 7, edge: 0.18, max: H - 0.5 });
    // Le bas suit le bord de la barre (y = H), le haut est fait de bosses.
    return { H, body: `M0 ${H}${smooth(pts, W, true, H)} L${W} ${H} Z` };
  }, [seed]);
  const g = 'tabsnow' + seed;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: inset, right: inset, top: -art.H + 1.5, height: art.H }}>
      <Svg width="100%" height={art.H} viewBox={`0 0 ${W} ${art.H}`} preserveAspectRatio="none">
        <Defs>
          <SvgGradient id={g} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.98" />
            <Stop offset="1" stopColor="#DCE7F1" stopOpacity="0.95" />
          </SvgGradient>
        </Defs>
        <Path d={art.body} fill={`url(#${g})`} />
      </Svg>
    </View>
  );
}
