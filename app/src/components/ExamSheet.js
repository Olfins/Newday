// « Modifier l'examen » : son nom, sa date et son heure, puis Enregistrer, Annuler, ou Supprimer en deux temps.
// Elle s'ouvre en touchant un examen, partout où il apparaît (ExamTouch). Les règles sont dans src/exams.js.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { editExam, examError, findExam, isPast, removeExam } from '../exams';
import { t } from '../i18n';
import { useReduceMotion } from '../motion';
import { PencilIcon } from './icons';
import { DateField, TimeField } from './pickers';
import { Btn, DeleteBtn, Field, Mu, Row } from './ui';

// Un examen à l'écran : toute sa ligne se touche, et un petit crayon le montre. said : ce que lit le lecteur d'écran.
export function ExamTouch({ x, said, onEdit, style, pencil, children }) {
  return (
    <Pressable onPress={() => onEdit(x)} accessibilityRole="button" accessibilityLabel={said.filter(Boolean).join(', ') + '. ' + t('Modifier l’examen')}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }, style, pressed && { opacity: 0.7 }]}>
      {children}
      <View style={pencil}><PencilIcon /></View>
    </Pressable>
  );
}

export default function ExamSheet({ exam, onClose, S, update, T }) {
  const insets = useSafeAreaInsets(), calm = useReduceMotion();
  const [was, setWas] = useState(null); // l'examen tel qu'il était à l'ouverture (gardé pendant que la fenêtre se referme)
  const [next, setNext] = useState(null); // ce qu'on en fait
  const [err, setErr] = useState(null);
  const [open, setOpen] = useState(null); // sélecteur ouvert : 'date' ou 'time'
  const put = (o) => { setNext((x) => ({ ...x, ...o })); setErr(null); };
  const toggle = (w) => setOpen((o) => (o === w ? null : w));

  useEffect(() => {
    if (exam) { setWas(exam); setNext({ n: exam.n, d: exam.d, s: exam.s || '' }); setErr(null); setOpen(null); }
  }, [exam]);

  // Supprimé ou corrigé sur un autre appareil pendant ce temps : la fenêtre se ferme, sans rien modifier.
  const gone = !!exam && findExam(S, exam) < 0;
  useEffect(() => { if (gone) onClose(); }, [gone]);

  if (!was) return null;
  const past = isPast(S, was, T), d = past ? was.d : next.d;
  const save = () => {
    const e = examError(S, was, next, T);
    if (e) return setErr(e);
    if (next.n.trim() !== was.n || d !== was.d || next.s !== (was.s || '')) update((s) => editExam(s, was, next, T));
    onClose();
  };

  return (
    <Modal visible={!!exam} transparent aria-label={t('Modifier l’examen')} animationType={calm ? 'none' : 'slide'} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + 12 }}>
        <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }} />
        <View style={{
          backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: C.accLine,
          padding: 20, paddingBottom: 14 + insets.bottom, width: '100%', maxWidth: 560, maxHeight: '100%', alignSelf: 'center',
        }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 }} />
          <Text accessibilityRole="header" style={{ fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: '500' }}>{t('Modifier l’examen')}</Text>
          {/* (quatre points de marge de chaque côté : le cadre du clavier n'est pas coupé) */}
          <ScrollView style={{ flexShrink: 1, marginHorizontal: -4 }} contentContainerStyle={{ paddingHorizontal: 4 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            <Field value={next.n} onChangeText={(n) => put({ n })} onSubmitEditing={save} returnKeyType="done"
              accessibilityLabel={t('Nom de l’examen')} placeholder={t('Ex. : Droit civil')} />
            <View style={{ marginTop: 8 }}>
              <DateField label={t('Date')} value={d} onChange={(k) => put({ d: k })} open={open === 'date'} onToggle={() => toggle('date')} T={T} min={T} locked={past} />
              {past ? <Mu style={{ fontSize: 12, marginTop: 8 }}>{t('Un examen passé garde sa date.')}</Mu> : null}
              <TimeField label={t('Heure')} value={next.s} optional onChange={(s) => put({ s })} open={open === 'time'} onToggle={() => toggle('time')} />
            </View>
          </ScrollView>
          {err ? <Text accessibilityRole="alert" style={{ color: C.red, marginTop: 10, fontSize: 13 }}>{err === 'name' ? t('Écris le nom de l’examen.') : t('La date ne peut pas être dans le passé.')}</Text> : null}
          <Row style={{ marginTop: 18 }}>
            <Btn label={t('Annuler')} ghost onPress={onClose} style={{ flex: 1, minHeight: 44 }} />
            <Btn label={t('Enregistrer')} active onPress={save} style={{ flex: 1, minHeight: 44 }} />
          </Row>
          <DeleteBtn wide title={was.n} onDelete={() => { update((s) => removeExam(s, was)); onClose(); }} style={{ marginTop: 8 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
