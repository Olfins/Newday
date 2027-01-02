// La page « Amis », en plein écran comme les Réglages : créer son profil, donner son code, répondre aux demandes, voir les chats
// de ses amis, et aller chez eux (Visite.js, qui n'arrive qu'à ce moment-là). Les échanges sont dans useAmis.js ; ici, seulement ce qu'on voit.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { C } from '../theme';
import { locale, t } from '../i18n';
import { Btn, Card, EVEN, Field, H, Mu, Row, pageBg } from '../components/ui';
import { GenieSheet, Rise } from '../components/fx';
import { NAME_MAX } from '../cat/catalog';
import { codeFrom, showCode, typing } from './code';
import { FRIENDS_MAX } from './config';
import { loadVisite } from './charge';
import { byDate, byName } from './liste';
import { MyCode, Portrait, Said, stageName, TALL, Tap } from './parts';
import { chatVu, cleanNom, vu } from './profil';

const ERR = { offline: 'Pas de connexion pour le moment.', limit: 'Il y a beaucoup de monde aujourd’hui. Réessaie demain.', server: 'Ça n’a pas marché. Réessaie dans un instant.' };
const whenOf = (ms) => new Date(ms).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const nameOf = (nom) => nom || t('Quelqu’un');
const errText = (e) => (e ? t(ERR[e] || ERR.server) : '');

let Visite = null; // son code, une fois arrivé
export default function Amis({ amis, visible, onClose, cat, openCreator, S }) {
  const insets = useSafeAreaInsets(), [who, setWho] = useState(null), [at, setAt] = useState(null), [word, setWord] = useState(''); // at : l'ami chez qui on est ; word : un mot au retour
  useEffect(() => { amis.setOpen(visible); if (!visible) { setWho(null); setAt(null); setWord(''); } }, [visible]);
  // Partir en visite : son écran arrive d'abord ; sans internet et jamais venu, on le dit dans la fiche.
  const go = async (a) => { try { Visite = Visite || (await loadVisite()); setWord(''); setWho(null); setAt(a); return true; } catch (e) { return false; } };
  const p = amis.phase, body = !visible ? null
    : p === 'ok' ? <Home amis={amis} onFriend={setWho} />
      : p === 'erasing' ? <Wait title={t('Ton profil se supprime…')} text={amis.err ? errText(amis.err) + ' ' + t('La suppression reprendra toute seule.') : t('Tout ce qui est en ligne est effacé. Tes habitudes et ton chat restent ici.')} />
        : p === 'join' ? <Wait title={t('On retrouve tes amis…')} text={errText(amis.err)} onRetry={amis.err ? amis.retry : null} />
          : p === 'wait' || p === 'making' ? <Making amis={amis} />
            : <Create amis={amis} cat={cat} openCreator={openCreator} lost={p === 'absent'} />;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => (at ? setAt(null) : onClose())} aria-label={t('Amis')}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, ...pageBg(), paddingTop: insets.top }}>
        {at && Visite ? <Visite amis={amis} a={at} S={S} onLeave={(x) => { setAt(null); setWord(x || ''); }} /> : <>
        <Row style={{ paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <Text accessibilityRole="header" style={{ flex: 1, fontFamily: C.serif, color: C.ti || C.tx, fontSize: 30, fontWeight: C.titleW }}>{t('Amis')}</Text>
          <Btn label={t('OK')} a11y={t('Fermer')} active onPress={onClose} style={{ minHeight: 40, paddingVertical: 8, paddingHorizontal: 14 }} />
        </Row>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40 + insets.bottom, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          {word ? <Said text={word} style={{ marginTop: 0, textAlign: 'center' }} /> : null}
          {body}
        </ScrollView>
        </>}
      </KeyboardAvoidingView>
      <FriendSheet amis={amis} who={who} onVisit={go} onClose={() => setWho(null)} bottom={24 + insets.bottom} />
    </Modal>
  );
}

