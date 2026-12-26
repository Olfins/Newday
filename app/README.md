# Newday (version React Native)

Agenda et traqueur d'habitudes, fait avec **Expo** (React Native).
Un seul code pour iPhone, Android et le web.

## Tester sur ton téléphone

1. Installe **Node.js** (version LTS) sur ton ordinateur : https://nodejs.org
2. Installe l'app gratuite **Expo Go** sur ton téléphone (App Store ou Play Store).
3. Dans un terminal, va dans ce dossier puis lance :

   ```bash
   cd app
   npm install
   npx expo start
   ```

4. Un QR code s'affiche. Scanne-le avec l'appareil photo (iPhone) ou avec Expo Go (Android).
   Ton téléphone et ton ordinateur doivent être sur le même Wi-Fi.

## Tester dans le navigateur

```bash
cd app
npx expo start --web
```

## Où est quoi

- `App.js` : l'en-tête, les onglets et le choix de l'écran.
- `src/screens/` : les écrans des 4 onglets : Jour (aujourd'hui), Semaine, Calendrier (avec les progrès en anneaux façon diapositives, dans `Progress.js`) et Bonsaï.
- `src/components/` : les morceaux réutilisés (cartes, boutons, détail d'un jour, agenda).
- `src/store.js` : les données et leur enregistrement sur l'appareil (chaque modification note son heure dans `u`).
- `src/sync.js` et `src/components/SyncCard.js` : la synchronisation entre appareils avec un Gist GitHub secret (voir plus bas).
- `src/stats.js` : le calcul des séries, records et pourcentages.
- `src/ics.js` : la lecture d'un agenda au format `.ics` (14 prochains jours). `src/agenda.js` : l'abonnement par lien iCal secret (gardé sur l'appareil, relu à l'ouverture au plus une fois par heure ; règles dans `src/calurl.js`). Dans l'app installée, l'agenda est lu directement ; sur le site, Google, Outlook et iCloud refusent d'être lus par une page web (pas d'en-tête CORS), donc la lecture passe par le relais Newday (`src/relay.js`, dossier `relay/` du dépôt), qui ne garde rien.
- `src/theme.js` : les couleurs (toujours sombres, pas de mode clair), les designs au choix « Prestige » (par défaut) (noir onyx, émeraude, or champagne, titres en Newsreader / Didot) « Chrome » (noir graphite, chrome poli, titres en Jost / Futura) et « Cognac » (brun espresso, cuir cognac, ambre, crème et or, titres en Cormorant Garamond / Baskerville), et le thème de saison « Noël » (sapin, rouge et or ; dans `src/components/Snow.js` : flocons en deux plans, petits derrière les cartes et gros flocons et cristaux devant, jamais sur la barre d'onglets ; une congère différente posée en haut de chaque carte, avec des glaçons sur les grandes cartes ; de la neige posée sur la barre d'onglets et sur le bonsaï), choisis avec `src/components/PalettePicker.js`.
- `src/components/today.js` : les cartes de l'écran Aujourd'hui (habitudes, salle, humeur, tâches, programme). La clochette d'une tâche programme un rappel (premier rappel, puis répétition toutes les 1, 2 ou 4 heures entre 8 h et 22 h tant que la tâche n'est pas cochée) ; il est gardé dans la tâche (`r: { at, ev }`).
- `src/components/QuickAdd.js` : la fenêtre du bouton + (en haut à droite de chaque écran).
- `src/components/pickers.js` : la roue des heures et le calendrier façon iPhone.
- `src/exams.js` : les règles des examens (ajouter, corriger, supprimer, trier) ; l'heure est facultative (champ `s`), et un examen passé garde sa date, parce qu'il a déjà rapporté ses pièces. `src/components/ExamSheet.js` : la fenêtre « Modifier l'examen », qui s'ouvre en touchant un examen partout où il apparaît (petit crayon).
- `src/bonsai/` : le bonsaï et sa bibliothèque. Règles de croissance, de santé et des étagères dans `growth.js`, dessin de l'arbre, des pots et des sellettes dans `Bonsai.js`, la pièce et ses livres dans `Library.js`, catalogue de la boutique dans `items.js`, boutique dans `Shop.js`, pièces dans `coins.js`, minuteur dans `Pomodoro.js`.
- Style des dessins du bonsaï et des pièces : gouache « lofi » (aplats mats, bords peints, trait d'encre décalé, grain, une seule lumière), sans dégradé ni hasard ; les formes viennent de `src/bonsai/lofi.js` (testé dans `scripts/lofi.test.mjs`) et des gestes communs de `src/bonsai/LofiSvg.js`. En développement, sur le web, `http://localhost:8081/?galerie` (avec `&theme=noel`, `&theme=chrome`…) montre toutes les variantes d'un coup pour les vérifier.
- `src/components/discipline.js` : les cartes « lock in » : citation stoïque du jour (textes dans `src/quotes.js`), sommeil, score de la semaine et bilan du dimanche (calcul dans `src/score.js`), défis de discipline (catalogue et règles dans `src/challenges.js` ; chaque défi réussi débloque un pot ou un feuillage spécial marqué `ch` dans `items.js`).
- `src/components/Rings.js` : les anneaux de statistiques et les diapositives de l'onglet Calendrier.
- `src/i18n.js` : les langues (français, russe, anglais). L'app suit la langue du téléphone, et le bouton FR / RU / EN à côté de la pastille des couleurs permet d'en changer. Les textes restent écrits en français dans le code, entourés de `t('…')` ; leurs traductions sont dans `src/lang/ru.js` et `src/lang/en.js` (clé = le texte français). Un texte sans traduction s'affiche en français.
- `src/reminders.js` : les rappels (habitudes pas encore cochées, examens qui approchent, fin du pomodoro, tâches avec une clochette) et leurs réglages, gardés sur l'appareil (clé `newday.notif`). Le jour J, un examen qui commence avant l'heure du rappel, ou à la même heure, est annoncé une heure avant. La carte de réglages est `src/components/RemindersCard.js`, dans la page Réglages. Sur iPhone et Android, `src/notify.native.js` programme de vraies notifications (expo-notifications) qui arrivent même app fermée. Sur le site, `src/notify.web.js` envoie la liste au relais Newday, qui envoie chaque rappel à l'heure par Web Push (à la minute près), même page fermée, puis l'efface ; sans relais (hors ligne, navigateur sans Web Push), des minuteurs dans la page prennent le relais tant qu'elle reste ouverte. Sur iPhone, le site doit être ajouté à l'écran d'accueil pour avoir les notifications.
- `src/components/Settings.js` : la page Réglages (roue dentée en haut à droite) : design et langue, agenda (`AgendaCard.js`), rappels (`RemindersCard.js`), synchronisation (`SyncCard.js`) et sauvegarde (`BackupCard.js`).
- `src/layout.js` : l'ordre des cartes de l'écran Jour et celles qui sont masquées (`S.lay`, synchronisé), réglés dans Réglages > Écran Jour (`src/components/DayLayoutCard.js`) ou avec le bouton « Personnaliser cet écran ». Deux petites cartes qui se suivent (salle, humeur, sommeil, score) partagent une ligne.
- `src/tasks.js` : chaque tâche a un identifiant stable (`id`) ; coche, suppression et rappel visent la tâche par son identifiant.
- `src/components/Intro.js` : la visite en trois écrans au premier lancement, seulement pour un nouvel utilisateur (clé `newday.intro`).
- `src/backup.js` : la sauvegarde (fichier ou menu Partager, date de la dernière sauvegarde) et la demande de stockage persistant au navigateur. `src/nudge.js` décide quand l'écran Jour affiche le rappel de sauvegarde (`src/components/BackupBanner.js`) : sans synchro, après 14 jours sans sauvegarde, « Plus tard » le cache 7 jours. Sur iPhone dans Safari, le même endroit conseille d'ajouter Newday à l'écran d'accueil.
- Tests : `npm test` (règles pures, dans `scripts/*.test.mjs`).
- `src/gym/` : le module Salle (programmes dans `programs.js`, séance en cours dans `GymModule.js`, silhouette des muscles dans `Figure.js`).

## Reprendre tes données de l'ancienne version

Dans l'ancienne app : onglet **Progrès**, carte **Sauvegarde**, bouton **Générer**.
Colle le texte obtenu dans la carte **Sauvegarde** de la nouvelle app (roue dentée ⚙ en haut à droite, page **Réglages**), puis **Restaurer**.

## Synchroniser téléphone et ordinateur

Roue dentée ⚙ en haut à droite, page **Réglages**, carte **Synchronisation**. C'est gratuit et passe par ton compte GitHub :

1. Bouton **Comment faire ?**, puis **Créer une clé sur GitHub**. Choisis « No expiration », laisse seulement la case `gist`, puis **Generate token**.
2. Colle la clé (`ghp_…`) dans la carte et touche **Activer la synchro**. L'app crée un Gist secret `newday.json` avec tes données.
3. Pour ajouter un autre appareil : dans Réglages, carte Synchronisation, touche **Ajouter un appareil** et scanne le QR code avec l'appareil photo de l'autre appareil (ou copie le lien et colle-le dans sa carte Synchronisation). Le lien contient la clé après `#sync=` (jamais envoyé au serveur) ; l'app l'efface de l'adresse dès qu'elle l'a lu (`src/synclink.js`). Coller la même clé à la main marche toujours.

Ensuite, chaque changement part tout seul quelques secondes après, et l'app regarde l'autre appareil à l'ouverture, au retour sur l'app et toutes les 2 minutes.
Si les deux appareils ont changé sans se synchroniser (par exemple hors connexion), l'app demande lesquelles garder.
La clé reste sur l'appareil ; elle ne donne accès qu'à tes Gists. Le Gist secret n'est pas listé publiquement, mais toute personne qui aurait son lien pourrait le lire.

## Mettre le site en ligne

`npm run site` construit la version web et la copie à la racine du dépôt (pour https://olfins.github.io/Newday/).
Il reste à faire un commit et un push sur `main`. L'ancienne version reste dans `old/`.
