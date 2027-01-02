// L'essayage : la boutique de meubles dans ta vraie pièce.
// Tu y poses les articles de la boutique, même sans assez de pièces et plusieurs à la fois ; tu déplaces, ranges ou
// ressors tes meubles. C'est la même pièce que l'aménagement (Room.js : mêmes gestes, même physique, mêmes collisions),
// posée sur un brouillon : rien n'est enregistré tant que tu n'as pas payé. Le panier (cart.js) suit la pièce en direct ;
// « Payer » montre un court récapitulatif, puis achète tout et enregistre la pièce d'un coup. Annuler (ou fermer) rend
// la pièce d'avant : elle n'a jamais changé. Le cadre de l'écran, partagé avec l'essayage d'une tenue : Fitting.js.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { t, tn } from '../i18n';
import { announce } from '../motion';
import { wallet } from '../bonsai/coins';
import { phaseNow } from '../bonsai/Window';
import './lands';
import { viewSvg } from './views';
import { AISLES, hasItem, homeOf, itemOf, wearOf } from './home';
import { layoutOf, ownedPieces } from './free';
import { rugIdOf } from './rugs';
import { billOf, buyable, cartOf, changed, DECOR, draftOf, lineOf, pay } from './cart';
import Fitting, { Face, priceWords, STAGE_BG, useFrame, useGuard, useTill } from './Fitting';
import ItemPic from './ItemPic';
import { catOf } from './catalog';
import { nowOf } from './now';
import { useNotes } from './useNotes';
import Room from './Room';

const web = Platform.OS === 'web';
const CATS = AISLES[0].cats; // le rayon de l'appartement : les meubles, les objets, puis le décor
const isDecor = (it) => it.cat.id !== 'rug' && DECOR.includes(it.cat.id); // (les tapis se posent, eux aussi)

