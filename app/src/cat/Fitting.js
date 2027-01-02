// Le cadre commun aux deux essayages de la boutique : les meubles dans ta pièce (TryRoom.js), une tenue sur ton chat
// (TryOutfit.js). En haut, ce qu'on essaie ; dessous (à côté, sur un grand écran), les rayons et leurs articles ; en bas, le
// panier en direct. Et ses trois feuilles : la liste, le récapitulatif avant de payer, quitter.
// Rien n'est enregistré tant qu'on n'a pas payé : chaque écran garde son brouillon, et ses règles (cart.js, outfit.js).
import React, { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Btn, Row, pageBg, sheetBg } from '../components/ui';
import { CloseIcon, CrownIcon, HangerIcon } from '../components/icons';
import { Coin, CoinPill } from '../components/Coin';
import { tagOf } from '../bonsai/shopState';
import { COLL_TAB } from './collections';
import { itemOf } from './home';
import PriceTag, { amountSaid, priceSaid, Was } from './PriceTag';

const web = Platform.OS === 'web';
export const stageBg = () => C.cadre || '#24483B'; // le vert des vignettes et de la scène

// ---- La mise en page ----
export const HEAD = 50, BAR = 112; // l'en-tête, et la barre du panier
// Sur un grand écran, le catalogue se met à côté. free : la hauteur qui reste entre l'en-tête et le panier.
export function useFrame() {
  const insets = useSafeAreaInsets(), { width, height } = useWindowDimensions();
  return { insets, width, height, wide: width >= 900 && height >= 560, free: height - insets.top - insets.bottom - HEAD - BAR };
}

// ---- Payer ----
// Un paiement à la fois : pay(run, ok, done, fail). run(s) : le changement, fait dans un seul update ; ok(S) : est-il bien
// passé ? ; puis done() ou fail(). Un second appui ne fait rien : le premier est déjà parti (busy).
// (pour un écran qui disparaît une fois refermé : après un paiement réussi, la caisse reste close)
export function useTill(S, update) {
  const now = useRef(null);
  useEffect(() => {
    const p = now.current;
    if (!p || p.over || S.u === p.u) return;
    if (p.ok(S)) { p.over = true; p.done(); } else { now.current = null; p.fail(); }
  }, [S]);
  return {
    busy: () => !!now.current,
    pay(run, ok, done, fail) { if (now.current) return; now.current = { u: S.u, ok, done, fail }; update(run); },
  };
}
// Fermer l'onglet avec quelque chose à perdre : le navigateur demande aussi.
export function useGuard(losing) {
  useEffect(() => {
    if (!web || typeof window === 'undefined') return undefined;
    const h = (e) => { if (losing()) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  });
}

// ---- Le cadre ----
// stage : ce qu'on essaie ; stageW : sa largeur ; cards : les articles du rayon ouvert ; strip : la réf. de leur bande ;
// side : les boutons des collections, s'il y en a (au bout de la bande ; au-dessus des articles, sur un grand écran) ;
// words : { hint (rien à l'essai), free (rien à payer), recap (avant de confirmer), leave (ce qu'on perd en quittant) } ;
// pic(id) : la vignette d'une ligne du panier ; sheet : la feuille ouverte (« cart », « recap », « leave ») ou null.
export default function Fitting({ frame, title, stage, stageW, cats, tab, onTab, side, cards, strip, bill, dirty, err, words, pic, sheet, setSheet, onRemove, onPay, onLeave, onQuit, calm }) {
  const { insets, height, wide } = frame, back = () => (sheet ? setSheet(null) : onLeave());
  return (
    <Modal visible animationType={calm ? 'none' : 'slide'} onRequestClose={back}>
      <View style={{ flex: 1, ...pageBg() }}>
        <View accessibilityViewIsModal={!sheet} style={{ flex: 1, width: '100%', maxWidth: wide ? 1240 : 640, alignSelf: 'center', paddingTop: insets.top + 6 }}>
          <Row style={{ paddingHorizontal: 12, gap: 8, minHeight: HEAD - 6 }}>
            <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: 22, fontWeight: C.titleW }}>{title}</Text>
            <CoinPill n={bill.coins} bg={C.chip} textColor={C.tx} />
            <Pressable onPress={onLeave} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={6}
              style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
              <CloseIcon size={18} color={C.tx} />
            </Pressable>
          </Row>

          <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: wide ? 16 : 0, paddingHorizontal: wide ? 12 : 0, marginTop: 6 }}>
            <View style={{ width: stageW, alignSelf: wide ? 'flex-start' : 'center' }}>{stage}</View>
            <View style={{ flex: 1, minHeight: 0, marginTop: wide ? 0 : 6 }}>
              <Aisles cats={cats} tab={tab} onPick={onTab} wide={wide} />
              {wide ? <>
                {side ? <View style={{ marginTop: 12, maxWidth: 460 }}>{side}</View> : null}
                <ScrollView ref={strip} style={{ flex: 1, marginTop: 10 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 12 }}>{cards}</ScrollView>
              </> : (
                <View style={{ flexDirection: 'row', marginTop: 8 }}>
                  {side ? <View style={{ paddingLeft: 12 }}>{side}</View> : null}
                  <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingLeft: side ? 10 : 12, paddingRight: 12, paddingBottom: 4 }}>{cards}</ScrollView>
                </View>
              )}
            </View>
          </View>

          <CartBar bill={bill} dirty={dirty} err={err} words={words} insets={insets} onSee={() => setSheet('cart')} onLeave={onLeave} onPay={() => (bill.total > 0 ? setSheet('recap') : onPay())} />
        </View>
        {sheet ? <CartSheet kind={sheet} bill={bill} words={words} pic={pic} insets={insets} height={height} onBack={() => setSheet(null)} onRemove={onRemove} onPay={onPay} onQuit={onQuit} /> : null}
      </View>
    </Modal>
  );
}