function Wait({ title, text, onRetry }) {
  return <Card style={{ paddingVertical: 28, alignItems: 'center' }}><H style={{ textAlign: 'center' }}>{title}</H>{text ? <Mu style={{ textAlign: 'center', marginTop: 4 }}>{text}</Mu> : null}{onRetry ? <Btn label={t('Réessayer')} active onPress={onRetry} style={[TALL, { marginTop: 14 }]} /> : null}</Card>;
}

// On a appuyé sur « Créer mon profil » : la synchro d'abord, puis le compte. On peut fermer la page, il se fera tout seul.
function Making({ amis }) {
  const text = amis.phase === 'wait' ? (amis.syncStuck === 'conflict' ? t('Choisis d’abord quelles données garder, dans le bandeau « Quelles données garder ? ». Ton profil est peut-être déjà sur ton autre appareil.')
    : amis.syncStuck ? t('La synchro ne répond pas. Ton profil se créera dès qu’elle remarche : il est peut-être déjà sur ton autre appareil.') : t('On vérifie d’abord ton autre appareil.'))
    : amis.err ? errText(amis.err) + ' ' + t('Ton profil se créera dès que possible.') : '';
  return (
    <Card style={{ paddingVertical: 24 }}>
      <Portrait chat={chatVu(amis.chat)} size={150} style={{ alignSelf: 'center', width: 180 }} />
      <H style={{ textAlign: 'center', marginTop: 16 }}>{t('Ton profil se prépare…')}</H>
      {text ? <><Said text={text} style={{ textAlign: 'center', color: C.mu }} />
        <Row style={{ marginTop: 14, justifyContent: 'center' }}><Btn label={t('Annuler')} ghost onPress={amis.giveUp} style={TALL} /><Btn label={t('Réessayer')} active onPress={amis.retryAll} style={TALL} /></Row></> : null}
    </Card>
  );
}

