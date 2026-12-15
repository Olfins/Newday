// Écran "Jour" : la journée d'aujourd'hui avec ses habitudes, la salle, l'humeur, les tâches et le programme.
// Les autres jours se corrigent dans Semaine ou Calendrier.
import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { C } from '../theme';
import { has, visibleTodos } from '../stats';
import { toggleOff } from '../store';
import { parseICS, mergeICS } from '../ics';
import { Btn, Card, Mu, Row } from '../components/ui';
import { TreeArt } from '../bonsai/Bonsai';
import { growthOf } from '../bonsai/growth';
import { setupOf } from '../bonsai/items';
import { t, tn } from '../i18n';
import { ChallengesCard, QuoteCard, ScoreMini, SleepCard, WeekReview } from '../components/discipline';
import { reviewWeek } from '../score';
import BackupBanner from '../components/BackupBanner';
import { DayHabits, ExamCountdown, GymCard, MoodCard, NowCard, Schedule, TodoCard } from '../components/today';

async function readPicked(asset) {
  if (asset.file && asset.file.text) return asset.file.text();
  const r = await fetch(asset.uri);
  return r.text();
}

export default function Today({ S, update, T, wide, openAdd, openGym, rem, sync }) {
  const [msg, setMsg] = useState('');
  const k = T;
  const tl = visibleTodos(S, T);
  const habitsDone = S.h.filter((h) => has(S, k, h.id)).length;
  const todosDone = tl.filter((o) => o.t.x).length;
  const total = S.h.length + tl.length;

  const importICS = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: Platform.OS === 'web' ? '.ics,text/calendar' : ['text/calendar', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      const found = parseICS(await readPicked(res.assets[0]));
      const n = Object.values(found).reduce((a, v) => a + v.length, 0);
      update((s) => mergeICS(s, T, found));
      setMsg(tn(n, 'Agenda importé : {n} événement sur 14 jours.', 'Agenda importé : {n} événements sur 14 jours.'));
    } catch (e) {
      setMsg(t('Fichier .ics illisible.'));
    }
  };

  const summary = (
    <Row style={{ gap: 10 }}>
      <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>{t('Fait {a} sur {b}', { a: habitsDone + todosDone, b: total })}</Text>
    </Row>
  );

  if (S.off[k]) {
    return (
      <>
        <BackupBanner S={S} sync={sync} />
        {summary}
        <QuoteCard T={T} />
        <Card hero style={{ alignItems: 'center', paddingVertical: 24 }}>
          <View style={{ marginBottom: 12 }}><TreeArt g={growthOf(S).g} pot={setupOf(S).pot} stand={setupOf(S).stand} leaf={setupOf(S).leaf} deco={setupOf(S).deco} size={130} dark={C.dark} enso /></View>
          <Text style={{ fontFamily: C.serif, color: C.pri, fontSize: 30, fontWeight: '300', letterSpacing: 6 }}>{t('REPOS')}</Text>
          <Mu style={{ marginTop: 8, textAlign: 'center' }}>{t('Jour off : il ne compte pas dans tes séries.')}</Mu>
          <Btn label={t('Annuler le jour off')} onPress={() => update((s) => toggleOff(s, k))} style={{ marginTop: 20 }} />
        </Card>
      </>
    );
  }

  const review = reviewWeek(S, T);
  // Ordre : d'abord ce qu'on coche dans la journée (habitudes, tâches), puis ce qui se passe
  // (événement en cours, examens), puis le suivi (salle, humeur, sommeil, score, défis),
  // et la pensée du jour pour finir.
  const left = (
    <View style={{ gap: 14 }}>
      <DayHabits S={S} update={update} k={k} />
      <TodoCard S={S} update={update} T={T} rem={rem} />
      <NowCard S={S} T={T} k={k} onAdd={() => openAdd('event')} />
      <ExamCountdown S={S} T={T} />
      {review ? <WeekReview S={S} update={update} T={T} mon={review} /> : null}
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
        <GymCard S={S} update={update} T={T} k={k} onOpen={openGym} />
        <MoodCard S={S} update={update} T={T} k={k} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
        <SleepCard S={S} update={update} T={T} />
        <ScoreMini S={S} T={T} />
      </View>
      <ChallengesCard S={S} update={update} T={T} />
      <QuoteCard T={T} />
    </View>
  );
  const right = (
    <View style={{ gap: 10 }}>
      {wide ? (
        <Card><Schedule S={S} update={update} T={T} k={k} onAdd={() => openAdd('event')} /></Card>
      ) : (
        <View style={{ padding: 2 }}><Schedule S={S} update={update} T={T} k={k} onAdd={() => openAdd('event')} /></View>
      )}
      <Row style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        <Btn label={t('Importer un agenda (.ics)')} ghost onPress={importICS} textStyle={{ fontSize: 13 }} />
        <Btn label={t('Jour off')} ghost onPress={() => update((s) => toggleOff(s, k))} textStyle={{ fontSize: 13 }} />
      </Row>
      {msg ? <Mu style={{ textAlign: 'center' }}>{msg}</Mu> : null}
    </View>
  );

  return (
    <>
      <BackupBanner S={S} sync={sync} />
      {summary}
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{left}</View>
          <View style={{ flex: 1 }}>{right}</View>
        </View>
      ) : (
        <>
          {left}
          {right}
        </>
      )}
    </>
  );
}
