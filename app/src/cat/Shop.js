// Deux onglets : la boutique (ce qu'on n'a pas encore) et l'inventaire (ce qu'on a : placer, retirer, changer de couleur).
// Fermés au départ ; toucher l'onglet ouvert le referme.
// La boutique, en deux rayons : l'appartement et le chat. Toucher une carte essaie l'article, sans l'acheter.
// L'appartement s'essaie dans ta vraie pièce (TryRoom.js, ouvert par onTry) : on y pose plusieurs articles, on les
// déplace comme dans l'aménagement, puis on paie le tout à la fin. Les vêtements s'essaient sur le chat, ici même.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { Card, Mu, Row } from '../components/ui';
import { announce } from '../motion';
import { CheckIcon, ChevronIcon } from '../components/icons';
import { Coin, CoinPill } from '../components/Coin';
import { challengeOf } from '../challenges';
import { buy, GAIN, wallet } from '../bonsai/coins';
import { cardLabel, cardState } from '../bonsai/shopState';
import { phaseNow } from '../bonsai/Window';
import { viewSvg } from './views';
import Cat from './Cat';
import { catOf, lookOf } from './catalog';
import { AISLES, catById, hasItem, homeOf, install, itemOf, setTint, TINTS, tryHome, wearOf } from './home';
import { bringIn, isPic, layoutOf, layRug, PICS, putAwayPiece } from './free';
import { itemSvg } from './roomArt';

const CLOTHES = AISLES[1].cats.map((c) => c.id);
// la petite pièce du bandeau « Essayer dans ma pièce » : un mur, le sol, une fenêtre, un canapé
const ROOM_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 58 44"><rect x="1" y="1" width="56" height="42" rx="7" fill="#5F8A76"/><path d="M1 30 L57 30 L57 36 Q57 43 50 43 L8 43 Q1 43 1 36 Z" fill="#B98A58"/><rect x="21" y="6" width="16" height="15" rx="1.5" fill="#DCEDF2" stroke="#2A1F1A" stroke-width="1.3"/><path d="M29 6 V21 M21 13.5 H37" stroke="#2A1F1A" stroke-width="1"/><path d="M9 27 Q9 22 14 22 L26 22 Q31 22 31 27 L31 33 L9 33 Z" fill="#8E3F36" stroke="#2A1F1A" stroke-width="1.3"/><path d="M7 29 Q7 26 10 26 L10 34 L7 34 Z M30 26 Q33 26 33 29 L33 34 L30 34 Z" fill="#7A352D" stroke="#2A1F1A" stroke-width="1.1"/><rect x="38" y="25" width="12" height="2.2" rx="1" fill="#7A5236" stroke="#2A1F1A" stroke-width="1"/><path d="M40 27 V33 M48 27 V33" stroke="#2A1F1A" stroke-width="1.3"/><circle cx="44" cy="22.5" r="2.3" fill="#E0B23E" stroke="#2A1F1A" stroke-width="0.9"/></svg>';
const Thumb = React.memo(function Thumb({ id, look, phase, tint, duvet }) {
  const [c, k] = id.split(':'), clothes = CLOTHES.includes(c);
  const xml = useMemo(() => (clothes || c === 'pic' ? null : c === 'land' ? viewSvg(k, phase) : itemSvg(id, tint, duvet)), [id, tint, phase, duvet]);
  if (c === 'pic') return <SvgXml xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 46"><rect x="16" y="8" width="20" height="30" fill="#F3E3D3" stroke="#2A1F1A" stroke-width="1.4"/><rect x="18.5" y="10.5" width="15" height="25" fill="${PICS[id].c}"/><path d="M18.5 30 l5-7 4 4 6-8 v16 h-15Z" fill="${PICS[id].d}"/></svg>`} width="100%" height={92} />;
  if (c === 'land') return <View style={{ width: 64, height: 99, borderRadius: 6, overflow: 'hidden', borderWidth: 3, borderColor: '#F1E9DA' }}><SvgXml xml={xml} width="100%" height="100%" /></View>;
  if (c === 'hat' || c === 'glasses') return <Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={102} head />;
  // Costumes et sacs : le chat entier ; bas et chaussures : le bas du corps, en plus grand.
  if (c === 'suit' || c === 'bag') return <Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={96} />;
  if (c === 'legs' || c === 'feet') return <View style={{ position: 'absolute', top: c === 'feet' ? -98 : -62 }}><Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={c === 'feet' ? 190 : 160} /></View>;
  // Écharpes et hauts : le haut du corps, en plus grand.
  if (clothes) return <View style={{ position: 'absolute', top: c === 'neck' ? -12 : -6 }}><Cat look={look} state={{ wear: itemOf(id).wear || {} }} size={c === 'neck' ? 175 : 155} /></View>;
  return <SvgXml xml={xml} width="100%" height={c === 'wall' ? 110 : 92} preserveAspectRatio={c === 'wall' ? 'xMidYMid slice' : 'xMidYMid meet'} />;
}, (a, b) => a.id === b.id && a.phase === b.phase && a.tint === b.tint && a.duvet === b.duvet && JSON.stringify(a.look) === JSON.stringify(b.look));

