// La pièce à l'écran, en trois couches : le paysage derrière la vitre (vivant), la pièce (fixe), le chat.
// Les positions viennent de roomArt.js, en unités du dessin ; on les met à l'échelle de l'écran ici.
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Landscape, specialOf, WindowLife } from '../bonsai/Window';
import { useReduceMotion } from '../motion';
import { t } from '../i18n';
import Cat from './Cat';
import { SPOTS } from './home';
import { ambient, CAT_AT, catScale, GLASS_BOX, H, pr, roomSvg, W } from './roomArt';

const Drawing = React.memo(SvgXml); // la pièce n'est relue que si son dessin change

// home : voir homeOf ; cat : { look, state } ou null ; say : la bulle ; onPet : caresse ;
// spots : [{ id, on, label, onPress }], les emplacements à toucher ; still : sans vie ni geste (boutique).
export default function Room({ home, phase, cat, say, petLabel, onPet, spots, still, style }) {
  const [w, setW] = useState(0);
  const [burst, setBurst] = useState(null);
  const calm = useReduceMotion(), key = useRef(0);
  const { land, hat, neck, top, glasses, ...rest } = home; // rest : ce qui change le dessin de la pièce
  const xml = useMemo(() => roomSvg(home, phase), [JSON.stringify(rest), phase]);
  const k = w / W, at = CAT_AT[phase], s = catScale(at.z), [cx, cy] = pr(at.x, at.y, at.z);
  const tall = at.pose === 'sleep' ? 62 : at.pose === 'sit' ? 146 : 168, wide = at.pose === 'sleep' ? 100 : 90;
  const glass = { position: 'absolute', left: GLASS_BOX.x * k, top: GLASS_BOX.y * k, width: GLASS_BOX.w * k, height: GLASS_BOX.h * k };
  const g = (GLASS_BOX.h * k) / 165; // une unité du paysage (86 × 165), centré dans la vitre
  const left = cx < W / 2, tail = Math.max(6, Math.min(36, (left ? cx * k : w - cx * k) - 14));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ width: '100%', aspectRatio: W / H, borderRadius: 16, overflow: 'hidden', backgroundColor: '#2B4438' }, style]}>
      {w ? <>
        <View style={[glass, { overflow: 'hidden' }]} pointerEvents="none">
          <View style={{ position: 'absolute', left: (GLASS_BOX.w * k - 86 * g) / 2, top: 0, width: 86 * g, height: 165 * g }}>
            <Landscape id={land} phase={phase} width={86 * g} still={!!(still || calm)} />
            {still || calm ? null : <WindowLife id={land} phase={phase} s={g} burst={burst} onBurstEnd={() => setBurst(null)} />}
          </View>
        </View>
        <View style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none"><Drawing xml={xml} width={w} height={(w * H) / W} /></View>
        {still || spots || calm ? null : (
          <Pressable style={glass} accessibilityRole="button" accessibilityLabel={t('Regarder par la fenêtre')}
            onPress={() => { if (!burst) setBurst({ key: ++key.current, type: specialOf(land, phase) }); }} />
        )}
        {cat ? (
          <View style={{ position: 'absolute', left: (cx - 76 * s) * k, top: (cy - 186 * s) * k, opacity: spots ? 0.45 : 1 }} pointerEvents="none">
            <Cat look={cat.look} state={{ ...cat.state, pose: at.pose, amb: ambient(phase) }} size={196 * s * k} />
          </View>
        ) : null}
        {cat && onPet && !spots ? (
          <Pressable onPress={onPet} accessibilityRole="button" accessibilityLabel={petLabel}
            style={{ position: 'absolute', left: (cx - (wide / 2) * s) * k, top: (cy - tall * s) * k, width: wide * s * k, height: Math.max(44, tall * s * k) }} />
        ) : null}
        {cat && say && !spots ? (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: (H - cy + tall * s + 9) * k, maxWidth: '64%', ...(left ? { left: Math.max(8, cx * k - 42) } : { right: Math.max(8, w - cx * k - 42) }) }}>
            <View style={{ position: 'absolute', bottom: -4, [left ? 'left' : 'right']: tail, width: 11, height: 11, backgroundColor: '#F6EEDC', transform: [{ rotate: '45deg' }] }} />
            <View style={{ backgroundColor: '#F6EEDC', borderRadius: 14, paddingVertical: 7, paddingHorizontal: 11 }}>
              <Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{say}</Text>
            </View>
          </View>
        ) : null}
        {(spots || []).map((p) => {
          const sp = SPOTS[p.id], [x, y] = pr(sp.x, sp.y, sp.z) // le cercle se pose au pied de l'objet, sans le cacher;
          return (
            <Pressable key={p.id} onPress={p.onPress} accessibilityRole="button" accessibilityState={{ selected: !!p.on }} accessibilityLabel={p.label}
              style={({ pressed }) => ({
                position: 'absolute', left: Math.max(2, Math.min(w - 46, x * k - 22)), top: Math.min((w * H) / W - 46, y * k - 30), width: 44, height: 44, borderRadius: 22,
                borderWidth: 2, borderStyle: p.on ? 'solid' : 'dashed', borderColor: '#F0D69A', backgroundColor: p.on ? 'rgba(240,214,154,0.28)' : 'rgba(10,20,16,0.42)', opacity: pressed ? 0.6 : 1,
              })} />
          );
        })}
      </> : null}
    </View>
  );
}