// ---------- Sans profil ----------
const SHARED = ['Ton prénom', 'Ton chat et sa tenue', 'Son étape', 'Ta maison, si tu l’ouvres'], NEVER = ['Tes habitudes et tes séries', 'Ton agenda et tes examens', 'Tes humeurs et ta salle', 'Tes pièces de monnaie et les prix', 'Tes objets rangés'];
const HOUSE = 'Ils pourront te rendre visite : tes murs, tes meubles, tes objets installés et leurs couleurs. Jamais ce qui est rangé, ni les prix, ni tes pièces de monnaie.';
const Dot = ({ on }) => <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, alignItems: on ? 'flex-end' : 'flex-start', backgroundColor: on ? C.pri : C.field, borderWidth: 1, borderColor: on ? C.pri : C.line }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: on ? C.bg : C.mu }} /></View>;
function Create({ amis, cat, openCreator, lost }) {
  const [nom, setNom] = useState(amis.nom), [house, setHouse] = useState(false), good = !!cleanNom(nom), { width } = useWindowDimensions(), narrow = width < 380;
  const Col = ({ title, items }) => (
    <View style={{ flex: narrow ? undefined : 1, padding: 12, borderRadius: 14, backgroundColor: C.rowBg }}>
      <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600', marginBottom: 6 }}>{title}</Text>
      {items.map((x) => <Mu key={x} style={{ marginTop: 2 }}>{t(x)}</Mu>)}
    </View>
  );
  if (!cat) return (
    <Card style={{ paddingVertical: 28, alignItems: 'center' }}>
      <H style={{ textAlign: 'center' }}>{t('D’abord, ton chat')}</H>
      <Mu style={{ textAlign: 'center', marginTop: 4 }}>{t('C’est lui que tes amis verront. Crée-le, puis reviens ici.')}</Mu>
      {amis.kept ? <Mu style={{ textAlign: 'center', marginTop: 8 }}>{t('Le code de ton ami est gardé : {c}.', { c: showCode(amis.kept) })}</Mu> : null}
      <Btn label={t('Créer mon chat')} active onPress={openCreator} style={[TALL, { marginTop: 16 }]} />
    </Card>
  );
  return (
    <>
      {lost ? (
        <Card>
          <H>{t('Ton profil n’est pas en ligne')}</H>
          <Mu>{t('Il se prépare peut-être encore sur ton autre appareil, ou il a été supprimé.')}</Mu>
          <Btn label={t('Regarder encore')} onPress={amis.retry} style={[TALL, { marginTop: 12, alignSelf: 'flex-start' }]} />
        </Card>
      ) : null}
      <Card hero>
        <Portrait chat={chatVu(amis.chat)} size={168} label={t('Ton chat, comme tes amis le verront')} style={{ marginBottom: 16 }} />
        <Text accessibilityRole="header" style={[{ color: C.ti || C.tx, fontFamily: C.serif, fontWeight: C.titleW, fontSize: 24, lineHeight: 30, textAlign: 'center' }, EVEN]}>{t('Présente {x} à tes amis', { x: cat.name || t('ton chat') })}</Text>
        <Mu style={[{ textAlign: 'center', marginTop: 6, fontSize: 14, lineHeight: 21 }, EVEN]}>{t('Donne ton code, reçois le leur, et retrouve tous vos chats au même endroit.')}</Mu>
        {amis.kept ? <Mu style={{ textAlign: 'center', marginTop: 10, color: C.hi }}>{t('Le code de ton ami est gardé : {c}.', { c: showCode(amis.kept) })}</Mu> : null}
        <Text nativeID="amis-nom" style={{ color: C.tx, fontSize: 14, fontWeight: '600', marginTop: 18 }}>{t('Ton prénom')}</Text>
        <Field value={nom} onChangeText={setNom} maxLength={NAME_MAX} placeholder={t('Celui que tes amis connaissent')} accessibilityLabel={t('Ton prénom')} autoComplete="given-name" returnKeyType="done" onSubmitEditing={() => good && amis.create(nom, house)} style={{ marginTop: 6, fontSize: 16, minHeight: 46 }} />
        <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 8, marginTop: 14 }}>
          {Col({ title: t('Tes amis verront'), items: SHARED })}
          {Col({ title: t('Jamais partagé'), items: NEVER })}
        </View>
        <Mu style={{ marginTop: 10 }}>{t('Chez eux, ton chat est toujours en forme.')}</Mu>
        {/* un choix à part, fermé au départ */}
        <Tap role="switch" aria-checked={house} onPress={() => setHouse(!house)} label={t('Ouvrir aussi ma maison') + '. ' + t(HOUSE)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: house ? C.pri : C.line }}>
          <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: C.tx, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{t('Ouvrir aussi ma maison')}</Text><Mu style={{ marginTop: 2 }}>{t(HOUSE)}</Mu></View>
          <Dot on={house} />
        </Tap>
        <Btn label={t('Créer mon profil')} active disabled={!good} onPress={() => amis.create(nom, house)} style={{ marginTop: 16, minHeight: 48 }} textStyle={{ fontSize: 16 }} />
        <Mu style={{ marginTop: 10, fontSize: 12, lineHeight: 17, textAlign: 'center' }}>{t('Ton profil est gardé en ligne chez Firebase (Google). Tu peux le supprimer quand tu veux.')}</Mu>
      </Card>
    </>
  );
}

