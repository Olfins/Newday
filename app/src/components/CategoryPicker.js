// Le choix de la catégorie d'une habitude (obligatoire) et son icône.
// - CategoryIcon : l'icône devant le nom de l'habitude, dans les écrans Jour et Semaine ;
// - CategoryPicker : les cinq catégories côte à côte ;
// - SortHabits : au premier lancement après la mise à jour, une fenêtre pour trier les habitudes existantes.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { CATEGORIES, categoryOf, guessCategory, setCategory } from '../cat/categories';
import { Btn, Mu, Row, sheetBg } from './ui';
import { BrainIcon, DumbbellIcon, GlowFaceIcon, MoreIcon, PlateIcon } from './icons';

const ICONS = { sport: DumbbellIcon, tete: BrainIcon, repas: PlateIcon, soin: GlowFaceIcon, autre: MoreIcon };

export function CategoryIcon({ h, size = 18, color = C.acc, style }) {
  const c = categoryOf(h), I = ICONS[c];
  return <View style={style} accessible accessibilityLabel={t(CATEGORIES.find((x) => x.id === c).label)}><I size={size} color={color} /></View>;
}

// compact : les icônes seules (les noms restent lus par les lecteurs d'écran).
export function CategoryPicker({ value, onChange, compact, style }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Catégorie')} style={[{ flexDirection: 'row', gap: 6 }, style]}>
      {CATEGORIES.map((c) => {
        const on = value === c.id, I = ICONS[c.id];
        return (
          <Pressable key={c.id} onPress={() => onChange(c.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t(c.label)}
            style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: compact ? 44 : 62, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: on ? C.pri : C.field, borderWidth: 1, borderColor: on ? C.pri : C.line, opacity: pressed ? 0.7 : 1 })}>
            <I size={22} color={on ? C.onPri : C.tx} />
            {compact ? null : <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: on ? C.onPri : C.mu, fontSize: 11, fontWeight: '600', paddingHorizontal: 2 }}>{t(c.label)}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

// Changer la catégorie d'une habitude (depuis son menu « ⋯ »).
export function CategoryModal({ h, visible, onClose, update }) {
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, padding: 20, borderRadius: 24, ...sheetBg(), borderWidth: 1, borderColor: C.accLine }}>
          <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 20, fontWeight: C.titleW, marginBottom: 14 }}>{t('Catégorie de « {x} »', { x: h.n })}</Text>
          <CategoryPicker value={categoryOf(h)} onChange={(c) => { update((s) => setCategory(s, h.id, c)); onClose(); }} />
        </View>
      </View>
    </Modal>
  );
}

export function SortHabits({ S, update, visible, onLater }) {
  const [pick, setPick] = useState({});
  useEffect(() => {
    // Une proposition d'après le nom ; ce qui est déjà trié est gardé.
    if (visible) setPick(Object.fromEntries(S.h.map((h) => [h.id, categoryOf(h) === 'autre' ? guessCategory(h.n) : h.c])));
  }, [visible]);
  if (!visible) return null;
  const save = () => update((s) => { Object.entries(pick).forEach(([id, c]) => setCategory(s, id, c)); delete s.sortHabits; });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onLater}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 480, maxHeight: '88%', padding: 20, borderRadius: 24, ...sheetBg(), borderWidth: 1, borderColor: C.accLine }}>
          <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.ti || C.tx, fontSize: 24, fontWeight: C.titleW }}>{t('Trie tes habitudes')}</Text>
          <Mu style={{ marginTop: 6 }}>{t('Chaque habitude a maintenant une catégorie : ton chat y réagira. Vérifie celles que je propose.')}</Mu>
          <ScrollView style={{ marginTop: 6, flexShrink: 1 }}>
            {S.h.map((h) => (
              <View key={h.id} style={{ marginTop: 14 }}>
                <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text numberOfLines={1} style={{ color: C.tx, fontSize: 15, flex: 1 }}>{h.n}</Text>
                  <Text style={{ color: C.mu, fontSize: 13 }}>{t((CATEGORIES.find((c) => c.id === pick[h.id]) || CATEGORIES[4]).label)}</Text>
                </Row>
                <CategoryPicker compact value={pick[h.id]} onChange={(c) => setPick((p) => ({ ...p, [h.id]: c }))} />
              </View>
            ))}
          </ScrollView>
          <Row style={{ marginTop: 18 }}>
            <Btn label={t('Plus tard')} ghost onPress={onLater} style={{ flex: 1 }} />
            <Btn label={t('Enregistrer')} active onPress={save} style={{ flex: 1 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
