// L'écran Chat : sa pièce en grand, de la barre du haut jusqu'aux onglets. En haut, son nom, les pièces, et la barre de velours (Boutique,
// Inventaire, Amis, Pomodoro) ; en bas à droite, son passeport ; en bas à gauche, le son et le « ? ». Rien n'est écrit sous la pièce :
// son étape et son état sont dans le passeport (Passeport.js).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { nb, t, tn } from '../i18n';
import { announce } from '../motion';
import { wallet } from '../bonsai/coins';
import { growthOf } from '../bonsai/growth';
import { clock, pomoOf, PomodoroCard, remaining } from '../bonsai/Pomodoro';
import { phaseNow } from '../bonsai/Window';
import { avisOf } from '../cat/avis';
import { asked, openTasks } from '../cat/board';
import BoardView from '../cat/BoardView';
import CatArt from '../cat/CatArt';
import { catOf } from '../cat/catalog';
import { boardIn, layoutOf, putAwayPiece, saveLayout } from '../cat/free';
import { homeOf, setTint, wearOf } from '../cat/home';
import ItemPic from '../cat/ItemPic';
import { nowOf } from '../cat/now';
import Room from '../cat/Room';
import Rules from '../cat/Rules';
import Shop from '../cat/Shop';
import { ageOf } from '../cat/stages';
import { catState } from '../cat/state';
import TryOutfit from '../cat/TryOutfit';
import TryRoom from '../cat/TryRoom';
import { useNotes } from '../cat/useNotes';
import { useVoice } from '../cat/useVoice';
import { WORKS, workOf } from '../cat/work';
import WorkCat from '../cat/WorkCat';
import { CoinPill } from '../components/Coin';
import { GenieSheet } from '../components/fx';
import { Btn, Card, H, Mu } from '../components/ui';
import { roomFor } from './cadrage';
import { Ic } from './Icones';
import { NUM, ombre, Page, Rond, velours, web } from './kit';
import Passeport, { Carnet } from './Passeport';
import { Point } from './Point';
import { useMeteo } from './useMeteo';

