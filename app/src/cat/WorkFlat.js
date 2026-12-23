// Le chat à son pupitre, dessiné à plat (work.js, quatre images par activité) : là où la 3D n'est pas possible (Cat.web.js).
// Il tient dans la même place que la scène en volume (shots.js). « Réduire les animations » : une seule image.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import CatFlat from './CatFlat';
import { colorsOf } from './catalog';
import { BOX } from './draw';
import { placeOf } from './shots';
import { FRAMES, workSvg } from './work';
import { useReduceMotion } from '../motion';

const [, , BW, BH] = BOX.split(' ').map(Number);

export default function WorkFlat({ look, state, view, size = 160, label }) {
  const calm = useReduceMotion(), [f, setF] = useState(0);
  useEffect(() => {
    if (calm) return undefined;
    const id = setInterval(() => setF((x) => (x + 1) % FRAMES), 420);
    return () => clearInterval(id);
  }, [calm]);
  const fur = colorsOf(look).base, frames = useMemo(() => Array.from({ length: FRAMES }, (_, i) => workSvg(view, i, fur)), [view, fur]);
  const { w, h } = placeOf(view, size), bw = (h * BW) / BH;
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: w, height: h, alignItems: 'center' }}>
      <CatFlat look={look} state={state} size={h} />
      <View pointerEvents="none" style={{ position: 'absolute', left: (w - bw) / 2, top: 0 }}>
        <SvgXml xml={frames[calm ? 1 : f]} width={bw} height={h} />
      </View>
    </View>
  );
}
