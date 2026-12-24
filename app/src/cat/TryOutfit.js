// L'essayage d'une tenue complète : les vêtements de la boutique sur ton chat, en grand, qu'on tourne du doigt.
// On part de ce qu'il porte. Toucher un article l'essaie, à la place de celui du même rayon ; le retoucher l'enlève ; les
// autres parties restent en place. Tes vêtements sont là aussi, pour les marier aux nouveaux. Rien n'est enregistré tant que
// tu n'as pas payé. Les règles (la tenue, le panier, le paiement) : outfit.js ; le cadre de l'écran, le même que pour les
// meubles : Fitting.js.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { announce, useReduceMotion } from '../motion';
import { wallet } from '../bonsai/coins';
import { challengeOf } from '../challenges';
import Cat, { canTurn } from './Cat';
import { catOf, lookOf } from './catalog';
import Fitting, { Face, priceWords, STAGE_BG, useFrame, useGuard, useTill } from './Fitting';
import { AISLES, hasItem, homeOf, itemOf, wearOf } from './home';
import { billOf, changed, giveBack, isOn, keptOf, lockedOf, outfitOf, pay, touch, wornOf } from './outfit';
import { shotOf } from './shots';
import { nowOf } from './now';

const CATS = AISLES[1].cats; // le rayon du chat : la tête, le haut, le bas… puis les costumes entiers
const itemsOf = (c) => Object.keys(c.items).filter((k) => k !== 'none').map((k) => itemOf(c.id + ':' + k));