// ---------- Avec un profil ----------
function Home({ amis, onFriend }) {
  const { width } = useWindowDimensions(), n = amis.amis.length, inner = Math.min(width, 640) - 32 - 34, cols = inner > 480 ? 4 : inner > 270 ? 3 : 2, cell = Math.floor((inner - 10 * (cols - 1)) / cols);
  const [said, setSaid] = useState('');
  const answer = async (d, yes) => { const x = nameOf(vu(d).nom), r = await (yes ? amis.accept(d) : amis.refuse(d)); if (r) setSaid(!yes ? '' : r === 'ok' ? t('{x} et toi êtes maintenant amis.', { x }) : r === 'full' ? t('Ta liste est pleine : {n} amis au maximum.', { n: FRIENDS_MAX }) : t('Cette demande a été annulée.')); };
  return (
    <>
      {amis.err ? <Card><Said text={errText(amis.err) + (amis.at && amis.err === 'offline' ? ' ' + t('Voici ta liste du {d}.', { d: whenOf(amis.at) }) : '')} style={{ marginTop: 0, color: C.mu }} /></Card> : null}
      {byDate(amis.recues).map((d) => { const v = vu(d), x = nameOf(v.nom); return (
        <Rise key={d.de}><Card hero>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Portrait chat={v.chat} size={96} style={{ width: 96 }} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: C.tx, fontSize: 17, lineHeight: 23, fontWeight: '600' }}>{t('{x} t’a envoyé une demande', { x })}</Text>
              {v.chat && v.chat.nom ? <Mu style={{ marginTop: 2 }}>{t('Avec {c}, {e}', { c: v.chat.nom, e: stageName(v.chat).toLowerCase() })}</Mu> : null}
            </View>
          </View>
          <Row style={{ marginTop: 14 }}>
            <Btn label={t('Refuser')} a11y={t('Refuser la demande de {x}', { x })} ghost disabled={!!amis.busy} onPress={() => answer(d, false)} style={[TALL, { flex: 1 }]} />
            <Btn label={amis.busy === 'accept:' + d.de ? t('Un instant…') : t('Accepter')} a11y={t('Accepter la demande de {x}', { x })} active disabled={!!amis.busy} onPress={() => answer(d, true)} style={[TALL, { flex: 1 }]} />
          </Row>
        </Card></Rise>
      ); })}
      {said ? <Said text={said} style={{ marginTop: 0, textAlign: 'center' }} /> : null}
      {n ? (
        <Card>
          <Row style={{ marginBottom: 12 }}>
            <H style={{ flex: 1, marginBottom: 0 }}>{t('Mes amis')}</H>
            <Btn label={amis.busy === 'refresh' ? t('Un instant…') : t('Actualiser')} ghost disabled={!!amis.busy} onPress={amis.refresh} style={{ minHeight: 40, paddingHorizontal: 12 }} textStyle={{ fontSize: 13 }} />
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 18 }}>
            {byName(amis.amis).map((a) => { const v = vu(a), x = nameOf(v.nom); return (
              <Tap key={a.uid} onPress={() => onFriend(a.uid)} label={[x, v.chat && v.chat.nom, stageName(v.chat)].filter(Boolean).join(', ')} style={{ width: cell }}>
                <Portrait chat={v.chat} size={Math.min(124, cell * 1.12)} />
                <Text numberOfLines={1} style={{ color: C.tx, fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 8 }}>{x}</Text>
                {v.chat ? <><Mu style={{ textAlign: 'center' }}>{v.chat.nom}</Mu><Mu style={{ textAlign: 'center', fontSize: 12, lineHeight: 16 }}>{stageName(v.chat)}</Mu></> : null}
              </Tap>
            ); })}
          </View>
        </Card>
      ) : null}
      {amis.ouverte === false ? <OpenHouse amis={amis} /> : null}
      {amis.code ? <MyCode code={amis.code} /> : null}
      <AddFriend amis={amis} />
      {n ? null : <Btn label={amis.busy === 'refresh' ? t('Un instant…') : t('Actualiser')} ghost disabled={!!amis.busy} onPress={amis.refresh} style={[TALL, { alignSelf: 'center' }]} textStyle={{ fontSize: 13 }} />}
      <Manage amis={amis} />
    </>
  );
}

// Ma maison est fermée : rien n'en est parti, et rien n'en part avant un appui.
function OpenHouse({ amis }) {
  return (
    <Card>
      <H>{t('Ouvre ta maison à tes amis')}</H>
      <Mu>{t(HOUSE)}</Mu>
      <Btn label={amis.busy === 'house' ? t('Un instant…') : t('Ouvrir ma maison')} active disabled={!!amis.busy} onPress={amis.openHouse} style={[TALL, { marginTop: 12 }]} />
      <Mu style={{ marginTop: 8, fontSize: 12, lineHeight: 17 }}>{t('Tu peux la fermer quand tu veux, dans « Gérer mon profil ».')}</Mu>
    </Card>
  );
}

