// Deux onglets : la boutique (ce qu'on n'a pas encore) et l'inventaire (ce qu'on a : placer, retirer, changer de couleur).
// Fermés au départ ; toucher l'onglet ouvert le referme.
// La boutique, en deux rayons : l'appartement et le chat. Toucher une carte essaie l'article, sans l'acheter, dans un grand
// écran ouvert par onTry : les meubles dans ta vraie pièce (TryRoom.js), les vêtements sur ton chat (TryOutfit.js). On y
// essaie plusieurs articles ensemble, puis on paie le tout à la fin. Le rayon du chat a aussi ses deux services (ServiceUi.js)
// et, en premier, les collections (collections.js) : trois boutons, puis les vitrines du groupe choisi, qui se déplient.
// Pendant les fêtes, tout y est moins cher (fetes.js) : un bandeau le dit en haut, et chaque prix montre l'ancien, barré.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { nb, t } from '../i18n';
import { fmt } from '../dates';
import { feteOn, FETES, lastDay } from '../fetes';
import { Card, EVEN, Mu, Row } from '../components/ui';
import { announce } from '../motion';
import { CheckIcon, ChevronIcon, HangerIcon } from '../components/icons';
import { CoinPill } from '../components/Coin';
import { challengeOf } from '../challenges';
import { GAIN, wallet } from '../bonsai/coins';
import { cardLabel, cardState } from '../bonsai/shopState';
import { phaseNow } from '../bonsai/Window';
import './lands';
import { viewSvg } from './views';
import Cat from './Cat';
import { stageOf } from './now';
import { shotOf } from './shots';
import { catOf, lookOf } from './catalog';
import { AISLES, catById, hasItem, homeOf, install, isFree, itemOf, setTint, TINTS, tryHome, wearOf } from './home';
import { COLL_TAB, GROUPS } from './collections';
import { Banner, Groups, Title } from './CollShelf';
import { boardOf, isBoard } from './board';
import { bringIn, isGift, laidAs, layoutOf, PICS, putAwayPiece } from './free';
import { countRugs, MAX_RUGS } from './rugs';
import { buyable } from './cart';
import ItemPic from './ItemPic';
import { FETE_LOGO, OUTFIT_LOGO, ROOM_LOGO } from './logos';
import PriceTag, { priceSaid } from './PriceTag';
import Services from './ServiceUi';

const CLOTHES = AISLES[1].cats.map((c) => c.id);
const Thumb = React.memo(function Thumb({ id, look, stage, phase, tint, duvet }) {
  const [c, k] = id.split(':'), clothes = CLOTHES.includes(c);
  const xml = useMemo(() => (c === 'land' ? viewSvg(k, phase) : null), [id, phase]);
  if (c === 'land') return <View style={{ width: 64, height: 99, borderRadius: 6, overflow: 'hidden', borderWidth: 3, borderColor: '#F1E9DA' }}><SvgXml xml={xml} width="100%" height="100%" /></View>;
  if (clothes) return <Cat look={look} state={{ stage, wear: itemOf(id).wear || {} }} size={110} view={shotOf(id)} />; // chaque vêtement, porté et vu de près
  return <View style={{ width: '100%', height: c === 'wall' ? 110 : 104 }}><ItemPic id={id} tint={tint} duvet={duvet} /></View>;
}, (a, b) => a.id === b.id && a.stage === b.stage && a.phase === b.phase && a.tint === b.tint && a.duvet === b.duvet && JSON.stringify(a.look) === JSON.stringify(b.look));

