// Le passeport du chat : son portrait dans un cadre de bois, sur le tissu écossais, puis son livret de velours : qui il est, où il en est,
// et ses deux démarches, « À la commune » (changer de nom, cat/Passport.js) et « Chez le vétérinaire » (changer d'apparence,
// cat/Creator.js). Mêmes prix et mêmes règles qu'à la boutique des anciens designs (cat/services.js) : on ne paie qu'en confirmant.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { nb, t, tn } from '../i18n';
import { fmt } from '../dates';
import { useReduceMotion } from '../motion';
import { growthOf } from '../bonsai/growth';
import Cat from '../cat/Cat';
import Creator from '../cat/Creator';
import { homeOf, wearOf } from '../cat/home';
import { nowOf } from '../cat/now';
import Passport from '../cat/Passport';
import PriceTag, { priceSaid } from '../cat/PriceTag';
import { SERVICES } from '../cat/services';
import { STAGES } from '../cat/stages';
import { CARE, catState, ENERGY, SPEECH, statusLines, WEIGHT } from '../cat/state';
import { Ic } from './Icones';
import { NUM, ombre, Rond, velours, web } from './kit';
import { mat } from './matieres';

const PAW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#EEC983"><path d="M12 20c-3 0-5-1.500-5-3.500S9.500 12 12 12s5 2.500 5 4.500-2 3.500-5 3.500z"/><ellipse cx="5.500" cy="11.500" rx="2" ry="2.600"/><ellipse cx="9.500" cy="7" rx="2" ry="2.800"/><ellipse cx="14.500" cy="7" rx="2" ry="2.800"/><ellipse cx="18.500" cy="11.500" rx="2" ry="2.600"/></svg>';
// Le petit carnet posé en bas à droite de la pièce.
export function Carnet({ onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Passeport')} style={({ pressed }) => ({ alignItems: 'center', paddingHorizontal: 4, paddingTop: 4, opacity: pressed ? 0.75 : 1 })}>
      <View style={[{ width: 50, height: 62, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, borderTopRightRadius: 10, borderBottomRightRadius: 10, alignItems: 'center', justifyContent: 'center' }, velours('linear-gradient(90deg,rgba(0,0,0,0.4) 6px,transparent 8px)', 300), ombre('0 8px 18px rgba(0,0,0,0.66),3px 2px 0 -1px #e9d3ab')]}><SvgXml xml={PAW} width={28} height={28} /></View>
      <Text maxFontSizeMultiplier={1.3} style={[{ marginTop: 5, color: C.ti, fontSize: 15, lineHeight: 19 }, web && { textShadow: '0 1px 4px #000,0 0 10px #000' }]}>{t('Passeport')}</Text>
    </Pressable>
  );
}

// Un tampon de service, sans date : l'app ne sait pas quand on y est allé. Décoratif.
const DRAW = { name: '<path d="M-15 9H15M-12 6V-3M-4 6V-3M4 6V-3M12 6V-3M-16 -5L0 -14L16 -5Z"/>', look: '<path d="M-4 -14H4V-7H11V1H4V8H-4V1H-11V-7H-4Z"/>' };
function Tampon({ id, word, color, turn, size }) {
  const worn = `<filter id="u${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.400" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${id === 'name' ? 10 : 14}"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 4.400" result="m"/><feComposite in="s" in2="m" operator="in"/></filter>`;
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -52 104 104"><defs>${web ? worn : ''}<path id="t${id}" d="M-35 0A35 35 0 1 1 35 0"/></defs><g${web ? ` filter="url(#u${id})"` : ''}><g fill="none" stroke="${color}"><circle r="48" stroke-width="3.500"/><circle r="31" stroke-width="1.600"/></g><g fill="none" stroke="${color}" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 2.500) scale(1.150)">${DRAW[id]}</g><text font-family="${String(C.body).replace(/"/g, "'")}" font-size="${word.length > 12 ? 12.500 : 15}" font-weight="700" fill="${color}" text-anchor="middle"><textPath href="#t${id}" startOffset="50%">${word}</textPath></text></g></svg>`;
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, transform: [{ rotate: turn + 'deg' }] }}>{web ? <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: xml }} /> : <SvgXml xml={xml} width={size} height={size} />}</View>;
}

