// Le chat dessiné à plat (draw.js) : là où la 3D n'est pas possible (Cat.web.js), et dans la pièce en images.
// Redessiné seulement quand son apparence ou son état change.
// Sur le web, le dessin (le même SVG) est confié tel quel au navigateur : bien plus rapide quand il change de
// pose (react-native-svg en ferait des centaines de composants React, à chaque fois).
import React, { useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BOX, catSvg, HEAD_BOX } from './draw';
import { placeOf } from './shots';

const RAW = Platform.OS === 'web';
// Les cadrages de shots.js, avec ce dessin : [sa hauteur, son haut (dans un cadre haut de 1), seulement la tête].
const HEAD = [0.93, 0.035, true], BODY = [0.88, 0.06];
const CROPS = { full: [1, 0], head: [1, 0, true], eyes: [1, 0, true], ears: [1, 0, true], tail: [1, 0], sleep: [2.1, -1.1], hat: HEAD, glasses: HEAD, suit: BODY, bag: BODY, sacoche: BODY, tote: BODY, legs: [1.455, -0.564], feet: [1.727, -0.89], neck: [1.36, -0.04], top: [1.41, -0.055] };
export const viewOf = ({ view, head, state }) => view || (head ? 'head' : state && state.pose === 'sleep' ? 'sleep' : 'full');

// Les mêmes réglages que Cat.js. real : à sa vraie taille (dans sa pièce) ; seul sur un écran, un petit remplit un peu mieux son cadre.
export default React.memo(function CatFlat(P) {
  const { look, state, size = 160, label, real, onReady } = P, name = viewOf(P), [tall, top, head] = CROPS[name] || CROPS.full, { w, h } = placeOf(name, size), box = head ? HEAD_BOX : BOX;
  const key = JSON.stringify([look, state, !!head]), xml = useMemo(() => catSvg(look, state, { box, shadow: !head, fit: real ? 'real' : state && state.work ? 'work' : head ? 'head' : name === 'full' || name === 'sleep' ? 'full' : 'near' }), [key]);
  const [, , bw, bh] = box.split(' ').map(Number), height = h * tall, width = (height * bw) / bh;
  // (la taille n'est pas dans le texte : un chat qui change de taille ne fait pas relire tout son dessin au navigateur)
  const html = useMemo(() => (RAW ? { __html: xml.replace('<svg ', '<svg width="100%" height="100%" style="display:block" ') } : null), [xml]);
  useEffect(() => { if (onReady) onReady(); }, []);
  return (
    <View pointerEvents="none" accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: w, height: h, overflow: tall > 1 ? 'hidden' : 'visible' }}>
      <View style={{ position: 'absolute', left: (w - width) / 2, top: top * h, width, height }}>
        {RAW ? <div style={{ width, height }} dangerouslySetInnerHTML={html} /> : <SvgXml xml={xml} width={width} height={height} />}
      </View>
    </View>
  );
}, (a, b) => a.size === b.size && a.head === b.head && a.view === b.view && a.label === b.label && JSON.stringify([a.look, a.state]) === JSON.stringify([b.look, b.state]));
