# Bilan de la semaine (bonsaï) : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un écran « Bilan » plein, dans le style du bonsaï, ouvert depuis une carte d'invitation le dimanche et le lundi, et depuis l'onglet Semaine.

**Architecture :**
- Deux modules purs, sans import et testés avec `node --test` :
  - `src/recap.js` : les chiffres de la semaine ;
  - `src/insights.js` : les liens.
- Un composant `src/components/WeekRecap.js` : la page pleine (Modal) et la carte d'invitation.
- `Today.js` et `Week.js` ouvrent la page.

**Tech Stack :** Expo / React Native (et web), react-native-svg, `node --test`.

**Spec :** `docs/superpowers/specs/2026-12-15-bilan-semaine-design.md`

## Global Constraints
- Les textes sont en français, entre `t()` / `tn()`, avec leur traduction dans `src/lang/en.js` et `src/lang/ru.js`.
- `S.sl[k]` est la nuit **avant** le jour k.
- Les jours off sont toujours exclus.
- Les seuils d'un lien :
  - au moins 3 jours de chaque côté ;
  - un écart d'au moins 0,5 h pour le sommeil, 0,5 point pour l'humeur et 15 points de pourcentage pour les habitudes.
- Fenêtre de 28 jours ; au plus 3 liens.
- Pas de mise en ligne avant que le propriétaire ait vu l'aperçu local.

## Review Focus
- **Semaine sans aucune donnée :** pas de carte, et la page affiche un état vide sans planter.
- **Habitude supprimée** dont l'id reste dans `S.d` : elle ne compte ni en livre ni en brique de la semaine.
- **Semaine en cours un dimanche :** seuls les jours jusqu'à aujourd'hui comptent.
- **Lien sur un jour de salle sans nuit notée le lendemain :** ce jour est ignoré.
- **Habitude à 3 fois par semaine :** elle vise 3 livres, pas 7.

---

### Task 1 : `src/recap.js` (chiffres de la semaine)

**Files :**
- Create : `app/src/recap.js`
- Test : `app/scripts/recap.test.mjs`

**Interfaces :**
- Produit `weekRecap(S, mon, T, opts)`.
  - `opts = { gym: (S, k) => bool, stages: [{ n, at }] }` : ces deux éléments sont injectés pour que le module reste sans import.
  - Retour :
    `{ days: string[], shelves: [{ id, n, done, want }], moods: (number|0)[7], sleepAvg, nights, gym, bricks, before, after, health }`
  - `before` et `after` sont les numéros d'étape avant et après la semaine.
  - Retourne `null` si aucune habitude n'est faite, ni humeur, ni sommeil, ni salle.

- [ ] **Step 1 :** écrire les tests.
  - `want` vaut `max(1, round(w*jours/7))`.
  - Un id d'habitude supprimée est ignoré.
  - `moods` a 7 cases, avec 0 sans humeur.
  - Le dimanche, seuls les jours ≤ T comptent.
  - Le résultat vaut `null` sans données.
  - `before` est plus petit que `after` quand un seuil d'étape est franchi pendant la semaine.
- [ ] **Step 2 :** `npm test` échoue (module absent).
- [ ] **Step 3 :** écrire `weekRecap`.
  - Les jours sont `mon..mon+6`, ≤ T et pas off.
  - `bricks` compte les habitudes encore existantes cochées ces jours-là.
  - Le total avant la semaine compte toutes les briques des dates `< mon`.
  - `health` est la moyenne des habitudes cochées par jour.
- [ ] **Step 4 :** `npm test` passe.

### Task 2 : `src/insights.js` (liens)

**Files :**
- Create : `app/src/insights.js`
- Test : `app/scripts/insights.test.mjs`

**Interfaces :**
- Produit `insights(S, end, opts)`, avec `opts = { gym, days: 28, addDays }`.
- Retour : `[{ id, dir: 1 | -1, a, b, gap }]`.
  - `id` vaut `'gymSleep' | 'habitsMood' | 'sleepMood' | 'gymMood' | 'sleepHabits'`.
  - `a` et `b` sont les moyennes des deux groupes.
  - Le tableau est trié par `gap / seuil` décroissant, avec au plus 3 éléments.

- [ ] **Step 1 :** écrire les tests.
  - Salle les jours pairs, nuit suivante 8 h contre 6,5 h sinon : donne `gymSleep` avec `dir 1` et `a - b = 1.5`.
  - Avec seulement 2 jours de salle : pas de `gymSleep`.
  - Avec un écart de 0,3 h : pas de lien.
  - Le résultat contient au plus 3 liens.
  - Les jours off sont ignorés.
- [ ] **Step 2 :** les tests échouent.
- [ ] **Step 3 :** écrire `insights` en suivant les définitions des 5 liens de la spec.
- [ ] **Step 4 :** les tests passent.

### Task 3 : page Bilan et carte d'invitation

**Files :**
- Create : `app/src/components/WeekRecap.js`
- Modify :
  - `app/src/screens/Today.js` : la carte `review` devient `RecapInvite` ;
  - `app/src/screens/Week.js` : ajouter le bouton « Voir le bilan » ;
  - `app/src/lang/en.js` et `app/src/lang/ru.js`.

**Interfaces :**
- Consomme `weekRecap`, `insights`, `weekScore`, `gradeOf` et `closeReview` (`score.js`), `TreeArt` (`bonsai/Bonsai.js`), `growthOf` et `STAGES` (`bonsai/growth.js`), `setupOf` (`bonsai/items.js`), `bookColor` (`bonsai/Library.js`), `Face` (`components/icons.js`) et `gymDone` (`store.js`).
- Produit :
  - `export default function WeekRecap({ visible, onClose, S, T, mon })` : la page pleine ;
  - `export function RecapInvite({ S, update, T, mon, onOpen })` : la carte.

- [ ] **Step 1 :** écrire `WeekRecap`, avec les sections de la spec dans l'ordre :
  - en-tête : TreeArt + ensō, `health` de la semaine, phrase en `C.serif` italique, score et écart ;
  - croissance ;
  - étagères : un livre par `done`, une place vide jusqu'à `want` ;
  - humeur : 7 `Face` ;
  - sommeil et salle ;
  - liens, chacun avec une feuille SVG ;
  - bouton Fermer.
- [ ] **Step 2 :** écrire `RecapInvite`, puis le brancher dans `Today.js` à la place de `WeekReview`, et ajouter le bouton dans `Week.js`.
- [ ] **Step 3 :** ajouter les traductions.
- [ ] **Step 4 :** vérifier.
  - `npm test` passe.
  - Lancer l'aperçu web avec 4 semaines de données de test, ouvrir le bilan depuis l'écran Jour un dimanche et depuis l'onglet Semaine, prendre des captures.
  - Le tour de tous les onglets ne montre aucune erreur.
- [ ] **Step 5 :** montrer l'aperçu au propriétaire. La mise en ligne (`npm run site`, commit, push) ne se fait qu'après son accord.
