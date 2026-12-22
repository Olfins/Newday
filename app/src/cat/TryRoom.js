// L'essayage : la boutique de meubles dans ta vraie pièce.
// Tu y poses les articles de la boutique, même sans assez de pièces et plusieurs à la fois ; tu déplaces, ranges ou
// ressors tes meubles. C'est la même pièce que l'aménagement (Room.js : mêmes gestes, même physique, mêmes collisions),
// posée sur un brouillon : rien n'est enregistré tant que tu n'as pas payé. Le panier (cart.js) suit la pièce en direct ;
// « Payer » montre un court récapitulatif, puis achète tout et enregistre la pièce d'un coup. Annuler (ou fermer) rend
// la pièce d'avant : elle n'a jamais changé.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Btn, Row } from '../components/ui';
import { CloseIcon } from '../components/icons';
import { Coin, CoinPill } from '../components/Coin';
import { announce } from '../motion';
import { wallet } from '../bonsai/coins';
import { phaseNow } from '../bonsai/Window';
import { viewSvg } from './views';
import { AISLES, hasItem, homeOf, itemOf, wearOf } from './home';
import { layoutOf, ownedPieces } from './free';
import { billOf, cartOf, changed, DECOR, draftOf, pay } from './cart';
import { itemSvg } from './roomArt';
import { catOf } from './catalog';
import { catState, drawState } from './state';
import Room from './Room';

const web = Platform.OS === 'web';
const CATS = AISLES[0].cats; // le rayon de l'appartement : les meubles, les objets, puis le décor
const isDecor = (it) => DECOR.includes(it.cat.id);
const buyable = (it) => !!it && it.price > 0 && !it.ch;
const ROOM_BG = '#24483B';