const PILL = 'rgba(26,17,15,0.79)';
// Le temps du Pomodoro en cours, à la seconde ; c'est Monde.js qui le fait avancer, ici on ne fait que le lire.
function useTemps(S) {
  const p = pomoOf(S), [now, setNow] = useState(Date.now()), running = p.ph !== 'idle' && !p.paused;
  useEffect(() => { if (!running) return undefined; setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [running, p.end]);
  return { p, now: running ? now : Date.now(), running };
}
// Le bouton Pomodoro montre le temps qui reste (il se redessine seul, chaque seconde : la pièce, elle, ne bouge pas pour ça).
function Temps({ S, style }) {
  const { p, now } = useTemps(S);
  return <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[style, p.ph === 'idle' ? null : { color: C.hi, fontWeight: '700', fontVariant: ['tabular-nums'] }]}>{p.ph === 'idle' ? t('Pomodoro') : clock(remaining(p, now))}</Text>;
}
function Pomodoro({ S, update, T }) {
  const timer = useTemps(S), pp = timer.p, pause = pp.ph === 'break';
  return (
    <PomodoroCard S={S} update={update} T={T} timer={timer} art={<View style={{ alignItems: 'center', marginTop: pause ? 18 : 4 }}>
      {pp.ph === 'work'
        ? <><WorkCat S={S} T={T} task={pp.task} label={t(WORKS[workOf(pp.task)].label)} /><Mu style={{ marginTop: 4 }}>{t(WORKS[workOf(pp.task)].label)}</Mu></>
        : <CatArt S={S} T={T} size={pause ? 124 : 150} pose={pause ? 'sleep' : 'front'} />}
    </View>} />
  );
}
const Bouton = ({ n, label, onPress, a11y, dot, lit, children }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y || label}
    style={({ pressed }) => ({ flex: 1, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
    <View><Ic n={n} size={22} color={lit ? C.hi : '#FBE8C8'} />{dot ? <Point edge="#3A0F14" style={{ position: 'absolute', top: -2, right: -5 }} /> : null}</View>
    {children || <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={MOT}>{label}</Text>}
  </Pressable>
);
const MOT = { marginTop: 3, color: '#F5D9AE', fontSize: 14, lineHeight: 18 };

// Le nombre d'habitudes cochées aujourd'hui, la dernière fois qu'il l'a vu (le temps de la session).
let seenDone = null;

export default function Chat({ S, update, T, amis, openAmis, openCreator, openGuide, openSettings, banner, covered, foot }) {
  const win = useWindowDimensions(), insets = useSafeAreaInsets(), meteo = useMeteo(), [box, setBox] = useState(null), [flat, setFlat] = useState(false);
  const cat = catOf(S), home = homeOf(S), coins = wallet(S, T), gr = growthOf(S), st = catState(S, T), pomo = pomoOf(S).ph;
  const [n, setN] = useState(0); // caresses depuis l'ouverture de l'écran
  const voice = useVoice(() => ({ S, T, st, age: ageOf(gr.st) })), { said } = voice;
  const pet = () => { setN(n + 1); const p = voice.speak('pet'); if (p) announce(t(p.text, p.vars)); };
  // Une habitude cochée depuis la dernière fois : il saute de joie, et il dit autre chose.
  const done = ((S.d || {})[T] || []).length, [cheer, setCheer] = useState(0);
  useEffect(() => { if (seenDone !== null && done > seenDone) { setCheer((c) => c + 1); voice.speak('cheer'); } seenDone = done; }, [done]);

  // ---- Ses fenêtres : 'shop', 'mine' (l'inventaire), 'pomo', 'help', 'pass' (son passeport) ; l'essayage de la boutique s'ouvre par-dessus ----
  const [open, setOpen] = useState(null), shut = () => setOpen(null), api = useRef(null), flush = () => { if (api.current) api.current.flush(); };
  const [trying, setTrying] = useState(null), [paid, setPaid] = useState(null); // { aisle, id, tint } : le rayon, et l'article touché ; un mot après le paiement
  const openTry = (start) => { flush(); setPaid(null); setTrying(start); };
  const closeTry = (r) => { setTrying(null); if (!r || !r.ok) return; setPaid({ ...r, aisle: trying.aisle }); if (!open) announce(t('Ta pièce est enregistrée.')); };
  const Try = trying && trying.aisle === 'cat' ? TryOutfit : TryRoom;
  const thanks = paid && (paid.aisle === 'cat' ? (paid.total ? t('C’est à toi ! Ton chat porte sa nouvelle tenue.') : t('Sa tenue est enregistrée.')) : paid.total ? t('C’est à toi ! Ta nouvelle pièce est en place.') : t('Ta pièce est enregistrée.'));
  useEffect(() => { if (!paid) return undefined; const id = setTimeout(() => setPaid(null), 9000); return () => clearTimeout(id); }, [paid]);
  const boards = () => openTry({ aisle: 'home', open: 'board' });

  // ---- La pièce, et son tableau de tâches (les post-it, et la vue en grand) ----
  const L = useMemo(() => layoutOf(S), [S.lib]);
  const [big, setBig] = useState(false), notes = useNotes(S, big), board = boardIn(L), todo = openTasks(S).length;
  // (il va voir son tableau de lui-même : pas pendant qu'on l'a en grand sous les yeux, ni un jour difficile)
  const visits = useMemo(() => ({ ...voice.visits, on: !!cat && !!board && !big && !((S.m || {})[T] <= 2) }), [voice.visits, !!cat, !!board, big, (S.m || {})[T]]);
  const store = () => { setBig(false); flush(); update((s) => putAwayPiece(s, board)); announce(t('Le tableau est rangé. Tes tâches restent sur ta liste.')); };
  // « On s'y met », sur un post-it : la fenêtre du Pomodoro, et c'est tout (il se lance à la main).
  const work = () => { setBig(false); setTimeout(() => setOpen('pomo'), 260); announce(pomo === 'idle' ? t('Voici le Pomodoro. Lance-le quand tu veux.') : t('Le Pomodoro est déjà en route.')); };

  // ---- La mise en page ----
  const w = box ? box.width : win.width, h = box ? box.height : win.height - foot, top = insets.top + 10, roof = top + 44 + 8 + 62;
  const fit = useMemo(() => (flat ? null : roomFor(w, h, roof)), [flat, w, h, roof]), rw = fit ? fit.w : Math.min(w, 620), alone = fit && rw < w;
  const room = (
    <Room home={home} L={L} phase={phaseNow()} cheer={cheer} say={cat && said ? nb(t(said.text, said.vars)) : null} sayId={said ? said.n : 0} onSaid={voice.onSaid} onLife={voice.onLife} onPet={pet} petLabel={cat ? t('Caresser {x}', { x: cat.name }) : ''}
      cat={cat ? { look: cat.look, state: { ...nowOf(S, T, st), wear: wearOf(home), wave: n % 2 === 1 } } : null}
      onSave={(L2, mine) => update((s) => saveLayout(s, L2), !mine)} bare onTint={(id, k) => update((s) => setTint(s, id, k))} onNote={(msg) => announce(msg)}
      paused={!!trying || open === 'shop' || open === 'mine' || open === 'pass' || !!(amis && amis.open) || undefined} api={api} visits={visits} notes={notes} onBoard={() => setBig(true)} boardLabel={todo ? tn(todo, 'Tableau de tâches, {n} à faire', 'Tableau de tâches, {n} à faire') : t('Tableau de tâches, rien à faire')}
      outside={meteo} onFlat={() => setFlat(true)} {...(fit ? { format: fit.format, roof, round: alone ? 22 : 0 } : null)} />
  );
  const asks = amis && amis.on ? amis.recues.length : 0, avis = avisOf(S), propose = !!cat && !asked(S);
  const head = (
    <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 24, paddingRight: 10 }}>
      <Text accessibilityRole="header" aria-level={1} numberOfLines={1} adjustsFontSizeToFit style={[{ flex: 1, minWidth: 0, fontFamily: C.serif, color: C.ti, fontSize: 31, lineHeight: 42 }, NUM, ombre(null)]}>{cat ? cat.name : t('Chat')}</Text>
      <CoinPill seen="solde" n={coins} bg={PILL} textColor="#F5D9AE" style={{ height: 36, paddingLeft: 11, paddingRight: 14 }} />
      <Rond n="gear" size={24} label={t('Réglages')} onPress={() => openSettings()} />
    </View>
  );
  const bar = (
    <View accessibilityRole="toolbar" accessibilityLabel={t('Les pages du chat')} style={[{ height: 62, marginHorizontal: 16, paddingHorizontal: 6, borderRadius: 20, flexDirection: 'row', alignItems: 'center' }, velours(), ombre('0 6px 16px rgba(0,0,0,0.45),inset 0 0 0 1px rgba(216,117,122,0.32)')]}>
      <Bouton n="shop" label={t('Boutique')} onPress={() => { flush(); setOpen('shop'); }} />
      <Bouton n="mine" label={t('Inventaire')} onPress={() => { flush(); setOpen('mine'); }} />
      {amis && amis.on ? <Bouton n="amis" label={t('Amis')} dot={asks > 0} a11y={asks ? t('Amis') + ', ' + tn(asks, '{n} demande t’attend.', '{n} demandes t’attendent.') : undefined} onPress={openAmis} /> : null}
      <Bouton n="pomo" label={t('Pomodoro')} lit={pomo !== 'idle'} a11y={t('Pomodoro') + (pomo === 'idle' ? '' : ', ' + t(pomo === 'work' ? 'Au travail' : 'Pause'))} onPress={() => setOpen('pomo')}><Temps S={S} style={MOT} /></Bouton>
    </View>
  );
  // Ce qui attend une réponse : en haut de la pièce, sous la barre (un conflit de synchro, des pièces rendues, un cadeau).
  const words = (
    <View pointerEvents="box-none" style={{ paddingHorizontal: 16, paddingTop: 10, gap: 10 }}>
      {banner}
      {avis.slice(0, 1).map((a) => (
        <Card key={a.id}><H>{a.title}</H><Mu style={{ lineHeight: 19 }}>{a.text}</Mu><Btn label={t('Compris')} onPress={() => update(a.seen)} style={{ marginTop: 10, minHeight: 44, alignSelf: 'flex-start' }} /></Card>
      ))}
    </View>
  );
  // Sans chat : le créer. Avec un chat : on lui propose une fois un tableau de tâches.
  const ask = !cat ? (
    <Card><H>{t('Ton chat t’attend')}</H><Mu>{t('Crée-le à ton image, ou à celle de ton animal.')}</Mu><Btn label={t('Crée ton chat')} active onPress={openCreator} style={{ marginTop: 10, minHeight: 44 }} /></Card>
  ) : propose ? (
    <Card style={{ padding: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 60, height: 45 }}><ItemPic id="board:liege" /></View>
        <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: C.ti, fontSize: 15, fontWeight: '600' }}>{t('Un tableau pour tes tâches ?')}</Text><Mu>{t('Choisis le tien, c’est gratuit.')}</Mu></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <Btn label={t('Choisir')} active onPress={boards} style={{ flex: 1, minHeight: 44, paddingHorizontal: 6 }} />
        <Btn label={t('Non merci')} ghost onPress={() => update((s) => { s.lib = { ...(s.lib || {}), board: { no: 1 } }; })} style={{ flex: 1, minHeight: 44, paddingHorizontal: 6 }} />
      </View>
    </Card>
  ) : null;
  const help = <Rond n="help" size={24} label={t('Comment ça marche')} onPress={() => setOpen('help')} color="#FBE8C8" dark />;

  return (
    <View style={{ flex: 1 }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (!box || box.width !== width || box.height !== height) setBox({ width, height }); }}>
      {fit ? (
        <View style={{ width: rw, flex: 1, alignSelf: 'center', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>{room}</View>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 5 }}>
            <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: roof + 30 }, web && { backgroundImage: 'linear-gradient(rgba(22,18,12,0.94),rgba(22,18,12,0.72) 45%,rgba(22,18,12,0))' }]} />
            <View pointerEvents="box-none" style={{ paddingTop: top, gap: 8 }}>{head}{bar}</View>
            {words}
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, padding: 12 }}>
            {ask && !cat ? ask : null}
            <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <View style={{ width: 44, marginBottom: 50, marginLeft: -2 }}>{help}</View>
              <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0 }}>{cat ? ask : null}</View>
              {cat ? <Carnet onPress={() => { flush(); setOpen('pass'); }} /> : null}
            </View>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ width: rw, alignSelf: 'center', paddingTop: top, paddingBottom: 24, gap: 8 }}>
          {head}{bar}{words}
          <View style={{ paddingHorizontal: 16 }}>{room}</View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 18, paddingTop: 6 }}>{help}<View style={{ flex: 1 }}>{ask}</View>{cat ? <Carnet onPress={() => { flush(); setOpen('pass'); }} /> : null}</View>
        </ScrollView>
      )}
      {big && board ? <BoardView S={S} update={update} T={T} k={board.slice(6)} order={notes} onClose={() => setBig(false)} onChange={() => { setBig(false); boards(); }} onStore={store} onWork={work} /> : null}

      <Page visible={open === 'shop' || open === 'mine'} title={open === 'mine' ? t('Inventaire') : t('Boutique')} onClose={shut} right={open === 'mine' ? null : <CoinPill seen="solde" n={coins} bg={PILL} textColor="#F5D9AE" style={{ height: 36, paddingLeft: 11, paddingRight: 14 }} />}>
        {open === 'shop' || open === 'mine' ? <Shop key={open} only={open} flush={flush} S={S} update={update} T={T} onTry={openTry} notice={paid ? { aisle: paid.aisle, text: thanks } : null} /> : null}
      </Page>
      {cat ? <Passeport visible={open === 'pass'} onClose={shut} S={S} update={update} T={T} cat={cat} /> : null}
      {trying ? <Try S={S} update={update} T={T} start={trying} onClose={closeTry} /> : null}
      <GenieSheet visible={open === 'pomo'} onClose={shut} label={t('Pomodoro')} bottom={20 + insets.bottom}><ScrollView style={{ flexGrow: 0, flexShrink: 1 }}><Pomodoro S={S} update={update} T={T} /></ScrollView><Btn label={t('Fermer')} ghost onPress={shut} style={{ marginTop: 10, minHeight: 44 }} /></GenieSheet>
      <GenieSheet visible={open === 'help'} onClose={shut} label={t('Comment ça marche')} bottom={20 + insets.bottom}><ScrollView style={{ flexGrow: 0, flexShrink: 1 }}><Rules S={S} openGuide={() => { shut(); openGuide(); }} /></ScrollView><Btn label={t('Fermer')} ghost onPress={shut} style={{ marginTop: 14, minHeight: 44 }} /></GenieSheet>
    </View>
  );
}
