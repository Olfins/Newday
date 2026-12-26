// Liste des événements d'un jour + formulaire pour en ajouter.
import React, { useState } from 'react';
import { View, Text, Switch } from 'react-native';
import { C, TYPES } from '../theme';
import { hm } from '../dates';
import { TimeField, nextHour, plusHour } from './pickers';
import { addExam, dayItems, removeExam } from '../exams';
import { addEvent, removeEvent } from '../store';
import { ExamTouch } from './ExamSheet';
import { AddRow, Btn, DeleteBtn, Field, Mu, Row, TypeMark } from './ui';
import { t } from '../i18n';

// x : l'examen de cette ligne, s'il s'agit d'un examen ; elle se touche alors pour le modifier.
function Line({ when, title, ty, onDelete, now, x, onEdit }) {
  const what = (
    <>
      <Text style={{ color: C.pri, fontWeight: '600', fontSize: 13, minWidth: 86 }}>{when}</Text>
      <TypeMark ty={ty} />
      <Text style={{ color: C.tx, flex: 1 }}>{title}</Text>
    </>
  );
  return (
    <Row
      style={{
        paddingVertical: 9,
        borderTopWidth: 1,
        borderTopColor: C.line,
        backgroundColor: now ? C.accSoft : 'transparent',
        borderRadius: now ? 10 : 0,
        paddingHorizontal: now ? 6 : 0,
      }}
    >
      {x ? <ExamTouch x={x} onEdit={onEdit} said={[title, x.s, x.s ? t('Examen') : null]} style={{ flex: 1, gap: 8, marginVertical: -4 }}>{what}</ExamTouch> : what}
      {/* Suppression en deux temps (✕ puis « Supprimer »). */}
      <DeleteBtn title={title} onDelete={onDelete} />
    </Row>
  );
}

export default function EventsBlock({ S, update, k, T, onEdit }) {
  const [ty, setTy] = useState('cours');
  const [name, setName] = useState('');
  const [t1, setT1] = useState('');
  const [t2, setT2] = useState('');
  const [weekly, setWeekly] = useState(false);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);
  const toggle = (w) => setOpen(open === w ? null : w);

  const nowHM = hm(new Date());
  const { ev, ex } = dayItems(S, k);
  const items = [...ev, ...ex.map((x) => ({ t: x.n, ty: 'ex', x }))]; // un examen sans heure est à la fin du jour

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (ty === 'ex') {
      update((s) => addExam(s, n, k, t1));
    } else {
      if (t1 && t2 && t2 <= t1) return setErr(t('La fin doit être après le début.'));
      update((s) => addEvent(s, k, { t: n, s: t1, e: t1 ? t2 : '', ty }, weekly));
    }
    setName(''); setT1(''); setT2(''); setErr(''); setOpen(null);
  };

  return (
    <View style={{ marginTop: 8 }}>
      {items.map((e, n) => (
        <Line
          key={e.x ? 'x' + n + e.s + e.t : e.i}
          when={e.s ? e.s + (e.e ? '–' + e.e : '') : e.x ? t('Examen') : t('Journée')}
          title={e.t}
          ty={e.ty || 'au'}
          now={k === T && e.s && e.e && e.s <= nowHM && nowHM < e.e}
          onDelete={() => update((s) => (e.x ? removeExam(s, e.x) : removeEvent(s, k, e.i)))}
          x={e.x}
          onEdit={onEdit}
        />
      ))}
      {!items.length ? <Mu style={{ marginTop: 4 }}>{t('Rien de prévu ce jour-là.')}</Mu> : null}

      <Mu style={{ marginTop: 16 }}>{t('Ajouter à l’agenda')}</Mu>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {TYPES.map((x) => (
          <Btn key={x.id} label={t(x.label)} active={ty === x.id} onPress={() => setTy(x.id)} />
        ))}
      </View>
      <View style={{ marginTop: 6 }}>
        {/* Un examen a une heure, facultative, et pas de fin. */}
        <TimeField label={ty === 'ex' ? t('Heure') : t('Début')} value={t1} optional fallback={ty === 'ex' ? '09:00' : nextHour()}
          onChange={(v) => { setT1(v); if (!v) setT2(''); }} open={open === 'start'} onToggle={() => toggle('start')} />
        {t1 && ty !== 'ex' ? (
          <TimeField label={t('Fin')} value={t2} optional fallback={plusHour(t1)}
            onChange={setT2} open={open === 'end'} onToggle={() => toggle('end')} />
        ) : null}
      </View>
      <AddRow value={name} onChangeText={setName} onAdd={add} placeholder={t('Intitulé (cours, rendez-vous…)')} />
      {err ? <Text style={{ color: C.red, marginTop: 6, fontSize: 13 }}>{err}</Text> : null}
      {ty !== 'ex' ? (
        <Row style={{ marginTop: 10 }}>
          <Switch
            value={weekly}
            onValueChange={setWeekly}
            accessibilityLabel={t('Chaque semaine (15 semaines)')}
            trackColor={{ false: C.line, true: C.accLine }}
            thumbColor={weekly ? C.pri : '#FFFFFF'}
            activeThumbColor={C.pri}
          />
          <Mu>{t('Chaque semaine (15 semaines)')}</Mu>
        </Row>
      ) : null}
    </View>
  );
}
