// L'onglet du chat (le fichier garde son ancien nom) : sa pièce et son état, la boutique et l'inventaire, le pomodoro et les règles.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { announce, isCalm } from '../motion';
import { Card, Grid, H, Mu } from '../components/ui';
import { PomodoroCard, usePomodoro } from '../bonsai/Pomodoro';
import { wallet } from '../bonsai/coins';
import { avisOf } from '../cat/avis';
import CatArt from '../cat/CatArt';
import { catOf } from '../cat/catalog';
import Creator from '../cat/Creator';
import HomeCard from '../cat/HomeCard';
import Passport from '../cat/Passport';
import Shop from '../cat/Shop';
import TryOutfit from '../cat/TryOutfit';
import TryRoom from '../cat/TryRoom';
import Rules from '../cat/Rules';
import { t } from '../i18n';
import WorkCat from '../cat/WorkCat';
import { WORKS, workOf } from '../cat/work';
import AmisCard from '../amis/AmisCard';

// scroller : la réf. de la page qui défile (App.js).
export default function Bonsai({ S, update, T, wide, openCreator, openGuide, amis, openAmis, scroller }) {
  const timer = usePomodoro(S, update, T), pp = timer.p;
  // L'essayage de la boutique, des meubles (TryRoom) ou d'une tenue (TryOutfit) : la pièce de la carte dort pendant ce temps
  // (elle enregistre d'abord ce qui ne l'est pas encore : l'essayage part de la pièce telle qu'elle est vraiment).
  const [trying, setTrying] = useState(null), roomApi = useRef(null); // { aisle, id, tint } : le rayon, et l'article touché
  const openTry = (start) => { if (roomApi.current) roomApi.current.flush(); setPaid(null); setTrying(start); };
  // après le paiement : un mot dans la boutique, quelques secondes
  const [paid, setPaid] = useState(null);
  // Un service de la boutique : « look » (son apparence, Creator.js) ou « name » (son prénom, Passport.js).
  const [service, setService] = useState(null), cat = catOf(S), Service = service === 'name' ? Passport : Creator;
  const openService = (id) => { setPaid(null); setService(id); };
  const closeService = (text) => { setService(null); if (text) setPaid({ aisle: 'cat', text }); };
  const closeTry = (r) => { setTrying(null); if (r && r.ok) setPaid({ ...r, aisle: trying.aisle }); };
  const Try = trying && trying.aisle === 'cat' ? TryOutfit : TryRoom;
  const thanks = paid && (paid.text ? paid.text : paid.aisle === 'cat' ? (paid.total ? t('C’est à toi ! Ton chat porte sa nouvelle tenue.') : t('Sa tenue est enregistrée.')) : paid.total ? t('C’est à toi ! Ta nouvelle pièce est en place.') : t('Ta pièce est enregistrée.'));
  useEffect(() => { if (!paid) return undefined; const id = setTimeout(() => setPaid(null), 9000); return () => clearTimeout(id); }, [paid]);
  const pomo = pp.ph === 'idle' ? null : pp.ph;
  // « On s'y met », sur un post-it : on descend jusqu'au Pomodoro, et c'est tout (il se lance à la main).
  const pomoAt = useRef(null);
  const toPomo = () => {
    announce(pomo ? t('Le Pomodoro est déjà en route.') : t('Voici le Pomodoro. Lance-le quand tu veux.'));
    setTimeout(() => { const page = scroller && scroller.current, at = pomoAt.current; if (!page || !at) return; at.measureLayout(page.getInnerViewRef ? page.getInnerViewRef() : page, (x, y) => page.scrollTo({ y: Math.max(0, y - 70), animated: !isCalm() }), () => {}); if (Platform.OS === 'web') at.focus({ preventScroll: true }); }, 380); // (le temps que la vue en grand se referme)
  };
  const avis = avisOf(S, true);
  const note = ({ id, title, text, seen }) => (
    <Card key={id}>
      <H>{title}</H>
      <Mu style={{ lineHeight: 19 }}>{text}</Mu>
      <Pressable onPress={() => update(seen)} accessibilityRole="button" hitSlop={8} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
        <Text style={{ color: C.pri, fontWeight: '600' }}>{t('Compris')}</Text>
      </Pressable>
    </Card>
  );
  return (
    <Grid wide={wide}>
      {avis.map(note)}
      {/* (une seule carte pour la mise en page : sur deux colonnes, la boutique et le pomodoro gardent leur place) */}
      <>
        <HomeCard S={S} update={update} T={T} coins={wallet(S, T)} openCreator={openCreator} onBoards={() => openTry({ aisle: 'home', open: 'board' })} onWork={toPomo} paused={!!trying || !!(amis && amis.open)} roomApi={roomApi} />
        <AmisCard amis={amis} onOpen={openAmis} />
      </>
      {/* La boutique et ses fenêtres comptent pour une seule carte : sinon, sur deux colonnes, les suivantes changeraient de place. */}
      <>
        <Shop flush={() => roomApi.current && roomApi.current.flush()} S={S} update={update} T={T} onTry={openTry} notice={paid ? { aisle: paid.aisle, text: thanks } : null} onService={openService} />
        {trying ? <Try S={S} update={update} T={T} start={trying} onClose={closeTry} /> : null}
        {service && cat ? <Service S={S} cat={cat} update={update} T={T} onClose={closeService} /> : null}
      </>
      <View ref={pomoAt} collapsable={false} tabIndex={-1} style={{ outlineStyle: 'none' }}><PomodoroCard S={S} update={update} T={T} timer={timer}
        art={<View style={{ alignItems: 'center', marginTop: pomo === 'break' ? 18 : 4 }}>
          {pomo === 'work'
            ? <><WorkCat S={S} T={T} task={pp.task} label={t(WORKS[workOf(pp.task)].label)} /><Mu style={{ marginTop: 4 }}>{t(WORKS[workOf(pp.task)].label)}</Mu></>
            : <CatArt S={S} T={T} size={pomo === 'break' ? 124 : 150} pose={pomo === 'break' ? 'sleep' : 'front'} />}
        </View>} /></View>
      <Card><Rules S={S} openGuide={openGuide} /></Card>
    </Grid>
  );
}