// Les cadres des murs (offerts) : seulement dans l'inventaire.
const FRAMES = { id: 'pic', label: 'Cadres', place: true };
const frames = Object.keys(PICS).filter(isGift).map((id) => ({ id, k: id.slice(4), cat: FRAMES, label: 'Un cadre' }));
// Le bandeau de la promo, du premier au dernier jour des fêtes.
function Sale({ T }) {
  const last = lastDay(T);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 14, backgroundColor: C.accSoft, borderWidth: 1, borderColor: C.accLine }}>
      <View style={{ width: 40, height: 40 }}><SvgXml xml={FETE_LOGO} width={40} height={40} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: C.tx, fontSize: 14, lineHeight: 19, fontWeight: '600', ...EVEN }}>{nb(t('Fêtes de fin d’année : -{p} % sur toute la boutique', { p: FETES.cut }))}</Text>
        <Text style={{ color: last ? C.hi : C.mu, fontSize: 12, lineHeight: 17, marginTop: 1, fontWeight: last ? '700' : '400' }}>{last ? nb(t('Dernier jour !')) : t('Jusqu’au {d} inclus', { d: fmt(FETES.to, { day: 'numeric', month: 'long' }) })}</Text>
      </View>
    </View>
  );
}
const Bare = ({ children }) => <View>{children}</View>;
const Shelf = ({ children, style }) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }, style]}>{children}</View>;
// flush() : la pièce vivante s'enregistre d'abord, pour ne rien perdre de ce qu'on vient d'y déplacer.
// onTry({ aisle, id, tint, tab, coll }) : ouvre l'essayage de ce rayon, avec cet article (ou rien) ; notice : { aisle, text }, un mot après
// un paiement ; onService(id) : ouvre un service (« look », « name »).
// only : toujours la boutique, ou toujours l'inventaire, sans onglets ni cadre (« Univers » : chacun a sa page).
export default function Shop({ S, update, T, onTry, notice, flush, onService, only }) {
  const [mode, setMode] = useState(only || null); // 'shop', 'mine' (l'inventaire), ou fermé
  const [msg, setMsg] = useState(null);
  const [aisle, setAisle] = useState('home');
  const [tab0, setTab] = useState('bed');
  const [trying, setTrying] = useState(null); // { id, tint } : ce qu'on essaie dans l'inventaire
  const [coll0, setColl] = useState(GROUPS[0].id); // le groupe ouvert dans l'onglet « Collections »
  const [open, setOpen] = useState({}); // ses vitrines dépliées (une collection qui n'en a qu'une est dépliée d'avance)
  const coins = wallet(S, T), phase = phaseNow(), home = homeOf(S), cat = catOf(S), look = cat ? cat.look : lookOf(null), stage = stageOf(S);
  const L = useMemo(() => layoutOf(S), [S.lib]);
  const group = AISLES.find((a) => a.id === aisle), shown = trying ? tryHome(home, trying.id, null, trying.tint) : home;
  const tried = trying ? itemOf(trying.id) : null, clothes = aisle === 'cat';
  const mine = mode === 'mine', bk = (boardOf(S) || {}).k, has0 = (it) => it.cat.id === 'pic' || (it.cat.id === 'board' ? mine && it.k === bk : hasItem(S, it.id)); // (les tableaux, gratuits, restent tous en boutique ; l'inventaire a le sien)
  // la boutique montre ce qu'on n'a pas, l'inventaire ce qu'on a (sans les rayons vides)
  const inColl = (g) => g.parts.flatMap((p) => p.items).filter((it) => has0(it) === mine), groups = GROUPS.filter((g) => !mine || inColl(g).length), coll = groups.find((g) => g.id === coll0) || groups[0];
  const listOf = (c) => (c === 'pic' ? frames : c === COLL_TAB.id ? (coll ? inColl(coll) : []) : Object.keys(catById(c).items).filter((k) => k !== 'none').map((k) => itemOf(c + ':' + k))).filter((it) => (c === 'board' && !mine) || has0(it) === mine);
  const all = clothes ? [COLL_TAB, ...group.cats] : mine ? [...group.cats, FRAMES] : group.cats, cats = mine ? all.filter((c) => listOf(c.id).length) : all;
  const tab = cats.some((c) => c.id === tab0) ? tab0 : cats.length ? cats[0].id : null, items = tab ? listOf(tab) : [];

  const Box = only ? Bare : Card;
  const reset = () => { setTrying(null); setMsg(null); };
  const pick = (a, id) => { setAisle(a); setTab(id); reset(); };
  const rug = (it) => it.cat.id === 'rug', placed = (it) => it.cat.place || it.cat.top || rug(it), idIn = (it) => (rug(it) ? laidAs(S, it.k) : it.id); // (idIn : son nom dans la pièce)
  const isOn = (it) => (placed(it) ? !!(L.at[idIn(it)] || L.wall[it.id]) : home[it.cat.id] === it.k);
  const tryOn = (it) => { setMsg(null); if (!mine) { if (onTry) onTry({ aisle, id: it.id, tab, coll: coll0 }); return; } if (!clothes) { if (!isOn(it)) act(it, 'install'); return; } setTrying(trying && trying.id === it.id ? null : { id: it.id }); };
  // Une couleur : retenue si le meuble est déjà à toi ; sinon, il s'essaie dans la pièce dans cette couleur.
  const pickTint = (it, k) => {
    if (!hasItem(S, it.id)) { if (onTry) onTry({ aisle, id: it.id, tint: k }); return; }
    setTrying({ id: it.id, tint: k }); update((s) => setTint(s, it.id, k));
  };
  // Poser (un meuble, un objet) : il arrive dans la pièce sur une place libre ; le reste s'installe.
  const put = (s, it) => (placed(it) ? bringIn(s, idIn(it)) : install(s, it.id));
  const act = (it, kind) => {
    if (kind === 'try') { tryOn(it); return; }
    reset();
    if (flush) flush();
    if (kind === 'install') {
      // pas de place libre : on le dit
      if (placed(it) && !bringIn(JSON.parse(JSON.stringify(S)), idIn(it))) { const m = rug(it) && countRugs(L.at) >= MAX_RUGS ? t('Quatre tapis à la fois, c’est le maximum. Range-en un pour sortir celui-ci.') : isBoard(it.id) ? t('Tes murs sont pleins. Range un cadre pour accrocher le tableau.') : t('Pas de place libre pour {x}.', { x: t(it.label) }); setMsg(m); announce(m); return; }
      update((s) => put(s, it));
    }
    // Retirer : un meuble ou un objet retourne dans tes affaires (la place reste vide) ; un vêtement s'enlève.
    if (kind === 'remove') update((s) => (placed(it) ? putAwayPiece(s, idIn(it)) : install(s, it.cat.id + ':none')));
  };

  // Une carte : la vignette, le nom, la phrase, le prix (ou comment le gagner), et son bouton.
  const card = (it) => {
    const free = isFree(it), has = has0(it), on = isOn(it), isTried = !!trying && trying.id === it.id;
    const st0 = cardState({ item: it, has, on, coins, T });
    // ce qui n'est pas à toi s'essaie en grand, et se paie là-bas (un vêtement de défi s'essaie, mais se gagne)
    const board = it.cat.id === 'board' && !mine, st = board || st0.kind === 'buy' || st0.kind === 'short' || (clothes && st0.kind === 'locked') ? { ...st0, kind: 'try' } : st0;
    const chName = it.ch ? t(challengeOf(it.ch).name) : null;
    const won = it.stage ? t('Offerte au Mini-boss') : chName ? (has ? t('Gagné avec « {x} »', { x: chName }) : t('À gagner avec le défi « {x} »', { x: chName })) : null;
    const onLabel = clothes ? t('Porté') : t('Installé'), still = mine && !clothes ? on : on && !placed(it);
    const removable = st.kind === 'installed' && (placed(it) || (clothes && it.k !== 'none'));
    const label = removable ? (!clothes ? t('Retirer') : t('Enlever')) : {
      installed: onLabel, install: it.k === 'none' ? t('Enlever') : clothes ? t('Porter') : placed(it) ? t('Placer') : t('Installer'), locked: t('Défi'),
      try: t('Essayer'),
    }[st.kind];
    const strong = st.kind === 'install' || st.kind === 'try', dim = st.kind === 'locked';
    return (
      <View key={it.id} style={{ flexGrow: 1, flexBasis: 140, maxWidth: '48.5%', borderRadius: 18, backgroundColor: C.card2, padding: 10, borderWidth: isTried ? 1.5 : 1, borderStyle: isTried ? 'dashed' : 'solid', borderColor: on || isTried ? C.pri : C.line }}>
        <Pressable onPress={() => tryOn(it)} disabled={still} accessibilityRole="button" accessibilityState={{ selected: isTried, disabled: still }}
          accessibilityLabel={cardLabel({ action: still ? t(it.label) : mine && !clothes ? t('Placer {x}', { x: t(it.label) }) : t('Essayer {x}', { x: t(it.label) }), desc: it.desc ? t(it.desc) : null, notes: [on ? onLabel : null, free ? t(board ? 'Gratuit' : 'Offert') : null, won] })}
          style={({ pressed }) => ({ flexGrow: 1, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
          <View style={{ height: 110, width: '100%', borderRadius: 12, backgroundColor: C.cadre || '#24483B', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Thumb id={it.id} look={look} stage={stage} phase={phase} tint={isTried && trying.tint ? trying.tint : home.tint[it.id]} duvet={home.duvet} />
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
          {free && !mine ? <Mu style={{ fontSize: 12 }}>{t(board ? 'Gratuit' : 'Offert')}</Mu> : null}
          {!mine && buyable(it) ? <PriceTag it={it} T={T} style={{ marginTop: 4 }} /> : null}
          {won ? <Mu style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2 }}>{won}</Mu> : null}
        </Pressable>
        <Pressable onPress={() => act(it, removable ? 'remove' : st.kind)} disabled={dim || (st.kind === 'installed' && !removable)} accessibilityRole="button"
          accessibilityLabel={st.kind === 'locked' ? won : st.kind === 'try' && !clothes ? t('Essayer {x} dans ma pièce ({p})', { x: t(it.label), p: board ? t('Gratuit') : priceSaid(it, T) }) : st.kind === 'try' ? t('Essayer {x}', { x: t(it.label) + ', ' + (won || priceSaid(it, T)) }) : label + ' ' + t(it.label)}
          style={({ pressed }) => ({ marginTop: 8, alignSelf: 'stretch', minHeight: 40, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, backgroundColor: strong ? C.pri : 'transparent', borderColor: strong ? C.pri : C.line, opacity: dim ? 0.45 : pressed ? 0.7 : 1 })}>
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
  };

  return (
    <Box>
      {only ? null : <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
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
      </View>}
      {mode === 'shop' && feteOn(T) ? <Sale T={T} /> : null}
      {mode === 'shop' ? <Row style={{ justifyContent: 'space-between', marginTop: 10, gap: 8 }}><Mu style={{ flex: 1 }}>{t('Des meubles pour la pièce, des vêtements pour ton chat.')}</Mu>{only ? null : <CoinPill n={coins} bg={C.accSoft} textColor={C.tx} />}</Row> : null}
      {mode ? <>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {AISLES.map((a) => {
            const on = a.id === aisle;
            return (
              <Pressable key={a.id} onPress={() => pick(a.id, a.id === 'cat' && !mine ? COLL_TAB.id : a.cats[0].id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={({ pressed }) => ({ flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: on ? C.pri : C.line, backgroundColor: on ? C.pri : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ color: on ? C.onPri : C.tx, fontWeight: '600', fontSize: 14 }}>{t(a.label)}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* L'inventaire du chat : il porte ici ce qu'on touche. La boutique, elle, essaie en grand (onTry). */}
        {clothes && mine ? (
          <View style={{ marginTop: 12 }}>
            <View style={{ borderRadius: 16, backgroundColor: C.cadre || '#24483B', alignItems: 'center', paddingTop: 6 }}><Cat look={look} state={{ stage, wear: wearOf(shown), wave: true }} size={230} live turn /></View>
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
          {notice && notice.aisle === aisle ? (
            <View accessibilityLiveRegion="polite" style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.accSoft, borderWidth: 1, borderColor: C.pri }}>
              <CheckIcon size={18} color={C.pri} />
              <Text style={{ flex: 1, color: C.tx, fontSize: 14, fontWeight: '600' }}>{notice.text}</Text>
            </View>
          ) : null}
          {mine ? null : <Pressable onPress={() => onTry && onTry({ aisle, tab, coll: coll0 })} accessibilityRole="button" accessibilityLabel={clothes ? t('Essayer une tenue') : t('Essayer dans ma pièce')}
            style={({ pressed }) => ({ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: C.cadre || '#24483B', opacity: pressed ? 0.85 : 1 })}>
            <View style={{ width: 58, height: 44 }}><SvgXml xml={clothes ? OUTFIT_LOGO : ROOM_LOGO} width={58} height={44} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#F6EEDC', fontWeight: '700', fontSize: 15 }}>{clothes ? t('Essayer une tenue') : t('Essayer dans ma pièce')}</Text>
              <Text style={{ color: 'rgba(246,238,220,0.75)', fontSize: 12, lineHeight: 17, marginTop: 2 }}>{clothes ? t('Compose une tenue complète, tourne ton chat, puis paie le tout à la fin.') : t('Pose des meubles chez toi, déplace-les, puis paie le tout à la fin.')}</Text>
            </View>
            <View style={{ transform: [{ rotate: '-90deg' }] }}><ChevronIcon size={20} color="#F6EEDC" /></View>
          </Pressable>}
          {clothes && cat && onService ? <Services open={onService} T={T} style={{ marginTop: 8 }} /> : clothes && cat && only ? <Mu style={{ marginTop: 10 }}>{t('Son nom et son apparence se changent dans son passeport.')}</Mu> : null}
        </>}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}
          contentContainerStyle={{ flexDirection: 'row', gap: 2, padding: 4, borderRadius: 12, backgroundColor: C.field, borderWidth: 1, borderColor: C.line }}>
          {cats.map((x) => (
            <Pressable key={x.id} onPress={() => pick(aisle, x.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }}
              style={{ minHeight: 40, paddingHorizontal: 12, borderRadius: 8, flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: tab === x.id ? C.pri : 'transparent' }}>
              {x === COLL_TAB ? <HangerIcon size={15} color={tab === x.id ? C.onPri : C.tx} /> : null}
              <Text numberOfLines={1} style={{ color: tab === x.id ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{t(x.label)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {msg ? <Text accessibilityLiveRegion="polite" style={{ color: C.tx, fontSize: 14, fontWeight: '600', marginTop: 12 }}>{msg}</Text> : null}
        {tab === COLL_TAB.id ? <Groups list={groups} value={coll.id} onPick={setColl} style={{ marginTop: 10 }} /> : null}
        {items.length ? null : <Mu style={{ marginTop: 14, lineHeight: 20 }}>{mine ? t('Rien ici pour l’instant. Ce que tu achètes dans la boutique arrive ici.') : t('Tu as déjà tout dans ce rayon.')}</Mu>}
        {tab === COLL_TAB.id ? coll.parts.map((c) => { // une vitrine par partie (Boss), ou une seule pour toute la collection
          const l = c.items.filter((it) => items.includes(it)), n = l.length, alone = coll.parts.length < 2, titled = mine && !alone, gift = c.id === 'miniboss'; // (la tenue offerte reste en vitrine, même une fois à toi)
          if (!n && (mine || !gift)) return null;
          const shelf = <Shelf style={{ marginTop: titled ? 6 : 10 }}>{l.map(card)}</Shelf>;
          if (mine) return <View key={c.id} style={{ marginTop: titled ? 14 : 0 }}>{titled ? <Title c={c} g={coll.id} wide /> : null}{shelf}</View>;
          const out = n > 0 && (open[c.id] ?? alone);
          return (
            <View key={c.id} style={{ marginTop: 10 }}>
              <Banner c={c} g={coll.id} n={n} look={look} stage={stage} open={out} onPress={n ? () => setOpen((o) => ({ ...o, [c.id]: !out })) : null} />
              {out ? shelf : null}
            </View>
          );
        }) : <Shelf>{items.map(card)}</Shelf>}
        {mine ? null : <Mu style={{ fontSize: 12, marginTop: 12, lineHeight: 18 }}>{t('Habitude cochée +{h} · Toutes les habitudes du jour +{all} · Tâche faite +{t} · Rendez-vous ou cours passé +{ev} · Séance de salle +{w} · Examen passé +{x} · Pomodoro de 15, 25 ou 50 min +{p}, +{p25}, +{p50}', GAIN)}</Mu>}
      </> : null}
    </Box>
  );
}