// Un vêtement porté, vu de près : la même image que dans la boutique (110 points de haut), réduite à la hauteur h.
const Worn = React.memo(function Worn({ id, look, stage, h }) {
  return (
    <View style={{ height: h, width: '100%', borderRadius: 12, backgroundColor: STAGE_BG, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={{ transform: [{ scale: h / 110 }] }}><Cat look={look} state={{ stage, wear: itemOf(id).wear || {} }} size={110} view={shotOf(id)} /></View>
    </View>
  );
});
const wonBy = (it) => t('À gagner avec le défi « {x} »', { x: t(challengeOf(it.ch).name) });
const Card = React.memo(function Card({ id, look, stage, owned, on, w, desc, onTap }) {
  const it = itemOf(id), badge = on ? (owned ? t('Porté') : t('À l’essai')) : null;
  const a11y = [t(it.label), !owned && it.ch ? wonBy(it) : priceWords(it, owned), badge].filter(Boolean).join(', ');
  return (
    <Pressable onPress={() => onTap(id)} accessibilityRole="button" accessibilityLabel={on ? t('Enlever {x}', { x: a11y }) : t('Essayer {x}', { x: a11y })} accessibilityState={{ selected: on }}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      <Face it={it} owned={owned} badge={badge} trial={!owned} w={w} desc={desc} pic={<Worn id={id} look={look} stage={stage} h={Math.round(w * 0.76)} />} />
    </Pressable>
  );
});

// start : { id } l'article touché dans la boutique (le chat l'essaie tout de suite), ou rien.
// onClose(r) : r = { ok, total, n } après un paiement (ou une tenue enregistrée) ; null si on quitte sans rien garder.
export default function TryOutfit({ S, update, T, start, onClose }) {
  const frame = useFrame(), till = useTill(S, update), calm = useReduceMotion();
  const cat = catOf(S), look = useMemo(() => (cat ? cat.look : lookOf(null)), [cat && JSON.stringify(cat.look)]);
  const me = nowOf(S, cat && T), startIt = start && start.id ? itemOf(start.id) : null; // me : lui, aujourd'hui
  const first = useMemo(() => outfitOf(homeOf(S)), []); // ce qu'il portait en arrivant
  const [d, setD] = useState(() => (startIt && !isOn(first, startIt.id) ? touch(first, startIt.id) : first));
  const [tab, setTab] = useState(startIt ? startIt.cat.id : CATS[0].id);
  const [last, setLast] = useState(startIt ? startIt.id : null); // le dernier article touché
  const [back, setBack] = useState(false); // on le regarde de dos
  const [sheet, setSheet] = useState(null); // 'cart' (la liste), 'recap' (avant de payer), 'leave' (quitter ?)
  const [err, setErr] = useState(null);

  const purse = useCallback((s) => wallet(s, T), [T]);
  const bill = billOf(S, d, purse), dirty = changed(S, d), worn = wornOf(d), locked = lockedOf(S, d);
  const now = useRef(d); now.current = d;
  const tap = useCallback((id) => { const x = { x: t(itemOf(id).label) }; announce(isOn(now.current, id) ? t('{x} est enlevé.', x) : t('{x} : à l’essai.', x)); setD((o) => touch(o, id)); setLast(id); }, []);

  // ---- Payer ----
  // Tout se fait dans un seul update (outfit.js pay) : tout est acheté et le chat s'habille, ou rien ne change.
  const commit = () => {
    if (till.busy()) return;
    if (bill.left < 0) { setSheet(null); return; }
    const want = wornOf(keptOf(S, d)).join();
    setErr(null);
    till.pay((s) => { pay(s, T, d, purse); }, (now) => bill.lines.every((l) => hasItem(now, l.id)) && wornOf(outfitOf(homeOf(now))).join() === want, () => {
      announce(bill.total ? t('C’est à toi ! Ton chat porte sa nouvelle tenue.') : t('Sa tenue est enregistrée.'));
      onClose({ ok: true, total: bill.total, n: bill.lines.length });
    }, () => { setSheet(null); setErr(t('Le paiement n’a pas pu se faire : rien n’a changé.')); });
  };

  // ---- Quitter ---- (un vêtement de défi à l'essai n'est pas à perdre : il n'aurait pas été gardé)
  const losing = () => !till.busy() && (bill.lines.length > 0 || dirty);
  const leave = () => { if (till.busy()) return; if (losing()) setSheet('leave'); else onClose(null); };
  useGuard(losing);

  // ---- La mise en page : le chat en haut et les vêtements dessous ; sur un grand écran, les vêtements à côté ----
  const { width, wide, free } = frame, GAP = wide ? 12 : 10, NOTE = 38, full = Math.min(width, wide ? 1240 : 640) - 24;
  const withDesc = wide || free >= 560, cardW = wide ? 124 : withDesc ? 112 : 96, cardH = Math.round(cardW * 0.76) + (withDesc ? 83 : 55);
  const stageW = wide ? Math.round((full - 16) * 0.44) : full, stageH = Math.max(150, wide ? Math.min(free - 12 - NOTE, 600) : free - NOTE - cardH - 58);
  const size = Math.round(Math.min(stageH - 22, stageW * 1.08, wide ? 540 : 400)); // (la place de sa queue, et de sa patte levée)

  const items = itemsOf(CATS.find((c) => c.id === tab) || CATS[0]);
  // le rayon s'ouvre sur ce qu'il en porte
  const strip = useRef(null);
  useEffect(() => {
    const i = Math.max(0, items.findIndex((it) => isOn(d, it.id))), per = Math.max(1, Math.floor((full - 16 - stageW + GAP) / (cardW + GAP)));
    if (strip.current) strip.current.scrollTo(wide ? { y: Math.floor(i / per) * (cardH + GAP), animated: false } : { x: Math.max(0, i * (cardW + GAP) - 36), animated: false });
  }, [tab]);
  const cards = items.map((it) => <Card key={it.id} id={it.id} look={look} stage={me.stage} owned={hasItem(S, it.id)} on={worn.includes(it.id)} w={cardW} desc={withDesc} onTap={tap} />);

  // Un vêtement de défi à l'essai : on dit comment le gagner.
  const won = locked.length ? itemOf(locked.includes(last) ? last : locked[0]) : null, sides = canTurn(), n = bill.lines.length;
  const names = (ids) => ids.map((id) => t(itemOf(id).label)).join(', ');
  const stage = (
    <View>
      <View style={{ height: stageH, borderRadius: 16, backgroundColor: STAGE_BG, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 12, overflow: 'hidden' }}>
        <Cat look={look} state={{ ...me, wear: wearOf(d) }} size={size} view={back ? 'back' : undefined} live turn
          label={worn.length ? t('Ton chat porte : {x}', { x: names(worn) }) : t('Aperçu de ton chat')} />
        {sides ? (
          <Pressable onPress={() => setBack(!back)} accessibilityRole="button"
            style={({ pressed }) => ({ position: 'absolute', right: 10, bottom: 10, minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(4,7,6,0.55)', opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ color: '#F6EEDC', fontSize: 13, fontWeight: '600' }}>{back ? t('Voir de face') : t('Voir de dos')}</Text>
          </Pressable>
        ) : null}
      </View>
      <View accessibilityLiveRegion="polite" style={{ height: NOTE, justifyContent: 'center', paddingHorizontal: 6 }}>
        <Text numberOfLines={2} style={{ color: won ? C.tx : C.mu, fontSize: 12, lineHeight: 16, textAlign: 'center' }}>
          {won ? t(won.label) + ' · ' + wonBy(won) : t('Touche encore un article pour l’enlever.') + (sides && !calm ? ' ' + t('Tourne ton chat du doigt.') : '')}
        </Text>
      </View>
    </View>
  );

  return (
    <Fitting frame={frame} title={t('Essayer une tenue')} stage={stage} stageW={stageW} cats={CATS} tab={tab} onTab={setTab} cards={cards} strip={strip} bill={bill} dirty={dirty} err={err} calm={calm}
      words={{
        hint: t('Touche un article pour l’essayer.'), free: locked.length ? tn(locked.length, 'Gratuit, sans le vêtement de défi.', 'Gratuit, sans les vêtements de défi.') : t('Rien à payer : tout est déjà à toi.'),
        recap: t('Ton chat portera exactement ce que tu vois à l’écran.') + (locked.length ? ' ' + tn(locked.length, 'Sauf {x}, qui se gagne avec un défi.', 'Sauf {x}, qui se gagnent avec un défi.', { x: names(locked) }) : ''),
        leave: n ? tn(n, 'L’article à l’essai sera retiré, et ton chat reprendra sa tenue d’avant.', 'Les {n} articles à l’essai seront retirés, et ton chat reprendra sa tenue d’avant.') : t('Tes changements ne seront pas gardés : ton chat reprendra sa tenue d’avant.'),
      }}
      pic={(id) => <Worn id={id} look={look} stage={me.stage} h={42} />}
      sheet={sheet} setSheet={setSheet} onRemove={(id) => { setD((x) => giveBack(x, first, id)); announce(t('{x} est enlevé.', { x: t(itemOf(id).label) })); }}
      onPay={commit} onLeave={leave} onQuit={() => { setSheet(null); onClose(null); }} />
  );
}
