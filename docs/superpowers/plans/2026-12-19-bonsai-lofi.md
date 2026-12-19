# Bonsaï et pièces en style lofi — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redessiner tout l'univers du bonsaï (arbre, pots, sellettes, décos, pièce, fenêtre et paysages, boutique, pièce de monnaie, pluie de pièces) en gouache lofi : aplats mats, bords peints, trait d'encre décalé, grain, une seule lumière.

**Architecture:** Un module pur `src/bonsai/lofi.js` produit des chaînes de chemins SVG déterministes (bords peints, formes organiques, branches effilées, brosse sèche, grain) à partir d'une graine. Les composants existants gardent leurs noms et leurs props, et remplacent leurs dégradés et ellipses par ces chemins, rendus avec `react-native-svg`. Une galerie web cachée (`#galerie`) affiche toutes les variantes pour la vérification visuelle.

**Tech Stack:** Expo / React Native 0.88, react-native-svg 15.16, `node --test` pour les règles pures.

**Spec:** `docs/superpowers/specs/2026-12-19-bonsai-lofi-design.md`. Référence visuelle validée : `scratchpad/lofi/room.mjs` et `room.svg` (copie à mettre dans `docs/superpowers/specs/2026-12-19-bonsai-lofi-ref.svg` en tâche 1).

## Global Constraints

- Aucune nouvelle dépendance. Pas de filtres SVG (`feTurbulence` et autres ne marchent pas sur iPhone/Android).
- Aucun `LinearGradient` ni `RadialGradient` dans `src/bonsai/*.js` et `src/components/Coin.js` à la fin.
- Jamais de `Math.random()` dans le dessin : tout hasard vient de `rng(seed)` avec une graine stable (identifiant d'objet, d'habitude ou constante), pour que rien ne bouge d'un rendu à l'autre.
- Noms exportés et props inchangés : `Tree`, `Pot`, `PotLip`, `Moss`, `PotDeco`, `SleepingCat`, `Stand`, `Bonsai`, `TreeArt`, `Enso`, `canopyBox`, `artBox`, `potSize`, `leafColors`, `Library` (défaut), `bookColor`, `WindowArt`, `WindowBars`, `LandscapeArt`, `WindowLife`, `phaseNow`, `specialOf`, `WIN`, `GLASS`, `Coin`, `CoinPill`, `CoinRain`. Les règles de jeu (`growth.js`, `coins.js`, prix, `items.js` hors couleurs) ne changent pas.
- Encre : `#0A100E`, décalée de `(+1.3, -0.9)`, largeur 0,6 à 1,1, opacité 0,5 à 0,8, ouverte par endroits (`strokeDasharray`).
- Lumière unique : la fenêtre le jour ; la lampe de la bibliothèque de gauche au crépuscule et la nuit (halo en 4 aplats d'ambre `#C9974C`, opacités 0,09 / 0,10 / 0,12 / 0,14).
- Grain : 2 chemins par dessin au plus (points clairs `#F6EEDC`, points sombres `#000`), jamais un élément par point.
- Animations : durées existantes ×1,5 au minimum, plus de halo lumineux qui pulse.
- Le texte de l'interface reste en français dans `t('…')`.

## Review Focus

1. Arbre délaissé (`health` 0,1) : le feuillage jaunit toujours de façon visible avec les aplats → test visuel en tâche 3 (galerie, ligne « santé »).
2. Extrêmes de croissance : `g = 0` (graine), `g = 0.09`, `g = 1` (jin), et la pousse du pomodoro (`bud = 1`) → galerie, tâche 3.
3. Thèmes « Noël » (neige sur coussins, pot, sellette) et « Chrome » (pièce argentée) → tâches 4 et 7.
4. Boutique avec beaucoup d'aperçus à la fois : identifiants SVG uniques (`useId`) et pas de ralentissement → tâche 8 (mesure du nombre d'éléments SVG par aperçu ≤ 400).
5. « Réduire les animations » et mode `still` : aucune animation, pas de pluie → tâche 7.

---

### Task 1: Le module de dessin lofi (pur, testé)

**Files:**
- Create: `app/src/bonsai/lofi.js`
- Create: `app/scripts/lofi.test.mjs`
- Create: `docs/superpowers/specs/2026-12-19-bonsai-lofi-ref.svg` (copie de `C:\Users\vikto\AppData\Local\Temp\claude\s\691606828033\scratchpad\lofi\room.svg`)

