# Mettre une habitude en vacances — plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** un bouton parasol dans le menu « ⋯ » d'une habitude la met en pause (vacances) jusqu'à ce qu'on rappuie. Les jours de pause comptent comme des jours off pour cette habitude seulement.

**Architecture :** un petit module pur `src/pause.js` (sans import, testé avec `node --test`) dit si une habitude est en pause un jour donné et laquelle « compte ». Tous les calculs qui listent les habitudes d'un jour passent par lui à la place de `S.h`. L'interface ajoute le parasol dans le menu « ⋯ » et l'affichage grisé.

**Tech Stack :** React Native + Expo (web, iOS, Android), react-native-svg, tests `node --test scripts/`.

**Spec :** `docs/superpowers/specs/2026-12-15-habitude-vacances-design.md`

## Global Constraints
- Données : `h.p = [[début, fin|null], …]`, dates « AAAA-MM-JJ ». La fin est **exclue**, `null` veut dire que la pause est en cours.
- La pause commence toujours **aujourd'hui** (T). La reprise ferme la période à T, donc T redevient un jour normal.
- Une habitude **cochée** un jour de pause compte quand même ce jour-là, car la coche est gardée.
- Les textes sont écrits en français dans le code avec `t('…')`, et traduits dans `src/lang/en.js` et `src/lang/ru.js`.
- Les modules purs testés importent leurs voisins avec l'extension `.js` (comme `recap.js`).

