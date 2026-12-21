// Nom d'une habitude, suivi d'un bouton « ⋯ » qui ouvre deux icônes : crayon (renommer)
// et poubelle rouge (supprimer), avec entre les deux un parasol (mettre en vacances / reprendre,
// voir src/pause.js) quand T, la date du jour, est donné.
// L'icône de la catégorie, dans le même menu, ouvre le choix de la catégorie.
// Le renommage garde l'historique : les jours cochés et les séries suivent l'id, pas le nom.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { removeHabit, renameHabit } from '../store';
import { pausedNow, togglePause } from '../pause';
import { Field, Row } from './ui';
import { CheckIcon, CloseIcon, UmbrellaIcon } from './icons';
import { CategoryIcon, CategoryModal } from './CategoryPicker';

export const DotsIcon = ({ size = 16, color = C.mu }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx={5} cy={12} r={2} /><Circle cx={12} cy={12} r={2} /><Circle cx={19} cy={12} r={2} />
  </Svg>
);

const PencilIcon = ({ size = 16, color = C.tx }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" /><Path d="M14.5 5.5l3 3" />
  </Svg>
);

const TrashIcon = ({ size = 16, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 7h16" /><Path d="M9 7V4h6v3" /><Path d="M6 7l1 13h10l1-13" /><Path d="M10 11v6M14 11v6" />
  </Svg>
);

// Bouton rond avec une icône (le nom n'est lu que par les lecteurs d'écran).
const IconBtn = ({ children, onPress, a11y, danger, on }) => (
  <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={a11y}
    style={({ pressed }) => ({ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? C.red : on ? C.acc : C.field, opacity: pressed ? 0.7 : 1 })}>
    {children}
  </Pressable>
);
// h : l'habitude ; textStyle : le style du nom ; editing / setEditing : l'habitude en cours de renommage ;
// T : aujourd'hui (date à laquelle commence ou s'arrête la pause).
export default function HabitName({ h, update, textStyle, editing, setEditing, T }) {
  const [v, setV] = useState(h.n);
  const [menu, setMenu] = useState(false); // les choix Renommer / Supprimer sont ouverts
  const [cats, setCats] = useState(false); // choix de la catégorie ouvert
  useEffect(() => {
    if (!menu) return;
    const id = setTimeout(() => setMenu(false), 6000); // se referme tout seul
    return () => clearTimeout(id);
  }, [menu]);
  if (editing) {
    const save = () => {
      const n = v.trim();
      if (n && n !== h.n) update((s) => renameHabit(s, h.id, n));
      setEditing(false);
    };
    return (
      <Row style={{ flex: 1, gap: 6 }}>
        <Field value={v} onChangeText={setV} autoFocus selectTextOnFocus onSubmitEditing={save} onBlur={save}
          returnKeyType="done" maxLength={40} accessibilityLabel={t('Nouveau nom')}
          style={{ flex: 1, marginTop: 0, paddingVertical: 7 }} />
        <Pressable onPress={save} accessibilityRole="button" accessibilityLabel={t('Enregistrer')} hitSlop={8}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pri }}>
          <CheckIcon size={16} color={C.onPri} width={3} />
        </Pressable>
      </Row>
    );
  }
  return (
    <Row style={{ flex: 1, gap: 0, minWidth: 0 }}>
      <Text style={[{ flexShrink: 1 }, textStyle]} numberOfLines={1}>{h.n}</Text>
      {menu ? (
        <Row style={{ marginLeft: 8, gap: 6 }}>
          <IconBtn a11y={t('Renommer {x}', { x: h.n })} onPress={() => { setMenu(false); setV(h.n); setEditing(true); }}><PencilIcon size={15} /></IconBtn>
          <IconBtn a11y={t('Changer la catégorie de {x}', { x: h.n })} onPress={() => { setMenu(false); setCats(true); }}><CategoryIcon h={h} size={16} color={C.tx} /></IconBtn>
          {T ? (
            <IconBtn on={pausedNow(h, T)} a11y={pausedNow(h, T) ? t('Reprendre {x}', { x: h.n }) : t('Mettre {x} en vacances', { x: h.n })}
              onPress={() => { setMenu(false); update((s) => togglePause(s, h.id, T)); }}>
              <UmbrellaIcon size={16} color={pausedNow(h, T) ? C.onPri : C.tx} />
            </IconBtn>
          ) : null}
          <IconBtn a11y={t('Supprimer {x}', { x: h.n })} danger onPress={() => update((s) => removeHabit(s, h.id))}><TrashIcon size={15} /></IconBtn>
          <Pressable onPress={() => setMenu(false)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Fermer')}
            style={({ pressed }) => ({ padding: 4, opacity: pressed ? 0.5 : 0.8 })}>
            <CloseIcon size={14} color={C.mu} />
          </Pressable>
        </Row>
      ) : (
        <Pressable onPress={() => setMenu(true)} hitSlop={10}
          accessibilityRole="button" accessibilityLabel={t('Options de {x}', { x: h.n })}
          style={({ pressed }) => ({ marginLeft: 10, padding: 4, opacity: pressed ? 0.5 : 0.8 })}>
          <DotsIcon size={16} />
        </Pressable>
      )}
      <View style={{ flex: 1 }} />
      <CategoryModal h={h} visible={cats} onClose={() => setCats(false)} update={update} />
    </Row>
  );
}
