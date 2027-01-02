// Point d'entrée de l'app : charge les données, affiche l'en-tête, l'écran choisi
// et la barre d'onglets flottante (4 onglets).
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, DEFAULT_THEME, setTheme, THEME_KEY } from './src/theme';
import { designAtStart } from './src/univers/passage';
import { mat, wearFonts } from './src/univers/matieres';
import Monde from './src/univers/Monde';
import Settings from './src/components/Settings';
import Intro from './src/components/Intro';
import { getLang, LANG_KEY, setLang, t, tn } from './src/i18n';
import { Metal, restyle } from './src/components/ui';
import { Morph, Pop, Swap, openScreen } from './src/components/fx';
import { noteTouch } from './src/motion';
import { today } from './src/dates';
import { useStore } from './src/store';
import { DEMO_TODAY, useDemoStore } from './src/demoYear';
import { useSync } from './src/sync';
import { Conflict } from './src/components/SyncCard';
import { useReminders } from './src/reminders';
import { askPersist, iosNotInstalled } from './src/backup';
import { useAmis } from './src/amis/useAmis';
import Amis, { LinkHere } from './src/amis/Amis';
import { useAgenda } from './src/agenda';
import Today from './src/screens/Today';
import Week from './src/screens/Week';
import Calendar from './src/screens/Calendar';
import Bonsai from './src/screens/Bonsai';
import QuickAdd from './src/components/QuickAdd';
import ExamSheet from './src/components/ExamSheet';
import GymModule from './src/gym/GymModule';
import Creator from './src/cat/Creator';
import Guide from './src/cat/Guide';
import { catOf } from './src/cat/catalog';
import Party from './src/cat/Party';
import Envelope from './src/components/Envelope';
import { giftDue, openGift } from './src/fetes';
import { celebrated, partyOf } from './src/cat/parties';
import { dueOf, giveDue } from './src/cat/boss';
import { foresee } from './src/cat/foresee';
import { SortHabits } from './src/components/CategoryPicker';
import { CoinRain } from './src/components/Coin';
import Snow, { TabSnow } from './src/components/Snow';
import { growthOf } from './src/bonsai/growth';
import { bank, earnedCoins, needsBank, setPastWhy, takePastWhy, GAIN_LABEL } from './src/bonsai/coins';
import { CalIcon, CatIcon, CloseIcon, GearIcon, HomeIcon, PlusIcon, WeekIcon } from './src/components/icons';

// Quatre onglets : Jour (aujourd'hui), Semaine, Calendrier (avec les progrès), Chat.
// Les noms sont traduits à l'affichage avec t.
const TABS = [
  { id: 'day', label: 'Jour', title: 'Aujourd’hui', screen: Today, Icon: HomeIcon },
  { id: 'week', label: 'Semaine', screen: Week, Icon: WeekIcon },
  { id: 'cal', label: 'Calendrier', screen: Calendar, Icon: CalIcon },
  { id: 'tree', label: 'Chat', screen: Bonsai, Icon: CatIcon },
];

