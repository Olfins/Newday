# Protéger les données — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** demander un stockage persistant, rappeler de sauvegarder sur l'écran Jour, prévenir les utilisateurs Safari non installés.

**Architecture:** une règle pure (`src/nudge.js`, sans import) décide si le bandeau s'affiche ; `src/backup.js` regroupe la sauvegarde (fichier / partage / presse-papiers), la date de dernière sauvegarde et `askPersist()` ; `src/components/BackupBanner.js` affiche le bandeau et le message iPhone en haut de l'écran Jour.

**Tech Stack:** Expo / React Native Web, AsyncStorage, `node --test` pour la règle pure.

**Spec:** `docs/superpowers/specs/2026-12-15-proteger-donnees-design.md`

## Global Constraints
- Seuil : 14 jours depuis la dernière sauvegarde ; « Plus tard » masque 7 jours.
- Jamais de bandeau quand la synchro est active (`sync.on`).
- Clés AsyncStorage : `newday.lastBackup` (existante), `newday.backupSnooze`, `newday.iosHint`.
- Textes en français dans `t('…')`, traduits dans `lang/en.js` et `lang/ru.js`.

## Review Focus
- Jamais sauvegardé (`last = 0`) : bandeau seulement si le suivi a commencé il y a ≥ 14 jours (`S.tree.since`), sinon un nouvel utilisateur serait harcelé le premier jour.
- Partage annulé sur iPhone (`cancel`) : la date de sauvegarde ne doit pas changer.
- Sauvegarde faite depuis la carte Sauvegarde : le bandeau doit disparaître (même clé `newday.lastBackup`, relue au retour sur l'écran Jour).
- App installée (standalone) ou app native : pas de message iPhone.
- `navigator.storage` absent : aucune erreur.

---

### Task 1: règle du bandeau

**Files:** Create `app/src/nudge.js`, `app/scripts/nudge.test.mjs` ; Modify `app/package.json` (script `"test": "node --test scripts/"`).

**Interfaces — Produces:** `backupNudge({ syncOn, last, snoozeUntil, since, now }) -> null | { days: number | null }` (`days` = jours depuis la dernière sauvegarde, `null` = jamais sauvegardé). `since` = date `YYYY-MM-DD` du début du suivi.

- [ ] Tests : synchro active → null ; last il y a 20 j → `{days: 20}` ; last il y a 5 j → null ; snoozeUntil > now → null ; last=0 et since il y a 30 j → `{days: null}` ; last=0 et since il y a 3 j → null.
- [ ] `npm test` échoue, implémenter, `npm test` passe.

### Task 2: sauvegarde partagée et stockage persistant

**Files:** Create `app/src/backup.js` ; Modify `app/src/screens/Progress.js` (utilise `backup.js`), `app/App.js` (appelle `askPersist()` une fois).

**Interfaces — Produces:** `LAST_KEY`, `getLast(): Promise<number>`, `markSaved(): Promise<number>`, `saveFile(json): Promise<'shared'|'downloaded'|'cancel'>` (déplacé depuis Progress.js), `askPersist(): Promise<void>` (web seulement, silencieux).

- [ ] Déplacer `saveFile` et `LAST_KEY`, carte Sauvegarde inchangée à l'usage ; vérifier que le bundle web compile.

### Task 3: bandeau et message iPhone

**Files:** Create `app/src/components/BackupBanner.js` ; Modify `app/src/screens/Today.js` (en tête, au-dessus du résumé), `app/src/lang/en.js`, `app/src/lang/ru.js`, `app/README.md`.

**Interfaces — Consumes:** `backupNudge`, `getLast`, `markSaved`, `saveFile`, `sync.on`.

- [ ] Bandeau : « Ta dernière sauvegarde date de {n} jours. » / « Tu n'as encore jamais sauvegardé tes données. », boutons [Sauvegarder] (web : `saveFile` ; natif : copie presse-papiers) et [Plus tard].
- [ ] Message iPhone (web, iPhone/iPad, pas standalone, pas déjà fermé) : « Ajoute Newday à l'écran d'accueil pour que Safari n'efface pas tes données. » + fermer.
- [ ] Vérifier dans le navigateur, construire le site, commit, push.
