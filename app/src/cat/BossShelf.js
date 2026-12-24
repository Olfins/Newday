// La vitrine des collections Boss (boss.js), dans la boutique (Shop.js) et dans l'essayage (TryOutfit.js) : le bandeau d'une
// collection, avec ses deux tenues portées par ton chat, et le titre d'une collection parmi ses articles.
import React from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { ChevronIcon, CrownIcon } from '../components/icons';
import { wearing } from './boss';
import Cat from './Cat';

const GOLD = '#E0B23E', CREAM = '#F6EEDC', NIGHT = '#1B140E', LINE = 'rgba(217,176,90,0.42)';
// Une lumière chaude derrière eux, comme à la fête du Mini-boss (Party.js).
const light = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><radialGradient id="ndb-${id}" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#F0CF86" stop-opacity=".66"/><stop offset=".5" stop-color="#B9853A" stop-opacity=".32"/><stop offset="1" stop-color="#1B140E" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="url(#ndb-${id})"/></svg>`;

// c : la collection ; n : ses articles pas encore à toi ; open : dépliée ; onPress : la déplier (rien : elle est toute à toi).
export const Banner = React.memo(function Banner({ c, n, look, stage, open, onPress }) {
  const { width } = useWindowDimensions(), size = width >= 520 ? 132 : width >= 390 ? 108 : 98, w = Math.round((size * 152) / 196), over = Math.round(w * 0.26);
  const said = !n ? t('À toi : elle t’attend dans ton inventaire.') : c.id === 'miniboss' ? t('Offerte au Mini-boss') : tn(n, 'Voir l’article', 'Voir les {n} articles');
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityState={{ expanded: !!open, disabled: !onPress }} accessibilityLabel={[t(c.label), t(c.desc), said].map((x) => x.replace(/\.$/, '')).join('. ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: NIGHT, borderWidth: 1, borderColor: open ? GOLD : LINE, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 2 * w - over + 6, height: size + 14, flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 3, paddingBottom: 5 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><SvgXml xml={light(c.id)} width="100%" height="100%" preserveAspectRatio="none" /></View>
        {c.looks.map((ids, i) => <View key={i} style={{ width: w, marginLeft: i ? -over : 0 }}><Cat look={look} state={{ stage, wear: wearing(ids) }} size={size} /></View>)}
      </View>
      <View style={{ flex: 1, minWidth: 0, paddingVertical: 10, paddingLeft: 6, paddingRight: 12 }}>
        <Text style={{ fontFamily: C.serif, color: '#F0D69A', fontSize: 16, lineHeight: 20 }}>{t(c.label)}</Text>
        <Text style={{ color: 'rgba(246,238,220,0.8)', fontSize: 12, lineHeight: 16, marginTop: 3 }}>{t(c.desc)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Text style={{ flexShrink: 1, color: CREAM, fontSize: 12, fontWeight: '700' }}>{said}</Text>
          {onPress ? <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronIcon size={15} color={CREAM} /></View> : null}
        </View>
      </View>
    </Pressable>
  );
});

// Le titre d'une collection : une ligne au-dessus de ses articles (wide), ou une étiquette dans la bande qui défile.
export const TITLE = [98, 26];
export function Title({ c, wide, h }) {
  if (wide) return (
    <View accessibilityRole="header" style={{ width: '100%', height: TITLE[1], flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <CrownIcon size={14} /><Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: C.serif, color: C.tx, fontSize: 16 }}>{t(c.label)}</Text><View style={{ flex: 1, minWidth: 12, height: 1, backgroundColor: C.line }} />
    </View>
  );
  return (
    <View accessibilityRole="header" style={{ width: TITLE[0], height: h, borderRadius: 12, backgroundColor: NIGHT, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6 }}>
      <CrownIcon size={16} /><Text numberOfLines={3} style={{ fontFamily: C.serif, color: '#F0D69A', fontSize: 12, lineHeight: 15, textAlign: 'center' }}>{t(c.label)}</Text>
    </View>
  );
}
