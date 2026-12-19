// Galerie de vérification (développement, web) : http://localhost:8081/?galerie
// Montre d'un coup toutes les variantes du bonsaï, de la pièce, des paysages et des pièces,
// pour comparer le dessin avant / après. ?galerie&theme=noel (ou chrome, cognac) change de design.
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { C, setTheme } from '../theme';
import { restyle } from '../components/ui';
import { TreeArt } from './Bonsai';
import Library from './Library';
import { LandscapeArt } from './Window';
import { Coin } from '../components/Coin';
import Shop from './Shop';
import { DECOS, LANDS, LEAVES, POTS, STANDS, WALLS } from './items';

const GROWTH = [0, 0.09, 0.2, 0.4, 0.6, 0.8, 1];
const PHASES = ['day', 'dusk', 'night'];
const base = { land: 'jardin', pot: 'terre', leaf: 'vert', deco: 'none', stand: 'table', wood: 'base', wall: 'base', obj: 'none' };
const shelves = (n) => Array.from({ length: n }, (_, i) => ({ id: 'h' + i, name: 'H' + i, i, fill: [0.9, 0.5, 0.2, 1, 0.7, 0.35, 0.6, 0.8][i % 8] }));

function Card({ label, children, w }) {
  return (
    <View style={{ width: w, margin: 6, alignItems: 'center' }}>
      {children}
      <Text style={{ color: C.mu, fontSize: 11, marginTop: 4, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}
function Section({ title, children }) {
  return (
    <View style={{ marginBottom: 24 }}>
      <Text style={{ color: C.tx, fontSize: 18, fontFamily: C.serif, marginBottom: 8 }}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>{children}</View>
    </View>
  );
}

export default function Gallery() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const m = /[?&]theme=(\w+)/.exec(typeof location !== 'undefined' ? location.search : '');
    setTheme(m ? m[1] : 'prestige');
    restyle();
    if (typeof document !== 'undefined') document.body.style.backgroundColor = C.bg;
    setReady(true);
  }, []);
  if (!ready) return null;
  // ?galerie&boutique : la vitrine, avec 280 pièces, le mur rayé et le marbre déjà achetés.
  if (/[?&]boutique/.test(location.search)) return <ShopViews />;
  const tree = (props, label, k) => <Card key={k} label={label} w={(props.size || 100) + 10}><TreeArt g={0.6} health={0.85} size={100} dark={C.dark} {...props} /></Card>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16 }}>
      <Section title="Murs et sellettes (dans la pièce)">
        {Object.keys(WALLS).map((k) => ['day', 'night'].map((ph) => (
          <Card key={'mur' + k + ph} label={`mur ${k} · ${ph}`} w={300}><Library shelves={shelves(4)} g={0.8} health={0.85} setup={{ ...base, wall: k }} still phase={ph} /></Card>
        )))}
        {Object.keys(STANDS).map((k) => (
          <Card key={'sel' + k} label={`sellette ${k}`} w={300}><Library shelves={shelves(4)} g={0.8} health={0.85} setup={{ ...base, stand: k }} still phase="night" /></Card>
        ))}
      </Section>
      <Section title="Détail">{tree({ g: 0.85, size: 340 }, 'g 0.85, grand', 'grand')}{tree({ g: 0.5, size: 340, leaf: 'erable' }, 'g 0.5, érable', 'grand2')}</Section>
      <Section title="Croissance">{GROWTH.map((g) => tree({ g }, 'g ' + g, g))}{tree({ g: 0.6, bud: 1 }, 'pousse du pomodoro', 'bud')}</Section>
      <Section title="Santé">{[0.1, 0.5, 0.9].map((h) => tree({ health: h }, 'santé ' + h, h))}</Section>
      <Section title="Feuillages">{Object.keys(LEAVES).map((k) => tree({ leaf: k }, k, k))}</Section>
      <Section title="Pots">{Object.keys(POTS).map((k) => tree({ pot: k }, k, k))}</Section>
      <Section title="Sellettes">{Object.keys(STANDS).map((k) => tree({ stand: k }, k, k))}</Section>
      <Section title="Accessoires">{Object.keys(DECOS).map((k) => tree({ deco: k }, k, k))}</Section>
      <Section title="Pièce">
        {[0, 3, 8].map((n) => PHASES.map((ph) => (
          <Card key={n + ph} label={`${n} habitudes · ${ph}`} w={300}><Library shelves={shelves(n)} g={0.6} health={0.85} setup={base} still phase={ph} /></Card>
        )))}
        {[['wood', 'noyer'], ['wood', 'acajou'], ['wood', 'ebene'], ['wall', 'lambris'], ['wall', 'raye'], ['wall', 'vert'], ['wall', 'bordeaux'], ['obj', 'lampe'], ['obj', 'bougie']].map(([c, v]) => (
          <Card key={c + v} label={`${c} ${v}`} w={300}><Library shelves={shelves(4)} g={0.8} health={0.85} setup={{ ...base, [c]: v }} still phase="night" /></Card>
        ))}
      </Section>
      <Section title="Paysages">
        {Object.keys(LANDS).map((k) => PHASES.map((ph) => <Card key={k + ph} label={`${k} · ${ph}`} w={92}><LandscapeArt id={k} phase={ph} width={86} /></Card>))}
      </Section>
      <Section title="Pièces de monnaie">{[16, 22, 44].map((s) => <Card key={s} label={s + ' px'} w={60}><Coin size={s} /></Card>)}</Section>
    </ScrollView>
  );
}

const T0 = '2026-12-19';
const fakeS = {
  tree: { since: '2026-12-01' }, coins: { past: 280, spent: 0, thru: T0 }, ev: {}, t: [], x: [], ws: [], h: [], d: {}, pomo: { days: {} },
  lib: { own: { 'wall:raye': '2026-12-10', 'stand:marbre': '2026-12-12' }, set: { wall: 'raye', stand: 'marbre' } },
};
function ShopViews() {
  const views = [
    ['Murs, essai du washi', { open: true, tab: 'wall', trying: { cat: 'wall', k: 'washi' } }],
    ['Sellettes, confirmation', { open: true, tab: 'stand', trying: { cat: 'stand', k: 'pierre' }, confirm: 'stand:pierre' }],
    ['Pots (défis verrouillés)', { open: true, tab: 'pot' }],
    ['Objets, essai de la théière', { open: true, tab: 'obj', trying: { cat: 'obj', k: 'theiere' } }],
  ];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
      {views.map(([label, init]) => (
        <View key={label} style={{ width: 420 }}>
          <Text style={{ color: C.mu, marginBottom: 6 }}>{label}</Text>
          <Shop S={fakeS} update={() => {}} T={T0} g={0.8} health={0.85} shelves={shelves(4)} initial={init} />
        </View>
      ))}
    </ScrollView>
  );
}
