// La pièce à l'écran, en trois couches : le paysage derrière la vitre (vivant), la pièce (fixe), le chat (Life.js).
// Les positions viennent de roomArt.js, en unités du dessin ; on les met à l'échelle de l'écran ici.
// Le chat suit sa journée (routine.js) ; dans la boutique (still), il reste à sa place du moment.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { specialOf, WindowLife } from '../bonsai/Window';
import { viewSvg, VH, VW, VY } from './views';
import { useReduceMotion } from '../motion';
import { t } from '../i18n';
import Life from './Life';
import { routineAt, stillAt } from './routine';
import { ambient, anchors, catScale, glassBox, H, inFront, pieceSvg, pr, roomSvg, spotPt, W } from './roomArt';
import { colorsOf } from './catalog';
import { FRAMES, workSvg } from './work';
import { DragLayer, useDrag } from './Drag';

const Drawing = React.memo(SvgXml); // la pièce n'est relue que si son dessin change
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

// home : voir homeOf ; cat : { look, state } ou null ; say : la bulle ; onPet : caresse ;
// spots : [{ id, kind (zone, top, bay), on, label, onPress }], les emplacements à toucher ; still : sans vie ni geste (boutique).
// arrange : { onMove(id, spot), onPick(id), onNote(why) } — on aménage au glisser (voir Drag.js).
export default function Room({ home: real, phase, cat, say, petLabel, onPet, spots, still, arrange, style }) {
  const [w, setW] = useState(0);
  const [burst, setBurst] = useState(null);
  const [hour, setHour] = useState(hourNow);
  const [pets, setPets] = useState(0);
  const calm = useReduceMotion(), key = useRef(0);
  const D = useDrag({ home: real, phase, k: w / W, calm, on: !!arrange && !spots, ...(arrange || {}) }), home = D.drag ? D.without : real;
  const busy = !!arrange || !!spots; // on aménage : le chat ne joue pas, il regarde
  useEffect(() => { if (still) return undefined; const id = setInterval(() => setHour(hourNow()), 60000); return () => clearInterval(id); }, [still]);
  const { land, hat, neck, top, glasses, legs, feet, bag, suit, ...rest } = home; // rest : ce qui change le dessin de la pièce
  const xml = useMemo(() => roomSvg(home, phase), [JSON.stringify(rest), phase]);
  const act = still ? stillAt(home, phase) : routineAt(hour, home);
  const GLASS_BOX = glassBox(home.win);
  // Les meubles plus près de nous que le chat repassent devant lui (assis derrière une table, sous la fenêtre…).
  const near = inFront(home, act), front = useMemo(() => (near.length ? pieceSvg(home, phase, near) : null), [near.join(), JSON.stringify(rest), phase]);
  const k = w / W, s = catScale(act.z), [cx, cy] = pr(act.x, act.y, act.z);
  const glass = { position: 'absolute', left: GLASS_BOX.x * k, top: GLASS_BOX.y * k, width: GLASS_BOX.w * k, height: GLASS_BOX.h * k };
  const g = Math.max(GLASS_BOX.h / VH, GLASS_BOX.w / VW) * k; // une unité du paysage (86 × 133), qui remplit la vitre
  const view = useMemo(() => viewSvg(land, phase), [land, phase]);
  // À sa table, il travaille : la feuille posée sur la table, ses pattes et son stylo par-dessus (voir work.js).
  const [wf, setWf] = useState(0), working = !!(cat && act.work && act.behind && !busy);
  useEffect(() => { if (!working || still || calm) return undefined; const id = setInterval(() => setWf((x) => (x + 1) % FRAMES), 450); return () => clearInterval(id); }, [working, still, calm]);
  const desk = working ? anchors(home)[act.behind] : null, deskY = desk ? (pr(act.x, desk.top[1], desk.top[2])[1] - cy) / s + 36 : 0;
  const workXml = useMemo(() => (working && desk ? workSvg(act.work, still || calm ? 1 : wf, colorsOf(cat.look).base, { desk: false, dy: deskY }) : null), [working, act.work, wf, deskY, cat && JSON.stringify(cat.look)]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} {...D.handlers}
      style={[{ width: '100%', aspectRatio: W / H, borderRadius: 16, overflow: 'hidden', backgroundColor: '#2B4438' }, arrange ? { touchAction: 'none', userSelect: 'none', cursor: D.drag ? 'grabbing' : 'grab' } : null, style]}>
      {w ? <>
        <View style={[glass, { overflow: 'hidden' }]} pointerEvents="none">
          <View style={{ position: 'absolute', left: (GLASS_BOX.w * k - 86 * g) / 2, top: (GLASS_BOX.h * k - VH * g) / 2 - VY * g, width: VW * g, height: 165 * g }}>
            <View style={{ position: 'absolute', left: 0, top: VY * g }}><Drawing xml={view} width={VW * g} height={VH * g} /></View>
            {still || calm ? null : <WindowLife id={land} phase={phase} s={g} burst={burst} onBurstEnd={() => setBurst(null)} />}
          </View>
        </View>
        <View style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none"><Drawing xml={xml} width={w} height={(w * H) / W} /></View>
        {still || busy || calm ? null : (
          <Pressable style={glass} accessibilityRole="button" accessibilityLabel={t('Regarder par la fenêtre')}
            onPress={() => { if (!burst) setBurst({ key: ++key.current, type: specialOf(land, phase) }); }} />
        )}
        {cat ? (
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: busy ? 0.45 : 1 }} pointerEvents={busy ? 'none' : 'box-none'}>
            <Life look={cat.look} state={{ ...cat.state, amb: ambient(phase) }} act={act} s={s * k} still={still || busy} room={w}
              at={[(cx - 76 * s) * k, (cy - 186 * s) * k]} px={(x) => pr(x, act.y, act.z)[0] * k}
              say={busy ? null : say} pets={pets} petLabel={petLabel} onPet={onPet && !busy ? () => { setPets((n) => n + 1); onPet(); } : null} />
          </View>
        ) : null}
        {front && cat && !busy ? <View style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none"><Drawing xml={front} width={w} height={(w * H) / W} /></View> : null}
        {workXml ? <View style={{ position: 'absolute', left: (cx - 76 * s) * k, top: (cy - 186 * s) * k }} pointerEvents="none"><Drawing xml={workXml} width={152 * s * k} height={196 * s * k} /></View> : null}
        {D.drag ? <DragLayer drag={D.drag} without={D.without} home={real} phase={phase} w={w} h={(w * H) / W} pos={D.pos} lift={D.lift} /> : null}
        {(spots || []).map((p) => {
          const [x, y] = pr(...spotPt(home, p.kind || 'zone', p.id)), up = p.kind === 'zone' || !p.kind ? 26 : 18; // au pied du meuble, sans le cacher
          return (
            <Pressable key={(p.kind || 'zone') + p.id} onPress={p.onPress} accessibilityRole="button" accessibilityState={{ selected: !!p.on }} accessibilityLabel={p.label}
              style={({ pressed }) => ({
                position: 'absolute', left: Math.max(2, Math.min(w - 38, x * k - 18)), top: Math.max(2, Math.min((w * H) / W - 38, y * k - up)), width: 36, height: 36, borderRadius: 18,
                borderWidth: 2, borderStyle: p.on ? 'solid' : 'dashed', borderColor: '#F0D69A', backgroundColor: p.on ? 'rgba(240,214,154,0.28)' : 'rgba(10,20,16,0.42)', opacity: pressed ? 0.6 : 1,
              })} />
          );
        })}
      </> : null}
    </View>
  );
}