// Les rayons. (HIT : la pastille est fine, mais le doigt a plus de 40 points de haut pour la toucher)
const HIT = 5;
function Aisles({ cats, tab, onPick, wide }) {
  const row = useRef(null), seen = useRef(false); // (ouvert sur un rayon du bout : la rangée y va toute seule, une fois)
  const reveal = (e) => { if (seen.current || wide) return; seen.current = true; const { x } = e.nativeEvent.layout; if (x > 200 && row.current) row.current.scrollTo({ x: x - 60, animated: false }); };
  return (
    <ScrollView ref={row} horizontal={!wide} showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginVertical: -HIT }}
      contentContainerStyle={{ gap: 6, paddingVertical: HIT, ...(wide ? { flexDirection: 'row', flexWrap: 'wrap' } : { paddingHorizontal: 12 }) }}>
      {cats.map((c) => {
        const on = c.id === tab;
        return (
          <Pressable key={c.id} onLayout={on ? reveal : undefined} onPress={() => onPick(c.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={({ pressed }) => ({ paddingVertical: HIT, marginVertical: -HIT, opacity: pressed ? 0.75 : 1 })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: on ? C.pri : C.chip }}>
              {c === COLL_TAB ? <HangerIcon size={15} color={on ? C.onPri : C.tx} /> : null}
              <Text numberOfLines={1} style={{ color: on ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{t(c.label)}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---- Un article du catalogue ----
// Ce qu'il est pour toi : une pièce et un nombre, « À toi », « Offert », un défi à gagner, ou le cadeau du Mini-boss.
// T : le jour des prix (fetes.js) ; pour un essayage, celui où il s'est ouvert.
export const priceWords = (it, owned, T) => ({ mine: t('À toi'), gift: t('Offert'), free: t('Gratuit'), locked: t('Défi'), boss: t('Offerte au Mini-boss'), price: priceSaid(it, T) })[tagOf(it, owned)];
function Price({ it, owned, T }) {
  const tag = tagOf(it, owned);
  if (tag === 'boss') return <Row style={{ gap: 4 }}><CrownIcon size={13} /><Text numberOfLines={1} style={{ flexShrink: 1, color: C.tx, fontSize: 12, fontWeight: '600' }}>{t('Mini-boss')}</Text></Row>; // (son prix : le devenir)
  if (tag !== 'price') return <Text style={{ color: C.mu, fontSize: 12 }}>{priceWords(it, owned)}</Text>;
  return <PriceTag it={it} T={T} size={12} />;
}
// La carte (sans le geste) : sa vignette (pic), « Rare », où il en est (badge ; trial : à l'essai), son nom, son prix (du jour T).
export function Face({ it, pic, owned, badge, trial, w, desc, T }) {
  return (
    <View style={{ width: w }}>
      <View>
        {pic}
        {it.rare ? (
          <View style={{ position: 'absolute', top: 4, left: 4, paddingVertical: 1, paddingHorizontal: 6, borderRadius: 6, backgroundColor: '#E0B23E' }}>
            <Text style={{ color: '#2A2230', fontSize: 10, fontWeight: '700' }}>{t('Rare')}</Text>
          </View>
        ) : null}
        {badge ? (
          <View style={{ position: 'absolute', bottom: 4, right: 4, paddingVertical: 1, paddingHorizontal: 6, borderRadius: 6, backgroundColor: trial ? '#F6EEDC' : 'rgba(4,7,6,0.62)' }}>
            <Text style={{ color: trial ? '#2A2320' : '#F6EEDC', fontSize: 10, fontWeight: '700' }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={{ color: C.tx, fontSize: 12, lineHeight: 15, fontWeight: '600', marginTop: 5, minHeight: 30 }}>{t(it.label)}</Text>
      {desc && it.desc ? <Text numberOfLines={2} style={{ color: C.mu, fontSize: 11, lineHeight: 14, minHeight: 28 }}>{t(it.desc)}</Text> : null}
      <View style={{ marginTop: 2, minHeight: 18, justifyContent: 'center' }}><Price it={it} owned={owned} T={T} /></View>
    </View>
  );
}

// ---- Le panier ----
export const missing = (n) => tn(n, 'Il te manque {n} pièce', 'Il te manque {n} pièces');
export const balance = (bill) => (bill.left < 0 ? missing(-bill.left) + ' · ' + t('Solde {a}', { a: bill.coins }) : t('Solde {a} · après l’achat {b}', { a: bill.coins, b: bill.left }));
// Le total d'avant la promo (0 : rien n'a baissé), et le total comme on le lit à voix haute.
const fullOf = (bill) => (bill.saved ? bill.total + bill.saved : 0);
const totalSaid = (bill) => t('Total : {p}', { p: amountSaid(bill.total, fullOf(bill)) });
// La barre du bas : le total en direct, le solde, ce qui restera ; Annuler et Payer (ou Enregistrer, si rien n'est à payer).
function CartBar({ bill, dirty, err, words, insets, onSee, onLeave, onPay }) {
  const n = bill.lines.length, short = bill.left < 0;
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.univers ? 'rgba(18,10,8,0.55)' : C.bg }}>
      <Pressable onPress={onSee} accessibilityRole="button" accessibilityLabel={t('Voir les articles à l’essai') + (n ? '. ' + totalSaid(bill) : '')} disabled={!n}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>
            {n ? tn(n, '{n} article à l’essai', '{n} articles à l’essai') : dirty ? words.free : words.hint}
            {n ? <Text style={{ color: C.mu, fontWeight: '400' }}>{'  ' + t('Voir')}</Text> : null}
          </Text>
          <Text numberOfLines={1} style={{ color: short ? C.red : C.mu, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>{balance(bill)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={{ color: C.mu, fontSize: 11 }}>{t('Total')}</Text>{bill.saved ? <Was n={fullOf(bill)} size={11} /> : null}</View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Coin size={16} />
            <Text style={{ color: C.tx, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{bill.total}</Text>
          </View>
        </View>
      </Pressable>
      {err ? <Text style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{err}</Text> : null}
      <Row style={{ marginTop: 8, gap: 10 }}>
        <Btn label={t('Annuler')} ghost onPress={onLeave} style={{ flex: 1 }} />
        {bill.total > 0 || !dirty
          ? <Btn label={bill.total > 0 ? t('Payer {n}', { n: bill.total }) : t('Payer')} a11y={short ? missing(-bill.left) : undefined} active disabled={!bill.total || short} onPress={onPay} style={{ flex: 1.4 }} />
          : <Btn label={t('Enregistrer')} active onPress={onPay} style={{ flex: 1.4 }} />}
      </Row>
    </View>
  );
}

const Title = ({ children, style }) => <Text accessibilityRole="header" style={[{ color: C.tx, fontSize: 18, fontWeight: '700', marginBottom: 6 }, style]}>{children}</Text>;
function CartSheet({ kind, bill, words, pic, insets, height, onBack, onRemove, onPay, onQuit }) {
  const n = bill.lines.length, lines = (remove) => bill.lines.map((l) => <Line key={l.id} id={l.id} price={l.price} was={l.was} pic={pic(l.id)} onRemove={remove ? () => onRemove(l.id) : null} />);
  return (
    <Sheet onClose={onBack} insets={insets}>
      {kind === 'cart' ? <>
        <Title>{n ? tn(n, '{n} article à l’essai', '{n} articles à l’essai') : t('Rien à l’essai pour l’instant.')}</Title>
        <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.5 }}>{lines(true)}</ScrollView>
        <Totals bill={bill} />
        <Btn label={t('Continuer l’essai')} onPress={onBack} style={{ marginTop: 12 }} />
      </> : kind === 'recap' ? <>
        <Title>{t('Récapitulatif')}</Title>
        <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.45 }}>{lines(false)}</ScrollView>
        <Totals bill={bill} />
        <Text style={{ color: C.mu, fontSize: 12, marginTop: 8, lineHeight: 17 }}>{words.recap}</Text>
        <Row style={{ marginTop: 12, gap: 10 }}>
          <Btn label={t('Retour')} ghost onPress={onBack} style={{ flex: 1 }} />
          <Btn label={t('Confirmer')} a11y={t('Confirmer l’achat pour {n} pièces', { n: bill.total })} active disabled={bill.left < 0} onPress={onPay} style={{ flex: 1.4 }} />
        </Row>
      </> : <>
        <Title style={{ marginBottom: 0 }}>{t('Quitter l’essayage ?')}</Title>
        <Text style={{ color: C.mu, fontSize: 14, lineHeight: 20, marginTop: 6 }}>{words.leave}</Text>
        <Row style={{ marginTop: 14, gap: 10 }}>
          <Btn label={t('Continuer l’essai')} ghost onPress={onBack} style={{ flex: 1 }} />
          <Btn label={t('Quitter')} active onPress={onQuit} style={{ flex: 1 }} />
        </Row>
      </>}
    </Sheet>
  );
}
// Une feuille qui monte du bas, par-dessus l'essayage (toucher à côté la ferme).
function Sheet({ children, onClose, insets }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end' }}>
      <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, alignSelf: 'center', ...sheetBg(C.card), borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, paddingBottom: insets.bottom + 16 }}>
        {children}
      </View>
    </View>
  );
}
// Une ligne du panier : la vignette, le nom et son rayon, le prix (was : celui d'avant la promo) ; « Retirer » s'il le faut.
function Line({ id, price, was, pic, onRemove }) {
  const it = itemOf(id);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <View style={{ width: 58 }}>{pic}</View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>{t(it.label)}</Text>
        <Text numberOfLines={1} style={{ color: C.mu, fontSize: 12 }}>{t(it.cat.label)}</Text>
      </View>
      <PriceTag said stack n={price} was={was} size={14} coin={14} />
      {onRemove ? (
        <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={t('Retirer {x}', { x: t(it.label) })} style={({ pressed }) => ({ paddingVertical: HIT, marginVertical: -HIT, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ paddingVertical: 7, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: C.line }}>
            <Text style={{ color: C.tx, fontSize: 13, fontWeight: '600' }}>{t('Retirer')}</Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}
// Le total, ce que la promo fait économiser, le solde, et ce qui restera (ou ce qui manque).
function Totals({ bill }) {
  const row = (label, n, { strong, color, was } = {}) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
      <Text style={{ color: color || (strong ? C.tx : C.mu), fontSize: strong ? 15 : 13, fontWeight: strong ? '700' : '400' }}>{label}</Text>
      <PriceTag said n={n} was={was} size={strong ? 15 : 13} coin={strong ? 16 : 13} weight={strong ? '700' : '600'} color={color} />
    </View>
  );
  return (
    <View style={{ marginTop: 6 }}>
      {row(t('Total'), bill.total, { strong: true, was: fullOf(bill) })}
      {bill.saved ? <Text style={{ color: C.hi, fontSize: 13, fontWeight: '600', marginTop: 4 }}>{tn(bill.saved, 'Tu économises {n} pièce', 'Tu économises {n} pièces')}</Text> : null}
      {row(t('Ton solde'), bill.coins)}
      {bill.left < 0 ? row(t('Il manque'), -bill.left, { color: C.red }) : row(t('Après l’achat'), bill.left)}
    </View>
  );
}
