// Le chat au travail pendant le pomodoro : assis derrière son pupitre, habillé comme dans sa pièce,
// il fait l'activité tirée pour cette séance (voir work.js). « Réduire les animations » : une seule image.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import Cat from './Cat';
import { catOf, colorsOf, lookOf } from './catalog';
import { BOX } from './draw';
import { homeOf, wearOf } from './home';
import { catState, drawState } from './state';
import { FRAMES, workOf, workSvg } from './work';
import { useReduceMotion } from '../motion';

const [, , BW, BH] = BOX.split(' ').map(Number);

export default function WorkCat({ S, T, task, size = 150, label }) {
  const calm = useReduceMotion(), [f, setF] = useState(0);
  useEffect(() => {
    if (calm) return undefined;
    const id = setInterval(() => setF((x) => (x + 1) % FRAMES), 420);
    return () => clearInterval(id);
  }, [calm]);
  const cat = catOf(S), look = cat ? cat.look : lookOf(null), fur = colorsOf(look).base, id = workOf(task);
  const st = cat && T ? drawState(catState(S, T)) : {};
  const state = { ...st, pose: 'sit', mood: 'calm', wear: wearOf(homeOf(S)) };
  const frames = useMemo(() => Array.from({ length: FRAMES }, (_, i) => workSvg(id, i, fur)), [id, fur]);
  const w = (size * BW) / BH;
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: w, height: size }}>
      <Cat look={look} state={state} size={size} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
        <SvgXml xml={frames[calm ? 1 : f]} width={w} height={size} />
      </View>
    </View>
  );
}
