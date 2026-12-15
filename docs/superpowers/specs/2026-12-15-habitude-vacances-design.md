# Mettre une habitude en vacances

## Pourquoi
Un jour off met toute la journée en pause. Le propriétaire veut pouvoir mettre **une seule habitude** en pause (blessure, voyage, examen…), sans perdre sa série ni faire baisser ses statistiques, pendant que les autres habitudes continuent.

## Approches
- **A. La pause dure jusqu'à ce qu'on la retire.** *Choisie par le propriétaire.* Un seul geste pour la mettre, un seul pour la retirer.
- B. La pause s'arrête à une date choisie. C'est plus précis, mais il faut un écran de plus pour saisir la date.

## Conception (validée par le propriétaire)
- **Menu « ⋯ » d'une habitude** (`components/HabitName.js`, écran Jour et onglet Semaine) : trois boutons, le crayon, un **parasol de plage** puis la poubelle. Le parasol met l'habitude en vacances à partir d'aujourd'hui. Si elle est déjà en vacances, il l'en sort à partir d'aujourd'hui.
- **Écran Jour :** l'habitude en vacances reste visible mais grisée. Un petit parasol et « En vacances » remplacent le rond à cocher, on ne peut pas la cocher, et elle passe en bas de la liste.
- **Onglet Semaine :** les jours où l'habitude était en pause montrent un petit parasol à la place du rond.
- **Règles :** pour cette habitude, un jour de pause compte comme un jour off.
  - Il ne casse pas la série, et il n'entre ni dans les pourcentages, ni dans le score de la semaine, ni dans la santé du bonsaï, ni dans les bilans.
  - Une habitude en vacances n'envoie pas de rappel.
- **Historique :** chaque habitude garde ses périodes de pause, `h.p = [[début, fin|null], …]`, dates « AAAA-MM-JJ ». La fin est exclue : la pause s'arrête le jour de la reprise, qui est donc un jour normal. `null` veut dire que la pause est en cours. Les semaines passées restent ainsi justes après la reprise. Le champ voyage avec la synchro et les sauvegardes, comme le reste de `S.h`.
- **Le jour même :** mettre une habitude en pause compte à partir d'aujourd'hui. Si elle était déjà cochée aujourd'hui, la coche est gardée.

## Hors du champ
- Les tâches « À faire » (elles n'ont pas de menu « ⋯ »).
- Choisir une date de fin (approche B).
- Mettre en pause un jour passé : la pause commence toujours aujourd'hui.

## Laissé au constructeur
- Le dessin du parasol, dans le style des icônes existantes (`components/icons.js`).
- Le détail de chaque calcul qui tient compte des jours off et doit maintenant aussi tenir compte des pauses par habitude.
