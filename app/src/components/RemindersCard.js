// La carte « Rappels » (page Réglages) : choisir quels rappels recevoir et à quelle heure.
import React, { useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import { C } from '../theme';
import { EXAM_DAYS } from '../reminders';
import { Btn, Card, H, Mu, Row } from './ui';
import { TimeField } from './pickers';
import { t, tn } from '../i18n';

function Toggle({ label, sub, value, onChange }) {
  return (
    <Row style={{ marginTop: 12, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{label}</Text>
        {sub ? <Mu style={{ fontSize: 12 }}>{sub}</Mu> : null}
      </View>
      <Switch value={!!value} onValueChange={onChange} accessibilityLabel={label}
        trackColor={{ false: C.line, true: C.accLine }} thumbColor={value ? C.pri : '#FFFFFF'} activeThumbColor={C.pri} />
    </Row>
  );
}

const dayLabel = (d) => (d === 0 ? t('Le jour J') : t('J-{n}', { n: d }));

export default function RemindersCard({ rem }) {
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState('');
  if (!rem || !rem.cfg) return null;
  const { cfg, setCfg, perm, enable, test, info } = rem;
  const on = cfg.on && perm === 'granted';
  const toggle = (k) => setOpen((o) => (o === k ? null : k));

  const turn = async (v) => {
    setMsg('');
    const p = await enable(v);
    if (p === 'denied') setMsg(t('Les notifications sont bloquées. Autorise-les pour Newday dans les réglages du téléphone (ou du navigateur).'));
    else if (p === 'unsupported') setMsg(info.needsInstall
      ? t('Sur iPhone, ajoute d’abord Newday à l’écran d’accueil (Partager, puis « Sur l’écran d’accueil »), puis ouvre-le depuis l’icône.')
      : t('Cet appareil ne propose pas les notifications.'));
  };

  const examDays = cfg.examDays || [];
  const flipDay = (d) => setCfg((c) => ({ ...c, examDays: examDays.includes(d) ? examDays.filter((x) => x !== d) : [...examDays, d].sort((a, b) => b - a) }));

  return (
    <Card>
      <H>{t('Rappels')}</H>
      <Mu style={{ fontSize: 12 }}>{t('Des notifications pour tes habitudes, tes examens et ton pomodoro.')}</Mu>
      <Toggle label={t('Activer les rappels')} value={on} onChange={turn}
        sub={perm === 'denied' ? t('Bloqués dans les réglages') : null} />
      {msg ? <Text style={{ color: C.red, fontSize: 13, marginTop: 8 }}>{msg}</Text> : null}

      {on ? (
        <>
          <View style={{ height: 1, backgroundColor: C.line, marginTop: 14 }} />
          <Toggle label={t('Habitudes du jour')} value={cfg.habits} onChange={(v) => setCfg({ habits: v })}
            sub={t('Seulement s’il en reste à cocher. Pas les jours off.')} />
          {cfg.habits ? (
            <View style={{ marginTop: 6 }}>
              <TimeField label={t('Heure')} value={cfg.habitTime} onChange={(v) => setCfg({ habitTime: v })}
                open={open === 'h'} onToggle={() => toggle('h')} fallback="20:00" />
            </View>
          ) : null}

          <Toggle label={t('Examens qui approchent')} value={cfg.exams} onChange={(v) => setCfg({ exams: v })} />
          {cfg.exams ? (
            <>
              <Row style={{ marginTop: 8, gap: 6, flexWrap: 'wrap' }}>
                {EXAM_DAYS.map((d) => {
                  const sel = examDays.includes(d);
                  return (
                    <Pressable key={d} onPress={() => flipDay(d)} accessibilityRole="button" accessibilityState={{ selected: sel }}
                      accessibilityLabel={d === 0 ? t('Le jour J') : tn(d, '{n} jour avant', '{n} jours avant')}
                      style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: sel ? C.lav2 : C.field, borderWidth: 1, borderColor: sel ? C.accLine : 'transparent' }}>
                      <Text style={{ color: sel ? C.acc : C.tx, fontWeight: '600', fontSize: 13 }}>{dayLabel(d)}</Text>
                    </Pressable>
                  );
                })}
              </Row>
              <View style={{ marginTop: 6 }}>
                <TimeField label={t('Heure')} value={cfg.examTime} onChange={(v) => setCfg({ examTime: v })}
                  open={open === 'x'} onToggle={() => toggle('x')} fallback="08:00" />
              </View>
            </>
          ) : null}

          <Toggle label={t('Fin du pomodoro')} value={cfg.pomo} onChange={(v) => setCfg({ pomo: v })}
            sub={t('Quand le temps de travail ou la pause se termine.')} />

          {!info.background ? (
            <Mu style={{ fontSize: 12, marginTop: 12 }}>
              {t('Sur le site, les rappels arrivent tant que Newday reste ouvert (même en arrière-plan). Avec l’app installée via Expo, ils arrivent aussi app fermée.')}
            </Mu>
          ) : Platform.OS === 'web' ? (
            <Mu style={{ fontSize: 12, marginTop: 12 }}>
              {t('Les rappels arrivent même Newday fermé. Leur texte passe par le relais Newday, qui l’efface une fois envoyé.')}
            </Mu>
          ) : null}
          <Btn label={t('Envoyer un rappel test')} ghost onPress={() => test()} style={{ marginTop: 12, alignSelf: 'flex-start' }} textStyle={{ fontSize: 13 }} />
        </>
      ) : null}
    </Card>
  );
}