// Les mots de statusLines (cat/state.js), en plus court : ici, la ligne dit déjà de quoi on parle.
const SHORT = Object.fromEntries([[WEIGHT, ['Légère', 'Un peu ronde', 'Bien ronde', 'Toute ronde, toute douce']], [CARE, ['Brillant', 'Un peu terne', 'À brosser']], [SPEECH, ['Il miaule', 'Quelques mots', 'De petites phrases', 'Il commente ta journée']], [ENERGY, ['Au maximum', 'Tranquille', 'Un petit creux']]].flatMap(([from, to]) => from.map((x, i) => [x, to[i]])));
const ROWS = { sport: 'Silhouette', soin: 'Pelage', tete: 'Parole', repas: 'Énergie' };
const Ligne = ({ a, b }) => (
  <View accessible accessibilityLabel={a + ' : ' + b} style={{ flexDirection: 'row', minHeight: 42, alignItems: 'center', gap: 12 }}>
    <Text style={{ width: 84, color: '#DDAFA0', fontSize: 16.5, lineHeight: 21 }}>{a}</Text>
    <Text style={[{ flex: 1, minWidth: 0, color: C.ti, fontSize: 16.5, lineHeight: 21, fontWeight: '500' }, NUM]}>{b}</Text>
  </View>
);
const DOORS = { name: ['À la commune', 'Changer de nom'], look: ['Chez le vétérinaire', 'Changer d’apparence'] };
function Demarche({ id, T, onPress }) {
  const it = SERVICES.find((x) => x.id === id), [title, sub] = DOORS[id];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t(title) + ', ' + t(sub) + ', ' + priceSaid(it, T)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 70, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(245,217,174,0.2)', opacity: pressed ? 0.65 : 1 })}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: C.serif, color: C.ti, fontSize: 19, lineHeight: 24 }}>{t(title)}</Text>
        <Text style={{ color: C.mu, fontSize: 15.5, lineHeight: 20 }}>{t(sub)}</Text>
      </View>
      <View style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 8, borderRadius: 18, backgroundColor: 'rgba(28,7,9,0.72)', borderWidth: 1, borderColor: 'rgba(233,197,138,0.4)' }}>
        <PriceTag it={it} T={T} size={16} color={C.ti} weight="700" /><Ic n="right" size={16} w={2} color={C.ti} />
      </View>
    </Pressable>
  );
}

// Le portrait : son vrai visage et sa vraie tenue, dans l'ovale de bois doré.
function Portrait({ S, T, cat, k }) {
  const W = 252 * k, H = 316 * k, e = 19 * k, gold = 3 * k, full = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
  return (
    <View style={[{ width: W, height: H, borderRadius: W, padding: e, backgroundColor: '#744A2F' }, web && { borderRadius: '50%', backgroundImage: 'linear-gradient(140deg,#94623f,#55301f 48%,#744a2f)' }, ombre('0 18px 36px rgba(0,0,0,0.6),inset 0 2px 3px rgba(255,214,160,0.35),inset 0 -4px 8px rgba(0,0,0,0.4)')]}>
      <View style={[{ flex: 1, borderRadius: W, overflow: 'hidden', alignItems: 'center', backgroundColor: '#8B5C24', borderWidth: gold, borderColor: '#D3A257' }, web && { borderRadius: '50%', backgroundImage: 'repeating-linear-gradient(90deg,#a8742f 0 9px,#8b5c24 9px 18px)' }]}>
        <View pointerEvents="none" style={[full, web && { backgroundImage: 'radial-gradient(60% 56% at 50% 46%,rgba(0,0,0,0),rgba(30,14,4,0.62))' }]} />
        <View style={{ position: 'absolute', bottom: -4 * k }}><Cat look={cat.look} state={{ ...nowOf(S, T), wear: wearOf(homeOf(S)), pose: 'front' }} size={232 * k} view="buste" label={t('Le portrait de {x}', { x: cat.name })} /></View>
        <View pointerEvents="none" style={[full, web && { borderRadius: '50%', boxShadow: 'inset 0 8px 20px rgba(20,8,2,0.6)' }]} />
      </View>
    </View>
  );
}

