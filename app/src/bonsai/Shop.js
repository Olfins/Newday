// La boutique de l'onglet Bonsaï, en vitrine : en haut, ta pièce en grand ; toucher une carte y
// essaie l'objet, sans l'acheter. Feuillage, paysages, pots, accessoires, sellettes, bois, murs et
// objets s'achètent avec les pièces ; le premier de chaque catégorie est offert.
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
import { cardLabel, cardState, lookOf } from './shopState';
import { t } from '../i18n';
import { challengeOf } from '../challenges';

// initial : état de départ (pour la galerie de vérification) : { open, tab, trying, confirm }.
export default function Shop({ S, update, T, g, health, shelves, initial = {} }) {
  const [open, setOpen] = useState(!!initial.open);
  const [tab, setTab] = useState(initial.tab || 'leaf');
  const [confirm, setConfirm] = useState(initial.confirm || null);
  const [trying, setTrying] = useState(initial.trying || null); // { cat, k } : l'objet essayé dans la pièce
  const coins = wallet(S, T);
  const phase = phaseNow(); // les aperçus montrent la pièce et le ciel de l'heure actuelle
  const setup = setupOf(S);
  const cat = CATS.find((c) => c.id === tab);
  const items = Object.entries(cat.items).map(([k, v]) => ({ k, id: tab + ':' + k, ...v }));
  const tried = trying ? CATS.find((c) => c.id === trying.cat).items[trying.k] : null;

  const reset = () => { setConfirm(null); setTrying(null); };
  const hasIt = (it) => (!it.price && !it.ch) || owns(S, it.id);

  // Toucher une carte : l'essayer dans la pièce (ou arrêter l'essai si elle l'est déjà).
  const tryOn = (it) => {
    setConfirm(null);
    const same = trying && trying.cat === tab && trying.k === it.k;
    setTrying(same || setup[tab] === it.k ? null : { cat: tab, k: it.k });
  };

  const act = (it, kind) => {
    if (kind === 'buy') { setConfirm(it.id); setTrying({ cat: tab, k: it.k }); return; }
    if (kind === 'confirm') {
      reset();
      update((s) => { if (buy(s, T, it.id, it.price)) equip(s, tab, it.k); });
      return;
    }
    if (kind === 'install') { reset(); update((s) => equip(s, tab, it.k === cat.base ? null : it.k)); }
  };

  return (
    <Card>
      <Pressable onPress={() => { setOpen((o) => !o); reset(); }} accessibilityRole="button" accessibilityState={{ expanded: open }}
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
      {/* La vitrine : ta pièce, avec l'objet essayé */}
      <View style={{ marginTop: 12 }}>
        <Library shelves={shelves} g={g} health={health} setup={lookOf(setup, trying)} phase={phase} still style={{ borderRadius: 14 }} />
        <Row style={{ justifyContent: 'space-between', marginTop: 8, minHeight: 32, gap: 8 }}>
          {tried ? <>
            <Text style={{ color: C.tx, fontSize: 13, flexShrink: 1 }} numberOfLines={1}>
              <Text style={{ color: C.mu }}>{t('Essai : ')}</Text>{t(tried.label)}
            </Text>
            <Pressable onPress={reset} accessibilityRole="button"
              style={({ pressed }) => ({ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{t('Revenir à ma pièce')}</Text>
            </Pressable>
          </> : <Mu style={{ fontSize: 12 }}>{t('Touche un objet pour l’essayer dans ta pièce.')}</Mu>}
        </Row>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, flexGrow: 0 }}
        contentContainerStyle={{ flexDirection: 'row', gap: 2, padding: 4, borderRadius: 999, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
        {CATS.map((c) => (
          <Pressable key={c.id} onPress={() => { setTab(c.id); reset(); }} accessibilityRole="tab" accessibilityState={{ selected: tab === c.id }}
            style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', backgroundColor: tab === c.id ? C.pri : 'transparent' }}>
            <Text numberOfLines={1} style={{ color: tab === c.id ? C.onPri : C.tx, fontWeight: '600', fontSize: 12 }}>{t(c.label)}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        {items.map((it) => {
          const free = !it.price && !it.ch;
          const has = hasIt(it);
          const on = setup[tab] === it.k;
          const st = cardState({ item: it, has, on, coins, asking: confirm === it.id });
          const isTried = trying && trying.cat === tab && trying.k === it.k;
          const look = { ...setup, [tab]: it.k };
          const near = tab === 'pot' || tab === 'leaf' || tab === 'deco';
          // Pour les accessoires, on zoome sur le pot pour bien les voir.
          const size = tab === 'deco' ? 160 : near ? 92 : 78;
          const preview = tab === 'land'
            ? <LandscapeArt id={it.k} phase={phase} width={56} />
            : near || tab === 'stand'
            ? <View style={{ width: size, flexShrink: 0, marginBottom: tab === 'deco' ? -14 : 0 }}><TreeArt g={Math.max(0.45, g)} health={Math.max(0.85, health)} pot={look.pot} stand={look.stand} leaf={look.leaf} deco={look.deco} size={size} dark enso={tab !== 'deco'} /></View>
            : <View style={{ width: 118 }}><Library shelves={shelves} g={g} health={health} setup={look} phase={phase} style={{ borderRadius: 8 }} still /></View>;
          const chName = it.ch ? t(challengeOf(it.ch).name) : null;
          const badge = on ? t('Installé') : st.kind === 'locked' ? t('Défi') : null;
          const label = {
            installed: t('Installé'), install: t('Installer'), locked: t('Défi'),
            confirm: t('Acheter et installer ?'), buy: String(it.price), short: String(it.price),
          }[st.kind];
          const strong = st.kind === 'install' || st.kind === 'confirm';
          const dim = st.kind === 'short' || st.kind === 'locked';
          return (
            <View key={it.id} style={{
              flexGrow: 1, flexBasis: 140, maxWidth: '48.5%', borderRadius: 18, backgroundColor: C.card2, padding: 10,
              borderWidth: isTried ? 1.5 : 1, borderStyle: isTried ? 'dashed' : 'solid', borderColor: on || isTried ? C.pri : C.line,
            }}>
              <Pressable onPress={() => tryOn(it)} disabled={on} accessibilityRole="button" accessibilityState={{ selected: !!isTried, disabled: on }}
                accessibilityLabel={cardLabel({
                  action: on ? t(it.label) : t('Essayer {x} dans la pièce', { x: t(it.label) }),
                  desc: it.desc ? t(it.desc) : null,
                  notes: [badge, free ? t('Offert') : null, chName ? (has ? t('Gagné avec « {x} »', { x: chName }) : t('À gagner avec le défi « {x} »', { x: chName })) : null],
                })}
                style={({ pressed }) => ({ flexGrow: 1, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
                <View style={{ height: 104, width: '100%', borderRadius: 12, backgroundColor: C.lav3, alignItems: 'center', justifyContent: tab === 'deco' ? 'flex-end' : 'center', overflow: 'hidden' }}>
                  {preview}
                  {badge ? (
                    <View style={{ position: 'absolute', top: 6, right: 6, paddingVertical: 2, paddingHorizontal: 7, borderRadius: 999, backgroundColor: on ? C.pri : C.accSoft, borderWidth: on ? 0 : 1, borderColor: C.line }}>
                      <Text style={{ color: on ? C.onPri : C.tx, fontSize: 11, fontWeight: '600' }}>{badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={{ color: C.tx, fontWeight: '600', fontSize: 13, marginTop: 8, textAlign: 'center' }} numberOfLines={1}>{t(it.label)}</Text>
                {it.desc ? <Mu style={{ fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 2, minHeight: 30 }} numberOfLines={2}>{t(it.desc)}</Mu> : null}
                {free ? <Mu style={{ fontSize: 11 }}>{t('Offert')}</Mu> : null}
                {chName ? <Mu style={{ fontSize: 11, textAlign: 'center' }} numberOfLines={2}>{has ? t('Gagné avec « {x} »', { x: chName }) : t('À gagner avec le défi « {x} »', { x: chName })}</Mu> : null}
              </Pressable>
              <Pressable onPress={() => act(it, st.kind)} disabled={dim || st.kind === 'installed'} accessibilityRole="button"
                accessibilityLabel={st.kind === 'locked' ? t('À gagner avec le défi « {x} »', { x: chName }) : st.kind === 'buy' || st.kind === 'short' ? t('Acheter {x} pour {n} pièces', { x: t(it.label), n: it.price }) : label + ' ' + t(it.label)}
                style={({ pressed }) => ({
                  marginTop: 8, alignSelf: 'stretch', flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
                  paddingVertical: 8, borderRadius: 999, borderWidth: 1,
                  backgroundColor: strong ? C.pri : 'transparent', borderColor: strong ? C.pri : C.line,
                  opacity: dim ? 0.45 : pressed ? 0.7 : 1,
                })}>
                {st.kind === 'buy' || st.kind === 'short' ? <Coin size={15} /> : null}
                <Text style={{ color: strong ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{label}</Text>
              </Pressable>
              {st.kind === 'short' ? <Mu style={{ fontSize: 11, marginTop: 4, textAlign: 'center' }}>{t('Il manque {n}', { n: st.missing })}</Mu> : null}
            </View>
          );
        })}
      </View>
      <Mu style={{ fontSize: 12, marginTop: 12, lineHeight: 18 }}>
        {t('Tes pièces viennent de tes habitudes, tâches, rendez-vous et pomodoros. Elles changent les couleurs et le décor, pas la taille de l’arbre : lui ne grandit qu’avec tes habitudes.')}
      </Mu>
      <Mu style={{ fontSize: 12, marginTop: 6, lineHeight: 18 }}>
        {t('Habitude cochée +{h} · Toutes les habitudes du jour +{all} · Tâche faite +{t} · Rendez-vous ou cours passé +{ev} · Séance de salle +{w} · Examen passé +{x} · Pomodoro +{p}', GAIN)}
      </Mu>
      </> : null}
    </Card>
  );
}
