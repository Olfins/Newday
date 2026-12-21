// La carte principale de l'onglet : le chat chez lui, ce qu'il dit (une caresse change la phrase), son étape,
// quatre lignes sur son état, et « Aménager » pour déplacer ou ranger ce qu'on a acheté.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Btn, Card, H, Mu, Row } from '../components/ui';
import { CoinPill } from '../components/Coin';
import { CategoryIcon } from '../components/CategoryPicker';
import { announce } from '../motion';
import { growthOf } from '../bonsai/growth';
import { phaseNow } from '../bonsai/Window';
import { catOf } from './catalog';
import { homeOf, install, itemOf, putAway, SPOTS, spotsFor, wearOf } from './home';
import Room from './Room';
import { phraseOf } from './speech';
import { STAGES } from './stages';
import { catState, drawState, statusLines } from './state';

export default function HomeCard({ S, update, T, coins, openCreator }) {
  const [n, setN] = useState(0); // caresses depuis l'ouverture de l'écran
  const [edit, setEdit] = useState(false);
  const [sel, setSel] = useState(null); // l'article qu'on déplace
  const cat = catOf(S), home = homeOf(S), gr = growthOf(S), st = catState(S, T), hour = new Date().getHours();
  const say = (i) => { const p = phraseOf(S, T, st, hour, i); return t(p.text, p.vars); };
  const pet = () => { setN(n + 1); announce(say(n + 1)); };

  // Aménager : on touche un meuble posé (ou rangé), puis un emplacement.
  const placed = Object.entries(home.put), isPut = (id) => Object.values(home.put).includes(id);
  const owned = Object.keys((S.lib && S.lib.own) || {}).map(itemOf).filter((it) => it && it.cat.place);
  const stored = owned.filter((it) => !isPut(it.id));
  const put = (spot) => { const id = sel; setSel(null); update((s) => install(s, id, spot)); announce(t(itemOf(id).label) + ', ' + t(SPOTS[spot].label)); };
  const spots = !edit ? null : sel
    ? spotsFor(sel).map((k) => ({ id: k, on: home.put[k] === sel, label: t('Placer ici : {x}', { x: t(SPOTS[k].label) }), onPress: () => (home.put[k] === sel ? setSel(null) : put(k)) }))
    : placed.map(([k, id]) => ({ id: k, on: true, label: t('Déplacer {x}', { x: t(itemOf(id).label) }), onPress: () => setSel(id) }));

  return (
    <Card hero style={{ padding: 14 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
        <H style={{ marginBottom: 0, flex: 1 }}>{cat ? cat.name : t('Ton chat t’attend')}</H>
        {cat ? <Btn label={t('Modifier')} a11y={t('Modifier mon chat')} ghost onPress={openCreator} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 13 }} /> : null}
        <CoinPill n={coins} bg={C.chip} textColor={C.tx} />
      </Row>
      <Room home={home} phase={phaseNow()} spots={spots} say={cat ? say(n) : null} onPet={pet} petLabel={cat ? t('Caresser {x}', { x: cat.name }) : ''}
        cat={cat ? { look: cat.look, state: { ...drawState(st), wear: wearOf(home), wave: n % 2 === 1 } } : null} />

      {edit ? (
        <View style={{ marginTop: 12 }}>
          <Text style={{ color: C.tx, fontSize: 14, lineHeight: 20 }}>
            {sel ? t('« {x} » : touche un emplacement.', { x: t(itemOf(sel).label) })
              : !owned.length ? t('Les meubles et objets achetés dans la boutique se placeront ici.')
                : placed.length ? t('Touche un meuble pour le déplacer.') : t('Choisis un objet à placer.')}
          </Text>
          {stored.length && !sel ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <Mu>{t('Rangés :')}</Mu>
              {stored.map((it) => <Btn key={it.id} label={t(it.label)} a11y={t('Placer {x}', { x: t(it.label) })} onPress={() => setSel(it.id)} style={{ paddingVertical: 8, paddingHorizontal: 12 }} textStyle={{ fontSize: 13 }} />)}
            </View>
          ) : null}
          <Row style={{ marginTop: 12 }}>
            {sel && isPut(sel) ? <Btn label={t('Ranger')} onPress={() => { const id = sel; setSel(null); update((s) => putAway(s, id)); }} /> : null}
            {sel ? <Btn label={t('Annuler')} ghost onPress={() => setSel(null)} /> : <Btn label={t('Terminé')} active onPress={() => setEdit(false)} />}
          </Row>
        </View>
      ) : <>
        {!cat ? (
          <View style={{ marginTop: 12 }}>
            <Mu>{t('Crée-le à ton image, ou à celle de ton animal.')}</Mu>
            <Btn label={t('Crée ton chat')} active onPress={openCreator} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
          </View>
        ) : null}
        <Row style={{ justifyContent: 'space-between', marginTop: 14, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t(STAGES[gr.st])}</Text>
            <Mu>{gr.max ? t('Dernière étape atteinte') : tn(gr.left, 'Encore {n} habitude avant « {x} »', 'Encore {n} habitudes avant « {x} »', { x: t(STAGES[gr.st + 1]) })}</Mu>
          </View>
          <Btn label={t('Aménager')} onPress={() => { setEdit(true); setSel(null); }} />
        </Row>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('Étape {a} sur {b}', { a: gr.st + 1, b: STAGES.length })} accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * gr.g) }}
          style={{ height: 4, borderRadius: 2, backgroundColor: C.track, marginTop: 10, overflow: 'hidden' }}>
          <View style={{ width: Math.round(100 * gr.g) + '%', height: '100%', backgroundColor: C.pri }} />
        </View>
        {cat ? statusLines(st).map((l) => (
          <View key={l.c} style={{ flexDirection: 'row', gap: 12, paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: C.line }}>
            <CategoryIcon h={{ c: l.c }} size={20} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.tx, fontSize: 15 }}>{t(l.text)}</Text>
              {l.tip ? <Mu>{t(l.tip)}</Mu> : null}
            </View>
          </View>
        )) : null}
        {cat && st.settling ? <Mu style={{ marginTop: 12 }}>{t('{x} s’installe : la première semaine, rien ne peut se dégrader.', { x: cat.name })}</Mu> : null}
      </>}
    </Card>
  );
}
