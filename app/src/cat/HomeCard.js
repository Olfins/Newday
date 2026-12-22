// La carte principale de l'onglet : le chat chez lui, ce qu'il dit (une caresse change la phrase), son étape,
// quatre lignes sur son état, et « Aménager » pour déplacer ou ranger ce qu'on a acheté.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C } from '../theme';
import { t, tn } from '../i18n';
import { Btn, Card, H, Mu, Row } from '../components/ui';
import { CoinPill } from '../components/Coin';
import { CategoryIcon } from '../components/CategoryPicker';
import { announce } from '../motion';
import { growthOf } from '../bonsai/growth';
import { phaseNow } from '../bonsai/Window';
import { catOf } from './catalog';
import { canMoveWindow, freeSpots, homeOf, install, itemOf, moveWindow, putAway, setTint, specOf, spotsFor, TINTS, wearOf } from './home';
import { BAYS, spotLabel } from './places';
import Room from './Room';
import { pr, spotPt } from './roomArt';
// Des cercles qui ne se touchent pas à l'écran (64 unités du dessin : environ 46 px sur un téléphone).
const apart = (home, kind, list, spec) => { const pts = []; return list.filter((z) => { const [x, y] = pr(...spotPt(home, kind, z, spec)); if (pts.some(([a, b]) => Math.hypot(a - x, b - y) < 64)) return false; pts.push([x, y]); return true; }); };
import { phraseOf } from './speech';
import { STAGES } from './stages';
import { catState, drawState, statusLines } from './state';

// Le nombre d'habitudes cochées aujourd'hui, la dernière fois qu'il l'a vu (le temps de la session).
let seenDone = null;

