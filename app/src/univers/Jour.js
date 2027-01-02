// L'écran Jour de « Univers » : la forêt du temps qu'il fait, la date, les habitudes en pétales de vitrail, puis le programme, les tâches et
// toutes les autres cartes de l'écran Jour, dans l'ordre choisi (src/layout.js). Les règles viennent des mêmes modules que screens/Today.js.
import React, { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { cap, fmt } from '../dates';
import { t } from '../i18n';
import { dayOrder, rows, UNIVERS_FIRST } from '../layout';
import { isPaused, liveHabits } from '../pause';
import { reviewWeek } from '../score';
import { has, visibleTodos } from '../stats';
import { gymHabitId, toggleHabit, toggleOff } from '../store';
import { Btn, Card, Mu } from '../components/ui';
import { Rise } from '../components/fx';
import { ChallengesCard, QuoteCard, ScoreMini, SleepCard } from '../components/discipline';
import { DayHabits, ExamCountdown, GymCard, MoodCard, NowCard } from '../components/today';
import BackupBanner from '../components/BackupBanner';
import WeekRecap, { RecapInvite } from '../components/WeekRecap';
import YearRecap, { invitedYear, YearInvite } from '../components/YearRecap';
import CatArt from '../cat/CatArt';
import Ciel from './Ciel';
import Meteo, { skyText } from './FenetreMeteo';
import { habitIcon, Ic } from './Icones';
import { Mot, Pastille, Rond, Tete, Titre } from './kit';
import { Programme, reserved, Taches } from './Liste';
import { moonAt, moonName } from './lune';
import Petale from './Petale';
import { useMeteo } from './useMeteo';

const SKY = 360, OPEN = new Set(['habits', 'schedule', 'todo']); // posées sur le bois ; les autres sont des cartes de feutre

function Habitudes({ S, update, k, W }) {
  const [edit, setEdit] = useState(false), rest = (h) => isPaused(h, k) && !has(S, k, h.id), gym = gymHabitId(S);
  const list = [...S.h.filter((h) => !rest(h)), ...S.h.filter(rest)]; // celles en vacances passent à la fin, et restent à cocher
  const cols = Math.max(4, Math.min(7, Math.round(W / 73))), gap = 4, w = Math.floor((W + 8 - gap * (cols - 1)) / cols);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
        <Titre style={{ flex: 1 }}>{t('Habitudes')}</Titre>
        {S.h.length ? <Rond n={edit ? 'ok' : 'dots'} label={edit ? t('Terminé') : t('Modifier les habitudes')} onPress={() => setEdit(!edit)} style={{ marginRight: -12 }} /> : null}
      </View>
      {edit ? <DayHabits S={S} update={update} k={k} /> : !S.h.length ? <Mot style={{ fontSize: 16, paddingVertical: 7 }}>{t('Ajoute une habitude avec le bouton +.')}</Mot> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginTop: 4, columnGap: gap, rowGap: 18 }}>
          {list.map((h) => <Petale key={h.id} name={h.n} icon={habitIcon(h, gym)} on={has(S, k, h.id)} rest={rest(h)} w={w} onPress={() => update((s) => toggleHabit(s, k, h.id))} />)}
        </View>
      )}
    </View>
  );
}
const Partie = ({ title, note, add, label, children }) => (
  <View>
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 4 }}>
      <Titre style={{ flex: 1 }}>{title}</Titre>
      {note ? <Mot>{note}</Mot> : null}
      {add ? <Rond n="plus" label={label} onPress={add} style={{ marginRight: -12 }} /> : null}
    </View>
    {children}
  </View>
);