**Interfaces:**
- Produces (toutes pures, sans import) :
  - `rng(seed: number|string) => () => number` dans [0, 1) ; une chaîne est hachée.
  - `painted(pts: [number,number][], { amp = 0.7, step = 6, closed = true, seed }) => string` — bords subdivisés et déplacés, coins gardés.
  - `blob(cx, cy, rx, ry, { lumps = 7, depth = 0.16, flatBottom = 0, seed }) => string` — forme organique lissée (jamais une ellipse).
  - `taper(spine: [x,y][], width: (t:number)=>number) => [x,y][]` — contour fermé d'une forme effilée.
  - `dry(x, y, w, h, { n = 12, angle = 0, seed }) => string` — un seul chemin de traits de brosse sèche (à tracer avec `strokeDasharray`).
  - `grain(w, h, { n = 1400, seed }) => { light: string, dark: string }` — points en petits carrés `M x y h a v a h -a Z`.
  - `INK = { color: '#0A100E', dx: 1.3, dy: -0.9 }`, `LAMP = '#C9974C'`, `PAPER = '#F6EEDC'`.
  - `mute(hex: string, k = 0.18) => string` — désature vers le gris de même luminance.

- [ ] **Step 1: Écrire les tests qui échouent** (`app/scripts/lofi.test.mjs`, import `../src/bonsai/lofi.js`)
  - `rng : même graine, même suite ; graines différentes, suites différentes` (5 tirages comparés).
  - `painted : déterministe, commence au premier point, finit par Z si fermé, sans NaN` — `painted([[0,0],[40,0],[40,20],[0,20]],{seed:1})` égal à lui-même, commence par `M0 0`, `/NaN/` absent.
  - `blob : n'est pas une ellipse` — on relit les points du chemin, l'écart-type de `hypot((x-cx)/rx,(y-cy)/ry)` est > 0,03 ; avec `flatBottom: 0.45`, aucun y > `cy + ry*0.6`.
  - `taper : plus large en bas qu'en haut` — `taper([[0,0],[0,-100]], t => 16 - 12*t)` : largeur au premier point ≈ 16 (±0,5), au dernier ≈ 4 (±0,5).
  - `grain : reste dans le cadre, deux chemins` — toutes les coordonnées de `grain(100,50,{n:200,seed:3})` dans [0,100]×[0,50], et `light`/`dark` non vides.
  - `mute : garde la luminance à 2 % près` — sur `#41703F`.
- [ ] **Step 2:** `cd app && node --test scripts/lofi.test.mjs` → échoue (module absent).
- [ ] **Step 3:** Écrire `lofi.js` en reprenant les fonctions validées de `room.mjs` (`rng`, `painted`, `blob`, `tapered`, `dryBrush`, grain), rendues pures et à graine explicite ; arrondir les coordonnées au dixième.
- [ ] **Step 4:** `cd app && npm test` → tous les tests passent (68 + les nouveaux).
- [ ] **Step 5:** Commit `Bonsaï lofi : module de dessin (bords peints, formes, grain)`.

### Task 2: La galerie de vérification

