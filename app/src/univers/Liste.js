// Les listes simples de « Univers » : le programme d'un jour et les tâches. Une ligne montre l'essentiel ; ses trois points ouvrent le reste
// (rappel, durée, modifier, supprimer). La logique est celle de components/today.js.
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { C, TYPES } from '../theme';
import { duration, hm } from '../dates';
import { dayItems, removeExam } from '../exams';
import { t, tn } from '../i18n';
import { removeEvent } from '../store';
import { visibleTodos } from '../stats';
import { findTask, newTask, toggleTask } from '../tasks';
import { ReminderPanel } from '../components/today';
import { Pop } from '../components/fx';
import { Ic } from './Icones';
import { Mot, NUM, Pastille, Rond, web } from './kit';

const Points = ({ open, label, onPress }) => <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={label} style={({ pressed }) => ({ width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : open ? 1 : 0.72 })}><Ic n={open ? 'close' : 'dots'} size={open ? 18 : 20} color={C.mu} /></Pressable>;
const Outils = ({ children, left }) => <View style={{ paddingLeft: left, paddingBottom: 12, gap: 8 }}>{children}</View>;
const Ligne = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
const TXT = { fontSize: 17, lineHeight: 23 };

// Ce qui est prévu un jour, dans l'ordre. T : aujourd'hui ; une fine ligne dorée dit où on en est. edit : on peut modifier (sinon, lire).
export function Programme({ S, update, T, k, openExam, edit = true, empty }) {
  const [open, setOpen] = useState(null), { ev, ex } = dayItems(S, k), now = hm(new Date());
  const all = [...ev, ...ex.map((x) => ({ t: x.n, ty: 'ex', x }))], past = (e) => k < T || (k === T && !!(e.e || e.s) && (e.e || e.s) <= now), at = k === T ? all.findIndex((e) => !past(e)) : -1;
  if (!all.length) return <Mot style={{ fontSize: 16, paddingVertical: 7 }}>{empty || t('Rien de prévu')}</Mot>;
  return all.map((e, i) => {
    const id = e.x ? 'x' + e.x.d + e.t + e.s : 'e' + e.i, on = open === id, gone = past(e), here = k === T && e.s && e.e && e.s <= now && now < e.e, type = TYPES.find((x) => x.id === (e.ty || 'au')) || TYPES[3];
    const when = e.s || (e.x ? t('Examen') : t('Journée'));
    return (
      <View key={id}>
        {i === at && i > 0 ? <View accessible accessibilityLabel={t('maintenant {h}', { h: now })} style={{ height: 1.5, borderRadius: 1, marginVertical: 2, backgroundColor: 'rgba(246,199,104,0.5)' }} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 }}>
          <Text numberOfLines={1} style={[TXT, NUM, { minWidth: 48, fontWeight: '500', color: gone ? C.mu : '#E6B962' }]}>{when}</Text>
          <Text style={[TXT, { flex: 1, color: gone ? C.mu : C.tx }]}>{e.t}{here ? <Text style={{ color: C.hi, fontSize: 14 }}>{'  ' + t('en cours')}</Text> : null}</Text>
          {edit ? <Points open={on} label={t('Options de {x}', { x: e.t })} onPress={() => setOpen(on ? null : id)} /> : null}
        </View>
        {on ? (
          <Outils left={62}>
            <Mot>{[e.s && e.e ? e.s + '–' + e.e : null, duration(e.s, e.e), t(type.label)].filter(Boolean).join(' · ')}</Mot>
            <Ligne>
              {e.x ? <Pastille n="pen" label={t('Modifier')} a11y={t('Modifier l’examen')} onPress={() => { setOpen(null); openExam(e.x); }} /> : null}
              <Pastille n="bin" label={t('Supprimer')} a11y={t('Supprimer {x}', { x: e.t })} onPress={() => { setOpen(null); update((s) => (e.x ? removeExam(s, e.x) : removeEvent(s, k, e.i))); }} />
            </Ligne>
          </Outils>
        ) : null}
      </View>
    );
  });
}
// Le temps déjà réservé ce jour-là (« 4 h 30 réservées »), ou rien.
export function reserved(S, k) {
  const { ev } = dayItems(S, k), m = ev.reduce((a, e) => { if (!e.s || !e.e) return a; const f = (v) => +v.slice(0, 2) * 60 + +v.slice(3, 5); return a + Math.max(0, f(e.e) - f(e.s)); }, 0); if (!m) return '';
  return t('{d} réservées', { d: [m >= 60 ? Math.floor(m / 60) + ' ' + t('h') : '', m % 60 ? (m % 60) + ' ' + t('min') : ''].filter(Boolean).join(' ') });
}

