# Boutique du bonsaï et identité de la pièce : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Donner à la pièce du bonsaï une palette fixe indépendante du thème, des murs à couleurs propres, des sellettes à hauteur bornée, et refaire la boutique en vitrine avec essayage dans la pièce.

**Architecture:** `items.js` devient un module pur (plus d'import de `theme`), testable sous Node : il porte la palette fixe de la pièce, les murs et les sellettes. Un nouveau module pur `shopState.js` décide de l'état de chaque carte et de l'objet essayé. `Library.js` dessine les motifs de mur, `Bonsai.js` les sellettes, `Shop.js` la vitrine.

**Tech Stack:** React Native 0.88 + Expo 58, react-native-svg 15, tests `node --test scripts/` (fichiers `scripts/*.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-19-boutique-bonsai-design.md` (et le langage visuel de `docs/superpowers/specs/2026-12-19-bonsai-lofi-design.md`).

## Global Constraints

- La pièce ne dépend plus du thème de l'app : ni `C.room`, ni `C.dark`, ni `C.glass` dans `palette()` ni dans les dessins de la pièce et du bonsaï posés dedans.
- Identifiants inchangés (`stand:marbre`, `wall:raye`, etc.) : les achats déjà faits restent valables. Prix et gains inchangés.
- Toutes les sellettes : `h ≤ 46`.
- Chaque nouveau texte affiché (libellés, `desc`, boutons) a sa traduction dans `src/lang/en.js` et `src/lang/ru.js` (clé = texte français).
- Style lofi : aplats mats, traits `Ink`/`painted` tremblés, pas de dégradés ni de reflets, couleurs désaturées.
- Boutique calme : pas de compte à rebours ni de promo.

## Review Focus

- Un utilisateur qui possédait déjà `stand:marbre` ou `wall:raye` : l'objet reste installé et se dessine avec le nouveau visuel (test Task 1 et 2 : `setupOf` garde l'id).
- Changer de thème (Prestige, Chrome, Cognac, Noël, mode clair) ne change aucune couleur de la pièce (test Task 1 : `palette` identique quel que soit l'état de `C`).
- Essayer un objet non acheté puis fermer la boutique ou changer d'onglet : la pièce revient à ce qui est installé, rien n'est acheté (test Task 3 : `lookOf`).
- Objet de défi non gagné : il s'essaie dans l'aperçu mais ne peut pas s'acheter (test Task 3 : `cardState` → `locked`).
- Pas assez de pièces : la carte dit combien il manque, le bouton est inactif, l'essayage marche quand même (test Task 3).

---

### Task 1: Palette fixe de la pièce et murs à couleurs propres

**Files:**
- Modify: `app/src/bonsai/items.js` (retirer `import { C } from '../theme'`, nouveaux `WALLS`, `ROOM`, `palette`)
- Modify: `app/src/bonsai/Library.js` (motifs de mur : rayures, lambris, washi, ocre ; `dark` toujours `true`)
- Modify: `app/src/bonsai/Bonsai.js` (`TreeArt` et `Stand` : couleurs de la pièce, plus `C.dark`)
- Modify: `app/src/bonsai/Shop.js` (`dark={C.dark}` → `dark`)
- Modify: `app/src/lang/en.js`, `app/src/lang/ru.js`
- Test: `app/scripts/room.test.mjs`

**Interfaces:**
- Produces: `ROOM` (objet de couleurs fixes : `floor, floorLine, wood, back, edge, glow, glowA, gold, books[7]`) ; `WALLS[id] = { label, price?, color, color2, motif?: 'stripes'|'lambris'|'washi'|'ocre', stripe? }` ; `palette(setup) → { dark: true, wall, wall2, motif, stripe, floor, floorLine, wood, back, edge, glow, glowA, gold, books }`.

Valeurs (cabinet de lecture japonais du soir, émeraude nuit, ambre, or) :
- `ROOM` : floor `#211912`, floorLine `#15100C`, wood `#4A3423`, back `#2A1D14`, edge `#5C412D`, glow `#F0D69A`, glowA `0.18`, gold `#C9A66B`, books = la liste sombre actuelle.
- `WALLS` : `base` « Mur uni » `#12241D` / `#0E1C17` ; `lambris` « Lambris » 200, `#12241D` / `#0E1C17`, motif `lambris` ; `vert` « Vert anglais » 250, `#2F4A3E` / `#263D33` ; `bordeaux` « Bordeaux » 250, `#4A2226` / `#3C1B1F` ; `raye` « Papier rayé » 300, `#1F3029` / `#18261F`, motif `stripes`, stripe `#2C4236` plus un filet d'or `#C9A66B` à 0.25 ; `washi` « Papier washi » 320, `#D9CDB4` / `#C7B998`, motif `washi` (fibres et quadrillage de shoji) ; `ocre` « Enduit ocre » 280, `#7A5432` / `#684629`, motif `ocre` (taches d'enduit `Dry`).
- Le mur clair (`washi`) reçoit le voile de nuit habituel : vérifier à l'œil qu'il reste doux la nuit.

- [ ] **Step 1: Écrire `scripts/room.test.mjs`** (importe `../src/bonsai/items.js` directement) :
  - `palette` renvoie les mêmes couleurs pour `setupOf({})` appelé deux fois et `dark === true` ;
  - chaque entrée de `WALLS` a `color` et `color2` en `#RRGGBB` ; `palette({ ...base, wall: 'raye' }).motif === 'stripes'` et `.stripe === '#2C4236'` ;
  - `WALLS.washi.price === 320`, `WALLS.ocre.price === 280` ;
  - `setupOf({ lib: { set: { wall: 'raye', stand: 'marbre' } } })` garde `raye` et `marbre`.
- [ ] **Step 2:** `cd app && npm test` → le nouveau test échoue (import de `react-native` via `theme`, ou valeurs absentes).
- [ ] **Step 3:** Rendre `items.js` pur et poser `ROOM`, `WALLS`, `palette` comme ci-dessus ; `Library.js` dessine `pal.motif` (rayures avec `pal.stripe`, lambris existant, washi, ocre) ; `Bonsai.js`/`Shop.js` n'utilisent plus `C.dark` pour la pièce. Traduire « Papier washi » et « Enduit ocre ».
- [ ] **Step 4:** `cd app && npm test` → tout passe.
- [ ] **Step 5:** Commit `Bonsaï : la pièce a sa propre palette, chaque mur ses couleurs`.

### Task 2: Sellettes à hauteur bornée, socle de marbre bas

**Files:**
- Modify: `app/src/bonsai/items.js` (`STANDS`)
- Modify: `app/src/bonsai/Bonsai.js` (`Stand` : marbre et sellette redessinés)
- Modify: `app/src/lang/en.js`, `app/src/lang/ru.js`
- Test: `app/scripts/room.test.mjs`

**Interfaces:**
- Produces: `STANDS` : `table` 34, `tranche` 26, `sellette` « Sellette basse » 44, `pierre` 40, `marbre` « Socle de marbre » 30 (prix inchangés).

- [ ] **Step 1: Ajouter au test** : `Object.values(STANDS).every((s) => s.h <= 46)` ; `STANDS.marbre.h === 30` ; `STANDS.marbre.label === 'Socle de marbre'`.
- [ ] **Step 2:** `npm test` → échoue.
- [ ] **Step 3:** Nouvelles hauteurs et libellés. Dessin du marbre : bloc bas et large (`w * 1.05`), dessus clair `#E6E1D8`, flanc d'ombre à droite `#C9C2B6`, 2-3 veines `painted` gris-vert `#9FA39A` à faible opacité, socle légèrement débordant. Sellette basse : plateau + quatre pieds courts, même bois. Traductions (« Socle de marbre » : `Marble plinth` / `Мраморный постамент` ; « Sellette basse » : `Low stand` / `Низкая подставка`).
- [ ] **Step 4:** `npm test` → passe (dont `bonsaiLayout.test.mjs`).
- [ ] **Step 5:** Commit `Bonsaï : sellettes basses, socle de marbre`.

### Task 3: Logique de la vitrine (essayage et état des cartes)

**Files:**
- Create: `app/src/bonsai/shopState.js` (pur, sans React)
- Test: `app/scripts/shopState.test.mjs`

**Interfaces:**
- Consumes: `CATS`, `setupOf` de `items.js`.
- Produces:
  - `lookOf(setup, trying) → setup` : `trying = { cat, k } | null` ; renvoie `setup` avec `trying.k` à la place de `setup[trying.cat]`, ou `setup` tel quel si `null`.
  - `cardState({ item, has, on, coins, asking }) → { kind: 'installed'|'install'|'buy'|'confirm'|'short'|'locked', missing?: number }` où `item = { price?, ch? }`.

- [ ] **Step 1: Écrire les tests** :
  - `lookOf(s, null) === s` ; `lookOf(s, { cat: 'wall', k: 'washi' }).wall === 'washi'` et les autres clés inchangées ;
  - `cardState({ item: { price: 300 }, has: false, on: false, coins: 120, asking: false })` → `{ kind: 'short', missing: 180 }` ;
  - `{ ch: 'medit' }` non possédé → `locked` ; possédé non installé → `install` ; installé → `installed` ; prix couvert → `buy`, puis `asking: true` → `confirm`.
- [ ] **Step 2:** `npm test` → échoue (module absent).
- [ ] **Step 3:** Écrire `shopState.js`.
- [ ] **Step 4:** `npm test` → passe.
- [ ] **Step 5:** Commit `Boutique : logique d'essayage et des cartes`.

### Task 4: Phrases d'ambiance des objets

**Files:**
- Modify: `app/src/bonsai/items.js` (champ `desc` sur chaque objet de `POTS, LEAVES, DECOS, STANDS, WOODS, WALLS, OBJECTS, LANDS`)
- Modify: `app/src/lang/en.js`, `app/src/lang/ru.js`
- Test: `app/scripts/room.test.mjs`

- [ ] **Step 1: Ajouter au test** : pour chaque objet de chaque `CATS[i].items` (sauf `none`), `desc` est une chaîne de 10 à 60 caractères ; `en.default[label]`, `en.default[desc]`, `ru.default[label]`, `ru.default[desc]` existent.
- [ ] **Step 2:** `npm test` → échoue.
- [ ] **Step 3:** Écrire une phrase courte et concrète par objet, ton calme, sans superlatif (ex. marbre : « Un bloc frais, veiné de gris. » ; washi : « Papier de riz, lumière douce. »), et leurs traductions.
- [ ] **Step 4:** `npm test` → passe.
- [ ] **Step 5:** Commit `Boutique : une phrase d'ambiance par objet`.

### Task 5: La vitrine (interface de la boutique)

**Files:**
- Modify: `app/src/bonsai/Shop.js`
- Modify: `app/src/lang/en.js`, `app/src/lang/ru.js`

**Interfaces:**
- Consumes: `lookOf`, `cardState` (Task 3) ; `desc` (Task 4) ; `Library` avec `still` et `setup`.

Ce que voit l'utilisateur, boutique ouverte :
- en haut, `Library` en grand (`still`, `setup={lookOf(setup, trying)}`) ; sous l'aperçu, une ligne : « Essai : {nom} » + bouton « Revenir à ma pièce » quand un essai est en cours, sinon « Touche un objet pour l'essayer dans ta pièce. » ;
- les onglets comme aujourd'hui ;
- les cartes : aperçu (inchangé par catégorie), nom, `desc` en `Mu` sur 2 lignes, badge « Installé » ou « Défi », bouton selon `cardState` : `buy` → pièce + prix, `confirm` → « Acheter et installer ? », `short` → prix grisé + « Il manque {n} », `install` → « Installer », `installed` → « Installé » inactif, `locked` → « Défi » inactif ;
- toucher le corps d'une carte = essayer (`setTrying({ cat: tab, k })`), la carte essayée a un liseré or `C.pri` en pointillé ;
- changer d'onglet, fermer la boutique, acheter ou installer → `setTrying(null)`.

- [ ] **Step 1:** Réécrire `Shop.js` selon la description ; nouvelles chaînes traduites.
- [ ] **Step 2:** `npm test` → passe.
- [ ] **Step 3:** Lancer le web (`cd app && npx expo start --web`) et vérifier à l'œil, avec captures : marbre + mur rayé (avant/après), washi la nuit, essai d'un objet trop cher puis fermeture, objet de défi, thème Chrome puis Cognac (la pièce ne change pas).
- [ ] **Step 4:** Commit `Boutique : vitrine avec essayage dans la pièce`.

### Task 6: Publier le site

- [ ] **Step 1:** `cd app && npm run site` → export sans erreur.
- [ ] **Step 2:** Commit `Met à jour le site : boutique du bonsaï en vitrine` (le push se fait avec l'accord de l'utilisateur).
