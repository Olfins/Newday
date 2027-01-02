// L'écran Calendrier de « Univers » : le mois en rosace (ou en grille, au choix, retenu sur l'appareil), le jour touché, puis les progrès.
import React, { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { cap, fmt } from '../dates';
import { locale, t, tn } from '../i18n';
import { Card } from '../components/ui';
import DayPanel from '../components/DayPanel';
import { MonthGrid } from '../screens/Calendar';
import Progress from '../screens/Progress';
import { Mot, Pastille, Tete, Titre, web } from './kit';
import { Programme } from './Liste';
import Rosace from './Rosace';
import { dayOf, LEVELS } from './vitrail';

export const KEY = 'newday.calendrier'; // 'grille' ou rien : un réglage de l'appareil
const pad = (n) => String(n).padStart(2, '0');
let chosen = null; // (le temps de la session, sans attendre la mémoire)

// « Les cinq habitudes sont faites », « 3 habitudes sur 5 », « Jour off »…
function sentence(S, k, T) {
  const d = dayOf(S, k, T);
  if (d.kind === 'off') return t('Jour off : il ne compte pas dans tes séries.');
  if (d.kind === 'away') return t('Habitudes en vacances');
  if (d.kind === 'none') return t('Pas encore d’habitude');
  if (d.kind === 'next') return tn(d.n, '{n} habitude ce jour-là', '{n} habitudes ce jour-là');
  return d.done === d.n ? tn(d.n, 'L’habitude du jour est faite', 'Les {n} habitudes sont faites') : tn(d.n, '{a} habitude faite sur {n}', '{a} habitudes faites sur {n}', { a: d.done });
}

export default function Calendrier(p) {
  const { S, T, cd, setCd, side, small, wide, openAdd, openExam, openSettings, setTab, banner } = p, insets = useSafeAreaInsets(), { width } = useWindowDimensions();
  const [cm, setCm] = useState(cd.slice(0, 7)), [grid, setGrid] = useState(chosen === 'grille' || !Rosace), [edit, setEdit] = useState(false), [Y, M] = cm.split('-').map(Number);
  useEffect(() => { if (chosen == null && Rosace) AsyncStorage.getItem(KEY).then((v) => { chosen = v || ''; if (v === 'grille') setGrid(true); }).catch(() => {}); }, []);
  const shift = (d) => { const x = new Date(Y, M - 1 + d, 1); setCm(x.getFullYear() + '-' + pad(x.getMonth() + 1)); };
  const look = () => { const g = !grid; setGrid(g); chosen = g ? 'grille' : ''; (g ? AsyncStorage.setItem(KEY, 'grille') : AsyncStorage.removeItem(KEY)).catch(() => {}); };
  const pick = (k) => { if (k !== cd) setEdit(false); setCd(k); }, back = () => { setCm(T.slice(0, 7)); pick(T); };
  const first = new Date(Y, M - 1, 1), month = cap(first.toLocaleDateString(locale(), { month: 'long' })), col = wide ? (Math.min(width, 1100) - 2 * side - 40) / 2 : Math.min(width, 560) - 24, size = Math.floor(Math.min(col, 460));
  return (
    <View style={{ width: '100%', maxWidth: wide ? 1100 : 560, alignSelf: 'center', paddingHorizontal: side, paddingTop: Math.max(insets.top, 24) + 20, gap: 14 }}>
      <Tete lines={[month, String(Y)]} small={small} onSettings={() => openSettings()} back={{ label: t('Mois précédent'), go: () => shift(-1) }} next={{ label: t('Mois suivant'), go: () => shift(1) }} />
      {banner}
      <View style={wide ? { flexDirection: 'row', gap: 40, alignItems: 'flex-start' } : { gap: 18 }}>
        <View style={[{ gap: 14 }, wide && { flex: 1, minWidth: 0 }]}>
          {grid ? <Card style={{ paddingTop: 8 }}><MonthGrid S={S} T={T} cm={cm} cd={cd} onPick={pick} /></Card> : (
            <View style={{ alignItems: 'center', marginHorizontal: wide ? 0 : 12 - side, marginTop: 4 }}>
              <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: -50, bottom: -50 }, web && { backgroundImage: 'radial-gradient(50% 50% at 50% 50%,rgba(107,74,34,.62),transparent)' }]} />
              <Rosace S={S} T={T} cm={cm} cd={cd} onPick={pick} size={size} />
            </View>
          )}
          {grid ? null : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16, rowGap: 6, marginTop: 6 }}>
              <View accessible accessibilityLabel={t('Du brun à l’or : de plus en plus d’habitudes faites')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Mot style={{ marginRight: 2 }}>{t('aucune')}</Mot>
                {LEVELS.map((c, i) => <View key={c} style={{ width: 17, height: 17, borderRadius: 5, backgroundColor: i ? c : '#0C0A08', borderWidth: i ? 0 : 1.2, borderStyle: 'dashed', borderColor: '#A07C58' }} />)}
                <Mot style={{ marginLeft: 2 }}>{t('toutes')}</Mot>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#FFF6DE' }} /><Mot>{t('événement')}</Mot></View>
            </View>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {Rosace ? <Pastille n={grid ? 'cal' : 'grid'} label={grid ? t('Rosace') : t('Grille')} onPress={look} /> : null}
            {grid ? <><Pastille label={t('−1 an')} onPress={() => shift(-12)} /><Pastille label={t('+1 an')} onPress={() => shift(12)} /></> : null}
            {cd !== T || cm !== T.slice(0, 7) ? <Pastille label={t('Revenir à aujourd’hui')} onPress={back} /> : null}
          </View>
        </View>
        <Card style={wide ? { flex: 1, minWidth: 0 } : null}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
              <Titre style={{ fontSize: 20, lineHeight: 26 }}>{cap(fmt(cd, { weekday: 'long', day: 'numeric', month: 'long' }))}</Titre>
              <Mot style={{ color: '#CFD3B0', fontSize: 16, lineHeight: 21, marginTop: 2 }}>{sentence(S, cd, T)}</Mot>
            </View>
            <Pastille n="plus" label={t('Ajouter')} onPress={() => openAdd('event')} style={{ borderWidth: 0, paddingHorizontal: 14 }} />
          </View>
          {edit && cd !== T ? <DayPanel {...p} k={cd} bare /> : <View style={{ marginTop: 10 }}><Programme S={S} T={T} k={cd} openExam={openExam} edit={false} /></View>}
          <Pastille label={cd === T ? t('Ouvrir l’écran Jour') : edit ? t('Terminé') : cd < T ? t('Voir et corriger ce jour') : t('Modifier ce jour')} onPress={() => (cd === T ? setTab('day') : setEdit(!edit))} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
        </Card>
      </View>
      <Titre style={{ fontSize: 24, lineHeight: 31, marginTop: 14 }}>{t('Progrès et analyse')}</Titre>
      <Progress {...p} />
    </View>
  );
}