export default function Jour({ S, update, T, wide, openAdd, openExam, openGym, openSettings, rem, sync, side, small, covered, banner }) {
  const k = T, sky = useMeteo(), insets = useSafeAreaInsets(), { width } = useWindowDimensions(), [win, setWin] = useState(false), [recap, setRecap] = useState(null), [yearOpen, setYearOpen] = useState(false);
  const top = Math.max(insets.top, 24) + 20, full = Math.min(width, wide ? 1100 : 560) - 2 * side, W = wide ? (full - 40) / 2 : full;
  const live = liveHabits(S, k), tl = visibleTodos(S, T), done = live.filter((h) => has(S, k, h.id)).length + tl.filter((o) => o.t.x).length, said = skyText(sky);
  const off = !!S.off[k], review = off ? null : reviewWeek(S, T), year = off ? null : invitedYear(S, T);
  const card = {
    habits: () => <Habitudes S={S} update={update} k={k} W={W} />,
    schedule: () => <Partie title={t('Programme')} note={reserved(S, k)} add={() => openAdd('event')} label={t('Ajouter un événement')}><Programme S={S} update={update} T={T} k={k} openExam={openExam} empty={t('Rien de prévu aujourd’hui')} /></Partie>,
    todo: () => <Partie title={t('À faire')}><Taches S={S} update={update} T={T} rem={rem} /></Partie>,
    now: () => <NowCard S={S} T={T} k={k} onAdd={() => openAdd('event')} onEdit={openExam} />,
    exams: () => <ExamCountdown S={S} T={T} onEdit={openExam} />,
    review: () => (review ? <RecapInvite S={S} update={update} T={T} mon={review} onOpen={() => setRecap(review)} /> : null),
    gym: () => <GymCard S={S} update={update} T={T} k={k} onOpen={openGym} />,
    mood: () => <MoodCard S={S} update={update} T={T} k={k} />,
    sleep: () => <SleepCard S={S} update={update} T={T} />,
    score: () => <ScoreMini S={S} T={T} />,
    challenges: () => <ChallengesCard S={S} update={update} T={T} />,
    quote: () => <QuoteCard T={T} />,
  };
  const shown = dayOrder(S.lay, UNIVERS_FIRST).filter((c) => !c.hide && (c.id !== 'review' || review));
  const draw = (list) => rows(list).map((r, i, all) => {
    const bare = OPEN.has(r[0].id), before = i ? all[i - 1][0].id : null;
    return <Rise key={r[0].id} i={i} style={[{ marginTop: !i ? 0 : bare || OPEN.has(before) ? (bare && OPEN.has(before) ? 14 : 22) : 14 }, r.length === 2 && { flexDirection: 'row', gap: 12, alignItems: 'stretch' }]}>{r.map((c) => <React.Fragment key={c.id}>{card[c.id]()}</React.Fragment>)}</Rise>;
  });
  // Sur un grand écran : le programme et les tâches à droite, le reste à gauche.
  const right = wide ? shown.filter((c) => c.id === 'schedule' || c.id === 'todo') : [], left = wide ? shown.filter((c) => !right.includes(c)) : shown;
  return (
    <View style={{ flex: 1 }}>
      <Ciel sky={sky} height={SKY + insets.top} still={covered || win || !!recap || yearOpen} />
      <View style={{ width: '100%', maxWidth: wide ? 1100 : 560, alignSelf: 'center', paddingHorizontal: side, paddingTop: top }}>
        <View style={{ minHeight: 234 - 20 }}>
          <Tete lines={[cap(fmt(k, { weekday: 'long' })), fmt(k, { day: 'numeric', month: 'long' })]} small={small} onSettings={() => openSettings()}>
            {sky.place ? (said ? (
              <Pressable onPress={() => setWin(true)} accessibilityRole="button" accessibilityLabel={said + (sky.scene === 'nuit' ? ', ' + t(moonName(moonAt(sky.now))) : '') + '. ' + t('La météo d’ici')} style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: -3, opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ color: '#F0DCB2', fontSize: 17, lineHeight: 23 }}>{said}</Text>
              </Pressable>
            ) : null) : sky.ready ? (
              <Pressable onPress={() => setWin(true)} accessibilityRole="button" style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, marginTop: -3, opacity: pressed ? 0.6 : 1 })}>
                <Ic n="place" size={17} color="#E4CFA4" /><Text style={{ color: '#E4CFA4', fontSize: 15, lineHeight: 20 }}>{t('Afficher la météo d’ici')}</Text>
              </Pressable>
            ) : null}
          </Tete>
        </View>
        <View style={{ gap: 14 }}>
          {banner}
          {off ? (
            <>
              <Card hero style={{ alignItems: 'center', paddingVertical: 24 }}>
                <View style={{ marginTop: -6, marginBottom: 16 }}><CatArt S={S} T={T} pose="sleep" size={124} /></View>
                <Titre style={{ fontSize: 28, lineHeight: 35 }}>{t('Repos')}</Titre>
                <Mu style={{ marginTop: 8, textAlign: 'center' }}>{t('Jour off : il ne compte pas dans tes séries.')}</Mu>
                <Btn label={t('Annuler le jour off')} onPress={() => update((s) => toggleOff(s, k))} style={{ marginTop: 20 }} />
              </Card>
              {card.schedule()}
              <QuoteCard T={T} />
              <BackupBanner S={S} sync={sync} />
            </>
          ) : (
            <>
              <View style={wide ? { flexDirection: 'row', gap: 40, alignItems: 'flex-start' } : null}>
                <View style={wide ? { flex: 1, minWidth: 0 } : null}>{draw(left)}</View>
                {right.length ? <View style={{ flex: 1, minWidth: 0 }}>{draw(right)}</View> : null}
              </View>
              {/* (les invitations passent après : en ouvrant l'app, on voit d'abord ses habitudes, son programme et ses tâches) */}
              {year ? <YearInvite S={S} update={update} T={T} year={year} onOpen={() => setYearOpen(true)} /> : null}
              <BackupBanner S={S} sync={sync} />
              <View style={{ alignItems: 'center', gap: 10, marginTop: 14 }}>
                <Mot>{t('Fait {a} sur {b}', { a: done, b: live.length + tl.length })}</Mot>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                  <Pastille n="bed" label={t('Jour off')} onPress={() => update((s) => toggleOff(s, k))} />
                  <Pastille label={t('Personnaliser cet écran')} onPress={() => openSettings('day')} />
                </View>
              </View>
            </>
          )}
        </View>
      </View>
      <Meteo visible={win} onClose={() => setWin(false)} />
      <WeekRecap visible={!!recap} mon={recap} onClose={() => setRecap(null)} S={S} T={T} />
      <YearRecap visible={yearOpen && !!year} year={year} onClose={() => setYearOpen(false)} S={S} T={T} />
    </View>
  );
}