export default function HomeCard({ S, update, T, coins, openCreator }) {
  const [n, setN] = useState(0); // caresses depuis l'ouverture de l'écran
  const [edit, setEdit] = useState(false);
  const [sel, setSel] = useState(null); // l'article qu'on déplace
  const [note, setNote] = useState(null); // pourquoi le dernier meuble lâché n'est pas pile là
  const cat = catOf(S), home = homeOf(S), gr = growthOf(S), st = catState(S, T), hour = new Date().getHours();
  const say = (i) => { const p = phraseOf(S, T, st, hour, i); return t(p.text, p.vars); };
  const pet = () => { setN(n + 1); announce(say(n + 1)); };
  // Une habitude cochée depuis la dernière fois : il saute de joie, et il dit autre chose.
  const done = ((S.d || {})[T] || []).length, [cheer, setCheer] = useState(0);
  useEffect(() => { if (seenDone !== null && done > seenDone) { setCheer((c) => c + 1); setN((x) => x + 1); } seenDone = done; }, [done]);

  // Aménager : on touche un meuble posé (ou rangé), puis une zone ; un objet, puis un meuble ; la fenêtre, puis une travée.
  const placed = [...Object.values(home.at), ...Object.values(home.on)], isPut = (id) => placed.includes(id);
  const owned = Object.keys((S.lib && S.lib.own) || {}).concat('bed:bois').map(itemOf).filter((it, i, a) => it && (it.cat.place || it.cat.top) && a.findIndex((x) => x && x.id === it.id) === i);
  const stored = owned.filter((it) => !isPut(it.id)), selIt = sel && sel !== 'win' ? itemOf(sel) : null;
  const where = (kind, z) => (kind === 'top' ? t('Sur : {x}', { x: t(itemOf(home.at[z]).label) }) : t(spotLabel(z, specOf(sel))));
  const NOTES = { taken: 'Place prise : posé juste à côté.', window: 'Trop haut pour cacher la fenêtre : posé à côté.', full: 'Pas de place libre ici : il revient à sa place.' };
  // Au glisser : le meuble lâché va à la place libre la plus proche (Drag.js).
  const arrange = edit && !sel ? {
    onMove: (id, spot) => { update((s) => install(s, id, spot)); announce(t(itemOf(id).label) + ', ' + t(itemOf(id).cat.top ? 'Sur : {x}' : spotLabel(spot, specOf(id)), { x: t((itemOf(home.at[spot]) || {}).label || '') })); },
    onPick: (id) => { setNote(null); setSel(id); },
    onNote: (why) => { setNote(why ? NOTES[why] : null); if (why) announce(t(NOTES[why])); },
  } : null;
  const put = (kind, z) => { const id = sel; setSel(null); update((s) => install(s, id, z)); announce(t(itemOf(id).label) + ', ' + where(kind, z)); };
  let spots = null;
  if (edit && sel === 'win') spots = Object.keys(BAYS).filter((b) => canMoveWindow(home, b)).map((b) => ({ id: b, kind: 'bay', on: home.win === b, label: t('Mettre la fenêtre ici : {x}', { x: t(BAYS[b].label) }), onPress: () => { setSel(null); update((s) => moveWindow(s, b)); } }));
  else if (edit && selIt) {
    const kind = selIt.cat.top ? 'top' : 'zone', key = selIt.cat.top ? 'on' : 'at';
    spots = (selIt.cat.top ? spotsFor(home, sel) : apart(home, kind, freeSpots(home, sel), specOf(sel))).map((z) => ({ id: z, kind, spec: specOf(sel), on: home[key][z] === sel, label: home[key][z] && home[key][z] !== sel ? t('Remplacer {x}', { x: t(itemOf(home[key][z]).label) }) : t('Placer ici : {x}', { x: where(kind, z) }), onPress: () => (home[key][z] === sel ? setSel(null) : put(kind, z)) }));
  }
  const tints = selIt && selIt.tints ? TINTS[selIt.tints] : null, tintNow = tints ? (home.tint[sel] && tints[home.tint[sel]] ? home.tint[sel] : Object.keys(tints)[0]) : null;
  const chip = { paddingVertical: 8, paddingHorizontal: 12 }, small = { fontSize: 13 };

  return (
    <Card hero style={{ padding: 14 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
        <H style={{ marginBottom: 0, flex: 1 }}>{cat ? cat.name : t('Ton chat t’attend')}</H>
        {cat ? <Btn label={t('Modifier')} a11y={t('Modifier mon chat')} ghost onPress={openCreator} style={{ paddingVertical: 6 }} textStyle={{ fontSize: 13 }} /> : null}
        <CoinPill n={coins} bg={C.chip} textColor={C.tx} />
      </Row>
      <Room home={home} phase={phaseNow()} spots={spots} arrange={arrange} cheer={cheer} style={{ marginHorizontal: -6, width: undefined, alignSelf: 'stretch' }} say={cat ? say(n) : null} onPet={pet} petLabel={cat ? t('Caresser {x}', { x: cat.name }) : ''}
        cat={cat ? { look: cat.look, state: { ...drawState(st), wear: wearOf(home), wave: n % 2 === 1 } } : null} />

      {edit ? (
        <View style={{ marginTop: 12 }}>
          <Text style={{ color: C.tx, fontSize: 14, lineHeight: 20 }}>
            {sel === 'win' ? t('Fenêtre : touche une place au fond de la pièce.')
              : selIt ? (selIt.cat.top ? t('« {x} » : touche le meuble où le poser.', { x: t(selIt.label) }) : t('« {x} » : touche une place libre, ou fais-le glisser où tu veux.', { x: t(selIt.label) }))
                : t('Fais glisser un meuble ou un objet du doigt pour le déplacer. Touche-le pour changer sa couleur, ou retire-le avec ✕.')}
          </Text>
          {note && !sel ? <Mu style={{ marginTop: 6 }}>{t(note)}</Mu> : null}
          {selIt && selIt.cat.top && !spots.length ? <Mu style={{ marginTop: 6 }}>{t('Il faut d’abord une table ou une commode pour le poser.')}</Mu> : null}
          {tints ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <Mu>{t('Couleur :')}</Mu>
              {Object.entries(tints).map(([k, x]) => (
                <Pressable key={k} onPress={() => update((s) => setTint(s, sel, k))} accessibilityRole="button" accessibilityState={{ selected: k === tintNow }} accessibilityLabel={t(x.label)} hitSlop={4}
                  style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: x.c, borderWidth: k === tintNow ? 3 : 1, borderColor: k === tintNow ? C.pri : C.line }} />
              ))}
            </View>
          ) : null}
          {!sel ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <Btn label={t('Fenêtre')} a11y={t('Déplacer la fenêtre')} onPress={() => setSel('win')} style={chip} textStyle={small} />
              {placed.length ? <Mu style={{ width: '100%' }}>{t('Dans la pièce :')}</Mu> : null}
              {placed.map((id) => (
                <View key={'x' + id} style={{ flexDirection: 'row', gap: 2 }}>
                  <Btn label={t(itemOf(id).label)} a11y={t('Déplacer {x}', { x: t(itemOf(id).label) })} ghost style={chip} textStyle={small} onPress={() => { setNote(null); setSel(id); }} />
                  <Btn label="✕" a11y={t('Retirer {x} de la pièce', { x: t(itemOf(id).label) })} ghost style={[chip, { minWidth: 44 }]} textStyle={small}
                    onPress={() => { update((s) => putAway(s, id)); announce(t('{x} est rangé.', { x: t(itemOf(id).label) })); }} />
                </View>
              ))}
              {stored.length ? <Mu style={{ width: '100%' }}>{t('Rangés :')}</Mu> : null}
              {stored.map((it) => <Btn key={it.id} label={t(it.label)} a11y={t('Placer {x}', { x: t(it.label) })} onPress={() => setSel(it.id)} style={chip} textStyle={small} />)}
            </View>
          ) : null}
          <Row style={{ marginTop: 12 }}>
            {selIt && isPut(sel) ? <Btn label={t('Retirer de la pièce')} onPress={() => { const id = sel; setSel(null); update((s) => putAway(s, id)); announce(t('{x} est rangé.', { x: t(itemOf(id).label) })); }} /> : null}
            {sel ? <Btn label={t('Annuler')} ghost onPress={() => setSel(null)} /> : <Btn label={t('Terminé')} active onPress={() => setEdit(false)} />}
          </Row>
        </View>
      ) : <>
        {!cat ? (
          <View style={{ marginTop: 12 }}>
            <Mu>{t('Crée-le à ton image, ou à celle de ton animal.')}</Mu>
            <Btn label={t('Crée ton chat')} active onPress={openCreator} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
          </View>
        ) : null}
        <Row style={{ justifyContent: 'space-between', marginTop: 14, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.tx, fontSize: 15, fontWeight: '600' }}>{t(STAGES[gr.st])}</Text>
            <Mu>{gr.max ? t('Dernière étape atteinte') : tn(gr.left, 'Encore {n} habitude avant « {x} »', 'Encore {n} habitudes avant « {x} »', { x: t(STAGES[gr.st + 1]) })}</Mu>
          </View>
          <Btn label={t('Aménager')} onPress={() => { setEdit(true); setSel(null); }} />
        </Row>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('Étape {a} sur {b}', { a: gr.st + 1, b: STAGES.length })} accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * gr.g) }}
          style={{ height: 4, borderRadius: 2, backgroundColor: C.track, marginTop: 10, overflow: 'hidden' }}>
          <View style={{ width: Math.round(100 * gr.g) + '%', height: '100%', backgroundColor: C.pri }} />
        </View>
        {cat ? statusLines(st).map((l) => (
          <View key={l.c} style={{ flexDirection: 'row', gap: 12, paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: C.line }}>
            <CategoryIcon h={{ c: l.c }} size={20} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.tx, fontSize: 15 }}>{t(l.text)}</Text>
              {l.tip ? <Mu>{t(l.tip)}</Mu> : null}
            </View>
          </View>
        )) : null}
        {cat && st.settling ? <Mu style={{ marginTop: 12 }}>{t('{x} s’installe : la première semaine, rien ne peut se dégrader.', { x: cat.name })}</Mu> : null}
      </>}
    </Card>
  );
}