// En développement sur le web, http://localhost:8081/?annee ouvre une année d'exemple (src/demoYear.js).
const DEMO = typeof __DEV__ !== 'undefined' && __DEV__ && Platform.OS === 'web' && typeof location !== 'undefined' && /[?&]annee\b/.test(location.search);

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const real = useStore();
  const demo = useDemoStore(DEMO);
  const { S, update, replace } = DEMO ? demo : real;
  const lose = useRef(null); // (un conflit de synchro peut laisser un profil d'ami de côté)
  const sync = useSync(DEMO ? null : S, replace, (a) => lose.current && lose.current(a)); // synchro entre appareils (Gist GitHub), si elle est activée
  const amis = useAmis(S, update, sync, DEMO); // la liste d'amis (src/amis), pour qui a créé son profil
  lose.current = amis.lose;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 860; // tablette ou ordinateur : deux colonnes
  const [tab, setTab] = useState('day'), page = useRef(null); // page : ce qui défile
  const T = DEMO ? DEMO_TODAY : today();
  const [cd, setCd] = useState(T); // jour sélectionné
  const [add, setAdd] = useState(null); // type d'ajout ouvert avec le bouton +
  const [exam, setExam] = useState(null); // examen ouvert dans « Modifier l'examen »
  const [gym, setGym] = useState(false); // module Salle ouvert
  // Au lancement, l'une après l'autre : la visite, la création du chat, l'enveloppe des fêtes, puis le tri des habitudes.
  const [toured, setToured] = useState(false);
  const [later, setLater] = useState({}); // « Plus tard », jusqu'au prochain lancement
  const [creator, setCreator] = useState(false); // « Crée ton chat », rouvert à la main après « Plus tard »
  const [guide, setGuide] = useState(false); // l'explication du suivi, rouverte à la main
  const [opened, setOpened] = useState(false); // l'enveloppe des fêtes : ouverte, et sa carte encore à l'écran
  const [amisPage, setAmisPage] = useState(false); // la page Amis ouverte
  const [amisNext, setAmisNext] = useState(false); // à ouvrir dès qu'il n'y a plus d'autre fenêtre (le lien d'un ami, ou après la création du chat)
  // Design choisi (Prestige, Chrome, Cognac ou Noël), mémorisé sur l'appareil.
  const [theme, setThemeName] = useState(null);
  const [settings, setSettings] = useState(false); // page Réglages ouverte (true, ou 'day' pour commencer par l'écran Jour)
  // Langue : celle choisie à la main, sinon celle du téléphone.
  const [lang, setLangState] = useState(null);
  useEffect(() => {
    askPersist(); // le navigateur garde les données de Newday même quand la place manque
    // La langue d'abord : la police des titres en dépend. Le design : « Univers » une première fois pour tout le monde, puis celui qu'on choisit.
    AsyncStorage.getItem(LANG_KEY).then((v) => applyLang(v || getLang())).catch(() => applyLang(getLang()))
      .then(() => designAtStart(AsyncStorage)).catch(() => DEFAULT_THEME).then(applyTheme);
  }, []);
  const applyLang = (l) => { setLang(l); if (C.univers) { setTheme(C.name, getLang()); restyle(); } setLangState(getLang()); };
  const chooseLang = (l) => {
    applyLang(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  };
  // L'app reste toujours sombre : c'est son identité (pas de mode clair).
  const applyTheme = (name) => { setTheme(name, getLang()); wearFonts(!!C.univers, C.body); restyle(); setThemeName(C.name); };
  const choosePalette = (name) => {
    applyTheme(name);
    AsyncStorage.setItem(THEME_KEY, name).catch(() => {});
  };
  // Sur le web, la couleur du fond de la page et de la barre du navigateur suit le design.
  useEffect(() => {
    if (!theme || typeof document === 'undefined') return;
    document.body.style.backgroundColor = C.bg;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = C.bg;
    document.body.style.backgroundImage = C.univers ? mat('noyer').backgroundImage : ''; document.body.style.backgroundSize = C.univers ? mat('noyer').backgroundSize : '';
    // Designs de luxe : la police des titres (Playfair Display, Jost), chargée une seule fois.
    if (C.font && !document.getElementById('nd-font-' + C.font.id)) {
      const l = document.createElement('link');
      l.id = 'nd-font-' + C.font.id; l.rel = 'stylesheet';
      l.href = C.font.url;
      document.head.appendChild(l);
    }
  }, [theme]);

  // Pièces : on met les jours passés à la banque, puis on fait pleuvoir des pièces quand on en gagne.
  const [rain, setRain] = useState(null);
  const prevCoins = useRef(null);
  useEffect(() => {
    if (!S) return;
    if (needsBank(S, T)) {
      if (!S.coins) {
        const c = JSON.parse(JSON.stringify(S));
        bank(c, T);
        if (c.coins.past > 0) setRain({ id: Date.now(), n: c.coins.past, label: t('Cadeau de bienvenue') });
      }
      update((s) => bank(s, T));
      return;
    }
    const e = earnedCoins(S, T);
    const p = prevCoins.current;
    prevCoins.current = e ? { ...e, T } : null;
    if (!e || !p || p.T !== T || e.total <= p.total) return;
    let why = null, most = 0;
    Object.keys(e.today).forEach((k) => { const d = e.today[k] - (p.today[k] || 0); if (d > most) { most = d; why = k; } });
    // Rien de neuf aujourd'hui : c'est un jour passé corrigé dans Semaine, ou un cadeau.
    const pw = takePastWhy(), n = e.total - p.total;
    if (!why || pw === 'gift') why = pw;
    // (tant que la carte des fêtes est à l'écran, la pluie attend : ce qui s'y ajoute tombera avec elle)
    setRain((r) => (opened && r ? { ...r, n: r.n + n } : { id: Date.now(), n, why, label: why ? t(GAIN_LABEL[why]) : '' }));
  }, [S, T]);

  // Le Mini-boss reçoit sa tenue (cat/boss.js), une seule fois : le jour où il le devient, ou à la mise à jour s'il l'est déjà.
  // (sans compter comme une modification : chaque appareil la lui donne de son côté, la synchro n'a rien à demander)
  useEffect(() => { if (!S || DEMO) return; const st = growthOf(S).st; if (dueOf(S, st).length) update((s) => giveDue(s, T, st), true); }, [S]);

  // La pièce du chat se prépare en coulisse, une fois l'app ouverte.
  useEffect(() => { if (!S || !theme) return undefined; const id = setTimeout(() => foresee(S, T), 1500); return () => clearTimeout(id); }, [!!S && !!theme]);

  // Rappels (habitudes, examens, pomodoro) : reprogrammés quand les données changent.
  const rem = useReminders(S, lang);
  // Agenda par abonnement : relu au démarrage et au retour sur l'app.
  const agenda = useAgenda(S, update);

  // Le lien d'un ami remplit le champ, rien de plus. Sur iPhone, dans un Newday vide, le code reste à l'écran : l'app de l'écran
  // d'accueil a ses propres données (LinkHere).
  const linkHere = !!amis.link && amis.on && !amis.has && !catOf(S) && iosNotInstalled();
  useEffect(() => { if (!amis.on || !amis.link || linkHere) return; amis.keepLink(amis.link); setAmisNext(true); }, [amis.on, amis.link, linkHere]);

  if (!S || !theme || !lang) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const cat = catOf(S);
  // Pas encore de chat : l'écran « Crée ton chat ». (le changer ensuite se paie dans la boutique : screens/Bonsai.js)
  const firstCat = !cat && !opened && (creator || (toured && !later.cat && !DEMO));
  // Il vient de changer d'âge : ça se fête, une seule fois, et jamais par-dessus une autre fenêtre (cat/parties.js).
  const party = toured && !DEMO && !opened && !firstCat && !guide && !add && !exam && !gym && !settings && !amisPage ? partyOf(S, growthOf(S).st) : 0;
  // Juste après l'adoption : l'explication du suivi, une fois.
  const guideOn = !!cat && !opened && (guide || (toured && !DEMO && !S.cat.guided && !party));
  // Le cadeau des fêtes (fetes.js), une seule fois par personne : son enveloppe passe après tout cela. Avec la synchro, elle attend la
  // première vérification (le cadeau a pu être pris sur un autre appareil), et ne s'affiche jamais par-dessus un conflit.
  const giftWait = !DEMO && !later.gift && giftDue(S, T);
  const gift = opened || (giftWait && toured && !firstCat && !guideOn && !party && !add && !exam && !gym && !settings && !amisPage && sync.checked && !sync.conflict);
  const amisOn = amisPage || (amisNext && toured && !!cat && !firstCat && !guideOn && !party && !gift && !giftWait && !add && !exam && !gym && !settings);
  if (amisOn && amisNext) { setAmisNext(false); setAmisPage(true); }
  const current = TABS.find((x) => x.id === tab);
  const Screen = current.screen;
  const pick = (id) => { openScreen(id); setTab(id); };
  const title = t(current.title || current.label);
  const addDay = tab === 'cal' ? cd : T;
  const addKind = tab === 'week' || tab === 'tree' ? 'habit' : tab === 'cal' ? 'event' : 'todo';
  const common = { S, update, replace, sync, T, cd, setCd, wide, openAdd: setAdd, openExam: setExam, openGym: () => setGym(true), openCreator: () => setCreator(true), openGuide: () => setGuide(true), rem, amis, openAmis: () => setAmisPage(true), scroller: page };

  return (
    <View key={theme + lang} style={[{ flex: 1, backgroundColor: C.bg }, C.univers && { overflow: 'hidden' }]}
      onStartShouldSetResponderCapture={(e) => { noteTouch(e.nativeEvent.pageX, e.nativeEvent.pageY); return false; }}>
      <StatusBar style={C.dark ? 'light' : 'dark'} />
      {/* « Univers » a sa propre coque (src/univers/Monde.js) ; les anciens designs gardent la leur, en dessous. */}
      {C.univers ? <Monde {...common} tab={tab} setTab={setTab} page={page} openSettings={(x) => setSettings(x || true)}
        covered={!!(add || exam || gym || settings || amisOn || firstCat || guideOn || party || gift)} /> : <>
      {/* Designs de luxe : une lueur très douce de la couleur du design en haut de l'écran. */}
      {C.luxe ? (
        <>
          <LinearGradient colors={C.bgTop} locations={[0, 0.45, 1]}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420 }} pointerEvents="none" />
        </>
      ) : null}
      {/* « Noël » : les petits flocons lointains tombent derrière les cartes. */}
      {C.snow ? <Snow layer="far" /> : null}
      <ScrollView
        ref={page}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingHorizontal: 16,
          paddingBottom: 88 + insets.bottom, // la barre d'onglets (≈ 60) ne cache jamais le bas du contenu
          width: '100%',
          maxWidth: wide ? 1100 : 560,
          alignSelf: 'center',
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Morph numberOfLines={1} accessibilityRole="header" style={{ fontFamily: C.serif, color: C.tx, fontSize: title.length > 9 ? 28 : 32, fontWeight: C.titleW, letterSpacing: 0 }}>{title}</Morph>
          </View>
          {/* Réglages : design, langue, agenda, rappels, synchro, sauvegarde. */}
          <Pressable onPress={() => setSettings(true)} accessibilityRole="button" hitSlop={6}
            accessibilityLabel={t('Réglages')}
            style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.7 : 1 })}>
            <GearIcon size={20} color={C.tx} />
          </Pressable>
          {/* Ajouter (tâche, événement, examen, habitude) : en haut, pas dans le menu. */}
          <Pressable onPress={() => setAdd(addKind)} accessibilityRole="button" accessibilityLabel={t('Ajouter')} hitSlop={6}
            style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pri, opacity: pressed ? 0.8 : 1 })}>
            <Metal radius={20} />
            <View><Swap id={!!add}>{add ? <CloseIcon size={20} color={C.onPri} /> : <PlusIcon size={20} color={C.onPri} />}</Swap></View>
          </Pressable>
        </View>
        {/* Conflit de synchro : visible sur tous les onglets jusqu'au choix. */}
        <Conflict sync={sync} />
        <Screen {...common} openSettings={() => setSettings('day')} />
      </ScrollView>

      {/* « Noël » : les gros flocons et les cristaux tombent devant les cartes, mais derrière la barre d'onglets. */}
      {C.snow ? <Snow layer="near" /> : null}
      {/* La barre d'onglets, posée en bas de l'écran : pleine largeur, un filet au-dessus, pas de pilule flottante. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: C.sheet, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: insets.bottom }}>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View
            accessibilityRole="tablist"
            style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6, paddingBottom: 4 }}
          >
            {/* « Noël » : de la neige posée sur la barre. */}
            {C.snow ? <TabSnow /> : null}
            {TABS.map((tb) => {
              const on = tb.id === tab, asks = tb.id === 'tree' ? amis.recues.length : 0; // (une demande d'ami attend : un point sur l'onglet Chat)
              return (
                <Pressable
                  key={tb.id}
                  onPress={() => pick(tb.id)}
                  accessibilityRole="tab"
                  accessibilityLabel={asks ? t(tb.label) + ', ' + tn(asks, '{n} demande d’ami', '{n} demandes d’amis') : t(tb.label)}
                  accessibilityState={{ selected: on }}
                  style={{ flex: 1, minHeight: 48, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Pop on={on}><tb.Icon size={21} color={on ? C.hi : C.tabOff} />{asks ? <View style={{ position: 'absolute', top: -2, right: -5, width: 9, height: 9, borderRadius: 5, backgroundColor: C.pri, borderWidth: 1.5, borderColor: C.sheet }} /> : null}</Pop>
                  {/* Nom de l'onglet sous l'icône, comme sur iPhone. */}
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.4}
                    style={{ marginTop: 2, fontSize: 11, fontWeight: on ? '600' : '500', color: on ? C.hi : C.tabOff }}>{t(tb.label)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
      </>}

      <GymModule visible={gym} onClose={() => setGym(false)} S={S} update={update} T={T} />
      {rain && !opened ? <CoinRain key={rain.id} amount={rain.n} label={rain.label} onDone={() => setRain(null)} /> : null}
      {linkHere ? null : <Intro S={S} onReady={() => setToured(true)} />}
      {firstCat ? <Creator S={S} update={update} T={T} onClose={() => { setCreator(false); setLater((l) => ({ ...l, cat: true })); }} /> : null}
      <Guide visible={guideOn} S={S} cat={cat} onDone={() => { setGuide(false); if (!S.cat.guided) update((s) => { s.cat.guided = 1; }); }} />
      <Party S={S} T={T} a={party} onDone={(a) => update((s) => celebrated(s, a))} />
      <Envelope visible={gift} hold={!!rain} open={opened} onLater={() => setLater((l) => ({ ...l, gift: true }))} onDone={() => setOpened(false)}
        onOpen={() => { setOpened(true); update((s) => { if (openGift(s, T)) setPastWhy('gift'); }); }} />
      <SortHabits S={S} update={update} visible={toured && !firstCat && !party && !guideOn && !giftWait && !gift && !(rain && rain.why === 'gift') && !!S.sortHabits && !later.sort} onLater={() => setLater((l) => ({ ...l, sort: true }))} />
      <Settings visible={!!settings} focus={settings} onClose={() => setSettings(false)} S={S} update={update} replace={replace} T={T} sync={sync} rem={rem} agenda={agenda}
        theme={C.name} lang={lang} onPalette={choosePalette} onLang={chooseLang} />
      {amis.on ? <Amis amis={amis} visible={amisOn} onClose={() => setAmisPage(false)} cat={cat} S={S} openCreator={() => { setAmisPage(false); setCreator(true); setAmisNext(true); }} /> : null}
      {linkHere ? <LinkHere code={amis.link} onStart={() => { amis.keepLink(amis.link); setAmisNext(true); }} /> : null}
      <QuickAdd visible={!!add} initial={add || 'todo'} onClose={() => setAdd(null)} update={update} k={addDay} T={T} />
      <ExamSheet exam={exam} onClose={() => setExam(null)} S={S} update={update} T={T} />
    </View>
  );
}