## Review Focus
1. **Pause et reprise le même jour :** l'habitude ne doit garder aucune trace de pause (pas de période vide `[T, T]`). Le test est dans la Task 1.
2. **Toutes les habitudes en pause un jour donné :** le pourcentage du jour doit valoir 0 sans division par zéro (pas de `NaN %` dans l'onglet Semaine ou le Calendrier), et le jour ne doit pas compter comme raté. Le test est dans la Task 1 (`liveHabits` vide).
3. **Habitude hebdomadaire (3×/sem.) en pause une partie de la semaine :** la semaine ne doit pas casser la série. L'objectif est réduit au prorata des jours actifs, et une semaine entièrement en pause est sautée. Le test est dans la Task 2 (`weekWant`).
4. **Ancienne sauvegarde ou synchro sans `h.p` :** tout doit marcher comme avant. Le test est dans la Task 1 (`isPaused` sans `p`).
5. **Rappels :** une habitude en vacances ne doit pas apparaître dans « Encore n habitudes à cocher ». Le test est dans la Task 2 (`dueHabits` utilise `liveHabits`). C'est une vérification manuelle, car `reminders.js` n'est pas testable sous Node.

---

### Task 1 : le module `pause.js`

**Files :**
- Create : `app/src/pause.js`
- Test : `app/scripts/pause.test.mjs`

**Interfaces :**
- Produces :
  - `isPaused(h, k) -> boolean` ;
  - `pausedNow(h, T) -> boolean` (pause en cours, fin `null`) ;
  - `counts(S, h, k) -> boolean` (non en pause, ou cochée ce jour-là) ;
  - `liveHabits(S, k) -> h[]` (`S.h` filtré par `counts`) ;
  - `togglePause(s, id, T) -> void` (modifie `s`).

- [ ] **Step 1 : écrire les tests** dans `scripts/pause.test.mjs` :
  - `isPaused` est faux pour une habitude sans `p` ;
  - avec `p: [['2026-12-10', '2026-12-14']]`, il est vrai le 10 et le 13 et faux le 9 et le 14 ;
  - avec `p: [['2026-12-10', null]]`, il est vrai le 31 ;
  - `togglePause(s, 'a', '2026-12-10')` donne `p: [['2026-12-10', null]]`. Un second appel le 14 donne `[['2026-12-10', '2026-12-14']]`, et un troisième le 20 ajoute `['2026-12-20', null]` ;
  - mettre en pause puis reprendre le même jour laisse `p` vide (`[]` ou absent, `isPaused` faux partout) ;
  - `counts` est vrai pour une habitude en pause mais cochée ce jour-là ;
  - `liveHabits` renvoie `[]` quand toutes les habitudes sont en pause et que rien n'est coché.
- [ ] **Step 2 :** lancer `cd app && node --test scripts/pause.test.mjs`. Résultat attendu : ÉCHEC (module absent).
- [ ] **Step 3 :** écrire `src/pause.js`, sans aucun import.
- [ ] **Step 4 :** lancer `npm test`. Résultat attendu : tout passe.
- [ ] **Step 5 :** commit `Habitudes : module pause (vacances)`.

### Task 2 : les calculs tiennent compte des pauses

**Files :**
- Modify :
  - `app/src/stats.js` (`nh`, `pc`, `habitRate`, `streak`, `best`, `weekStreak`, `weekBest`) ;
  - `app/src/recap.js`, `app/src/insights.js`, `app/src/year.js` ;
  - `app/src/score.js`, `app/src/bonsai/coins.js`, `app/src/reminders.js` ;
  - `app/screens/Progress.js` (passer `skip`).
- Test : `app/scripts/pause.test.mjs` (complété), `app/scripts/recap.test.mjs`, `app/scripts/year.test.mjs`

**Interfaces :**
- Consumes : la Task 1.
- Produces :
  - dans `pause.js`, `weekWant(S, h, days) -> number`, l'objectif d'une habitude sur une liste de jours : `round(w × jours actifs / 7)`, au moins 1 s'il y a des jours actifs, et 0 s'il n'y en a aucun ;
  - `streak(S, T, f, skip?)` et `best(S, T, f, skip?)`, où `skip(k)` saute un jour comme un jour off.

- [ ] **Step 1 : écrire les tests.**
  - `weekWant` : une habitude 3×/sem. en pause 4 jours sur 7 vise `round(3×3/7) = 1`, et une habitude en pause toute la semaine vise 0.
  - `recap.test.mjs` : une habitude en pause du lundi au jeudi a une étagère avec `want` calculé sur les 3 jours actifs. Sa santé ne baisse pas pendant la pause.
  - `year.test.mjs` : une habitude cochée 10 jours, puis en pause 5 jours, puis cochée 3 jours a une série de 13.
- [ ] **Step 2 :** lancer `npm test`. Résultat attendu : les nouveaux tests échouent.
- [ ] **Step 3 : faire passer les calculs par `liveHabits`, `counts` et `weekWant`.**
  - `pc` divise par `liveHabits(S, k).length`, et vaut 0 si cette liste est vide.
  - `habitRate` saute les jours où l'habitude ne compte pas.
  - Dans Progress, la série et le record d'une habitude passent `skip = (k) => !counts(S, h, k)`.
  - `weekStreak` et `weekBest` comparent chaque semaine à `weekWant` et sautent une semaine qui vise 0.
  - `recap`, `year` et `insights` utilisent `counts` pour les étagères, la santé, la série et le pourcentage du jour.
  - `score` utilise `weekWant` (une habitude qui vise 0 n'entre pas dans la moyenne).
  - Le bonus « toutes les habitudes » de `coins` compare au nombre d'habitudes vivantes.
  - `dueHabits` des rappels part de `liveHabits(S, k)`.
- [ ] **Step 4 :** lancer `npm test`. Résultat attendu : tout passe.
- [ ] **Step 5 :** commit `Habitudes en vacances : séries, scores, bilans et rappels`.

### Task 3 : le parasol dans l'interface

**Files :**
- Modify :
  - `app/src/components/icons.js` (`UmbrellaIcon`) ;
  - `app/src/components/HabitName.js` ;
  - `app/src/components/today.js` (`DayHabits`, `HabitGrid`) ;
  - `app/src/screens/Week.js`, `app/src/screens/Today.js` (résumé « Fait a sur b ») ;
  - `app/src/components/DayPanel.js` ;
  - `app/src/lang/en.js`, `app/src/lang/ru.js`.

**Interfaces :**
- Consumes : `pausedNow`, `isPaused`, `liveHabits` et `togglePause` de la Task 1.
- Produces : `UmbrellaIcon({ size, color })`, le parasol de plage en SVG avec un mât et une toile à 3 pans, dans le style des icônes existantes.

- [ ] **Step 1 : le menu « ⋯ ».** Il montre crayon, parasol, poubelle.
  - Le parasol appelle `update((s) => togglePause(s, h.id, T))`, avec `T` passé en prop à `HabitName` depuis `DayHabits` et `Week`.
  - Son libellé d'accessibilité est « Mettre {x} en vacances » ou « Reprendre {x} ».
  - Quand l'habitude est en pause, le bouton est en couleur `C.acc`.
- [ ] **Step 2 : l'écran Jour.**
  - Les habitudes en pause aujourd'hui (et non cochées) passent en bas, grisées (opacité 0,5). Un parasol et « En vacances » remplacent le rond, et l'appui ne coche rien.
  - Le compteur « a / b » et le résumé « Fait a sur b » utilisent `liveHabits`.
- [ ] **Step 3 : l'onglet Semaine et la grille.** Un jour en pause et non coché montre un petit parasol (`UmbrellaIcon` de 14 px, couleur `C.mu`) à la place du rond, et ne se coche pas. Les totaux utilisent `liveHabits`.
- [ ] **Step 4 :** ajouter les traductions anglaises et russes de « En vacances », « Mettre {x} en vacances » et « Reprendre {x} ».
- [ ] **Step 5 : vérifier.**
  - `npm test` passe, et le bundle web se construit (`curl` sur `index.bundle`, réponse 200).
  - Sur `http://localhost:8081/?annee`, mettre « Lecture » en vacances : elle passe en bas, grisée, avec le parasol, et le compteur baisse de 1. Rappuyer la remet comme avant.
- [ ] **Step 6 :** commit `Habitudes : bouton parasol pour mettre en vacances`.
