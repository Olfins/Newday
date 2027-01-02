// Ce qui entoure l'image de la pièce, le même en volume (Room.web.js) et en images (RoomFlat.js) : les boutons et les
// couleurs de ce qui est choisi, la réglette des affaires rangées, le son, la bulle du chat, les prix de l'essayage.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { C } from '../theme';
import { t } from '../i18n';
import { coinXml } from '../components/Coin';
import { TOOL } from './edge';
import { isPic } from './free';
import { itemOf, TINTS } from './home';
import { isRug, kindOf, labelOf } from './rugs';
import ItemPic from './ItemPic';

const web = Platform.OS === 'web';
const TURN0 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" width="44" height="44" style="display:block"><circle cx="22" cy="22" r="15" fill="#22392F" stroke="#F6EEDC" stroke-width="2"/><path d="M28.6 19.2a7.4 7.4 0 1 0 .6 5" fill="none" stroke="#F6EEDC" stroke-width="2.3" stroke-linecap="round"/><path d="M29.4 14.4v5.4h-5.4" fill="none" stroke="#F6EEDC" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const turnSvg = () => (C.univers ? TURN0.replace('#22392F', '#5A161C') : TURN0);
export const CROSS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" width="44" height="44" style="display:block"><circle cx="22" cy="22" r="15" fill="#C8382E" stroke="#F6EEDC" stroke-width="2"/><path d="M17 17l10 10M27 17l-10 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const SOUND = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#F6EEDC"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="#F6EEDC" stroke-width="1.8" stroke-linecap="round"/></svg>';
const MUTED = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#F6EEDC" fill-opacity=".6"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="#F6EEDC" stroke-width="1.8" stroke-linecap="round"/></svg>';
// main : le motif du tapis principal (home.rug)
export const nameOf = (id, main) => (isRug(id) ? labelOf(id, main) : itemOf(id) ? itemOf(id).label : 'Un cadre');
export const colorsFor = (id) => { const it = id && itemOf(id); return (it && it.tints && TINTS[it.tints]) || null; };

// Tourner et retirer : de vrais boutons, que la pièce place autour de ce qui est choisi (edge.js). Un appui sur tourner : un
// quart de tour ; on le fait glisser : le meuble tourne avec lui (useRoom.js) ; au clavier, les flèches. Ils sont ronds sous
// le doigt aussi.
export function EdgeTools({ reg, fns }) {
  return [['turn', 'Tourner', turnSvg(), 'turnSel'], ['remove', 'Retirer', CROSS, 'removeSel']].map(([k, label, svg, f]) => (
    <button key={k} ref={reg(k)} type="button" data-tool={k} aria-label={t(label)} onClick={() => fns.current[f]()} onKeyDown={k === 'turn' ? (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { e.preventDefault(); fns.current.nudge(n); } } : undefined}
      style={{ position: 'absolute', left: 0, top: 0, width: TOOL, height: TOOL, zIndex: 985, visibility: 'hidden', padding: 0, border: 0, borderRadius: '50%', background: 'none', cursor: k === 'turn' ? 'grab' : 'pointer', touchAction: k === 'turn' ? 'none' : 'manipulation' }}
      dangerouslySetInnerHTML={{ __html: svg }} />
  ));
}

// Le bouton du son : dans le coin de la pièce (corner), ou au bout de la réglette.
export function Sound({ E, fns, corner, left }) {
  const [, setTick] = useState(0), muted = E.muted();
  return (
    <View {...(web ? { dataSet: { tool: 'sound' } } : {})} style={corner ? { position: 'absolute', [left ? 'left' : 'right']: left ? 10 : 6, bottom: left ? 10 : 6, zIndex: 930 } : null}>
      <Pressable onPress={() => { E.setMute(!muted); fns.current.kick(); setTick((n) => n + 1); }} accessibilityRole="button" accessibilityLabel={muted ? t('Remettre le son') : t('Couper le son')} hitSlop={6}
        style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1, backgroundColor: corner ? 'rgba(20,32,26,0.45)' : 'transparent' })}>
        <SoundIcon muted={muted} />
      </Pressable>
    </View>
  );
}
const SoundIcon = React.memo(function SoundIcon({ muted }) { return <SvgXml xml={muted ? MUTED : SOUND} width={22} height={22} />; });

// Les couleurs de ce qui est choisi, en haut de la pièce. Elles ont leur propre état, que la pièce leur donne par
// api.current.set : choisir un meuble ne redessine qu'elles (pas la pièce, ni le chat). Hors du web, tourner et retirer
// sont ici aussi.
export const Tools = React.memo(function Tools({ api, uiRef, fns, tints, top = 8 }) {
  const [ui, setUi] = useState(uiRef.current);
  useEffect(() => { api.current.set = setUi; setUi(uiRef.current); return () => { api.current.set = null; }; }, []);
  const set = colorsFor(ui.sel);
  if (!ui.sel || ui.drag || (web && !set)) return null;
  const now = set ? ((tints || {})[ui.sel] && set[tints[ui.sel]] ? tints[ui.sel] : Object.keys(set)[0]) : null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top, zIndex: 970, alignItems: 'center' }}>
      <View {...(web ? { dataSet: { tool: 'colors' } } : {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 21, backgroundColor: C.univers ? 'rgba(58,15,20,0.94)' : 'rgba(34,57,47,0.92)' }}>
        {set ? Object.entries(set).map(([k2, x]) => (
          <Pressable key={k2} onPress={() => fns.current.onTint(ui.sel, k2)} accessibilityRole="button" accessibilityState={{ selected: k2 === now }} accessibilityLabel={t(x.label)} hitSlop={5}
            style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: x.c, borderWidth: k2 === now ? 3 : 1, borderColor: k2 === now ? '#F6EEDC' : 'rgba(246,238,220,0.35)' }} />
        )) : null}
        {web ? null : [['Tourner', turnSvg(), 'turnSel'], ['Retirer', CROSS, 'removeSel']].filter(([, , f]) => f !== 'turnSel' || !isPic(ui.sel)).map(([label, svg, f]) => (
          <Pressable key={f} onPress={() => fns.current[f]()} accessibilityRole="button" accessibilityLabel={t(label)}><SvgXml xml={svg} width={TOOL} height={TOOL} /></Pressable>
        ))}
      </View>
    </View>
  );
});