**Files:**
- Create: `app/src/bonsai/Gallery.js`
- Modify: `app/App.js` (web seulement : si `location.hash === '#galerie'`, afficher `<Gallery />` à la place de l'app)

**Interfaces:**
- Consumes: `TreeArt`, `Library`, `LandscapeArt`, `Coin` (inchangés).
- Produces: `export default function Gallery()` — une page qui défile avec : 7 croissances (`g` = 0, 0.09, 0.2, 0.4, 0.6, 0.8, 1) ; santé 0,1 / 0,5 / 0,9 ; `bud` 1 ; tous les `POTS`, `LEAVES`, `STANDS`, `DECOS` sur un arbre `g = 0.6` ; les 8 `LANDS` × 3 moments (`day`, `dusk`, `night`) ; `Library` en `still` avec 0, 3 et 8 habitudes ; `Coin` 16, 22, 44 px.
- [ ] **Step 1:** Écrire `Gallery.js` (grille de cartes avec un libellé sous chaque dessin ; `Library` reçoit `shelves` factices `{ id, i, fill }`).
- [ ] **Step 2:** Brancher dans `App.js` (web uniquement, `Platform.OS === 'web'`).
- [ ] **Step 3:** Vérifier : ouvrir `http://localhost:8081/#galerie` et capturer avec Edge sans interface (script `scratchpad/shoot.mjs` adapté : une capture pleine page). Attendu : tous les dessins actuels s'affichent, sans erreur dans la console.
- [ ] **Step 4:** Garder ces captures comme « avant » dans `C:\Users\vikto\projects\newday-sauvegarde-avant-lofi-2026-12-19\galerie-avant\`.
- [ ] **Step 5:** Commit `Bonsaï : galerie de vérification (#galerie, web)`.

### Task 3: L'arbre

**Files:**
- Modify: `app/src/bonsai/Bonsai.js` (`Tree`, `Pad`, `SnowPad`, `Lights`, `leafColors`, `limb`)

**Interfaces:**
- Consumes: `painted`, `blob`, `taper`, `dry`, `mute`, `INK` de `./lofi`.
- Produces: `Tree` et `leafColors` aux mêmes signatures ; `leafColors` renvoie toujours `{ main, shade, light, petals }`, couleurs passées par `mute(c, 0.18)`.

- [ ] **Step 1:** Coussin de feuillage = 3 `blob` empilés (ombre `shade` avec `flatBottom: 0.45`, corps `main` décalé vers le haut-gauche, zone éclairée `light` en haut côté lumière, opacité 0,9), puis 9 à 16 petites touffes `col.light` éclaircie, puis le contour à l'encre. Graine = `b.t` de la branche (stable).
- [ ] **Step 2:** Tronc et branches = `taper` + `painted` en aplats : corps `#4E3A28`, bande d'ombre `#33261B` côté droit (55 % de la largeur), filet éclairé `#6E5236` côté gauche (18 %), 4 à 6 petits traits d'écorce, contour à l'encre. Supprimer `barkGrad`, `LeafGrad`, `RadialGradient`. Racines et jin en aplats.
- [ ] **Step 3:** Graine germée (`g < 0.1`) : tige et deux feuilles en `blob` étirés, plus d'ellipses. Neige (`SnowPad`) = calotte `blob` `#E9EEF2` sur le haut du coussin. Guirlande (`Lights`) = petits points chauds, halo plat d'opacité 0,12 au plus.
- [ ] **Step 4:** Vérifier dans la galerie (capture) : 7 croissances, 3 santés (à 0,1 le feuillage est nettement jaune-olive), `bud` 1, les 18 feuillages. Comparer à la référence validée. Détail : zoom ×3 sur le pied du tronc et le bout des branches (les branches touchent le coussin, rien ne flotte).
- [ ] **Step 5:** `npm test` passe. Commit `Bonsaï lofi : l'arbre`.

### Task 4: Pots, mousse, accessoires, sellettes

**Files:**
- Modify: `app/src/bonsai/Bonsai.js` (`Pot`, `PotLip`, `Moss`, `PotDeco`, `SleepingCat`, `Stand`, `PotSnow`, `Bonsai`)

**Interfaces:**
- Consumes: `painted`, `blob`, `dry`, `INK` de `./lofi` ; `POTS`, `STANDS`, `DECOS` inchangés.
- Produces: mêmes composants ; `potSize` inchangé.

- [ ] **Step 1:** `Pot` : corps en aplat `P.body` + pan d'ombre `P.dark` sur le quart droit, lèvre `P.rim`, brosse sèche claire sur le côté gauche ; émail (`glaze`) = un seul trait clair d'opacité 0,25 ; `band`, `crackle` et `crack` (kintsugi doré) gardés en traits peints. Graine = `id` du pot. Plus de `potGrad`.
- [ ] **Step 2:** `Moss`, galets, champignons, fleurs, lanterne, chat : remplacer `Ellipse`/`Circle` par `blob`, garder positions et tailles. Chat : contours à l'encre, rayures peintes.
- [ ] **Step 3:** `Stand` (5 sellettes) : `painted` à coins gardés, pan d'ombre à droite, chant éclairé à gauche, encre. Ombre portée du `Bonsai` = `blob` aplati décalé vers la droite. Feuilles tombées = petits `blob`.
- [ ] **Step 4:** Vérifier dans la galerie : 18 pots, 7 décos, 5 sellettes, thème Noël (neige sur pot et sellette). Zoom ×3 sur le contact pot/sellette et sellette/sol.
- [ ] **Step 5:** Commit `Bonsaï lofi : pots, accessoires et sellettes`.

### Task 5: La pièce (mur, sol, bibliothèques, livres, objets, lumière)

**Files:**
- Modify: `app/src/bonsai/Library.js`
- Modify: `app/src/bonsai/items.js` (`palette` : seulement la liste `books` du mode sombre, qui devient `['#8A3C32','#3F5F4E','#304263','#9C7E43','#5F4A66','#7A5A3A','#4E6B6A']`)

**Interfaces:**
- Consumes: `painted`, `blob`, `dry`, `grain`, `INK`, `LAMP`, `PAPER` de `./lofi` ; `Bonsai` (tâches 3-4) ; `WindowArt`, `WindowBars` (tâche 6).
- Produces: `Library` et `bookColor` inchangés.

- [ ] **Step 1:** Mur en aplat `pal.wall` + `dry` (40 traits, opacité ≤ 0,5) ; lambris, mur rayé et murs de couleur gardés en aplats peints. Sol en aplat + 2 lignes de planches peintes. Supprimer tous les dégradés (`lamp`, `topShade`, `sideShade`, `floor`, `win`, `spill`, `beam`, `vig`) ; les ombres deviennent des aplats noirs d'opacité 0,2 à 0,3.
- [ ] **Step 2:** Lumière : par jour, halo de fenêtre en 3 aplats `LIGHT.day.c` ; au crépuscule et la nuit, une lampe de bureau fixe sur la bibliothèque de gauche (`x = 44`, base à `TOP - 11`, abat-jour `#C9974C` / `#9A7136`, ampoule `#F5DDA2`) et son halo en 4 aplats (`LAMP`, opacités de la contrainte globale) ; la tasse de thé fumante à côté (`x` 86 à 98). Le côté des objets tourné vers la lumière reçoit un filet clair.
- [ ] **Step 3:** `Books` : dos en `painted` (coins gardés), ombre à droite, filets dorés peints, livre penché gardé. `Bookcase` : caisson, planches et corniche peints, encre. `TopObject` (6 objets) : formes en `blob`/`painted`, halo de la lampe de banquier et des bougies en aplats.
- [ ] **Step 4:** Grain sur toute la pièce (couche 3, au-dessus du bonsaï) : `grain(360, 300, { n: 1400, seed: 'piece' })`, clair à 0,05 et sombre à 0,12.
- [ ] **Step 5:** Vérifier : galerie (`Library` 0 / 3 / 8 habitudes ; bois `noyer`, `acajou`, `ebene` ; murs `lambris`, `raye`, `vert`, `bordeaux`) et écran Bonsaï réel aux trois moments (forcer `phase` par la galerie). Comparer à la référence validée.
- [ ] **Step 6:** Commit `Bonsaï lofi : la pièce et la lumière de la lampe`.

### Task 6: La fenêtre et les 8 paysages

**Files:**
- Modify: `app/src/bonsai/Window.js`

**Interfaces:**
- Consumes: `painted`, `blob`, `dry`, `INK`, `PAPER` de `./lofi`.
- Produces: `WindowArt`, `WindowBars`, `LandscapeArt`, `WindowLife`, `phaseNow`, `specialOf`, `WIN`, `GLASS` inchangés.

- [ ] **Step 1:** Ciel : `SKY` devient 3 bandes plates par moment (jour `#5E8FB8` / `#86AFC9` / `#B9D2DD` ; crépuscule `#3A355E` / `#B8705A` / `#E2A86E` ; nuit `#0F2626` / `#16332F` / `#1D3D35`), limites en `painted`, plus de dégradé. Soleil et lune : disque `blob` + halo plat d'opacité 0,08 ; lune en croissant (ombre du ciel posée dessus). Nuages en `blob`. Étoiles : 7 à 18 points, sans scintillement.
- [ ] **Step 2:** Les 8 scènes (`jardin`, `foret`, `ferme`, `montagne`, `mer`, `chine`, `noel`, `ville`) : collines, montagnes et eau en `painted` (amp 1 à 1,4), `Ellipse`/`Circle` → `blob`, pan d'ombre sur le flanc opposé à la lune ou au soleil, un passage de `dry` par scène ; garder chaque élément (pagode, grange, moulin, phare, bateaux, maisons, sapins). Fonction `toner` gardée.
- [ ] **Step 3:** Cadre et croisillons : aplats bois peints + encre ; reflets de vitre supprimés ; appui peint.
- [ ] **Step 4:** `WindowLife` : toutes les durées ×1,5, lucioles et lanternes sans halo pulsé (opacité fixe 0,8), étoile filante gardée mais plus lente.
- [ ] **Step 5:** Vérifier dans la galerie : 8 paysages × 3 moments ; toucher la fenêtre sur l'écran réel lance toujours l'animation spéciale.
- [ ] **Step 6:** Commit `Bonsaï lofi : la fenêtre et les paysages`.

### Task 7: La pièce de monnaie et la pluie de pièces

**Files:**
- Modify: `app/src/components/Coin.js`

**Interfaces:**
- Consumes: `blob`, `INK` de `../bonsai/lofi`.
- Produces: `Coin({ size })`, `CoinPill`, `CoinRain({ amount, label, onDone })` inchangés.

- [ ] **Step 1:** `Coin` (viewBox 24) : disque plat en `blob` presque rond (`depth: 0.02`, graine fixe) ; or `GOLD = { face: '#D9B566', edge: '#A9822F', stamp: '#8E6A28', hi: '#F3DC9A' }`, argent `CHROME = { face: '#C3C8CC', edge: '#8A9096', stamp: '#6E757C', hi: '#E8EBED' }` ; tranche = croissant `edge` en bas à droite ; feuille frappée en creux (`stamp`, 0,9) avec sa nervure `hi` ; reflet = petit croissant `hi` d'opacité 0,6 en haut à gauche ; contour à l'encre 0,6. Plus aucun dégradé. À 16 px la feuille reste lisible.
- [ ] **Step 2:** `CoinRain` : 4 à 10 pièces (`round(amount / 6)` bornée), durées 1 800 à 2 600 ms, `Easing.out(Easing.quad)` ; plus de retournement rapide (`scaleX`) : un léger balancement (`rotate` ±12°, une seule fois) ; positions et délais tirés de `rng('pluie' + amount)` (plus de `Math.random`). Pastille : `Animated.timing` 260 ms ease-out au lieu de `spring`. « Réduire les animations » : inchangé (pas de pluie).
- [ ] **Step 3:** Vérifier : galerie (16 / 22 / 44 px, Prestige or et Chrome argent) ; sur l'écran Jour, cocher une habitude fait tomber la pluie, plus lente et plus calme.
- [ ] **Step 4:** Commit `Pièces lofi : pièce frappée et pluie plus douce`.

### Task 8: Boutique, pomodoro, finitions et contrôle global

**Files:**
- Modify: `app/src/bonsai/PomoAnim.js` (durées ×1,5, pétales en `blob`)
- Modify: `app/src/bonsai/Shop.js` (seulement si un aperçu déborde ou garde un dégradé)
- Modify: `app/README.md` (une ligne : style lofi, `src/bonsai/lofi.js`, galerie `#galerie`)

**Interfaces:**
- Consumes: tout ce qui précède.

- [ ] **Step 1:** `PomoAnim` : chute des feuilles et pétales ×1,5 plus lente, pétales en `blob`.
- [ ] **Step 2:** Contrôle : `grep -rn "LinearGradient\|RadialGradient\|Math.random" app/src/bonsai app/src/components/Coin.js` → aucun résultat.
- [ ] **Step 3:** Mesure : dans la galerie, compter les éléments SVG d'un aperçu de boutique (`document.querySelectorAll('svg')[i].querySelectorAll('*').length`) → ≤ 400 chacun ; la boutique défile sans à-coups.
- [ ] **Step 4:** Captures finales de la galerie et de l'écran Bonsaï (jour, crépuscule, nuit), avant/après côte à côte sur le Bureau ; `npm test` passe ; pas d'erreur dans la console.
- [ ] **Step 5:** Commit `Bonsaï lofi : boutique, pomodoro et finitions`.