// Une case à cocher : carrée, en creux dans le bois ; cochée, un petit carreau d'or.
export const Case = ({ on }) => (
  <Pop on={on} style={{ width: 21, height: 21, borderRadius: 6, borderWidth: on ? 0 : 1.6, borderColor: '#B2966E', backgroundColor: on ? C.pri : 'rgba(12,8,6,0.18)', alignItems: 'center', justifyContent: 'center' }}>{on ? <Ic n="ok" size={17} w={2.6} color="#3A210B" /> : null}</Pop>
);
export function Taches({ S, update, T, rem }) {
  const [v, setV] = useState(''), [open, setOpen] = useState(null), list = visibleTodos(S, T);
  const add = () => { const x = v.trim(); if (!x) return; update((s) => s.t.push(newTask(x, T))); setV(''); };
  return (
    <View>
      {list.map(({ t: k, i }) => {
        const on = open === k.id, done = !!k.x;
        return (
          <View key={k.id || i}>
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
              <Pressable onPress={() => update((s) => toggleTask(s, k.id, T))} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={k.t}
                style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 2, minHeight: 44, opacity: pressed ? 0.65 : 1 })}>
                <Case on={done} />
                <Text style={[TXT, { flex: 1, color: done ? C.mu : C.tx, textDecorationLine: done ? 'line-through' : 'none' }]}>{k.t}</Text>
              </Pressable>
              {k.r && !done ? <View accessible accessibilityLabel={t('Rappel')}><Ic n="bell" size={18} color={C.hi} /></View> : null}
              <Points open={on} label={t('Options de {x}', { x: k.t })} onPress={() => setOpen(on ? null : k.id)} />
            </View>
            {on ? (
              <Outils left={26}>
                {done ? null : <ReminderPanel tk={k} update={update} rem={rem} onClose={() => setOpen(null)} />}
                <View style={{ paddingLeft: 13 }}><Ligne><Pastille n="bin" label={t('Supprimer')} a11y={t('Supprimer {x}', { x: k.t })} onPress={() => { setOpen(null); update((s) => { const j = findTask(s.t, k.id); if (j >= 0) s.t.splice(j, 1); }); }} /></Ligne></View>
              </Outils>
            ) : null}
          </View>
        );
      })}
      {/* (toujours là : écrire une tâche ne demande pas d'ouvrir une fenêtre) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44, paddingLeft: 2 }}>
        <Ic n="plus" size={21} color={C.mu} />
        <TextInput value={v} onChangeText={setV} onSubmitEditing={add} blurOnSubmit={false} returnKeyType="done" placeholder={t('Ajouter une tâche')} placeholderTextColor={C.mu} accessibilityLabel={t('Ajouter une tâche')} maxFontSizeMultiplier={1.4}
          style={[TXT, { flex: 1, minWidth: 0, height: 44, color: C.tx, paddingVertical: 0 }, web && { outlineStyle: 'none', fontFamily: C.body }]} />
        {v.trim() ? <Pastille label={t('Ajouter')} onPress={add} /> : null}
      </View>
    </View>
  );
}
