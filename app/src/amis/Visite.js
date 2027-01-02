// L'écran d'une visite : la pièce d'un ami, son chat et le mien. Je regarde, je caresse, je rentre. Rien ne s'y déplace et rien ne s'enregistre
// chez moi. Ce n'est pas du direct : c'est sa maison comme il l'a laissée. Cet écran n'arrive que quand on fait une visite (charge.js).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { layoutOf } from '../cat/free';
import { here } from '../cat/lazy3d';
import { phaseNow } from '../bonsai/Window';
import Room from '../cat/Room';
import { hourNow } from '../cat/useRoom';
import { Btn, Card, H, Mu, Row } from '../components/ui';
import { t } from '../i18n';
import { announce, isCalm } from '../motion';
import { C } from '../theme';
import { maisonVue } from './maison';
import { Portrait, Said, stageName, TALL, Tap } from './parts';
import { AFTER, pickSay, SAYS, SCENE } from './phrases';
import { chatVu, vu } from './profil';

const TALK = 4200, NOTE = 5200; // (ms) le temps d'une bulle, celui d'une petite phrase sous la pièce
const ERR = { offline: 'Pas de connexion pour le moment.', limit: 'Il y a beaucoup de monde aujourd’hui. Réessaie demain.', server: 'Ça n’a pas marché. Réessaie dans un instant.' };

// Le bouton retour du téléphone ferme la visite, pas l'app : une étape de plus dans l'historique, retirée en partant.
function useBack(leave) {
  const go = useRef(leave); go.current = leave;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.history) return undefined;
    let mine = true; try { window.history.pushState({ newday: 'visite' }, ''); } catch (e) { return undefined; }
    const back = () => { mine = false; go.current(); }; window.addEventListener('popstate', back);
    return () => { window.removeEventListener('popstate', back); if (mine && (window.history.state || {}).newday === 'visite') window.history.back(); };
  }, []);
}