// La réglette de l'essayage, sous la pièce : ce qui est rangé.
export function Tray({ trayRef, fns, E, home, stored: saved, owned }) {
  // ce qui est rangé : ce qu'on a et qui n'est pas dans la pièce vivante (sans attendre qu'elle soit enregistrée)
  const now = owned ? E.layout() : null, stored = now ? owned.filter((id) => !(isPic(id) ? now.wall[id] : now.at[id])) : saved;
  return (
    <View ref={trayRef} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, marginTop: 8, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, gap: 8, backgroundColor: C.univers ? '#3A2A24' : '#22392F' }}>
      {stored.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
          {stored.map((id) => <Thumb key={id} id={id} main={home.rug} pic={isRug(id) ? 'rug:' + kindOf(id, home.rug) : id} tint={(home.tint || {})[id]} duvet={home.duvet} fns={fns} />)}
        </ScrollView>
      ) : (
        <Text style={{ flex: 1, color: 'rgba(246,238,220,0.75)', fontSize: 13 }}>{t(E.square ? 'Fais glisser un meuble du doigt pour le déplacer ; touche-le pour le tourner ou le retirer.' : 'Fais glisser un meuble pour le déplacer. Pour le tourner : deux doigts, ou fais glisser son bouton rond (un appui : un quart de tour).')}</Text>
      )}
      <Sound E={E} fns={fns} />
    </View>
  );
}
// Une vignette des affaires : touche pour la sortir ; sur le web, glisse-la vers la pièce.
const Thumb = React.memo(function Thumb({ id, main, pic: file, tint, duvet, fns }) {
  const label = t('Placer {x}', { x: t(nameOf(id, main)) }), pic = <ItemPic id={file} tint={tint} duvet={duvet} />;
  if (web) {
    const grab = (ev) => fns.current.fromTray(id)(ev);
    return (
      <div role="button" tabIndex={0} aria-label={label} onTouchStart={grab} onMouseDown={grab} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fns.current.bringIn(id); } }}
        style={{ width: 52, height: 46, borderRadius: 10, background: 'rgba(246,238,220,0.08)', cursor: 'grab', flexShrink: 0, WebkitTouchCallout: 'none' }}>{pic}</div>
    );
  }
  return (
    <Pressable onPress={() => fns.current.bringIn(id)} accessibilityRole="button" accessibilityLabel={label} style={{ width: 52, height: 46, borderRadius: 10, backgroundColor: 'rgba(246,238,220,0.08)' }}>{pic}</Pressable>
  );
});

// La bulle du chat, au-dessus de sa tête (x : le milieu du chat, en pixels ; son calque est posé là).
export function Bubble({ text, w, x }) {
  const bw = Math.min(w * 0.62, 260), [own, setOwn] = useState(0), wide = own || bw; // (sa vraie largeur : un petit « Miii ! » reste au-dessus de sa tête)
  const left = Math.max(8 - x, Math.min(w - 8 - x - wide, -wide / 2)), tail = Math.max(10, Math.min(wide - 20, -left - 5.5));
  return (
    <View style={{ position: 'absolute', left, bottom: 0, width: bw, alignItems: 'flex-start', opacity: own ? 1 : 0 }}>
      <View style={{ maxWidth: bw }} onLayout={(e) => setOwn(e.nativeEvent.layout.width)}>
        <View style={{ position: 'absolute', bottom: -4, left: tail, width: 11, height: 11, backgroundColor: '#F6EEDC', transform: [{ rotate: '45deg' }] }} />
        <View style={{ backgroundColor: '#F6EEDC', borderRadius: 14, paddingVertical: 7, paddingHorizontal: 11 }}>
          <Text style={{ color: '#2A2320', fontSize: 14, lineHeight: 19 }}>{text}</Text>
        </View>
      </View>
    </View>
  );
}

// L'étiquette d'un meuble à l'essai : une pièce et son prix (l'ancien, was, barré devant), sur un petit fond crème (discrète, mais lisible sur tout).
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const tagHtml = ({ n, was }, label) => `<div role="note" aria-label="${esc(label)}" style="position:absolute;left:0;top:0;display:flex;align-items:center;gap:3px;height:18px;padding:0 6px 0 ${was ? 6 : 3}px;`
  + `border-radius:9px;background:rgba(246,238,220,.93);box-shadow:0 1px 3px rgba(0,0,0,.3);font:700 11px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2A2320;`
  + `white-space:nowrap;font-variant-numeric:tabular-nums;will-change:transform">${was ? `<s style="font-weight:500;opacity:.66;margin-right:1px">${was}</s>` : ''}${coinXml(13)}${n}</div>`;

// Le contour d'un nuage de points (dans l'ordre).
export function hullOf(pts) {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
