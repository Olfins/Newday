// La carte principale de l'onglet : le chat chez lui, ce qu'il dit (useVoice.js : une phrase en arrivant, une autre à chaque caresse), son étape,
// quatre lignes sur son état. Les meubles se prennent directement dans la pièce (Room.js) ;
// ce qui est rangé est dans l'inventaire, à côté de la boutique (Shop.js).
import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { C } from '../theme';
import { nb, t, tn } from '../i18n';
import { Btn, Card, H, Mu, Row } from '../components/ui';
import { CoinPill } from '../components/Coin';
import { CategoryIcon } from '../components/CategoryPicker';
import { announce } from '../motion';
import { growthOf } from '../bonsai/growth';
import { phaseNow } from '../bonsai/Window';
import { catOf } from './catalog';
import { homeOf, setTint, wearOf } from './home';
import { boardIn, layoutOf, putAwayPiece, saveLayout } from './free';
import { nowOf } from './now';
import Room from './Room';
import { ageOf, STAGES } from './stages';
import { catState, statusLines } from './state';
import { asked, boardOf, openTasks } from './board';
import BoardView from './BoardView';
import ItemPic from './ItemPic';
import { useNotes } from './useNotes';
import { useVoice } from './useVoice';

// Le nombre d'habitudes cochées aujourd'hui, la dernière fois qu'il l'a vu (le temps de la session).
let seenDone = null;

// onBoards() : ouvrir le rayon des tableaux de tâches ; onWork() : montrer le Pomodoro.
// paused : l'essayage de la boutique est ouvert par-dessus ; roomApi : la réf. où la pièce met ses gestes (Bonsai.js).
export default function HomeCard({ S, update, T, coins, openCreator, onBoards, onWork, paused, roomApi }) {
  const [n, setN] = useState(0); // caresses depuis l'ouverture de l'écran
  const cat = catOf(S), home = homeOf(S), gr = growthOf(S), st = catState(S, T);
  const voice = useVoice(() => ({ S, T, st, age: ageOf(gr.st) })), { said } = voice;
  const pet = () => { setN(n + 1); const p = voice.speak('pet'); if (p) announce(t(p.text, p.vars)); };
  // Une habitude cochée depuis la dernière fois : il saute de joie, et il dit autre chose.
  const done = ((S.d || {})[T] || []).length, [cheer, setCheer] = useState(0);
  useEffect(() => { if (seenDone !== null && done > seenDone) { setCheer((c) => c + 1); voice.speak('cheer'); } seenDone = done; }, [done]);

  // La pièce, telle qu'elle est enregistrée.
  const L = useMemo(() => layoutOf(S), [S.lib]);

  // Son tableau de tâches : les post-it de la pièce, et la vue en grand.
  const [big, setBig] = useState(false), notes = useNotes(S, big), board = boardIn(L), todo = openTasks(S).length;
  // (il va voir son tableau de lui-même : pas pendant qu'on l'a en grand sous les yeux, ni un jour difficile)
  const visits = useMemo(() => ({ ...voice.visits, on: !!cat && !!board && !big && !((S.m || {})[T] <= 2) }), [voice.visits, !!cat, !!board, big, (S.m || {})[T]]);
  const flush = () => { if (roomApi && roomApi.current) roomApi.current.flush(); };
  const store = () => { setBig(false); flush(); update((s) => putAwayPiece(s, board)); announce(t('Le tableau est rangé. Tes tâches restent sur ta liste.')); };

  return (
    <Card hero style={{ padding: 14 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
        <H style={{ marginBottom: 0, flex: 1 }}>{cat ? cat.name : t('Ton chat t’attend')}</H>
        <CoinPill seen="solde" n={coins} bg={C.chip} textColor={C.tx} />
      </Row>
      <Room home={home} L={L} phase={phaseNow()} cheer={cheer} style={{ marginHorizontal: -6, width: undefined, alignSelf: 'stretch' }} say={cat && said ? nb(t(said.text, said.vars)) : null} sayId={said ? said.n : 0} onSaid={voice.onSaid} onLife={voice.onLife} onPet={pet} petLabel={cat ? t('Caresser {x}', { x: cat.name }) : ''}
        cat={cat ? { look: cat.look, state: { ...nowOf(S, T, st), wear: wearOf(home), wave: n % 2 === 1 } } : null}
        onSave={(L2, mine) => update((s) => saveLayout(s, L2), !mine)} bare onTint={(id, k) => update((s) => setTint(s, id, k))} onNote={(msg) => announce(msg)}
        paused={paused} api={roomApi} visits={visits} notes={notes} onBoard={() => setBig(true)} boardLabel={todo ? tn(todo, 'Tableau de tâches, {n} à faire', 'Tableau de tâches, {n} à faire') : t('Tableau de tâches, rien à faire')} />
      {big && board ? <BoardView S={S} update={update} T={T} k={board.slice(6)} order={notes} onClose={() => setBig(false)} onChange={() => { setBig(false); onBoards(); }} onStore={store} onWork={onWork ? () => { setBig(false); onWork(); } : null} /> : null}
      {cat && !asked(S) && onBoards ? (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line }}>
          <Row style={{ gap: 12 }}>
            <View style={{ width: 76, height: 57 }}><ItemPic id="board:liege" /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t('Un tableau pour tes tâches ?')}</Text>
              <Mu style={{ marginTop: 2 }}>{t('Choisis le tien, c’est gratuit.')}</Mu>
            </View>
          </Row>
          <Row style={{ gap: 8, marginTop: 10 }}>
            <Btn label={t('Choisir')} active onPress={onBoards} style={{ flex: 1, minHeight: 44 }} />
            <Btn label={t('Non merci')} ghost onPress={() => update((s) => { s.lib = { ...(s.lib || {}), board: { no: 1 } }; })} style={{ flex: 1, minHeight: 44 }} />
          </Row>
        </View>
      ) : null}

      <>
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
      </>
    </Card>
  );
}
