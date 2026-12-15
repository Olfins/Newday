# Bilan de la semaine, dans le monde du bonsaï

## Pourquoi
Chaque dimanche, un moment agréable qui résume la semaine et donne envie d'attaquer la suivante. Ce n'est pas un tableau de chiffres. Le bilan doit avoir un lien visuel clair avec le bonsaï.

## Ce qui existe
- `WeekReview` (`components/discipline.js`) : une carte sur l'écran Jour, affichée le dimanche (semaine en cours) et le lundi (semaine passée) tant qu'elle n'est pas fermée (`reviewWeek`, `closeReview` dans `score.js`). Elle contient le score sur 100, le détail du score, un point fort et un point à travailler.
- Le score de la semaine (`weekScore`), le bonsaï seul (`TreeArt` avec un ensō), sa croissance (`growthOf`, `STAGES`, `bricks`) et la couleur des livres (`bookColor`).
- Les données de chaque jour :
  - `S.d[k]` : les habitudes faites ;
  - `S.m[k]` : l'humeur, de 1 à 5 ;
  - `S.sl[k]` : les heures de sommeil de la nuit **avant** le jour k ;
  - `gymDone(S, k)` : une séance de salle ce jour-là ;
  - `S.off[k]` : un jour off.

## Approches
1. **Écran plein qu'on fait défiler, ouvert depuis une carte d'invitation.** *Choisi.* Il marche pareil sur le site et sur téléphone, et le code existant ouvre déjà des pages pleines de la même façon (`Settings`).
2. Des pages à faire glisser, une par thème. Plus spectaculaire, mais plus de code, et c'est pénible avec une souris sur le site.
3. Garder la carte et l'enrichir. Elle serait trop chargée sur l'écran Jour, et ce ne serait pas l'« écran » demandé.

## Conception (validée par le propriétaire)
- **Carte d'invitation**, à la place de `WeekReview`, avec les mêmes jours d'affichage et le même « Fermer » :
  - un petit bonsaï, « Ton bilan de la semaine est prêt » et le score ;
  - les boutons [Voir le bilan] et [Fermer].
- **Écran « Bilan »**, une page pleine qui défile, dans cet ordre :
  1. **En-tête :** le bonsaï avec son ensō. Son feuillage montre la santé de la semaine (moyenne des habitudes cochées sur les jours qui comptent). En dessous viennent la phrase du score en italique (comme la légende de l'onglet Bonsaï), le score sur 100 et l'écart avec la semaine d'avant.
  2. **Croissance :** les briques gagnées cette semaine et l'étape actuelle, avec ce qui reste avant la suivante. Si le bonsaï a changé d'étape pendant la semaine, l'app le célèbre.
  3. **Habitudes en étagères :** une étagère par habitude, avec un livre par fois où elle a été faite (couleurs de la bibliothèque) et des places vides pour ce qui était visé.
  4. **Humeur :** les 7 jours, du lundi au dimanche (un visage par jour, vide si l'humeur n'est pas notée).
  5. **Sommeil :** la moyenne et le nombre de nuits notées. **Salle :** le nombre de séances.
  6. **« Ce que ton bonsaï a remarqué » :** de 0 à 3 liens, chacun marqué d'une feuille.
- **Onglet Semaine :** un bouton « Voir le bilan » pour la semaine affichée, dès qu'elle a des données. On peut ainsi relire les bilans passés.

## Les liens (`src/insights.js`, sans import, testé)
- Fenêtre : les 28 derniers jours jusqu'à la fin de la semaine du bilan, jours off exclus.
- Un lien ne s'affiche que s'il y a au moins 3 jours de chaque côté et un vrai écart :
  - au moins 0,5 h pour le sommeil ;
  - au moins 0,5 point pour l'humeur (sur 5) ;
  - au moins 15 points de pourcentage pour les habitudes.
- Les cinq liens possibles :
  1. **Salle → sommeil :** la nuit après un jour de salle (`sl[k+1]`) comparée aux autres nuits.
  2. **Habitudes → humeur :** l'humeur des jours où au moins 75 % des habitudes sont faites, comparée à celle des jours sous 50 %.
  3. **Sommeil → humeur :** l'humeur après une nuit de 7 h ou plus, comparée à celle après une nuit plus courte.
  4. **Salle → humeur :** l'humeur des jours de salle, comparée à celle des autres jours.
  5. **Sommeil → habitudes :** les habitudes faites après une nuit de 7 h ou plus, comparées à celles après une nuit plus courte.
- Les liens sont triés par force (l'écart rapporté au seuil), et l'app en garde au plus 3. Chaque phrase existe dans les deux sens, par exemple « de plus » et « de moins ».
- Sans assez de données, l'app affiche une phrase douce : « Continue à noter ton humeur et ton sommeil : ton bonsaï trouvera des liens. »

## Hors du champ
- Pas de notification le dimanche : les rappels existent déjà.
- Pas de partage en image.
- Le calcul du score ne change pas.

## Laissé au constructeur
Les tailles, les espacements et le dessin exact des livres et de la feuille, en restant dans le style de l'onglet Bonsaï (couleurs du thème `C`, `C.serif` en italique pour les légendes).

## Avant la mise en ligne
Le propriétaire veut voir le visuel en local d'abord.
