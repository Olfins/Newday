// Affiche le chat dessiné par draw.js. Redessiné seulement quand son apparence ou son état change.
// Sur le web, le dessin (le même SVG) est confié tel quel au navigateur : bien plus rapide quand il change de
// pose (react-native-svg en ferait des centaines de composants React, à chaque fois).
import React, { useMemo } from 'react';
import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BOX, catSvg, HEAD_BOX } from './draw';

const web = Platform.OS === 'web';
const RAW = web;

// size : hauteur en points ; head : seulement la tête ; label : texte lu par le lecteur d'écran.
export default React.memo(function Cat({ look, state, size = 160, head, label }) {
  const key = JSON.stringify([look, state, head]);
  const xml = useMemo(() => catSvg(look, state, { box: head ? HEAD_BOX : BOX, shadow: !head }), [key]);
  const [, , w, h] = (head ? HEAD_BOX : BOX).split(' ').map(Number);
  const width = (size * w) / h;
  // (la taille n'est pas dans le texte : un chat qui change de taille ne fait pas relire tout son dessin au navigateur)
  const html = useMemo(() => (RAW ? { __html: xml.replace('<svg ', '<svg width="100%" height="100%" style="display:block" ') } : null), [xml]);
  return (
    <View pointerEvents="none" accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label}>
      {RAW ? <div style={{ width, height: size }} dangerouslySetInnerHTML={html} /> : <SvgXml xml={xml} width={width} height={size} />}
    </View>
  );
}, (a, b) => a.size === b.size && a.head === b.head && a.label === b.label && JSON.stringify([a.look, a.state]) === JSON.stringify([b.look, b.state]));