// Les cadres des murs (offerts) : seulement dans l'inventaire.
const FRAMES = { id: 'pic', label: 'Cadres', place: true };
const frames = Object.keys(PICS).map((id) => ({ id, k: id.slice(4), cat: FRAMES, label: 'Un cadre' }));
// flush() : la pièce vivante s'enregistre d'abord, pour ne rien perdre de ce qu'on vient d'y déplacer.
// onTry({ id, tint }) : ouvre l'essayage dans la pièce, avec cet article (ou rien) ; notice : un mot après un paiement.
export default function Shop({ S, update, T, onTry, notice, flush }) {
  const [mode, setMode] = useState(null); // 'shop', 'mine' (l'inventaire), ou fermé
  const [msg, setMsg] = useState(null);
  const [aisle, setAisle] = useState('home');
  const [tab0, setTab] = useState('bed');
  const [ask, setAsk] = useState(null); // l'article dont on demande la confirmation d'achat
  const [trying, setTrying] = useState(null); // { id, tint }
  const coins = wallet(S, T), phase = phaseNow(), home = homeOf(S), cat = catOf(S), look = cat ? cat.look : lookOf(null);
  const L = useMemo(() => layoutOf(S), [S.lib]);
  const group = AISLES.find((a) => a.id === aisle), shown = trying ? tryHome(home, trying.id, null, trying.tint) : home;
  const tried = trying ? itemOf(trying.id) : null, clothes = aisle === 'cat';
  const mine = mode === 'mine', has0 = (it) => it.cat.id === 'pic' || hasItem(S, it.id);
  // la boutique montre ce qu'on n'a pas, l'inventaire ce qu'on a (sans les rayons vides)
  const listOf = (c) => (c === 'pic' ? frames : Object.keys(catById(c).items).filter((k) => k !== 'none').map((k) => itemOf(c + ':' + k))).filter((it) => has0(it) === mine);
  const cats = mine ? [...group.cats, ...(clothes ? [] : [FRAMES])].filter((c) => listOf(c.id).length) : group.cats;
  const tab = cats.some((c) => c.id === tab0) ? tab0 : cats.length ? cats[0].id : null, items = tab ? listOf(tab) : [];

  const reset = () => { setAsk(null); setTrying(null); setMsg(null); };
  const pick = (a, id) => { setAisle(a); setTab(id); reset(); };
  const placed = (it) => it.cat.place || it.cat.top;
  const isOn = (it) => (tab === 'rug' ? home.rug === it.k && !!L.at.rug : placed(it) ? !!(L.at[it.id] || L.wall[it.id]) : home[tab] === it.k);
  const tryOn = (it) => { setAsk(null); setMsg(null); if (!clothes) { if (mine) { if (!isOn(it)) act(it, 'install'); return; } if (onTry) onTry({ id: it.id }); return; } setTrying(trying && trying.id === it.id ? null : { id: it.id }); };
  // Une couleur : retenue si le meuble est déjà à toi ; sinon, il s'essaie dans la pièce dans cette couleur.
  const pickTint = (it, k) => {
    setAsk(null);
    if (!clothes && !hasItem(S, it.id)) { if (onTry) onTry({ id: it.id, tint: k }); return; }
    setTrying({ id: it.id, tint: k }); if (hasItem(S, it.id)) update((s) => setTint(s, it.id, k));
  };
  // Poser (un meuble, un objet) : il arrive dans la pièce sur une place libre ; le reste s'installe.
  const put = (s, it) => { if (placed(it)) return bringIn(s, it.id); if (it.cat.id === 'rug') layRug(s); return install(s, it.id); };
  const act = (it, kind) => {
    if (kind === 'try') { tryOn(it); return; }
    if (kind === 'buy') { setAsk(it.id); setTrying({ id: it.id }); return; }
    reset();
    if (flush) flush();
    if (kind === 'confirm') setMsg(t('{x} est dans ton inventaire.', { x: t(it.label) }));
    if (kind === 'confirm') update((s) => { if (buy(s, T, it.id, it.price)) { if (trying && trying.tint) setTint(s, it.id, trying.tint); put(s, it); } });
    if (kind === 'install') {
      // pas de place libre : on le dit
      if (placed(it) && !bringIn(JSON.parse(JSON.stringify(S)), it.id)) { const m = t('Pas de place libre pour {x}.', { x: t(it.label) }); setMsg(m); announce(m); return; }
      update((s) => put(s, it));
    }
    // Retirer : un meuble ou un objet retourne dans tes affaires (la place reste vide) ; un vêtement s'enlève.
    if (kind === 'remove') update((s) => (placed(it) ? putAwayPiece(s, it.id) : it.cat.id === 'rug' ? putAwayPiece(s, 'rug') : install(s, it.cat.id + ':none')));
  };

  return (
    <Card>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
        {[['shop', 'Boutique'], ['mine', 'Inventaire']].map(([k, label]) => {
          const on = mode === k;
          return (
            <Pressable key={k} onPress={() => { setMode(on ? null : k); reset(); }} accessibilityRole="tab" accessibilityState={{ selected: on, expanded: on }}
              style={({ pressed }) => ({ flex: 1, minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: on ? C.pri : 'transparent', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ color: on ? C.onPri : C.tx, fontSize: 15, fontWeight: '700' }}>{t(label)}</Text>
              <View style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }}><ChevronIcon size={16} color={on ? C.onPri : C.mu} /></View>
            </Pressable>
          );
        })}
      </View>
      {mode === 'shop' ? <Row style={{ justifyContent: 'space-between', marginTop: 10, gap: 8 }}><Mu style={{ flex: 1 }}>{t('Des meubles pour la pièce, des vêtements pour ton chat.')}</Mu><CoinPill n={coins} bg={C.accSoft} textColor={C.tx} /></Row> : null}
      {mode ? <>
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
        {/* L'essai : le chat habillé ici ; les meubles, dans ta pièce (l'essayage) */}
        {clothes ? (
          <View style={{ marginTop: 12 }}>
            <View style={{ borderRadius: 16, backgroundColor: '#24483B', alignItems: 'center', paddingTop: 6 }}><Cat look={look} state={{ wear: wearOf(shown), wave: true }} size={230} /></View>
            <Row style={{ justifyContent: 'space-between', marginTop: 8, minHeight: 38, gap: 8 }}>
              {tried ? <>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.tx, fontSize: 13 }} numberOfLines={1}><Text style={{ color: C.mu }}>{t('Essai : ')}</Text>{t(tried.label)}</Text>
                </View>
                <Pressable onPress={reset} accessibilityRole="button" hitSlop={6}
                  style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
                  <Text style={{ color: C.tx, fontSize: 12, fontWeight: '600' }}>{t('Arrêter l’essai')}</Text>
                </Pressable>
              </> : <Mu style={{ fontSize: 12 }}>{t('Touche un vêtement pour l’essayer.')}</Mu>}
            </Row>
          </View>
        ) : <>
          {notice ? (
            <View accessibilityLiveRegion="polite" style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.accSoft, borderWidth: 1, borderColor: C.pri }}>
              <CheckIcon size={18} color={C.pri} />
              <Text style={{ flex: 1, color: C.tx, fontSize: 14, fontWeight: '600' }}>{notice}</Text>
            </View>
          ) : null}
          {mine ? null : <Pressable onPress={() => onTry && onTry(null)} accessibilityRole="button" accessibilityLabel={t('Essayer dans ma pièce')}
            style={({ pressed }) => ({ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: '#24483B', opacity: pressed ? 0.85 : 1 })}>
            <View style={{ width: 58, height: 44 }}><SvgXml xml={ROOM_ICON} width={58} height={44} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#F6EEDC', fontWeight: '700', fontSize: 15 }}>{t('Essayer dans ma pièce')}</Text>
              <Text style={{ color: 'rgba(246,238,220,0.75)', fontSize: 12, lineHeight: 17, marginTop: 2 }}>{t('Pose des meubles chez toi, déplace-les, puis paie le tout à la fin.')}</Text>
            </View>
            <View style={{ transform: [{ rotate: '-90deg' }] }}><ChevronIcon size={20} color="#F6EEDC" /></View>
          </Pressable>}
        </>}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}
          contentContainerStyle={{ flexDirection: 'row', gap: 2, padding: 4, borderRadius: 12, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
          {cats.map((x) => (
            <Pressable key={x.id} onPress={() => pick(aisle, x.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }}
              style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, alignItems: 'center', backgroundColor: tab === x.id ? C.pri : 'transparent' }}>
              <Text numberOfLines={1} style={{ color: tab === x.id ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{t(x.label)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {msg ? <Text accessibilityLiveRegion="polite" style={{ color: C.tx, fontSize: 14, fontWeight: '600', marginTop: 12 }}>{msg}</Text> : null}
        {items.length ? null : <Mu style={{ marginTop: 14, lineHeight: 20 }}>{mine ? t('Rien ici pour l’instant. Ce que tu achètes dans la boutique arrive ici.') : t('Tu as déjà tout dans ce rayon.')}</Mu>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          {items.map((it) => {
            const free = !it.price && !it.ch, has = has0(it), on = isOn(it), isTried = !!trying && trying.id === it.id;
            const st0 = cardState({ item: it, has, on, coins, asking: ask === it.id });
            // l'appartement : ce qui n'est pas à toi s'essaie dans la pièce, et se paie là-bas
            const st = !clothes && (st0.kind === 'buy' || st0.kind === 'short' || st0.kind === 'confirm') ? { ...st0, kind: 'try' } : st0;
            const chName = it.ch ? t(challengeOf(it.ch).name) : null;
            const won = chName ? (has ? t('Gagné avec « {x} »', { x: chName }) : t('À gagner avec le défi « {x} »', { x: chName })) : null;
            const onLabel = clothes ? t('Porté') : t('Installé'), still = mine && !clothes ? on : on && !placed(it);
            const removable = st.kind === 'installed' && (placed(it) || it.cat.id === 'rug' || (clothes && it.k !== 'none'));
            const label = removable ? (!clothes ? t('Retirer') : t('Enlever')) : {
              installed: onLabel, install: it.k === 'none' ? t('Enlever') : clothes ? t('Porter') : placed(it) ? t('Placer') : t('Installer'), locked: t('Défi'),
              confirm: clothes ? t('Acheter et porter ?') : t('Acheter et installer ?'), buy: String(it.price), short: String(it.price), try: t('Essayer'),
            }[st.kind];
            const strong = st.kind === 'install' || st.kind === 'confirm' || st.kind === 'try', dim = st.kind === 'short' || st.kind === 'locked';
            return (
              <View key={it.id} style={{ flexGrow: 1, flexBasis: 140, maxWidth: '48.5%', borderRadius: 18, backgroundColor: C.card2, padding: 10, borderWidth: isTried ? 1.5 : 1, borderStyle: isTried ? 'dashed' : 'solid', borderColor: on || isTried ? C.pri : C.line }}>
                <Pressable onPress={() => tryOn(it)} disabled={still} accessibilityRole="button" accessibilityState={{ selected: isTried, disabled: still }}
                  accessibilityLabel={cardLabel({ action: still ? t(it.label) : mine && !clothes ? t('Placer {x}', { x: t(it.label) }) : t('Essayer {x}', { x: t(it.label) }), desc: it.desc ? t(it.desc) : null, notes: [on ? onLabel : null, free ? t('Offert') : null, won] })}
                  style={({ pressed }) => ({ flexGrow: 1, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
                  <View style={{ height: 110, width: '100%', borderRadius: 12, backgroundColor: '#24483B', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    <Thumb id={it.id} look={look} phase={phase} tint={isTried && trying.tint ? trying.tint : home.tint[it.id]} duvet={home.duvet} />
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
                  {free && !mine ? <Mu style={{ fontSize: 12 }}>{t('Offert')}</Mu> : null}
                  {!clothes && !mine && it.price && !it.ch ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Coin size={14} />
                      <Text style={{ color: C.tx, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{it.price}</Text>
                    </View>
                  ) : null}
                  {won ? <Mu style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2 }}>{won}</Mu> : null}
                </Pressable>
                <Pressable onPress={() => act(it, removable ? 'remove' : st.kind)} disabled={dim || (st.kind === 'installed' && !removable)} accessibilityRole="button"
                  accessibilityLabel={st.kind === 'locked' ? won : st.kind === 'try' ? t('Essayer {x} dans ma pièce ({n} pièces)', { x: t(it.label), n: it.price }) : st.kind === 'buy' || st.kind === 'short' ? t('Acheter {x} pour {n} pièces', { x: t(it.label), n: it.price }) : label + ' ' + t(it.label)}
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
                {st0.kind === 'short' ? <Mu style={{ fontSize: 12, marginTop: 4, textAlign: 'center' }}>{t('Il manque {n}', { n: st0.missing })}</Mu> : null}
              </View>
            );
          })}
        </View>
        {mine ? null : <Mu style={{ fontSize: 12, marginTop: 12, lineHeight: 18 }}>{t('Habitude cochée +{h} · Toutes les habitudes du jour +{all} · Tâche faite +{t} · Rendez-vous ou cours passé +{ev} · Séance de salle +{w} · Examen passé +{x} · Pomodoro +{p}', GAIN)}</Mu>}
      </> : null}
    </Card>
  );
}