// amis : useAmis ; a : l'ami (tel que dans la liste) ; S : mes données (seulement le réglage du son) ; onLeave(mot) : rentrer (mot : à dire dans la liste).
export default function Visite({ amis, a, S, onLeave }) {
  const v = useMemo(() => vu(a), [a.uid]), x = v.nom || t('Quelqu’un'), mine = useMemo(() => chatVu(amis.chat), []);
  const [got, setGot] = useState(null), [wait, setWait] = useState(true), live = useRef(true), api = useRef(null);
  useBack(() => onLeave(''));
  const enter = async (again) => {
    setWait(true); const r = await amis.visit(a.uid, again); if (!live.current) return;
    if (r.gone) { onLeave(t('{x} n’est plus dans tes amis.', { x })); return; } setGot(r.piece ? { ...r, ...maisonVue(r.piece) } : r); setWait(false);
  };
  useEffect(() => { live.current = true; enter(); return () => { live.current = false; }; }, []);

  // ---- Les deux chats : le mien d'abord, s'il y en a un ----
  const cats = useMemo(() => [mine && { ...mine, host: false }, v.chat && { ...v.chat, host: true }].filter(Boolean), []);
  const names = cats.map((c) => c.nom || (c.host ? t('Son chat') : t('Ton chat'))), roomCats = useMemo(() => cats.map((c) => ({ look: c.look, state: { stage: c.stage, wear: c.wear, mood: 'happy', care: 1, weight: 0 } })), []);
  const [talk, setTalk] = useState(null), [note, setNote] = useState(''), timers = useRef({}), lastSaid = useRef('');
  const later = (k, f, ms) => { clearTimeout(timers.current[k]); timers.current[k] = setTimeout(() => live.current && f(), ms); };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  const speak = (i, text) => { if (!text) return; lastSaid.current = text; setTalk({ i, text }); later('talk', () => setTalk(null), TALK); };
  const hostIs = cats.findIndex((c) => c.host), guestIs = cats.findIndex((c) => !c.host), told = useRef({ lead: 0 });
  const visit = (flat) => here().createDuo({
    cats, flat, calm: isCalm(), hour: hourNow, seen: amis.scenes(),
    on: {
      arrive: () => { const i = hostIs >= 0 ? hostIs : guestIs; later('hi', () => speak(i, pickSay(i === hostIs ? SAYS.host : SAYS.guest, '', Math.random)), 900); if (cats.length > 1 && Math.random() < 0.6) later('hi2', () => speak(guestIs, pickSay(SAYS.guest, '', Math.random)), 900 + TALK + 300); },
      scene: (name, lead) => { told.current = { lead }; clearTimeout(timers.current.hi2); clearTimeout(timers.current.talk); setTalk(null); const text = t(SCENE[name], { a: names[lead], b: names[1 - lead] }); setNote(text); announce(text); later('note', () => setNote(''), NOTE); },
      end: (name) => { const p = AFTER[name]; if (p && Math.random() < 0.4) speak(p[0] === 'lead' ? told.current.lead : 1 - told.current.lead, p[1]); },
      jealous: (i) => later('jealous', () => speak(i, pickSay(SAYS.jealous, lastSaid.current, Math.random)), 1700),
      seen: (list) => amis.sawScenes(list),
    },
  });
  const pet = (i) => { clearTimeout(timers.current.hi2); if (Math.random() < 0.5) later('petted', () => speak(i, pickSay(SAYS.pet, lastSaid.current, Math.random)), 700); };

  const shut = got && got.piece === null, bad = got && got.err, L = useMemo(() => (got && got.L ? { ...got.L, mute: layoutOf(S).mute } : null), [got]);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <Row style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        <Text accessibilityRole="header" numberOfLines={2} style={{ flex: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: 28, lineHeight: 34, fontWeight: C.titleW }}>{t('Chez {x}', { x })}</Text>
        <Btn label={t('Rentrer')} active onPress={() => onLeave('')} style={[TALL, { paddingVertical: 8, paddingHorizontal: 16 }]} />
      </Row>
      {shut || bad ? (
        <Card style={{ marginHorizontal: 16, paddingVertical: 24, alignItems: 'center' }}>
          <Portrait chat={v.chat} size={190} live style={{ alignSelf: 'stretch' }} />
          <H style={{ textAlign: 'center', marginTop: 18 }}>{shut ? t('{x} n’a pas encore ouvert sa maison', { x }) : t('On n’a pas pu entrer')}</H>
          <Said text={shut ? t('Tu pourras venir dès que la porte sera ouverte.') : t(ERR[bad] || ERR.server)} style={{ textAlign: 'center', color: C.mu, marginTop: 4 }} />
          {bad ? <Btn label={wait ? t('Un instant…') : t('Réessayer')} active disabled={wait} onPress={() => enter(true)} style={[TALL, { marginTop: 16 }]} /> : null}
        </Card>
      ) : (
        <>
          <View style={{ paddingHorizontal: 6 }}>
            <Room wait={!L} home={got && got.home} L={L} phase={phaseNow()} cat={roomCats[0] || null} pal={roomCats[1] || null} visit={visit} api={api} onPet={pet} label={t('Chez {x}. Touche un chat pour le caresser.', { x })} say={talk ? t(talk.text) : null} sayBy={talk ? talk.i : 0} />
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            <Mu style={{ minHeight: 20, marginTop: 10, textAlign: 'center', fontSize: 14, lineHeight: 20, color: C.tx }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{note}</Mu>
            {cats.length ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              {cats.map((c, i) => (
                <Tap key={i} onPress={() => { if (api.current) api.current.pet(i); }} label={t('Caresser {x}', { x: names[i] }) + ', ' + stageName(c)} style={{ flex: 1, minHeight: 56, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.rowBg, alignItems: 'center', justifyContent: 'center' }}>
                  <Text numberOfLines={1} style={{ color: C.tx, fontSize: 16, lineHeight: 21, fontWeight: '600' }}>{names[i]}</Text>
                  <Mu style={{ textAlign: 'center' }}>{stageName(c)}</Mu>
                </Tap>
              ))}
            </View> : null}
            {got && got.old ? <Said text={t('Pas de connexion : voici sa maison comme à ta dernière visite.')} style={{ textAlign: 'center', color: C.mu }} /> : null}
            {cats.length ? <Mu style={{ marginTop: 14, textAlign: 'center' }}>{t('Te voilà chez {x}, à l’improviste. Ce n’est pas en direct : ce que font les chats ici ne se voit que sur ton écran.', { x })}</Mu> : null}
          </View>
        </>
      )}
    </ScrollView>
  );
}
