# Fusionner lors d'un conflit de synchro — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** quand les deux appareils ont changé depuis le dernier échange, réunir les deux versions au lieu de demander laquelle garder.

**Architecture:** une règle pure `merge3(base, here, there)` (`src/merge.js`, sans import) fait la fusion à trois. `src/sync.js` garde une copie de la dernière version échangée (`newday.sync.base`) et l'utilise en cas de conflit ; sans copie valable, la fenêtre de choix actuelle reste.

**Tech Stack:** Expo / React Native Web, AsyncStorage, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-fusion-synchro-design.md`

## Global Constraints
- Clé AsyncStorage de la copie commune : `newday.sync.base` (JSON des données complètes).
- Copie valable seulement si `copie.u === cfg.base` (sinon : fenêtre de choix, comme aujourd'hui).
- Égalité de valeurs : comparaison par `JSON.stringify`.
- Conflit sur une même valeur : le côté au plus grand `u` gagne (égalité : `here`).
- `u` du résultat : `Math.max(Date.now(), here.u, there.u) + 1` — posé par sync.js, pas par merge3 (merge3 reste pure : il pose `u = max(here.u, there.u) + 1`).
- Pas de nouveau texte affiché (donc pas de traduction).

## Review Focus
- Habitude cochée d'un côté et décochée (présente dans la base) de l'autre pour le même jour : décochée gagne pour l'élément retiré, cochée gagne pour l'élément ajouté (ensembles : ajouts ∪, suppressions respectées).
- Tâche supprimée d'un côté et cochée de l'autre : l'élément modifié d'un côté et supprimé de l'autre est **gardé** (le changement l'emporte sur la suppression, pour ne pas perdre une action).
- Jour qui n'existe que d'un côté (`d['2026-12-17']` absent de la base) : gardé.
- Les deux côtés retirent chacun un événement différent de `ev[jour]` : la liste fusionnée est vide, la clé est omise (même convention que `removeEvent`). Test `ev vidé des deux côtés` dans la Task 1.
- Copie commune absente (appareil mis à jour, première synchro après mise à jour) : pas de plantage, fenêtre de choix.

---

### Task 1: règle de fusion

**Files:** Create `app/src/merge.js`, `app/scripts/merge.test.mjs`.

**Interfaces — Produces:** `merge3(base: object, here: object, there: object) -> object` (nouvel objet, n'altère pas les entrées).

Règles (récursives, par valeur `b` / `h` / `t`) :
1. `h ≡ t` → `h` ; `h ≡ b` → `t` ; `t ≡ b` → `h`.
2. Les deux sont des objets (non tableaux) → fusion clé par clé sur l'union des clés ; une clé absente vaut `undefined` ; résultat `undefined` → clé omise.
3. Les deux sont des tableaux dont tous les éléments sont des objets avec `id` → fusion par `id` : élément absent d'un côté et inchangé (≡ base) de l'autre → supprimé ; absent d'un côté mais modifié de l'autre → gardé (version modifiée) ; présent des deux côtés → `merge3` de l'élément. Ordre : celui de `here`, puis les nouveaux de `there`.
4. Les deux sont des tableaux (autres) → ensembles par `JSON.stringify` : résultat = éléments de `here` non retirés par `there` (présents dans base, absents de there) + éléments de `there` absents de `here` et de `base`. Ordre : `here` puis ajouts de `there`. Un tableau vide issu d'une fusion sous `ev` → clé omise.
5. Sinon (valeurs simples, types différents, l'un `undefined` et l'autre modifié) → côté gagnant selon `u` (ici `>=`).
Pour les règles 2 à 4, une base absente ou d'un autre type compte comme vide du même type (`{}` ou `[]`) : un même jour créé des deux côtés réunit les deux listes.
Racine : `u` du résultat = `max(here.u, there.u) + 1`.

- [ ] **Tests** (`scripts/merge.test.mjs`, données minimales `{u, d, m, t, h, ws, coins}`) :
  - `seul un côté change` : base `{u:1,m:{}}`, here `{u:2,m:{a:3}}`, there `{u:1,m:{}}` → `m` = `{a:3}`.
  - `coches des deux côtés réunies` : base `d:{k:['x']}`, here `d:{k:['x','y']}`, there `d:{k:['x','z']}` → `d.k` = `['x','y','z']`.
  - `décochage respecté` : base `d:{k:['x','y']}`, here `d:{k:['x']}`, there `d:{k:['x','y','z']}` → `['x','z']`.
  - `jour nouveau d'un seul côté gardé` : there ajoute `d['2026-12-17']` → présent.
  - `tâches fusionnées par id` : here ajoute `{id:'a'}`, there ajoute `{id:'b'}` → les deux, ordre `a` puis `b`.
  - `tâche supprimée ici, inchangée là-bas` → supprimée.
  - `tâche supprimée ici, cochée là-bas` → gardée, `x:true`.
  - `même tâche, champs différents` : here change `t` (texte), there change `x` → les deux changements.
  - `même valeur changée des deux côtés` : `coins.n` 10 → here 7 (u:5), there 12 (u:6) → 12 ; inverser les `u` → 7.
  - `séances ws réunies` : objets sans id ajoutés de chaque côté → les deux.
  - `ev vidé` : base `ev:{k:[e]}`, here `ev:{}`, there `ev:{k:[e]}` → `ev` = `{}`.
  - `ev vidé des deux côtés` : base `ev:{k:[e1,e2]}`, here `ev:{k:[e2]}`, there `ev:{k:[e1]}` → `ev` = `{}`.
  - `u du résultat` = `max + 1` ; les entrées ne sont pas modifiées (`deepEqual` avant/après).
- [ ] `cd app && npm test` → échec (module absent).
- [ ] Implémenter `merge3` dans `src/merge.js` (commentaires en français, style de `tasks.js`).
- [ ] `npm test` → tout passe.
- [ ] Commit `Synchro : règle de fusion à trois`.

### Task 2: brancher la fusion dans la synchro

**Files:** Modify `app/src/sync.js`, `app/README.md` (section Synchroniser : la phrase « l'app demande lesquelles garder » devient la fusion ; la fenêtre ne reste qu'au premier branchement).

**Interfaces — Consumes:** `merge3` (Task 1), `normalize` (store.js), `replace(n, true)`.

- [ ] Constante `BASE_KEY = 'newday.sync.base'`. Copie en mémoire `baseRef` (lue au démarrage avec `SYNC_KEY`) ; `saveBase(S)` met à jour la ref et AsyncStorage ; `save(null)` (déconnexion) efface aussi la copie.
- [ ] Appeler `saveBase` partout où `base` change : `push` (données envoyées), `pull` (données reçues), branche `lu === ru` (données locales), création du Gist (`connect`, cas `missing`), `resolve`.
- [ ] Dans `sync`, cas `lu > base && ru > base` : si `baseRef.current && baseRef.current.u === c.base` → `m = normalize(merge3(baseRef.current, local, remote))`, `m.u = Math.max(Date.now(), m.u)`, `replace(m, true)`, `await push(c, m)` ; sinon `setConflict(remote)` (inchangé).
- [ ] Mettre à jour le commentaire d'en-tête de `sync.js` (« les deux ont changé : on fusionne ; sans version commune connue, on demande »).
- [ ] Vérifier : `npm test` passe ; `npx expo export --platform web` construit sans erreur (sans lancer `npm run site`).
- [ ] Vérification manuelle dans le navigateur (`npx expo start --web`, deux profils) si possible ; sinon le dire.
- [ ] Commit `Synchro : fusionne les deux appareils au lieu de demander`.
