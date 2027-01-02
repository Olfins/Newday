// La vitrine des collections (collections.js), dans la boutique (Shop.js) et dans l'essayage (TryOutfit.js) : les boutons des
// groupes, le bandeau d'une collection, avec ses tenues portées par ton chat, et le titre d'une partie parmi ses articles.
import React from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { BoardIcon, ChevronIcon, CrownIcon } from '../components/icons';
import { COLL_TAB, wearing } from './collections';
import Cat from './Cat';

const art = (id, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 112" preserveAspectRatio="none"><defs>${defs(id)}</defs>${body(id)}</svg>`;
// L'ambiance de chaque collection, la même dans les quatre designs de l'app : son fond, ses filets, son accent (et l'encre posée dessus), ses
// textes, son logo, et le décor derrière ses tenues.
const AIRS = {
  // La nuit et l'or : une lumière chaude derrière eux, comme à la fête du Mini-boss (Party.js).
  boss: {
    Icon: CrownIcon, bg: '#1B140E', line: 'rgba(217,176,90,0.42)', on: '#E0B23E', ink: '#2A2230', head: '#F0D69A', text: '#F6EEDC', soft: 'rgba(246,238,220,0.8)',
    art: (id) => art(id, (x) => `<radialGradient id="ndb-${x}" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#F0CF86" stop-opacity=".66"/><stop offset=".5" stop-color="#B9853A" stop-opacity=".32"/><stop offset="1" stop-color="#1B140E" stop-opacity="0"/></radialGradient>`, (x) => `<rect width="140" height="112" fill="url(#ndb-${x})"/>`),
  },
  // Le skatepark en fin d'après-midi : le béton, la craie, deux autocollants.
  skater: {
    Icon: BoardIcon, bg: '#33383B', line: 'rgba(240,238,228,0.30)', on: '#C6E24C', ink: '#1E2414', head: '#F6F3EA', text: '#F6F3EA', soft: 'rgba(246,243,234,0.82)',
    art: (id) => art(id, (x) => `<linearGradient id="nds-${x}" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#8E8A82"/><stop offset=".55" stop-color="#5E6163"/><stop offset="1" stop-color="#33383B"/></linearGradient><radialGradient id="ndt-${x}" cx=".18" cy=".1" r=".8"><stop offset="0" stop-color="#F2B36B" stop-opacity=".55"/><stop offset="1" stop-color="#F2B36B" stop-opacity="0"/></radialGradient>`,
      (x) => `<rect width="140" height="112" fill="url(#nds-${x})"/><path d="M0 38H140M52 38V0M0 74 Q34 78 62 96 T140 104V112H0Z" stroke="#2A2E31" stroke-opacity=".35" stroke-width=".8" fill="#2A2E31" fill-opacity=".22"/><rect width="140" height="112" fill="url(#ndt-${x})"/><g fill="none" stroke="#F6F3EA" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85"><path d="M7 21 11.500 10 16 21 5 14H18.500L7 21.500"/><path d="M58 9.500q5 5 11 0M61 6.500q3.500 6.500 0 9M66 6.500q3.500 6 .5 9M58 9.500l-4-3.500v7.500l4-3.500"/><path d="M121 13c4-5 10-2 9 3s-9 6-10 0 7-7 8.500-2.500"/><path d="M4 60l5 4-5 4M125 58l4 4M129 58l-4 4"/></g><circle cx="104" cy="9" r="5.500" fill="#C6E24C"/><path d="M104 11.900c-1.900 0-2.800-.8-2.800-1.700 0-1 1.400-1.900 2.800-1.900s2.800.9 2.800 1.900c0 .9-.9 1.700-2.800 1.700z" fill="#1E2414"/><path d="M101.600 7.600a.8.8 0 1 0 .1 0zM103.200 6.200a.8.8 0 1 0 .1 0zM104.900 6.200a.8.8 0 1 0 .1 0zM106.500 7.600a.8.8 0 1 0 .1 0z" fill="#1E2414"/><path d="M36 8.500l1.500 3.100 3.400.5-2.500 2.400.6 3.400-3-1.600-3 1.600.6-3.400L31.100 12.100l3.400-.5z" fill="#E4472F"/>`),
  },
};
export const airOf = (g) => AIRS[g] || AIRS.boss;

// Les boutons des groupes : en ligne (la boutique, un grand écran), ou en colonne au bout de la bande des articles (column).
export function Groups({ list, value, onPick, column, style }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={t(COLL_TAB.label)} style={[{ flexDirection: column ? 'column' : 'row', gap: column ? 4 : 8 }, style]}>
      {list.map((g) => {
        const { Icon, ...a } = airOf(g.id), on = g.id === value;
        return (
          <Pressable key={g.id} onPress={() => onPick(g.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={({ pressed }) => ({ ...(column ? { width: 58, height: 40 } : { flex: 1, minHeight: 44 }), flexDirection: column ? 'column' : 'row', gap: column ? 1 : 7, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: on ? a.on : a.line, backgroundColor: on ? a.on : a.bg, opacity: pressed ? 0.75 : 1 })}>
            <Icon size={column ? 15 : 17} color={on ? a.ink : a.on} /><Text numberOfLines={1} style={{ color: on ? a.ink : a.head, fontWeight: '700', fontSize: column ? 11 : 14 }}>{t(g.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// c : ce qu'il montre (une partie de Boss, ou toute une collection) ; g : son groupe ; n : ses articles pas encore à toi ; open : déplié ;
// onPress : le déplier (rien : tout est à toi).
export const Banner = React.memo(function Banner({ c, g, n, look, stage, open, onPress }) {
  const { width } = useWindowDimensions(), size = width >= 520 ? 132 : width >= 390 ? 108 : 98, w = Math.round((size * 152) / 196), over = Math.round(w * 0.26), a = airOf(g);
  const said = !n ? t('À toi : elle t’attend dans ton inventaire.') : c.id === 'miniboss' ? t('Offerte au Mini-boss') : tn(n, 'Voir l’article', 'Voir les {n} articles');
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityState={{ expanded: !!open, disabled: !onPress }} accessibilityLabel={[t(c.label), t(c.desc), said].map((x) => x.replace(/\.$/, '')).join('. ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: a.bg, borderWidth: 1, borderColor: open ? a.on : a.line, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 2 * w - over + 6, height: size + 14, flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 3, paddingBottom: 5 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><SvgXml xml={a.art(c.id)} width="100%" height="100%" preserveAspectRatio="none" /></View>
        {c.looks.map((ids, i) => <View key={i} style={{ width: w, marginLeft: i ? -over : 0 }}><Cat look={look} state={{ stage, wear: wearing(ids) }} size={size} /></View>)}
      </View>
      <View style={{ flex: 1, minWidth: 0, paddingVertical: 10, paddingLeft: 6, paddingRight: 12 }}>
        <Text style={{ fontFamily: C.serif, color: a.head, fontSize: 16, lineHeight: 20 }}>{t(c.label)}</Text>
        <Text style={{ color: a.soft, fontSize: 12, lineHeight: 16, marginTop: 3 }}>{t(c.desc)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Text style={{ flexShrink: 1, color: a.text, fontSize: 12, fontWeight: '700' }}>{said}</Text>
          {onPress ? <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronIcon size={15} color={a.text} /></View> : null}
        </View>
      </View>
    </Pressable>
  );
});

// Le titre d'une partie (g : son groupe) : une ligne au-dessus de ses articles (wide), ou une étiquette dans la bande qui défile.
export const TITLE = [112, 26];
export function Title({ c, g, wide, h }) {
  const { Icon, ...a } = airOf(g);
  if (wide) return (
    <View accessibilityRole="header" style={{ width: '100%', height: TITLE[1], flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon size={14} /><Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: 16 }}>{t(c.label)}</Text><View style={{ flex: 1, minWidth: 12, height: 1, backgroundColor: C.line }} />
    </View>
  );
  return (
    <View accessibilityRole="header" style={{ width: TITLE[0], height: h, borderRadius: 12, backgroundColor: a.bg, borderWidth: 1, borderColor: a.line, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 5 }}>
      <Icon size={16} /><Text numberOfLines={3} style={{ fontFamily: C.serif, color: a.head, fontSize: 12, lineHeight: 15, textAlign: 'center' }}>{t(c.label)}</Text>
    </View>
  );
}
