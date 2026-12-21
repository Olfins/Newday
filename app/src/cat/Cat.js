// Affiche le chat dessiné par draw.js. Redessiné seulement quand son apparence ou son état change.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BOX, catSvg, HEAD_BOX } from './draw';

// size : hauteur en points ; head : seulement la tête ; label : texte lu par le lecteur d'écran.
export default React.memo(function Cat({ look, state, size = 160, head, label }) {
  const key = JSON.stringify([look, state, head]);
  const xml = useMemo(() => catSvg(look, state, { box: head ? HEAD_BOX : BOX, shadow: !head }), [key]);
  const [, , w, h] = (head ? HEAD_BOX : BOX).split(' ').map(Number);
  return (
    <View pointerEvents="none" accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label}>
      <SvgXml xml={xml} width={(size * w) / h} height={size} />
    </View>
  );
}, (a, b) => a.size === b.size && a.head === b.head && a.label === b.label && JSON.stringify([a.look, a.state]) === JSON.stringify([b.look, b.state]));
