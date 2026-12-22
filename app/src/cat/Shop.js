// La boutique, en deux rayons : l'appartement et le chat. Toucher une carte essaie l'article, sans l'acheter :
// dans la pièce, ou sur le chat. Ce qui se pose propose ses emplacements, à toucher dans la pièce.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { Card, H, Mu, Row } from '../components/ui';
import { ChevronIcon } from '../components/icons';
import { Coin, CoinPill } from '../components/Coin';
import { challengeOf } from '../challenges';
import { buy, GAIN, wallet } from '../bonsai/coins';
import { cardLabel, cardState } from '../bonsai/shopState';
import { phaseNow } from '../bonsai/Window';
import { viewSvg } from './views';
import Cat from './Cat';
import { catOf, lookOf } from './catalog';
import { AISLES, bestSpot, catById, hasItem, homeOf, install, itemOf, putAway, setTint, specOf, spotsFor, TINTS, tryHome, wearOf } from './home';
import { spotLabel } from './places';
import Room from './Room';
import { itemSvg } from './roomArt';
import { catState, drawState } from './state';

const CLOTHES = AISLES[1].cats.map((c) => c.id);
const Thumb = React.memo(function Thumb({ id, look, phase, tint }) {
  const [c, k] = id.split(':'), clothes = CLOTHES.includes(c);
  const xml = useMemo(() => (clothes ? null : c === 'land' ? viewSvg(k, phase) : itemSvg(id, tint)), [id, tint, phase]);
  if (c === 'land') return <View style={{ width: 64, height: 99, borderRadius: 6, overflow: 'hidden', borderWidth: 3, borderColor: '#F1E9DA' }}><SvgXml xml={xml} width="100%" height="100%" /></View>;
  if (c === 'hat' || c === 'glasses') return <Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={102} head />;
  // Costumes et sacs : le chat entier ; bas et chaussures : le bas du corps, en plus grand.
  if (c === 'suit' || c === 'bag') return <Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={96} />;
  if (c === 'legs' || c === 'feet') return <View style={{ position: 'absolute', top: c === 'feet' ? -98 : -62 }}><Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={c === 'feet' ? 190 : 160} /></View>;
  // Écharpes et hauts : le haut du corps, en plus grand.
  if (clothes) return <View style={{ position: 'absolute', top: c === 'neck' ? -12 : -6 }}><Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={c === 'neck' ? 175 : 155} /></View>;
  return <SvgXml xml={xml} width="100%" height={c === 'wall' ? 110 : 92} preserveAspectRatio={c === 'wall' ? 'xMidYMid slice' : 'xMidYMid meet'} />;
}, (a, b) => a.id === b.id && a.phase === b.phase && a.tint === b.tint && JSON.stringify(a.look) === JSON.stringify(b.look));

