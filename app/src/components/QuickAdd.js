// Fenêtre qui s'ouvre avec le bouton + : ajouter une tâche, un événement, un examen ou une habitude.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, TYPES } from '../theme';
import { DateField, TimeField, nextHour, plusHour } from './pickers';
import { addEvent, addHabit } from '../store';
import { addExam } from '../exams';
import { newTask } from '../tasks';
import { Btn, Field, Mu, Row } from './ui';
import { t } from '../i18n';
import { CategoryPicker } from './CategoryPicker';

const KINDS = [
  { id: 'todo', label: 'Tâche' },
  { id: 'event', label: 'Événement' },
  { id: 'exam', label: 'Examen' },
  { id: 'habit', label: 'Habitude' },
];

export default function QuickAdd({ visible, onClose, update, k, T, initial = 'todo' }) {
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState(initial);
  const [name, setName] = useState('');
  const [ty, setTy] = useState('cours');
  const [t1, setT1] = useState('');
  const [t2, setT2] = useState('');
  const [weekly, setWeekly] = useState(false);
  const [cat, setCat] = useState(null); // catégorie de l'habitude (obligatoire)
  const [err, setErr] = useState('');
  const [kd, setKd] = useState(k); // date choisie
  const [open, setOpen] = useState(null); // sélecteur ouvert : 'date', 'start' ou 'end'
  const toggle = (w) => setOpen(open === w ? null : w);

  useEffect(() => {
    if (visible) { setKind(initial); setName(''); setT1(''); setT2(''); setWeekly(false); setCat(null); setErr(''); setKd(k); setOpen(null); }
  }, [visible, initial, k]);

  const save = () => {
    const n = name.trim();
    if (!n) return setErr(t('Écris un intitulé.'));
    if (kind === 'todo') update((s) => s.t.push(newTask(n, T)));
    else if (kind === 'habit') {
      if (!cat) return setErr(t('Choisis une catégorie.'));
      update((s) => addHabit(s, n, cat));
    }
    else if (kind === 'exam') update((s) => addExam(s, n, kd, t1));
    else {
      if (t1 && t2 && t2 <= t1) return setErr(t('La fin doit être après le début.'));
      update((s) => addEvent(s, kd, { t: n, s: t1, e: t1 ? t2 : '', ty }, weekly));
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + 12 }}>
        <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }} />
        <View style={{
          backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: C.accLine,
          padding: 20, paddingBottom: 34, width: '100%', maxWidth: 560, maxHeight: '100%', alignSelf: 'center', // (petit écran : c'est le milieu qui défile)
        }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 }} />
          <Text style={{ fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: '500' }}>{t('Ajouter')}</Text>
          <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: C.bg, marginTop: 12 }}>
            {KINDS.map((x) => (
              <Pressable key={x.id} onPress={() => { setKind(x.id); setErr(''); }}
                accessibilityRole="button" accessibilityLabel={t(x.label)} accessibilityState={{ selected: kind === x.id }}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: kind === x.id ? C.pri : 'transparent' }}>
                <Text numberOfLines={1} style={{ color: kind === x.id ? C.onPri : C.mu, fontWeight: '600', fontSize: 13 }}>{t(x.label)}</Text>
              </Pressable>
            ))}
          </View>
          <ScrollView style={{ maxHeight: 520, flexShrink: 1 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
          <Field
            value={name}
            onChangeText={setName}
            autoFocus={kind !== 'event'}
            onSubmitEditing={save}
            returnKeyType="done"
            placeholder={t({ todo: 'Ex. : Faire les courses', event: 'Intitulé (ex. : Cours de droit)', exam: 'Ex. : Droit civil', habit: 'Ex. : Méditation' }[kind])}
          />
          {kind === 'habit' ? <CategoryPicker value={cat} onChange={(c) => { setCat(c); setErr(''); }} style={{ marginTop: 12 }} /> : null}
          {kind === 'event' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {TYPES.filter((x) => x.id !== 'ex').map((x) => (
                <Btn key={x.id} label={t(x.label)} active={ty === x.id} onPress={() => setTy(x.id)} />
              ))}
            </View>
          ) : null}
          {kind === 'event' || kind === 'exam' ? (
            <View style={{ marginTop: 8 }}>
              <DateField label={t('Date')} value={kd} onChange={setKd} open={open === 'date'} onToggle={() => toggle('date')} T={T} />
              {/* Un examen a une heure, facultative, et pas de fin. */}
              <TimeField label={kind === 'exam' ? t('Heure') : t('Début')} value={t1} optional fallback={kind === 'exam' ? '09:00' : nextHour()}
                onChange={(v) => { setT1(v); if (!v) setT2(''); }} open={open === 'start'} onToggle={() => toggle('start')} />
              {t1 && kind === 'event' ? (
                <TimeField label={t('Fin')} value={t2} optional fallback={plusHour(t1)}
                  onChange={setT2} open={open === 'end'} onToggle={() => toggle('end')} />
              ) : null}
            </View>
          ) : null}
          {kind === 'event' ? (
            <Row style={{ marginTop: 12 }}>
              <Switch value={weekly} onValueChange={setWeekly} accessibilityLabel={t('Chaque semaine (15 semaines)')} trackColor={{ false: C.line, true: C.accLine }}
                thumbColor={weekly ? C.pri : '#FFFFFF'} activeThumbColor={C.pri} />
              <Mu>{t('Chaque semaine (15 semaines)')}</Mu>
            </Row>
          ) : null}
          {err ? <Text style={{ color: C.red, marginTop: 8, fontSize: 13 }}>{err}</Text> : null}
          </ScrollView>
          <Row style={{ marginTop: 18 }}>
            <Btn label={t('Annuler')} ghost onPress={onClose} style={{ flex: 1 }} />
            <Btn label={t('Ajouter')} active onPress={save} style={{ flex: 1 }} />
          </Row>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