export default function Passeport({ visible, onClose, S, update, T, cat }) {
  const insets = useSafeAreaInsets(), calm = useReduceMotion(), win = useWindowDimensions();
  const [door, setDoor] = useState(null), [said, setSaid] = useState(null); // la démarche ouverte ; un mot après y être allé
  useEffect(() => { if (!visible) { setDoor(null); setSaid(null); } }, [visible]);
  if (!visible) return null;
  const gr = growthOf(S), st = catState(S, T), lines = statusLines(st), tips = lines.filter((l) => l.tip), small = win.width < 385, stamp = small ? 86 : 104;
  const close = (text) => { setDoor(null); setSaid(text || null); }, Door = door === 'name' ? Passport : Creator;
  return (
    <Modal visible aria-label={t('Passeport de chat')} animationType={calm ? 'none' : 'slide'} onRequestClose={onClose}>
      <View accessibilityViewIsModal style={[{ flex: 1 }, mat('ecossais', 'radial-gradient(360px 420px at 50% 200px,rgba(0,0,0,0),rgba(0,0,0,0.6))')]}>
        <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingTop: insets.top + 34, paddingBottom: insets.bottom + 24 }}>
          <View style={{ alignItems: 'center' }}><Portrait S={S} T={T} cat={cat} k={small || win.height < 700 ? 0.8 : 1} /></View>
          <View style={[{ marginTop: 22, marginHorizontal: 16, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 12, borderTopLeftRadius: 12, borderBottomLeftRadius: 12, borderTopRightRadius: 24, borderBottomRightRadius: 24 }, velours('linear-gradient(rgba(42,10,15,0.69),rgba(42,10,15,0.77))'), ombre('0 14px 30px rgba(0,0,0,0.55),inset 0 0 0 1px rgba(216,117,122,0.24)')]}>
            <View pointerEvents="none" style={{ position: 'absolute', right: 14, top: 16, gap: 4 }}>
              <Tampon id="name" word={t('Commune')} color="#E6C48C" turn={-14} size={stamp} />
              <View style={{ marginLeft: -10 }}><Tampon id="look" word={t('Vétérinaire')} color="#B9C7A0" turn={11} size={stamp} /></View>
            </View>
            <View style={{ paddingRight: stamp - 4 }}>
              <Text accessibilityRole="header" aria-level={1} numberOfLines={2} style={{ fontFamily: C.serif, color: C.ti, fontSize: small ? 30 : 36, lineHeight: small ? 36 : 43 }}>{cat.name}</Text>
              {cat.since ? <Text style={[{ color: C.tx, fontSize: 16, lineHeight: 21 }, NUM]}>{t('Chez toi depuis le')} {nb(fmt(cat.since, { day: 'numeric', month: 'long', year: 'numeric' }))}</Text> : null}
            </View>
            <View style={{ marginTop: 12, paddingRight: stamp - 14 }}>
              <Ligne a={t('Étape')} b={t('{x}, {a} sur {b}', { x: t(STAGES[gr.st]), a: gr.st + 1, b: STAGES.length })} />
              {lines.map((l) => <Ligne key={l.c} a={t(ROWS[l.c])} b={t(SHORT[l.text] || l.text)} />)}
            </View>
            <View style={{ marginTop: 8, marginBottom: 16 }}>
              <View accessible accessibilityRole="progressbar" accessibilityLabel={t('Étape {a} sur {b}', { a: gr.st + 1, b: STAGES.length })} accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * gr.g) }} style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(12,3,4,0.5)', overflow: 'hidden' }}>
                <View style={{ width: Math.round(100 * gr.g) + '%', height: '100%', borderRadius: 3, backgroundColor: C.hi }} />
              </View>
              <Text style={[{ color: C.tx, fontSize: 15, lineHeight: 20, marginTop: 7 }, NUM]}>{gr.max ? t('Dernière étape atteinte') : tn(gr.left, 'Encore {n} habitude avant « {x} »', 'Encore {n} habitudes avant « {x} »', { x: t(STAGES[gr.st + 1]) })}</Text>
              {tips.map((l) => <Text key={l.c} style={{ color: C.mu, fontSize: 15, lineHeight: 20, marginTop: 6 }}><Text style={{ color: '#DDAFA0' }}>{t(ROWS[l.c])}{'\u2002'}</Text>{t(l.tip)}</Text>)}
              {st.settling ? <Text style={{ color: C.mu, fontSize: 15, lineHeight: 20, marginTop: 6 }}>{t('{x} s’installe : la première semaine, rien ne peut se dégrader.', { x: cat.name })}</Text> : null}
            </View>
            {said ? <Text accessibilityLiveRegion="polite" style={{ color: C.hi, fontSize: 16, lineHeight: 21, marginBottom: 12, fontWeight: '500' }}>{said}</Text> : null}
            <Demarche id="name" T={T} onPress={() => { setSaid(null); setDoor('name'); }} />
            <Demarche id="look" T={T} onPress={() => { setSaid(null); setDoor('look'); }} />
          </View>
        </ScrollView>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 32, alignItems: 'center' }}><View pointerEvents="box-none" style={{ width: '100%', maxWidth: 560, alignItems: 'flex-end', paddingRight: 18 }}><Rond n="close" label={t('Fermer')} onPress={onClose} color={C.ti} dark style={{ backgroundColor: 'rgba(26,17,15,0.85)' }} /></View></View>
      </View>
      {door ? <Door S={S} cat={cat} update={update} T={T} onClose={close} /> : null}
    </Modal>
  );
}
