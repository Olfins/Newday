// La boutique de l'onglet Bonsaï : feuillage, paysages de la fenêtre, pots, accessoires, sellettes, bois de la bibliothèque, murs et objets,
// à acheter avec ses pièces. Le premier de chaque catégorie est offert.
// Fermée par défaut pour ne pas prendre de place : on appuie sur l'en-tête pour l'ouvrir.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C } from '../theme';
import { Card, H, Mu, Row } from '../components/ui';
import { ChevronIcon } from '../components/icons';
import { Coin, CoinPill } from '../components/Coin';
import { TreeArt } from './Bonsai';
import Library from './Library';
import { LandscapeArt, phaseNow } from './Window';
import { CATS, setupOf } from './items';
import { buy, equip, owns, wallet, GAIN } from './coins';
import { t } from '../i18n';
import { challengeOf } from '../challenges';

export default function Shop({ S, update, T, g, health, shelves }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('leaf');
  const [confirm, setConfirm] = useState(null);
  const coins = wallet(S, T);
  const phase = phaseNow(); // les aperçus de paysage montrent le ciel de l'heure actuelle
  const setup = setupOf(S);
  const cat = CATS.find((c) => c.id === tab);
  const items = Object.entries(cat.items).map(([k, v]) => ({ k, id: tab + ':' + k, ...v }));

  const press = (it) => {
    const free = !it.price && !it.ch;
    const has = free || owns(S, it.id);
    if (!has && it.ch) return; // objet de défi : il se gagne, il ne s'achète pas
    if (!has) {
      if (coins < it.price) return;
      if (confirm !== it.id) { setConfirm(it.id); return; }
      setConfirm(null);
      update((s) => { if (buy(s, T, it.id, it.price)) equip(s, tab, it.k); });
      return;
    }
    update((s) => equip(s, tab, it.k === cat.base ? null : it.k));
  };

  return (
    <Card>
      <Pressable onPress={() => { setOpen((o) => !o); setConfirm(null); }} accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? t('Fermer la boutique') : t('Ouvrir la boutique')}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H style={{ marginBottom: 0 }}>{t('Boutique')}</H>
          <Row style={{ gap: 8 }}>
            <CoinPill n={coins} bg={C.accSoft} textColor={C.tx} />
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronIcon size={20} color={C.tx} /></View>
          </Row>
        </Row>
        {open ? null : <Mu style={{ marginTop: 4 }}>{t('Appuie pour ouvrir la boutique.')}</Mu>}
      </Pressable>
      {open ? <>
      <Mu style={{ marginTop: 4 }}>{t('Tes pièces viennent de tes habitudes, tâches, rendez-vous et pomodoros. Elles changent les couleurs et le décor, pas la taille de l’arbre : lui ne grandit qu’avec tes habitudes.')}</Mu>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, flexGrow: 0 }}
        contentContainerStyle={{ flexDirection: 'row', gap: 2, padding: 4, borderRadius: 999, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
        {CATS.map((c) => (
          <Pressable key={c.id} onPress={() => { setTab(c.id); setConfirm(null); }} accessibilityRole="tab" accessibilityState={{ selected: tab === c.id }}
            style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', backgroundColor: tab === c.id ? C.pri : 'transparent' }}>
            <Text numberOfLines={1} style={{ color: tab === c.id ? C.onPri : C.tx, fontWeight: '600', fontSize: 12 }}>{t(c.label)}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        {items.map((it) => {
          const free = !it.price && !it.ch;
          const has = free || owns(S, it.id);
          const on = setup[tab] === it.k;
          // Objet de défi pas encore gagné : verrouillé, avec le nom du défi.
          const locked = !has && !!it.ch;
          const short = !has && !locked && coins < it.price;
          const asking = confirm === it.id;
          const look = { ...setup, [tab]: it.k };
          const near = tab === 'pot' || tab === 'leaf' || tab === 'deco';
          // Pour les accessoires, on zoome sur le pot pour bien les voir.
          const size = tab === 'deco' ? 160 : near ? 92 : 78;
          const preview = tab === 'land'
            ? <LandscapeArt id={it.k} phase={phase} width={56} />
            : near || tab === 'stand'
            ? <View style={{ width: size, flexShrink: 0, marginBottom: tab === 'deco' ? -14 : 0 }}><TreeArt g={Math.max(0.45, g)} health={Math.max(0.85, health)} pot={look.pot} stand={look.stand} leaf={look.leaf} deco={look.deco} size={size} dark={C.dark} enso={tab !== 'deco'} /></View>
            : <View style={{ width: 118 }}><Library shelves={shelves} g={g} health={health} setup={look} style={{ borderRadius: 8 }} still /></View>;
          let btn, btnOn = false;
          if (locked) btn = t('Défi');
          else if (!has) { btn = asking ? t('Confirmer ?') : null; btnOn = asking; }
          else { btn = on ? t('Installé') : t('Installer'); btnOn = !on; }
          return (
            <View key={it.id} style={{ flexGrow: 1, flexBasis: 140, maxWidth: '48.5%', borderRadius: 18, backgroundColor: C.card2, borderWidth: 1, borderColor: on ? C.pri : C.line, padding: 10, alignItems: 'center' }}>
              <View style={{ height: 104, width: '100%', borderRadius: 12, backgroundColor: C.lav3, alignItems: 'center', justifyContent: tab === 'deco' ? 'flex-end' : 'center', overflow: 'hidden' }}>
                {preview}
                {on ? (
                  <View style={{ position: 'absolute', top: 6, right: 6, paddingVertical: 2, paddingHorizontal: 7, borderRadius: 999, backgroundColor: C.pri }}>
                    <Text style={{ color: C.onPri, fontSize: 11, fontWeight: '700' }}>{t('INSTALLÉ')}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={{ color: C.tx, fontWeight: '700', fontSize: 13, marginTop: 8, textAlign: 'center' }} numberOfLines={1}>{t(it.label)}</Text>
              {free ? <Mu style={{ fontSize: 11 }}>{t('Offert')}</Mu> : null}
              {it.ch ? <Mu style={{ fontSize: 11, textAlign: 'center' }} numberOfLines={2}>{has ? t('Gagné avec « {x} »', { x: t(challengeOf(it.ch).name) }) : t('À gagner avec le défi « {x} »', { x: t(challengeOf(it.ch).name) })}</Mu> : null}
              <Pressable onPress={() => press(it)} disabled={short || on || locked} accessibilityRole="button"
                accessibilityLabel={has ? btn + ' ' + t(it.label) : locked ? t('À gagner avec le défi « {x} »', { x: t(challengeOf(it.ch).name) }) : t('Acheter {x} pour {n} pièces', { x: t(it.label), n: it.price })}
                style={({ pressed }) => ({
                  marginTop: 8, alignSelf: 'stretch', flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
                  paddingVertical: 8, borderRadius: 999, borderWidth: 1,
                  backgroundColor: btnOn ? C.pri : 'transparent', borderColor: btnOn ? C.pri : C.line,
                  opacity: short || locked ? 0.45 : pressed ? 0.7 : 1,
                })}>
                {!has && !asking && !locked ? <Coin size={15} /> : null}
                <Text style={{ color: btnOn ? C.onPri : C.tx, fontWeight: '700', fontSize: 13 }}>{btn || it.price}</Text>
              </Pressable>
              {short ? <Mu style={{ fontSize: 11, marginTop: 4 }}>{t('Il manque {n}', { n: it.price - coins })}</Mu> : null}
            </View>
          );
        })}
      </View>
      <Mu style={{ fontSize: 12, marginTop: 12, lineHeight: 18 }}>
        {t('Habitude cochée +{h} · Toutes les habitudes du jour +{all} · Tâche faite +{t} · Rendez-vous ou cours passé +{ev} · Séance de salle +{w} · Examen passé +{x} · Pomodoro +{p}', GAIN)}
      </Mu>
      </> : null}
    </Card>
  );
}
