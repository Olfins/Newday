// Écran "Jour" : la journée d'aujourd'hui avec ses habitudes, la salle, l'humeur, les tâches et le programme.
// Les autres jours se corrigent dans Semaine ou Calendrier.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { C } from '../theme';
import { has, visibleTodos } from '../stats';
import { liveHabits } from '../pause';
import { toggleOff } from '../store';
import { Btn, Card, Mu, Row } from '../components/ui';
import { TreeArt } from '../bonsai/Bonsai';
import { growthOf } from '../bonsai/growth';
import { setupOf } from '../bonsai/items';
import { t } from '../i18n';
import { ChallengesCard, QuoteCard, ScoreMini, SleepCard } from '../components/discipline';
import WeekRecap, { RecapInvite } from '../components/WeekRecap';
import YearRecap, { invitedYear, YearInvite } from '../components/YearRecap';
import { reviewWeek } from '../score';
import BackupBanner from '../components/BackupBanner';
import { dayOrder, rows } from '../layout';
import { DayHabits, ExamCountdown, GymCard, MoodCard, NowCard, Schedule, TodoCard } from '../components/today';

export default function Today({ S, update, T, wide, openAdd, openGym, openSettings, rem, sync }) {
  const [recap, setRecap] = useState(null); // lundi de la semaine dont le bilan est ouvert
  const [yearOpen, setYearOpen] = useState(false); // récap de l'année ouvert
  const k = T;
  const tl = visibleTodos(S, T);
  const live = liveHabits(S, k); // les habitudes en vacances ne comptent pas
  const habitsDone = live.filter((h) => has(S, k, h.id)).length;
  const todosDone = tl.filter((o) => o.t.x).length;
  const total = live.length + tl.length;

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
  // Les cartes, dans l'ordre choisi dans Réglages > Écran Jour (par défaut : ce qu'on coche,
  // puis ce qui se passe, puis le suivi, et la pensée du jour pour finir). Voir src/layout.js.
  const card = {
    habits: () => <DayHabits S={S} update={update} k={k} />,
    todo: () => <TodoCard S={S} update={update} T={T} rem={rem} />,
    now: () => <NowCard S={S} T={T} k={k} onAdd={() => openAdd('event')} />,
    exams: () => <ExamCountdown S={S} T={T} />,
    review: () => (review ? <RecapInvite S={S} update={update} T={T} mon={review} onOpen={() => setRecap(review)} /> : null),
    gym: () => <GymCard S={S} update={update} T={T} k={k} onOpen={openGym} />,
    mood: () => <MoodCard S={S} update={update} T={T} k={k} />,
    sleep: () => <SleepCard S={S} update={update} T={T} />,
    score: () => <ScoreMini S={S} T={T} />,
    challenges: () => <ChallengesCard S={S} update={update} T={T} />,
    quote: () => <QuoteCard T={T} />,
    schedule: () => (wide
      ? <Card><Schedule S={S} update={update} T={T} k={k} onAdd={() => openAdd('event')} /></Card>
      : <View style={{ padding: 2 }}><Schedule S={S} update={update} T={T} k={k} onAdd={() => openAdd('event')} /></View>),
  };
  const shown = dayOrder(S.lay).filter((c) => !c.hide && (c.id !== 'review' || review));
  const draw = (list) => rows(list).map((r) => (r.length === 2 ? (
    <View key={r[0].id} style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
      {card[r[0].id]()}
      {card[r[1].id]()}
    </View>
  ) : <React.Fragment key={r[0].id}>{card[r[0].id]()}</React.Fragment>));
  // Sur grand écran, le programme reste dans la colonne de droite.
  const sched = wide ? shown.filter((c) => c.id === 'schedule') : [];
  const main = wide ? shown.filter((c) => c.id !== 'schedule') : shown;
  // Autour du Nouvel An (26 décembre – 15 janvier) : le récap de l'année, en haut de l'écran.
  const year = invitedYear(S, T);
  const left = (
    <View style={{ gap: 14 }}>
      {year ? <YearInvite S={S} update={update} T={T} year={year} onOpen={() => setYearOpen(true)} /> : null}
      {draw(main)}
    </View>
  );
  const right = (
    <View style={{ gap: 10 }}>
      {draw(sched)}
      <Row style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        <Btn label={t('Jour off')} ghost onPress={() => update((s) => toggleOff(s, k))} textStyle={{ fontSize: 13 }} />
        <Btn label={t('Personnaliser cet écran')} ghost onPress={openSettings} textStyle={{ fontSize: 13 }} />
      </Row>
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
      <WeekRecap visible={!!recap} mon={recap} onClose={() => setRecap(null)} S={S} T={T} />
      <YearRecap visible={yearOpen && !!year} year={year} onClose={() => setYearOpen(false)} S={S} T={T} />
    </>
  );
}
