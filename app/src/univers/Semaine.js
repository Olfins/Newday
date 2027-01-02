// L'écran Semaine de « Univers » : sept jours, sept fleurs de vitrail. Toucher un jour ouvre son détail juste dessous, pour cocher un oubli ;
// aujourd'hui, sur son ruban de velours, mène à l'écran Jour. Le reste (chiffres, score, grille, habitudes) vient de screens/Week.js.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { addDays, cap, fmt, mondayOf, toDate, weekOf } from '../dates';
import { dayItems } from '../exams';
import { t, tn } from '../i18n';
import { Card } from '../components/ui';
import { Rise } from '../components/fx';
import DayPanel from '../components/DayPanel';
import Week from '../screens/Week';
import Fleur from './Fleur';
import { NUM, ombre, Pastille, Tete, Titre, velours } from './kit';
import { dayOf } from './vitrail';

const two = (days) => { const f = (k) => fmt(k, { day: 'numeric', month: 'long' }); return [t('Du {a}', { a: f(days[0]) }), t('au {b}', { b: f(days[6]) })]; };
// Ce qui est prévu, en deux lignes au plus : « Café avec Léa, 15:00 ».
export function plans(S, k, most = 2) {
  const { ev, ex } = dayItems(S, k), all = [...ev, ...ex.map((x) => ({ t: x.n }))].map((e) => e.t + (e.s ? ', ' + e.s : ''));
  return all.length <= most ? all : [...all.slice(0, most - 1), tn(all.length - most + 1, '+ {n} autre', '+ {n} autres')];
}

export default function Semaine(p) {
  const { S, T, side, small, wide, setTab, openSettings, banner } = p, insets = useSafeAreaInsets(), [off, setOff] = useState(0), [sel, setSel] = useState(null);
  const days = weekOf(addDays(mondayOf(T), 7 * off)), go = (n) => { setOff(off + n); setSel(null); }, lines = two(days);
  const list = days.map((k, i) => {
    const d = dayOf(S, k, T), now = k === T, on = sel === k, what = plans(S, k, now ? 3 : 2), count = d.kind === 'day' ? t('{a} sur {b}', { a: d.done, b: d.n }) : null;
    const state = d.kind === 'off' ? t('Jour off') : d.kind === 'away' ? t('Habitudes en vacances') : null, text = [state, ...what].filter(Boolean), name = cap(fmt(k, { weekday: 'long' })) + ' ' + toDate(k).getDate();
    return (
      <Rise key={k} i={i}>
        <Pressable onPress={() => (now ? setTab('day') : setSel(on ? null : k))} accessibilityRole="button" accessibilityState={now ? undefined : { expanded: on }}
          accessibilityLabel={[now ? t('Aujourd’hui') : null, name, count ? count + ' ' + t('habitudes') : null, ...(text.length ? text : [t('Rien de prévu')])].filter(Boolean).join(', ')}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 92, paddingVertical: 12, marginHorizontal: -12, paddingHorizontal: 12, borderRadius: 22, opacity: pressed ? 0.75 : 1 }, on && { backgroundColor: 'rgba(245,217,174,0.07)' }, now && velours('linear-gradient(rgba(20,6,8,0.18),rgba(20,6,8,0.3))'), now && ombre('0 8px 20px rgba(0,0,0,0.35)')]}>
          <Fleur kind={d.kind} n={d.n} done={d.done} size={small ? 56 : 62} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Titre aria-level={2} numberOfLines={1}>{name}</Titre>
            {(text.length ? text : [t('Rien de prévu')]).map((x, j) => <Text key={j} numberOfLines={1} style={{ color: now ? '#F8DCB4' : C.mu, fontSize: 16, lineHeight: 20.5 }}>{x}</Text>)}
          </View>
          {count ? <Text style={[{ fontSize: 15.5, color: now ? '#FBE3BC' : '#E6B962' }, NUM]}>{count}</Text> : null}
        </Pressable>
        {on ? <Card style={{ marginTop: 4, marginBottom: 10 }}><DayPanel {...p} k={k} bare /></Card> : null}
      </Rise>
    );
  });
  return (
    <View style={{ width: '100%', maxWidth: wide ? 1100 : 560, alignSelf: 'center', paddingHorizontal: side, paddingTop: Math.max(insets.top, 24) + 20, gap: 14 }}>
      <Tete lines={lines} said={lines.join(' ')} small={small || lines[0].length > 15} onSettings={() => openSettings()} back={{ label: t('Semaine précédente'), go: () => go(-1) }} next={{ label: t('Semaine suivante'), go: () => go(1) }} />
      {banner}
      {off ? <Pastille label={t('Cette semaine')} onPress={() => go(-off)} style={{ alignSelf: 'flex-start' }} /> : null}
      <View style={wide ? { flexDirection: 'row', gap: 40, alignItems: 'flex-start' } : { gap: 20 }}>
        <View style={wide ? { flex: 1, minWidth: 0 } : null}>{list}</View>
        <View style={wide ? { flex: 1, minWidth: 0 } : null}><Week {...p} bare off={off} wide={false} /></View>
      </View>
    </View>
  );
}