// Les vignettes (le même dessin que dans la pièce), faites une fois.
const thumbs = new Map();
function thumbXml(it, tint, phase, duvet) {
  const c = it.cat.id, key = it.id + '|' + (tint || '') + '|' + (c === 'land' ? phase : '') + '|' + (c === 'bed' ? duvet || '' : '');
  if (!thumbs.has(key)) {
    const svg = c === 'land' ? viewSvg(it.k, phase) : itemSvg(it.id, tint, duvet);
    thumbs.set(key, svg.replace(/ preserveAspectRatio="[^"]*"/, '').replace('<svg ', `<svg width="100%" height="100%" preserveAspectRatio="${c === 'wall' || c === 'land' ? 'xMidYMid slice' : 'xMidYMid meet'}" style="display:block" `));
  }
  return thumbs.get(key);
}
const Pic = React.memo(function Pic({ xml }) {
  if (web) return <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: xml }} />;
  return <SvgXml xml={xml} width="100%" height="100%" />;
});
function Thumb({ it, tint, phase, h, duvet }) {
  const land = it.cat.id === 'land';
  return (
    <View style={{ height: h, width: '100%', borderRadius: 12, backgroundColor: ROOM_BG, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={land ? { width: h * 0.62, height: h - 10, borderRadius: 4, overflow: 'hidden', borderWidth: 2, borderColor: '#F1E9DA' } : { width: '100%', height: '100%', padding: it.cat.id === 'wall' ? 0 : 4 }}>
        <Pic xml={thumbXml(it, tint, phase, duvet)} />
      </View>
    </View>
  );
}

// Le prix d'un article : une pièce et un nombre, ou ce qu'il est déjà pour toi.
function Price({ it, owned, small }) {
  const fs = small ? 12 : 13;
  if (owned) return <Text style={{ color: C.mu, fontSize: fs }}>{it.price ? t('À toi') : t('Offert')}</Text>;
  if (it.ch) return <Text style={{ color: C.mu, fontSize: fs }}>{t('Défi')}</Text>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Coin size={small ? 13 : 14} />
      <Text style={{ color: C.tx, fontSize: fs, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{it.price}</Text>
    </View>
  );
}

// Une carte du catalogue. Sur le web, une carte qu'on peut poser se prend comme les affaires de la réglette : touchée,
// elle arrive dans la pièce ; glissée vers la pièce, elle suit le doigt (ou la souris) jusqu'à sa place.
const Card = React.memo(function Card({ id, tint, phase, owned, state, w, desc, grab, onTap, duvet }) {
  const it = itemOf(id), locked = !owned && !!it.ch;
  const badge = state === 'trial' ? t('À l’essai') : state === 'room' ? t('Dans la pièce') : state === 'chosen' ? t('Choisi') : null;
  const a11y = [t(it.label), owned ? (it.price ? t('À toi') : t('Offert')) : locked ? t('Défi') : t('{n} pièces', { n: it.price }), badge].filter(Boolean).join(', ');
  const body = (
    <View style={{ width: w }}>
      <View>
        <Thumb it={it} tint={tint} phase={phase} h={Math.round(w * 0.66)} duvet={duvet} />
        {it.rare ? (
          <View style={{ position: 'absolute', top: 4, left: 4, paddingVertical: 1, paddingHorizontal: 6, borderRadius: 6, backgroundColor: '#E0B23E' }}>
            <Text style={{ color: '#2A2230', fontSize: 10, fontWeight: '700' }}>{t('Rare')}</Text>
          </View>
        ) : null}
        {badge ? (
          <View style={{ position: 'absolute', bottom: 4, right: 4, paddingVertical: 1, paddingHorizontal: 6, borderRadius: 6, backgroundColor: state === 'trial' ? '#F6EEDC' : 'rgba(4,7,6,0.62)' }}>
            <Text style={{ color: state === 'trial' ? '#2A2320' : '#F6EEDC', fontSize: 10, fontWeight: '700' }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={{ color: C.tx, fontSize: 12, lineHeight: 15, fontWeight: '600', marginTop: 5, minHeight: 30 }}>{t(it.label)}</Text>
      {desc && it.desc ? <Text numberOfLines={2} style={{ color: C.mu, fontSize: 11, lineHeight: 14, minHeight: 28 }}>{t(it.desc)}</Text> : null}
      <View style={{ marginTop: 2, minHeight: 18, justifyContent: 'center' }}><Price it={it} owned={owned} small /></View>
    </View>
  );
  if (locked) return <View accessible accessibilityLabel={a11y} accessibilityState={{ disabled: true }} style={{ opacity: 0.45 }}>{body}</View>;
  if (web && grab) {
    return (
      <div role="button" tabIndex={0} aria-label={t('Essayer {x}', { x: a11y })} onMouseDown={grab} onTouchStart={grab}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}
        style={{ cursor: 'grab', borderRadius: 12, touchAction: 'pan-x pan-y', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', outlineOffset: 2 }}>
        {body}
      </div>
    );
  }
  return (
    <Pressable onPress={onTap} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ selected: !!badge }} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {body}
    </Pressable>
  );
});

// start : { id, tint } l'article touché dans la boutique (il arrive dans la pièce), ou rien.
// onClose(r) : r = { ok, total, n } après un paiement (ou un réaménagement enregistré) ; null si on quitte sans rien garder.
export default function TryRoom({ S, update, T, start, onClose }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const phase = phaseNow();
  const api = useRef(null);
  // le départ : la pièce enregistrée, telle qu'elle est maintenant (rien de ce qui suit ne la modifie avant de payer)
  const first = useMemo(() => { const home = homeOf(S), L = layoutOf(S); return { home, L, d: draftOf(home, L) }; }, []);
  const [set, setSet] = useState(first.d.set);
  const [tint, setTint] = useState(first.d.tint);
  const [, setRev] = useState(0);
  const bump = useCallback(() => setRev((r) => r + 1), []);
  const startIt = start && start.id ? itemOf(start.id) : null;
  const [tab, setTab] = useState(startIt ? startIt.cat.id : CATS[0].id);
  const [sheet, setSheet] = useState(null); // 'cart' (la liste), 'recap' (avant de payer), 'leave' (quitter ?)
  const [err, setErr] = useState(null);
  const paying = useRef(null);

  const purse = useCallback((s) => wallet(s, T), [T]);
  const draftNow = () => ({ L: api.current ? api.current.layout() : first.L, set, tint });
  const draft = draftNow(), bill = billOf(S, draft, purse);
  const dirty = changed(first.d, draft);
  const owned = useMemo(() => ownedPieces(S), [S.lib]);
  const home = useMemo(() => ({ ...first.home, ...set, tint }), [set, tint]);
  const cat = catOf(S);
  const catLook = useMemo(() => (cat ? { look: cat.look, state: { ...drawState(catState(S, T)), wear: wearOf(first.home) } } : null), [cat && JSON.stringify(cat.look)]);
  // le prix d'un meuble à l'essai (0 : il est à toi) ; la pièce en fait de petites étiquettes
  const trial = useCallback((id) => { if (hasItem(S, id)) return 0; const it = itemOf(id); return buyable(it) ? it.price : 0; }, [S.lib]);

  // Un article du catalogue : un meuble entre dans la pièce (sur une place libre) ; le décor change d'un coup.
  const add = useCallback((it, k) => {
    const A = api.current;
    if (!A || !it) return;
    if (isDecor(it)) {
      setSet((x) => ({ ...x, [it.cat.id]: it.k }));
      if (it.cat.id === 'rug' && !A.has('rug')) A.bringIn('rug');
      announce(t('{x} : à l’essai.', { x: t(it.label) }));
    } else if (A.has(it.id)) {
      A.select(it.id);
      announce(t('{x} est déjà dans la pièce.', { x: t(it.label) }));
    } else if (A.bringIn(it.id)) {
      A.select(it.id);
      if (k) setTint((x) => ({ ...x, [it.id]: k }));
    }
    bump();
  }, [bump]);
  useEffect(() => { if (startIt && !(startIt.ch && !hasItem(S, startIt.id))) add(startIt, start.tint); }, []);

  // Enlever un article du panier : le meuble sort de la pièce, le décor redevient celui d'avant.
  const drop = (id) => {
    const it = itemOf(id);
    if (!it) return;
    if (isDecor(it)) setSet((x) => ({ ...x, [it.cat.id]: first.d.set[it.cat.id] }));
    else if (api.current) api.current.putAway(id);
    announce(t('{x} est retiré.', { x: t(it.label) }));
    bump();
  };

  // ---- Payer ----
  // Tout se fait dans un seul update (cart.js pay) : tout est acheté et enregistré, ou rien ne change. Un second appui
  // ne fait rien : le paiement est déjà parti (paying), et ce qui est payé est à toi (pay ne le compte plus).
  const commit = () => {
    if (paying.current) return;
    const d = draftNow(), b = billOf(S, d, purse);
    if (b.left < 0) { setSheet(null); return; }
    paying.current = { u: S.u, ids: b.lines.map((l) => l.id), total: b.total };
    setErr(null);
    update((s) => { pay(s, T, d, purse); });
  };
  useEffect(() => {
    const p = paying.current;
    if (!p || p.done || S.u === p.u) return;
    if (p.ids.every((id) => hasItem(S, id))) {
      p.done = true;
      announce(p.total ? t('C’est à toi ! Ta nouvelle pièce est en place.') : t('Ta pièce est enregistrée.'));
      onClose({ ok: true, total: p.total, n: p.ids.length });
    } else { paying.current = null; setSheet(null); setErr(t('Le paiement n’a pas pu se faire : rien n’a changé.')); }
  }, [S]);
  const onPay = () => { if (bill.total > 0) setSheet('recap'); else commit(); };

  // ---- Quitter ----
  const leave = () => {
    if (paying.current) return;
    const d = draftNow();
    if (cartOf(S, d).length || changed(first.d, d)) setSheet('leave'); else onClose(null);
  };
  const back = () => (sheet ? setSheet(null) : leave());
  // fermer l'onglet avec des meubles à l'essai : le navigateur demande aussi
  useEffect(() => {
    if (!web || typeof window === 'undefined') return undefined;
    const h = (e) => { if (paying.current) return; const d = draftNow(); if (cartOf(S, d).length || changed(first.d, d)) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  });

  // ---- La mise en page : la pièce en haut et le catalogue dessous ; sur un grand écran, le catalogue à côté ----
  const wide = width >= 900 && height >= 560;
  const BAR = 112, HEAD = 50, TRAY = 66, CAT = 186;
  const avail = height - insets.top - insets.bottom - HEAD - TRAY - BAR - 20;
  const roomW = Math.max(240, Math.floor(wide ? Math.min((Math.min(width, 1240) - 36) * 0.6, avail * (4 / 3)) : Math.min(Math.min(width, 640) - 24, (avail - CAT) * (4 / 3))));
  // les cartes prennent la hauteur qui reste sous la pièce (avec leur description s'il y a la place)
  const strip = height - insets.top - insets.bottom - HEAD - roomW * 0.75 - TRAY - 46 - BAR - 22;
  const withDesc = wide || strip >= 176;
  const cardW = wide ? 124 : Math.round(Math.max(84, Math.min(withDesc ? 132 : 112, (strip - (withDesc ? 92 : 58)) / 0.66)));

  const group = CATS.find((c) => c.id === tab) || CATS[0];
  const items = Object.keys(group.items).map((k) => itemOf(group.id + ':' + k)).filter((it) => it && (it.price || it.ch || hasItem(S, it.id)));
  const stateOf = (it) => {
    if (isDecor(it)) return set[it.cat.id] === it.k ? (hasItem(S, it.id) ? 'chosen' : 'trial') : null;
    if (!(draft.L.at[it.id])) return null;
    return hasItem(S, it.id) ? 'room' : 'trial';
  };
  const grabs = useRef(new Map());
  const grabOf = (id) => { let g = grabs.current.get(id); if (!g) { g = (ev) => { const A = api.current; if (!A) return; if (A.has(id)) { if (ev.type === 'mousedown') ev.preventDefault(); return; } A.grab(id)(ev); }; grabs.current.set(id, g); } return g; };
  const taps = useRef(new Map());
  const tapOf = (id) => { let f = taps.current.get(id); if (!f) { f = () => add(itemOf(id)); taps.current.set(id, f); } return f; };

  const n = bill.lines.length, short = bill.left < 0;
  const chips = (
    <ScrollView horizontal={!wide} showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
      contentContainerStyle={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } : { gap: 6, paddingHorizontal: 12 }}>
      {CATS.map((c) => {
        const on = c.id === tab;
        return (
          <Pressable key={c.id} onPress={() => setTab(c.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: on ? C.pri : C.chip, opacity: pressed ? 0.75 : 1 })}>
            <Text numberOfLines={1} style={{ color: on ? C.onPri : C.tx, fontWeight: '600', fontSize: 13 }}>{t(c.label)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
  const cards = items.map((it) => {
    const st = stateOf(it), mine = hasItem(S, it.id);
    return <Card key={it.id} id={it.id} tint={tint[it.id]} phase={phase} owned={mine} state={st} w={cardW} desc={withDesc} duvet={set.duvet}
      grab={!isDecor(it) && !st ? grabOf(it.id) : null} onTap={tapOf(it.id)} />;
  });

  return (
    <Modal visible animationType="slide" onRequestClose={back}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View accessibilityViewIsModal={!sheet} style={{ flex: 1, width: '100%', maxWidth: wide ? 1240 : 640, alignSelf: 'center', paddingTop: insets.top + 6 }}>
          <Row style={{ paddingHorizontal: 12, gap: 8, minHeight: HEAD - 6 }}>
            <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, fontFamily: C.serif, color: C.tx, fontSize: 22, fontWeight: C.titleW }}>{t('Essayer dans ma pièce')}</Text>
            <CoinPill n={bill.coins} bg={C.chip} textColor={C.tx} />
            <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel={t('Fermer')} hitSlop={6}
              style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
              <CloseIcon size={18} color={C.tx} />
            </Pressable>
          </Row>

          <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: wide ? 16 : 0, paddingHorizontal: wide ? 12 : 0, marginTop: 6 }}>
            <View style={{ width: roomW, alignSelf: wide ? 'flex-start' : 'center' }}>
              <Room home={home} L={first.L} phase={phase} cat={catLook} owned={owned} api={api} trial={trial} onChange={bump} onSave={bump}
                onTint={(id, k) => { setTint((x) => ({ ...x, [id]: k })); bump(); }} onNote={(m) => announce(m)} />
            </View>
            <View style={{ flex: 1, minHeight: 0, marginTop: wide ? 0 : 6 }}>
              {chips}
              {wide ? (
                <ScrollView style={{ flex: 1, marginTop: 10 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 12 }}>{cards}</ScrollView>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 8 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 12, paddingBottom: 4 }}>{cards}</ScrollView>
              )}
            </View>
          </View>

          {/* le panier : le total en direct, le solde, ce qui restera ; Annuler et Payer */}
          <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
            <Pressable onPress={() => setSheet('cart')} accessibilityRole="button" accessibilityLabel={t('Voir les articles à l’essai')} disabled={!n}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>
                  {n ? tn(n, '{n} article à l’essai', '{n} articles à l’essai') : dirty ? t('Rien à payer : ta pièce est réaménagée.') : t('Touche un article, ou glisse-le dans la pièce.')}
                  {n ? <Text style={{ color: C.mu, fontWeight: '400' }}>{'  ' + t('Voir')}</Text> : null}
                </Text>
                <Text numberOfLines={1} style={{ color: short ? C.red : C.mu, fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] }}>
                  {short ? tn(-bill.left, 'Il te manque {n} pièce', 'Il te manque {n} pièces') + ' · ' + t('Solde {a}', { a: bill.coins })
                    : t('Solde {a} · après l’achat {b}', { a: bill.coins, b: bill.left })}
                </Text>
              </View>
              <View accessible accessibilityLabel={t('Total : {n} pièces', { n: bill.total })} style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: C.mu, fontSize: 11 }}>{t('Total')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Coin size={16} />
                  <Text style={{ color: C.tx, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{bill.total}</Text>
                </View>
              </View>
            </Pressable>
            {err ? <Text style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{err}</Text> : null}
            <Row style={{ marginTop: 8, gap: 10 }}>
              <Btn label={t('Annuler')} ghost onPress={leave} style={{ flex: 1 }} />
              {bill.total > 0 || !dirty
                ? <Btn label={bill.total > 0 ? t('Payer {n}', { n: bill.total }) : t('Payer')} a11y={short ? tn(-bill.left, 'Il te manque {n} pièce', 'Il te manque {n} pièces') : undefined} active disabled={!bill.total || short} onPress={onPay} style={{ flex: 1.4 }} />
                : <Btn label={t('Enregistrer')} active onPress={commit} style={{ flex: 1.4 }} />}
            </Row>
          </View>
        </View>

        {sheet ? (
          <Sheet onClose={() => setSheet(null)} insets={insets}>
            {sheet === 'cart' ? <>
              <Text accessibilityRole="header" style={{ color: C.tx, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>{n ? tn(n, '{n} article à l’essai', '{n} articles à l’essai') : t('Rien à l’essai pour l’instant.')}</Text>
              <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.5 }}>
                {bill.lines.map((l) => <Line key={l.id} id={l.id} price={l.price} tint={tint[l.id]} phase={phase} duvet={set.duvet} onRemove={() => drop(l.id)} />)}
              </ScrollView>
              <Totals bill={bill} />
              <Btn label={t('Continuer l’essai')} onPress={() => setSheet(null)} style={{ marginTop: 12 }} />
            </> : sheet === 'recap' ? <>
              <Text accessibilityRole="header" style={{ color: C.tx, fontSize: 18, fontWeight: '700', marginBottom: 6 }}>{t('Récapitulatif')}</Text>
              <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.45 }}>
                {bill.lines.map((l) => <Line key={l.id} id={l.id} price={l.price} tint={tint[l.id]} phase={phase} duvet={set.duvet} />)}
              </ScrollView>
              <Totals bill={bill} />
              <Text style={{ color: C.mu, fontSize: 12, marginTop: 8, lineHeight: 17 }}>{t('Ta pièce sera enregistrée exactement comme tu l’as disposée. Ce que tu en as retiré reste à toi, rangé.')}</Text>
              <Row style={{ marginTop: 12, gap: 10 }}>
                <Btn label={t('Retour')} ghost onPress={() => setSheet(null)} style={{ flex: 1 }} />
                <Btn label={t('Confirmer')} a11y={t('Confirmer l’achat pour {n} pièces', { n: bill.total })} active disabled={short} onPress={commit} style={{ flex: 1.4 }} />
              </Row>
            </> : <>
              <Text accessibilityRole="header" style={{ color: C.tx, fontSize: 18, fontWeight: '700' }}>{t('Quitter l’essayage ?')}</Text>
              <Text style={{ color: C.mu, fontSize: 14, lineHeight: 20, marginTop: 6 }}>
                {n ? tn(n, 'L’article à l’essai sera retiré, et ta pièce restera comme avant.', 'Les {n} articles à l’essai seront retirés, et ta pièce restera comme avant.')
                  : t('Tes changements ne seront pas gardés : ta pièce restera comme avant.')}
              </Text>
              <Row style={{ marginTop: 14, gap: 10 }}>
                <Btn label={t('Continuer l’essai')} ghost onPress={() => setSheet(null)} style={{ flex: 1 }} />
                <Btn label={t('Quitter')} active onPress={() => { setSheet(null); onClose(null); }} style={{ flex: 1 }} />
              </Row>
            </>}
          </Sheet>
        ) : null}
      </View>
    </Modal>
  );
}

// Une feuille qui monte du bas, par-dessus l'essayage (toucher à côté la ferme).
function Sheet({ children, onClose, insets }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end' }}>
      <Pressable onPress={onClose} accessibilityLabel={t('Fermer')} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, paddingBottom: insets.bottom + 16 }}>
        {children}
      </View>
    </View>
  );
}
// Une ligne du panier : la vignette, le nom et son rayon, le prix ; « Retirer » s'il le faut.
function Line({ id, price, tint, phase, onRemove, duvet }) {
  const it = itemOf(id);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <View style={{ width: 58 }}><Thumb it={it} tint={tint} phase={phase} h={42} duvet={duvet} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>{t(it.label)}</Text>
        <Text numberOfLines={1} style={{ color: C.mu, fontSize: 12 }}>{t(it.cat.label)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Coin size={14} />
        <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{price}</Text>
      </View>
      {onRemove ? (
        <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={t('Retirer {x}', { x: t(it.label) })} hitSlop={4}
          style={({ pressed }) => ({ paddingVertical: 7, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ color: C.tx, fontSize: 13, fontWeight: '600' }}>{t('Retirer')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
// Le total, le solde, et ce qui restera (ou ce qui manque).
function Totals({ bill }) {
  const row = (label, n, strong, color) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
      <Text style={{ color: color || (strong ? C.tx : C.mu), fontSize: strong ? 15 : 13, fontWeight: strong ? '700' : '400' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Coin size={strong ? 16 : 13} />
        <Text style={{ color: color || C.tx, fontSize: strong ? 15 : 13, fontWeight: strong ? '700' : '600', fontVariant: ['tabular-nums'] }}>{n}</Text>
      </View>
    </View>
  );
  return (
    <View style={{ marginTop: 6 }}>
      {row(t('Total'), bill.total, true)}
      {row(t('Ton solde'), bill.coins)}
      {bill.left < 0 ? row(t('Il manque'), -bill.left, false, C.red) : row(t('Après l’achat'), bill.left)}
    </View>
  );
}
