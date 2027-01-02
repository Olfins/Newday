// Écran "Semaine" : vue d'ensemble de la semaine, et correction d'un jour oublié.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { addDays, cap, fmt, letters, mondayOf, toDate, weekNumber, weekOf } from '../dates';
import { dec, t, tn } from '../i18n';
import { has, nh, pc, weekCount } from '../stats';
import { addHabit, cycleFreq, gymDone, toggleHabit } from '../store';
import { AddRow, Bar, Btn, Card, Dot, H, Icon, Mu, Row } from '../components/ui';
import { CheckIcon, DumbbellIcon, Face, UmbrellaIcon } from '../components/icons';
import { isPaused, liveHabits, weekWant } from '../pause';
import DayPanel from '../components/DayPanel';
import HabitName from '../components/HabitName';
import { CategoryIcon, CategoryPicker } from '../components/CategoryPicker';
import { WeekScoreCard } from '../components/discipline';
import { Rise, Roll } from '../components/fx';
import WeekRecap, { recapOf } from '../components/WeekRecap';

// bare : la semaine affichée (off) vient de l'extérieur, et la navigation, les sept jours et leur détail sont montrés ailleurs.
export default function Week(p) {
  const { S, update, T, wide, bare } = p;
  const [mine, setOff] = useState(0), off = bare ? p.off : mine;
  // Jour ouvert en détail. Aujourd'hui n'a pas de détail ici : il est déjà dans l'onglet Jour.
  const [sel, setSel] = useState(null);
  const [name, setName] = useState('');
  const [cat, setCat] = useState(null); // catégorie de la nouvelle habitude (obligatoire)
  const [ask, setAsk] = useState(false); // ajout tenté sans catégorie
  const [edit, setEdit] = useState(false);
  const [ren, setRen] = useState(null); // habitude en cours de renommage
  const [recap, setRecap] = useState(false); // bilan de la semaine affichée ouvert
  const days = weekOf(addDays(mondayOf(T), 7 * off));
  const past = days.filter((k) => k <= T && !S.off[k]);
  const tot = past.reduce((a, k) => a + liveHabits(S, k).length, 0); // les habitudes en vacances ne comptent pas
  const done = past.reduce((a, k) => a + nh(S, k), 0);
  const pct = tot ? Math.round((done / tot) * 100) : 0;
  const moods = days.map((k) => S.m[k]).filter(Boolean);
  const avg = moods.length ? dec(moods.reduce((a, b) => a + b, 0) / moods.length) : '—';
  const gym = days.filter((k) => gymDone(S, k)).length;
  const tasks = S.t.filter((t) => t.x && days.includes(t.d)).length;
  const go = (n) => {
    const o = off + n;
    setOff(o);
    setSel(null);
    setRecap(false);
  };
  const add = () => {
    const v = name.trim();
    if (!v) return;
    if (!cat) return setAsk(true);
    update((s) => addHabit(s, v, cat));
    setName(''); setCat(null); setAsk(false);
  };
  const title = toDate(days[0]).getDate() + ' – ' + fmt(days[6], { day: 'numeric', month: 'short' });

  const overview = (
    <View style={{ gap: 14 }}>
      <Rise i={0}><Card hero>
        {bare ? <H style={{ marginBottom: 0 }}>{t('Semaine {n}', { n: weekNumber(days[0]) })}</H> : <Row style={{ justifyContent: 'space-between' }}>
          <Icon label="‹" onPress={() => go(-1)} a11y={t('Semaine précédente')} />
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: C.tx, fontSize: 18, fontWeight: '600' }}>{title}</Text>
            <Mu>{t('Semaine {n}', { n: weekNumber(days[0]) })}{off === 0 ? ' · ' + t('en cours') : ''}</Mu>
          </View>
          <Icon label="›" onPress={() => go(1)} a11y={t('Semaine suivante')} />
        </Row>}
        {off && !bare ? <Btn label={t('Cette semaine')} ghost onPress={() => go(-off)} style={{ alignSelf: 'center', marginTop: 8 }} /> : null}
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Kpi n={pct + '%'} l={t('habitudes')} />
          <Kpi n={gym} l={tn(gym, 'séance salle', 'séances salle')} />
          <Kpi n={avg} l={t('humeur moy.')} />
          <Kpi n={tasks} l={tn(tasks, 'tâche faite', 'tâches faites')} />
        </View>
        <Bar pct={pct} />
        {days[0] <= T && recapOf(S, days[0], T) ? (
          <Btn label={t('Voir le bilan')} onPress={() => setRecap(true)} style={{ alignSelf: 'center', marginTop: 14 }} />
        ) : null}
      </Card></Rise>

      {days[0] <= T ? <Rise i={1}><WeekScoreCard S={S} T={T} mon={days[0]} /></Rise> : null}

      <Rise i={2}><Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H style={{ marginBottom: 0 }}>{t('Habitudes')}</H>
          <Btn label={edit ? t('Terminé') : t('Modifier')} ghost onPress={() => setEdit(!edit)} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 13 }} />
        </Row>
        <Row style={{ marginTop: 10, gap: 2 }}>
          <View style={{ flex: 1 }} />
          {letters().map((l, i) => (
            <Text key={i} style={{ width: 30, textAlign: 'center', color: days[i] === T ? C.pri : C.mu, fontSize: 11, fontWeight: '600' }}>{l}</Text>
          ))}
        </Row>
        {S.h.map((h) => {
          const w = h.w || 7;
          return (
            <Row key={h.id} style={{ marginTop: 10, gap: 2 }}>
              <View style={{ flex: 1, paddingRight: 4 }}>
                <Row style={{ gap: 8 }}>
                  <CategoryIcon h={h} size={16} />
                  <HabitName h={h} update={update} editing={ren === h.id} setEditing={(b) => setRen(b ? h.id : null)} textStyle={{ color: C.tx }} T={T} />
                </Row>
                <Pressable onPress={() => update((s) => cycleFreq(s, h.id))} accessibilityRole="button"
                  accessibilityLabel={t('Changer la fréquence de {x}', { x: h.n })}>
                  <Text style={{ color: C.mu, fontSize: 11 }}>
                    {w < 7
                      ? (weekWant(S, h, days) ? t('{a}/{b} cette semaine', { a: weekCount(S, T, h.id, -off), b: weekWant(S, h, days) }) : t('En vacances cette semaine'))
                      : t('chaque jour')}
                  </Text>
                </Pressable>
              </View>
              {days.map((k) => (
                <View key={k} style={{ width: 30, alignItems: 'center' }}>
                  {isPaused(h, k) && !has(S, k, h.id) ? (
                    <Pressable disabled={k > T} onPress={() => update((s) => toggleHabit(s, k, h.id))} hitSlop={8}
                      accessibilityRole="checkbox" accessibilityState={{ checked: false, disabled: k > T }}
                      accessibilityLabel={t('{x}, en vacances', { x: h.n + ', ' + fmt(k, { weekday: 'long' }) })}
                      style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center', opacity: k > T ? 0.4 : 0.8 }}>
                      <UmbrellaIcon size={14} color={C.mu} />
                    </Pressable>
                  ) : (
                    <Dot on={has(S, k, h.id)} today={k === T} disabled={k > T} size={26}
                      a11y={h.n + ', ' + fmt(k, { weekday: 'long' })} onPress={() => update((s) => toggleHabit(s, k, h.id))} />
                  )}
                </View>
              ))}
            </Row>
          );
        })}
        <Mu style={{ marginTop: 12, fontSize: 12 }}>{t('Touche un rond pour corriger un jour. Touche « chaque jour » pour changer la fréquence.')}</Mu>
        {edit ? (
          <>
            <AddRow value={name} onChangeText={setName} onAdd={add} placeholder={t('Nouvelle habitude')} />
            {name.trim() ? (
              <>
                <CategoryPicker value={cat} onChange={(c) => { setCat(c); setAsk(false); }} style={{ marginTop: 10 }} />
                {ask ? <Text accessibilityLiveRegion="polite" style={{ color: C.red, marginTop: 8, fontSize: 13 }}>{t('Choisis une catégorie.')}</Text> : null}
              </>
            ) : null}
          </>
        ) : null}
      </Card></Rise>

      {bare ? null : <Rise i={3}><Card>
        <H>{t('Jour par jour')}</H>
        <Mu>{t('Choisis un autre jour pour voir le détail ou ajouter ce que tu as oublié. Aujourd’hui se gère dans l’onglet Jour.')}</Mu>
        {days.map((k) => {
          const on = k === sel;
          return (
            <Pressable key={k} onPress={() => setSel(k === T || k === sel ? null : k)} accessibilityRole="button" accessibilityState={{ selected: on }}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 10, marginTop: 6,
                borderRadius: 14, borderWidth: 1, borderColor: on ? C.pri : 'transparent', backgroundColor: on ? C.accSoft : 'transparent',
                opacity: k > T ? 0.45 : 1,
              }}>
              <View style={{ width: 70 }}>
                <Text style={{ color: k === T ? C.pri : C.tx, fontWeight: '600' }}>{cap(fmt(k, { weekday: 'short' }))} {toDate(k).getDate()}</Text>
                {S.off[k] ? <Text style={{ color: C.mu, fontSize: 11 }}>{t('jour off')}</Text> : null}
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden' }}>
                  <View style={{ width: Math.round(pc(S, k) * 100) + '%', height: '100%', backgroundColor: C.pri }} />
                </View>
              </View>
              <View style={{ width: 22, alignItems: 'center' }}>
                {gymDone(S, k) ? <DumbbellIcon size={16} /> : null}
              </View>
              <View style={{ width: 22, alignItems: 'center' }}>
                {S.m[k] ? <Face level={S.m[k]} size={20} on /> : <Text style={{ color: C.line }}>–</Text>}
              </View>
              <Text style={{ color: C.mu, fontSize: 12, width: 28, textAlign: 'right' }}>{(S.ev[k] || []).length || ''}</Text>
            </Pressable>
          );
        })}
      </Card></Rise>}
      <WeekRecap visible={recap} mon={days[0]} onClose={() => setRecap(false)} S={S} T={T} />
    </View>
  );

  const panel = sel && sel !== T ? <DayPanel {...p} k={sel} onBack={() => setSel(null)} /> : null;
  return wide && panel ? (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>{overview}</View>
      <View style={{ flex: 1 }}>{panel}</View>
    </View>
  ) : (
    <>
      {overview}
      {panel}
    </>
  );
}

const Kpi = ({ n, l }) => (
  <View style={{ flex: 1, alignItems: 'center' }}>
    <Roll value={n} style={{ color: C.tx, fontSize: 22, fontWeight: '500', fontVariant: ['tabular-nums'] }} />
    <Text style={{ color: C.mu, fontSize: 11, textAlign: 'center' }}>{l}</Text>
  </View>
);