const answers = (r) => ({
  sent: t('Demande envoyée ! Il reste à attendre sa réponse.'), friends: t('Vous vous êtes trouvés : vous voilà amis !'), unknown: t('Ce code ne mène à personne. Vérifie-le avec ton ami.'), self: t('C’est ton code ! Donne-le à un ami.'),
  already: t('Vous êtes déjà amis.'), waiting: t('Ta demande est déjà partie. Il reste à attendre sa réponse.'), full: t('Ta liste est pleine : {n} amis au maximum.', { n: FRIENDS_MAX }), bad: t('Un code ami a 8 lettres et chiffres, comme ABCD-2345.'),
}[r]);
function AddFriend({ amis }) {
  const [text, setText] = useState(''), [r, setR] = useState('');
  // Le code d'un lien remplit le champ, et c'est tout : rien ne part sans un appui.
  useEffect(() => { if (amis.kept) { setText(showCode(amis.kept)); setR(''); } }, [amis.kept]);
  const send = async () => {
    const code = codeFrom(text); if (!code) { setR('bad'); return; } setR('');
    const x = await amis.ask(code); if (!x) return;
    setR(x.r); if (x.r === 'sent' || x.r === 'friends') setText(''); if (x.r !== 'full') amis.keepLink('');
  };
  return (
    <Card>
      <H>{t('Ajouter un ami')}</H>
      <Row style={{ marginTop: 6 }}>
        <Field value={text} onChangeText={(x) => { setText(typing(x)); setR(''); }} placeholder={t('Son code ou son lien')} accessibilityLabel={t('Le code ou le lien de ton ami')} autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false} returnKeyType="send" onSubmitEditing={send} style={{ flex: 1, marginTop: 0, minHeight: 46, fontSize: 16 }} />
        <Btn label={amis.busy === 'ask' ? t('Un instant…') : t('Envoyer')} active disabled={!text.trim() || !!amis.busy} onPress={send} style={{ minHeight: 46 }} />
      </Row>
      <Said text={answers(r)} />
      {amis.envoyees.length ? (
        <View style={{ marginTop: 14 }}>
          <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600' }}>{t('Demandes envoyées')}</Text>
          {byDate(amis.envoyees).map((d) => (
            <Row key={d.vers} style={{ marginTop: 8, paddingLeft: 12, borderRadius: 12, backgroundColor: C.rowBg }}>
              <Text style={{ flex: 1, color: C.tx, fontSize: 15, fontVariant: ['tabular-nums'] }}>{showCode(d.code)}<Text style={{ color: C.mu, fontSize: 13 }}>{'  '}{t('En attente')}</Text></Text>
              <Btn label={t('Annuler')} a11y={t('Annuler la demande à {c}', { c: showCode(d.code) })} ghost disabled={!!amis.busy} onPress={() => amis.cancel(d)} style={{ minHeight: 44, borderColor: 'transparent' }} textStyle={{ fontSize: 13 }} />
            </Row>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// ---------- Gérer mon profil ----------
// Une question avant ce qui ne se rattrape pas : le bouton ouvre la phrase, un second confirme.
function Sure({ label, title, text, ok, busy, onOk, danger }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <Btn label={label} ghost disabled={busy} onPress={() => setAsk(true)} style={[TALL, { marginTop: 8 }]} textStyle={danger ? { color: C.red } : null} />;
  return (
    <View style={{ marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: C.field }}>
      <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{title}</Text>
      <Mu style={{ marginTop: 4 }}>{text}</Mu>
      <Row style={{ marginTop: 12 }}>
        <Btn label={t('Annuler')} ghost onPress={() => setAsk(false)} style={[TALL, { flex: 1 }]} />
        <Btn label={busy ? t('Un instant…') : ok} active={!danger} disabled={busy} onPress={async () => { await onOk(); setAsk(false); }} style={[TALL, { flex: 1 }, danger && { backgroundColor: C.red, borderColor: C.red }]} textStyle={danger ? { color: '#1A0605' } : null} />
      </Row>
    </View>
  );
}
function Manage({ amis }) {
  const [open, setOpen] = useState(false), [nom, setNom] = useState(amis.nom), [said, setSaid] = useState(''), clean = cleanNom(nom), busy = !!amis.busy;
  useEffect(() => { setNom(amis.nom); }, [amis.nom]);
  if (!open) return <Btn label={t('Gérer mon profil')} ghost onPress={() => { setOpen(true); setSaid(''); }} style={[TALL, { alignSelf: 'center' }]} />;
  return (
    <Card>
      <H>{t('Mon profil')}</H>
      <Text style={{ color: C.tx, fontSize: 14, fontWeight: '600', marginTop: 8 }}>{t('Ton prénom')}</Text>
      <Row style={{ marginTop: 6 }}>
        <Field value={nom} onChangeText={(x) => { setNom(x); setSaid(''); }} maxLength={NAME_MAX} accessibilityLabel={t('Ton prénom')} returnKeyType="done" style={{ flex: 1, marginTop: 0, minHeight: 46, fontSize: 16 }} />
        <Btn label={amis.busy === 'rename' ? t('Un instant…') : t('Enregistrer')} active disabled={busy || !clean || clean === amis.nom} onPress={async () => { if (await amis.rename(nom)) setSaid(t('Ton prénom est changé.')); }} style={{ minHeight: 46 }} />
      </Row>
      <Said text={said} />
      <View style={{ height: 8 }} />
      {amis.ouverte ? <Sure label={t('Fermer ma maison')} title={t('Fermer ta maison ?')} text={t('Elle est effacée en ligne tout de suite. Tes amis restent dans ta liste, et tu peux la rouvrir quand tu veux.')} ok={t('Fermer')} busy={busy} onOk={async () => { if (await amis.closeHouse()) setSaid(t('Ta maison est fermée.')); }} /> : null}
      <Sure label={t('Changer mon code')} title={t('Changer ton code ?')} text={t('L’ancien ne marchera plus. Tes amis restent dans ta liste.')} ok={t('Changer')} busy={busy} onOk={async () => { if (await amis.recode()) setSaid(t('Ton nouveau code est prêt.')); }} />
      <Sure danger label={t('Supprimer mon profil')} title={t('Supprimer ton profil d’ami ?')} text={t('Ton prénom, ton chat, ta maison, ton code et tes amitiés sont effacés en ligne, pour toi et pour tes amis. Tes habitudes, tes pièces et ton chat restent sur ton appareil.')} ok={t('Supprimer')} busy={busy} onOk={async () => { amis.erase(); }} />
    </Card>
  );
}

// ---------- La fiche d'un ami ----------
function FriendSheet({ amis, who, onClose, onVisit, bottom }) {
  const a = who && amis.amis.find((x) => x.uid === who), [last, setLast] = useState(null), [ask, setAsk] = useState(false), [going, setGoing] = useState(''); // going : on y va ; lost : son écran n'arrive pas
  useEffect(() => { setGoing(''); }, [who]);
  useEffect(() => { if (a) setLast(a); else if (who) onClose(); if (!who) setAsk(false); }, [a, who]);
  const v = vu(a || last), x = nameOf(v.nom);
  return (
    <GenieSheet visible={!!a} onClose={onClose} label={x} bottom={bottom}>
      <ScrollView>
        <Portrait chat={v.chat} size={210} live label={v.chat && v.chat.nom ? t('{c}, le chat de {x}', { c: v.chat.nom, x }) : undefined} />
        <Text accessibilityRole="header" style={{ color: C.ti || C.tx, fontFamily: C.serif, fontWeight: C.titleW, fontSize: 26, lineHeight: 32, textAlign: 'center', marginTop: 14 }}>{x}</Text>
        {v.chat ? <Mu style={{ textAlign: 'center', fontSize: 15, lineHeight: 22 }}>{v.chat.nom ? t('Avec {c}, {e}', { c: v.chat.nom, e: stageName(v.chat).toLowerCase() }) : stageName(v.chat)}</Mu> : <Mu style={{ textAlign: 'center' }}>{t('Pas encore de chat')}</Mu>}
        <Said text={going === 'lost' ? errText('offline') : errText(amis.err)} style={{ textAlign: 'center' }} />
        {ask || !a ? null : <Btn label={going === 'yes' ? t('Un instant…') : t('Visiter')} a11y={t('Visiter la maison : {x}', { x })} active disabled={going === 'yes'} onPress={async () => { setGoing('yes'); if (!(await onVisit(a))) setGoing('lost'); }} style={{ marginTop: 18, minHeight: 50 }} textStyle={{ fontSize: 17 }} />}
        {ask ? (
          <View style={{ marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: C.field }}>
            <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t('Retirer {x} de tes amis ?', { x })}</Text>
            <Mu style={{ marginTop: 4 }}>{t('Vous ne verrez plus vos chats ni vos maisons. Pour vous retrouver, il faudra une nouvelle demande.')}</Mu>
            <Row style={{ marginTop: 12 }}>
              <Btn label={t('Annuler')} ghost onPress={() => setAsk(false)} style={[TALL, { flex: 1 }]} />
              <Btn label={amis.busy ? t('Un instant…') : t('Retirer')} disabled={!!amis.busy} onPress={() => amis.remove(who).then((ok) => ok && onClose())} style={[TALL, { flex: 1, backgroundColor: C.red, borderColor: C.red }]} textStyle={{ color: '#1A0605' }} />
            </Row>
          </View>
        ) : (
          <Row style={{ marginTop: 10 }}>
            <Btn label={t('Retirer de mes amis')} ghost onPress={() => setAsk(true)} style={[TALL, { flex: 1, borderColor: 'transparent' }]} textStyle={{ color: C.mu, fontSize: 14 }} />
            <Btn label={t('Fermer')} ghost onPress={onClose} style={[TALL, { flex: 1 }]} />
          </Row>
        )}
      </ScrollView>
    </GenieSheet>
  );
}

// ---------- Un lien ouvert dans un Newday vide, sur iPhone ----------
// Safari et l'app de l'écran d'accueil ne partagent pas leurs données : on garde le code sous la main, sans créer un second profil.
export function LinkHere({ code, onStart }) {
  const insets = useSafeAreaInsets(), [msg, setMsg] = useState('');
  return (
    <Modal visible={!!code} animationType="fade" presentationStyle="fullScreen" onRequestClose={onStart} aria-label={t('Le code de ton ami')}>
      <ScrollView style={pageBg()} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingTop: 16 + insets.top, paddingBottom: 24 + insets.bottom, width: '100%', maxWidth: 480, alignSelf: 'center', gap: 14 }}>
        <Card hero>
          <Text accessibilityRole="header" style={{ color: C.ti || C.tx, fontFamily: C.serif, fontWeight: C.titleW, fontSize: 26, lineHeight: 32, textAlign: 'center' }}>{t('Le code de ton ami')}</Text>
          <Text selectable accessibilityLabel={(code || '').split('').join(' ')} style={{ color: C.hi, fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: 3, textAlign: 'center', marginVertical: 16 }}>{showCode(code)}</Text>
          <Btn label={t('Copier')} active onPress={async () => { try { await Clipboard.setStringAsync(showCode(code)); setMsg(t('Code copié.')); } catch (e) { setMsg(t('Impossible de copier. Recopie le code à la main.')); } }} style={{ minHeight: 48 }} />
          <Said text={msg} style={{ textAlign: 'center' }} />
          <Mu style={{ marginTop: 14, fontSize: 14, lineHeight: 21 }}>{t('Newday est déjà sur ton écran d’accueil ? Ouvre-le, va dans l’onglet Chat, puis Amis, et colle le code. (Ce lien s’ouvre dans Safari, qui ne voit pas tes données de l’app.)')}</Mu>
        </Card>
        <Btn label={t('Je découvre Newday')} ghost onPress={onStart} style={TALL} />
      </ScrollView>
    </Modal>
  );
}