export default function Shop({ S, update, T }) {
  const [open, setOpen] = useState(false);
  const [aisle, setAisle] = useState('home');
  const [tab, setTab] = useState('bed');
  const [ask, setAsk] = useState(null); // l'article dont on demande la confirmation d'achat
  const [trying, setTrying] = useState(null); // { id, spot, tint }
  const coins = wallet(S, T), phase = phaseNow(), home = homeOf(S), cat = catOf(S), look = cat ? cat.look : lookOf(null);
  const group = AISLES.find((a) => a.id === aisle), shown = trying ? tryHome(home, trying.id, trying.spot, trying.tint) : home;
  const tried = trying ? itemOf(trying.id) : null, clothes = aisle === 'cat';
  const items = Object.keys(catById(tab).items).map((k) => itemOf(tab + ':' + k));

  const reset = () => { setAsk(null); setTrying(null); };
  const pick = (a, id) => { setAisle(a); setTab(id); reset(); };
  const placed = (it) => it.cat.place || it.cat.top, key = (it) => (it.cat.top ? 'on' : 'at');
  const isOn = (it) => (placed(it) ? Object.values(home[key(it)]).includes(it.id) : home[tab] === it.k);
  const spotOf = (it) => (!placed(it) ? null : trying && trying.id === it.id ? trying.spot : bestSpot(home, it.id));
  const tryOn = (it) => { setAsk(null); setTrying(trying && trying.id === it.id ? null : { id: it.id, spot: spotOf(it) }); };
  // Une couleur : à l'essai, et retenue si le meuble est déjà à toi.
  const pickTint = (it, k) => { setAsk(null); setTrying({ id: it.id, spot: spotOf(it), tint: k }); if (hasItem(S, it.id)) update((s) => setTint(s, it.id, k)); };
  const where = (it, z) => (it.cat.top ? t('Sur : {x}', { x: t(itemOf(home.at[z]).label) }) : t(spotLabel(z, specOf(it.id))));
  const act = (it, kind) => {
    const spot = spotOf(it);
    if (kind === 'buy') { setAsk(it.id); setTrying({ id: it.id, spot }); return; }
    reset();
    if (kind === 'confirm') update((s) => { if (buy(s, T, it.id, it.price)) { if (trying && trying.tint) setTint(s, it.id, trying.tint); if (spot || !placed(it)) install(s, it.id, spot); } });
    if (kind === 'install') update((s) => install(s, it.id, spot));
    // Retirer : un meuble ou un objet retourne dans tes affaires (la place reste vide) ; un vêtement s'enlève.
    if (kind === 'remove') update((s) => (placed(it) ? putAway(s, it.id) : install(s, it.cat.id + ':none')));
  };
  const spots = tried && placed(tried)
    ? spotsFor(home, tried.id).map((k) => ({ id: k, kind: tried.cat.top ? 'top' : 'zone', on: k === trying.spot, label: t('Placer ici : {x}', { x: where(tried, k) }), onPress: () => setTrying({ ...trying, spot: k }) })) : null;

  return (
    <Card>
      <Pressable onPress={() => { setOpen((o) => !o); reset(); }} accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? t('Fermer la boutique') : t('Ouvrir la boutique')} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H style={{ marginBottom: 0 }}>{t('Boutique')}</H>
          <Row style={{ gap: 8 }}>
            <CoinPill n={coins} bg={C.accSoft} textColor={C.tx} />
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronIcon size={20} color={C.tx} /></View>
          </Row>
        </Row>
        {open ? null : <Mu style={{ marginTop: 4 }}>{t('Des meubles pour la pièce, des vêtements pour ton chat.')}</Mu>}
      </Pressable>
      {open ? <>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {AISLES.map((a) => {
            const on = a.id === aisle;
            return (
              <Pressable key={a.id} onPress={() => pick(a.id, a.cats[0].id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={({ pressed }) => ({ flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: on ? C.pri : C.line, backgroundColor: on ? C.pri : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ color: on ? C.onPri : C.tx, fontWeight: '600', fontSize: 14 }}>{t(a.label)}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* L'essai : la pièce, ou le chat habillé */}
        <View style={{ marginTop: 12 }}>
          {clothes
            ? <View style={{ borderRadius: 16, backgroundColor: '#24483B', alignItems: 'center', paddingTop: 6 }}><Cat look={look} state={{ wear: wearOf(shown), wave: true }} size={230} /></View>
            : <Room home={shown} phase={phase} cat={cat && !spots ? { look, state: { ...drawState(catState(S, T)), wear: wearOf(home) } } : null} spots={spots} still />}
          <Row style={{ justifyContent: 'space-between', marginTop: 8, minHeight: 38, gap: 8 }}>
            {tried ? <>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.tx, fontSize: 13 }} numberOfLines={1}><Text style={{ color: C.mu }}>{t('Essai : ')}</Text>{t(tried.label)}</Text>
                {spots ? <Mu style={{ fontSize: 12 }}>{!spots.length ? t('Il faut d’abord une table ou une commode pour le poser.') : spots.length > 1 ? t('Touche un cercle pour choisir la place.') : where(tried, trying.spot)}</Mu> : null}
              </View>
              <Pressable onPress={reset} accessibilityRole="button" hitSlop={6}
                style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{t('Arrêter l’essai')}</Text>
              </Pressable>
            </> : <Mu style={{ fontSize: 12 }}>{clothes ? t('Touche un vêtement pour l’essayer.') : t('Touche un article pour l’essayer dans la pièce.')}</Mu>}
          </Row>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}
          contentContainerStyle={{ flexDirection: 'row', gap: 2, padding: 4, borderRadius: 12, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
          {group.cats.map((x) => (
            <Pressable key={x.id} onPress={() => pick(aisle, x.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }}
              style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, alignItems: 'center', backgroundColor: tab === x.id ? C.pri : 'transparent' }}>
              <Text numberOfLines={1} style={{ color: tab === x.id ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{t(x.label)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          {items.map((it) => {
            const free = !it.price && !it.ch, has = hasItem(S, it.id), on = isOn(it), isTried = !!trying && trying.id === it.id;
            // Un meuble déjà posé, essayé ailleurs : on peut le placer là.
            const elsewhere = placed(it) && isTried && !!trying.spot && home[key(it)][trying.spot] !== it.id;
            const st = cardState({ item: it, has, on: on && !elsewhere, coins, asking: ask === it.id });
            const chName = it.ch ? t(challengeOf(it.ch).name) : null;
            const won = chName ? (has ? t('Gagné avec « {x} »', { x: chName }) : t('À gagner avec le défi « {x} »', { x: chName })) : null;
            const onLabel = clothes ? t('Porté') : t('Installé'), still = on && !placed(it);
            const removable = st.kind === 'installed' && (placed(it) || (clothes && it.k !== 'none'));
            const label = removable ? (placed(it) ? t('Retirer') : t('Enlever')) : {
              installed: onLabel, install: it.k === 'none' ? t('Enlever') : clothes ? t('Porter') : placed(it) ? t('Placer') : t('Installer'), locked: t('Défi'),
              confirm: clothes ? t('Acheter et porter ?') : t('Acheter et installer ?'), buy: String(it.price), short: String(it.price),
            }[st.kind];
            const strong = st.kind === 'install' || st.kind === 'confirm', dim = st.kind === 'short' || st.kind === 'locked';
            return (
              <View key={it.id} style={{ flexGrow: 1, flexBasis: 140, maxWidth: '48.5%', borderRadius: 18, backgroundColor: C.card2, padding: 10, borderWidth: isTried ? 1.5 : 1, borderStyle: isTried ? 'dashed' : 'solid', borderColor: on || isTried ? C.pri : C.line }}>
                <Pressable onPress={() => tryOn(it)} disabled={still} accessibilityRole="button" accessibilityState={{ selected: isTried, disabled: still }}
                  accessibilityLabel={cardLabel({ action: still ? t(it.label) : t('Essayer {x}', { x: t(it.label) }), desc: it.desc ? t(it.desc) : null, notes: [on ? onLabel : null, free ? t('Offert') : null, won] })}
                  style={({ pressed }) => ({ flexGrow: 1, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
                  <View style={{ height: 110, width: '100%', borderRadius: 12, backgroundColor: '#24483B', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    <Thumb id={it.id} look={look} phase={phase} tint={isTried && trying.tint ? trying.tint : home.tint[it.id]} />
                    {it.rare ? (
                      <View style={{ position: 'absolute', top: 6, left: 6, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, backgroundColor: '#E0B23E' }}>
                        <Text style={{ color: '#2A2230', fontSize: 11, fontWeight: '700' }}>{t('Rare')}</Text>
                      </View>
                    ) : null}
                    {on ? (
                      <View style={{ position: 'absolute', top: 6, right: 6, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, backgroundColor: C.pri }}>
                        <Text style={{ color: C.onPri, fontSize: 11, fontWeight: '600' }}>{onLabel}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ color: C.tx, fontWeight: '600', fontSize: 13, marginTop: 8, textAlign: 'center' }} numberOfLines={2}>{t(it.label)}</Text>
                  {it.desc ? <Mu style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2, minHeight: 32 }}>{t(it.desc)}</Mu> : null}
                  {free && it.k !== 'none' ? <Mu style={{ fontSize: 12 }}>{t('Offert')}</Mu> : null}
                  {won ? <Mu style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2 }}>{won}</Mu> : null}
                </Pressable>
                <Pressable onPress={() => act(it, removable ? 'remove' : st.kind)} disabled={dim || (st.kind === 'installed' && !removable)} accessibilityRole="button"
                  accessibilityLabel={st.kind === 'locked' ? won : st.kind === 'buy' || st.kind === 'short' ? t('Acheter {x} pour {n} pièces', { x: t(it.label), n: it.price }) : label + ' ' + t(it.label)}
                  style={({ pressed }) => ({ marginTop: 8, alignSelf: 'stretch', minHeight: 40, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, backgroundColor: strong ? C.pri : 'transparent', borderColor: strong ? C.pri : C.line, opacity: dim ? 0.45 : pressed ? 0.7 : 1 })}>
                  {st.kind === 'buy' || st.kind === 'short' ? <Coin size={15} /> : null}
                  <Text style={{ color: strong ? C.onPri : C.tx, fontWeight: '600', fontSize: 13, textAlign: 'center' }}>{label}</Text>
                </Pressable>
                {it.tints ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 8 }}>
                    {Object.entries(TINTS[it.tints]).map(([k, x]) => {
                      const now = (isTried && trying.tint) || home.tint[it.id] || Object.keys(TINTS[it.tints])[0];
                      return <Pressable key={k} onPress={() => pickTint(it, k)} hitSlop={3} accessibilityRole="button" accessibilityState={{ selected: now === k }} accessibilityLabel={t('{x}, couleur {c}', { x: t(it.label), c: t(x.label) })}
                        style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: x.c, borderWidth: now === k ? 3 : 1, borderColor: now === k ? C.pri : C.line }} />;
                    })}
                  </View>
                ) : null}
                {st.kind === 'short' ? <Mu style={{ fontSize: 12, marginTop: 4, textAlign: 'center' }}>{t('Il manque {n}', { n: st.missing })}</Mu> : null}
              </View>
            );
          })}
        </View>
        <Mu style={{ fontSize: 12, marginTop: 12, lineHeight: 18 }}>{t('Habitude cochée +{h} · Toutes les habitudes du jour +{all} · Tâche faite +{t} · Rendez-vous ou cours passé +{ev} · Séance de salle +{w} · Examen passé +{x} · Pomodoro +{p}', GAIN)}</Mu>
      </> : null}
    </Card>
  );
}