// Les vignettes : les articles (ItemPic.js), et les paysages, faits une fois.
const lands = new Map();
function landXml(k, phase) {
  const key = k + '|' + phase;
  if (!lands.has(key)) lands.set(key, viewSvg(k, phase).replace(/ preserveAspectRatio="[^"]*"/, '').replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block" '));
  return lands.get(key);
}
const Pic = React.memo(function Pic({ xml }) {
  if (web) return <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: xml }} />;
  return <SvgXml xml={xml} width="100%" height="100%" />;
});
function Thumb({ it, tint, phase, h, duvet }) {
  const land = it.cat.id === 'land';
  return (
    <View style={{ height: h, width: '100%', borderRadius: 12, backgroundColor: STAGE_BG, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={land ? { width: h * 0.62, height: h - 10, borderRadius: 4, overflow: 'hidden', borderWidth: 2, borderColor: '#F1E9DA' } : { width: '100%', height: '100%', padding: it.cat.id === 'wall' ? 0 : 4 }}>
        {land ? <Pic xml={landXml(it.k, phase)} /> : <ItemPic id={it.id} tint={tint} duvet={duvet} />}
      </View>
    </View>
  );
}

// Une carte du catalogue. Sur le web, une carte qu'on peut poser se prend comme les affaires de la réglette : touchée,
// elle arrive dans la pièce ; glissée vers la pièce, elle suit le doigt (ou la souris) jusqu'à sa place.
const Card = React.memo(function Card({ id, tint, phase, owned, state, w, desc, grab, onTap, duvet, T }) {
  const it = itemOf(id), locked = !owned && !!it.ch;
  const badge = state === 'trial' ? t('À l’essai') : state === 'room' ? t('Dans la pièce') : state === 'chosen' ? t('Choisi') : null;
  const a11y = [t(it.label), priceWords(it, owned, T), badge].filter(Boolean).join(', ');
  const body = <Face it={it} T={T} owned={owned} badge={badge} trial={state === 'trial'} w={w} desc={desc} pic={<Thumb it={it} tint={tint} phase={phase} h={Math.round(w * 0.66)} duvet={duvet} />} />;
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

// notes : les post-it de la personne, pour voir ses tableaux comme ils seront. start.open : le rayon ouvert d'abord.
// start : { id, tint } l'article touché dans la boutique (il arrive dans la pièce), ou rien.
// onClose(r) : r = { ok, total, n } après un paiement (ou un réaménagement enregistré) ; null si on quitte sans rien garder.
export default function TryRoom({ S, update, T, start, onClose }) {
  const notes = useNotes(S);
  const frame = useFrame(), till = useTill(S, update), phase = phaseNow();
  const day = useRef(T).current; // le jour des prix : celui où l'essayage s'ouvre (si minuit passe, on paie bien ce qu'on a vu)
  const api = useRef(null);
  // le départ : la pièce enregistrée, telle qu'elle est maintenant (rien de ce qui suit ne la modifie avant de payer)
  const first = useMemo(() => { const home = homeOf(S), L = layoutOf(S); return { home, L, d: draftOf(home, L) }; }, []);
  const [set, setSet] = useState(first.d.set);
  const [tint, setTint] = useState(first.d.tint);
  const [, setRev] = useState(0);
  const bump = useCallback(() => setRev((r) => r + 1), []);
  const startIt = start && start.id ? itemOf(start.id) : null;
  const [tab, setTab] = useState(startIt ? startIt.cat.id : (start && start.open) || CATS[0].id);
  const [sheet, setSheet] = useState(null); // 'cart' (la liste), 'recap' (avant de payer), 'leave' (quitter ?)
  const [err, setErr] = useState(null);

  const moved = useCallback(() => { setErr(null); bump(); }, [bump]); // (ce qu'on vient de lui dire ne vaut plus)
  const purse = useCallback((s) => wallet(s, T), [T]);
  const draftNow = () => ({ L: api.current ? api.current.layout() : first.L, set, tint });
  const draft = draftNow(), bill = billOf(S, draft, purse, day);
  const dirty = changed(first.d, draft);
  const owned = useMemo(() => ownedPieces(S), [S.lib]);
  const home = useMemo(() => ({ ...first.home, ...set, tint }), [set, tint]);
  const cat = catOf(S);
  const catLook = useMemo(() => (cat ? { look: cat.look, state: { ...nowOf(S, T), wear: wearOf(first.home) } } : null), [cat && JSON.stringify(cat.look)]);
  // le prix d'un meuble à l'essai ({ price, was } ; rien : il est à toi) ; la pièce en fait de petites étiquettes
  const trial = useCallback((id) => { const it = itemOf(id); return buyable(it) && !hasItem(S, id) ? lineOf(it, day) : null; }, [S.lib]);

  // Son nom dans la pièce : le sien, sauf pour le tapis principal (rugs.js).
  const inRoom = useCallback((it) => (it.cat.id === 'rug' ? rugIdOf(it.k, first.home.rug) : it.id), []);
  // Un article du catalogue : un meuble entre dans la pièce (sur une place libre) ; le décor change d'un coup.
  const add = useCallback((it, k) => {
    const A = api.current;
    if (!A || !it) return;
    if (isDecor(it)) {
      setSet((x) => ({ ...x, [it.cat.id]: it.k }));
      announce(t('{x} : à l’essai.', { x: t(it.label) }));
    } else if (A.has(inRoom(it))) {
      A.select(inRoom(it));
      announce(t('{x} est déjà dans la pièce.', { x: t(it.label) }));
    } else if (A.bringIn(inRoom(it))) {
      A.select(inRoom(it));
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
  // ne fait rien : le paiement est déjà parti (la caisse, Fitting.js), et ce qui est payé est à toi (pay ne le compte plus).
  const commit = () => {
    if (till.busy()) return;
    const d = draftNow(), b = billOf(S, d, purse, day);
    if (b.left < 0) { setSheet(null); return; }
    setErr(null);
    till.pay((s) => { pay(s, T, d, purse, day); }, (now) => b.lines.every((l) => hasItem(now, l.id)), () => {
      announce(b.total ? t('C’est à toi ! Ta nouvelle pièce est en place.') : t('Ta pièce est enregistrée.'));
      onClose({ ok: true, total: b.total, n: b.lines.length });
    }, () => { setSheet(null); setErr(t('Le paiement n’a pas pu se faire : rien n’a changé.')); });
  };

  // ---- Quitter ----
  const losing = () => { if (till.busy()) return false; const d = draftNow(); return cartOf(S, d).length > 0 || changed(first.d, d); };
  const leave = () => { if (till.busy()) return; if (losing()) setSheet('leave'); else onClose(null); };
  useGuard(losing);

  // ---- La mise en page : la pièce en haut et le catalogue dessous ; sur un grand écran, le catalogue à côté ----
  const { width, wide } = frame, TRAY = 66, CAT = 186, avail = frame.free - TRAY - 20;
  const roomW = Math.max(240, Math.floor(wide ? Math.min((Math.min(width, 1240) - 36) * 0.6, avail * (4 / 3)) : Math.min(Math.min(width, 640) - 24, (avail - CAT) * (4 / 3))));
  // les cartes prennent la hauteur qui reste sous la pièce (avec leur description s'il y a la place)
  const strip = frame.free - roomW * 0.75 - TRAY - 46 - 22;
  const withDesc = wide || strip >= 176;
  const cardW = wide ? 124 : Math.round(Math.max(84, Math.min(withDesc ? 132 : 112, (strip - (withDesc ? 92 : 58)) / 0.66)));

  const group = CATS.find((c) => c.id === tab) || CATS[0];
  const items = Object.keys(group.items).map((k) => itemOf(group.id + ':' + k)).filter((it) => it && (buyable(it) || it.ch || hasItem(S, it.id)));
  const stateOf = (it) => {
    if (isDecor(it)) return set[it.cat.id] === it.k ? (hasItem(S, it.id) ? 'chosen' : 'trial') : null;
    if (!(draft.L.at[inRoom(it)] || draft.L.wall[it.id])) return null;
    return hasItem(S, it.id) ? 'room' : 'trial';
  };
  const grabs = useRef(new Map());
  const grabOf = (id) => { let g = grabs.current.get(id); if (!g) { g = (ev) => { const A = api.current; if (!A) return; if (A.has(id)) { if (ev.type === 'mousedown') ev.preventDefault(); return; } A.grab(id)(ev); }; grabs.current.set(id, g); } return g; };
  const taps = useRef(new Map());
  const tapOf = (id) => { let f = taps.current.get(id); if (!f) { f = () => add(itemOf(id)); taps.current.set(id, f); } return f; };

  const n = bill.lines.length;
  const cards = items.map((it) => {
    const st = stateOf(it), mine = hasItem(S, it.id);
    return <Card key={it.id} id={it.id} T={day} tint={tint[it.id]} phase={phase} owned={mine} state={st} w={cardW} desc={withDesc} duvet={set.duvet}
      grab={!isDecor(it) && !st ? grabOf(inRoom(it)) : null} onTap={tapOf(it.id)} />;
  });

  return (
    <Fitting frame={frame} title={t('Essayer dans ma pièce')} stageW={roomW} cats={CATS} tab={tab} onTab={setTab} cards={cards} bill={bill} dirty={dirty} err={err}
      stage={<Room home={home} notes={notes} L={first.L} phase={phase} cat={catLook} owned={owned} api={api} trial={trial} onChange={moved} onSave={bump}
        onTint={(id, k) => { setTint((x) => ({ ...x, [id]: k })); bump(); }} onNote={(m, no) => { announce(m); if (no) setErr(m); }} />}
      words={{
        hint: t('Touche un article, ou glisse-le dans la pièce.'), free: t('Rien à payer : ta pièce est réaménagée.'),
        recap: t('Ta pièce sera enregistrée exactement comme tu l’as disposée. Ce que tu en as retiré reste à toi, rangé.'),
        leave: n ? tn(n, 'L’article à l’essai sera retiré, et ta pièce restera comme avant.', 'Les {n} articles à l’essai seront retirés, et ta pièce restera comme avant.') : t('Tes changements ne seront pas gardés : ta pièce restera comme avant.'),
      }}
      pic={(id) => <Thumb it={itemOf(id)} tint={tint[id]} phase={phase} h={42} duvet={set.duvet} />}
      sheet={sheet} setSheet={setSheet} onRemove={drop} onPay={commit} onLeave={leave} onQuit={() => { setSheet(null); onClose(null); }} />
  );
}
