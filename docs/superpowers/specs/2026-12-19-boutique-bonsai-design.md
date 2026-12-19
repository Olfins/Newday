# Boutique du bonsaï et identité de la pièce : conception (courte)

## Intention
Refaire la boutique du bonsaï et donner à la pièce une identité propre. Aujourd'hui certains achats abîment la pièce au lieu de l'embellir :
- la colonne de marbre (h 96) et la sellette haute (h 86) soulèvent l'arbre presque trois fois plus haut que le plateau de base (h 34) ; la pièce perd son charme ;
- le mur uni, le lambris et le papier rayé n'ont pas de couleur à eux : ils prennent la couleur du thème de l'app (`C.room`, mode clair), donc la pièce change avec le design choisi, ce qui n'est pas logique.

La boutique doit donner envie d'acheter : chaque objet doit s'essayer dans **sa** pièce avant l'achat, et tout ce qui se vend doit aller ensemble.

## Objectifs
- **Une pièce indépendante du thème** : un cabinet de lecture japonais du soir, émeraude nuit, bois sombre, lumière d'ambre, touches d'or. La pièce a sa propre palette fixe : le thème de l'app (couleurs, mode clair ou sombre) ne la change plus.
- **Chaque mur a ses propres couleurs** (fond, deuxième ton, motif). Le papier rayé a ses rayures à lui.
- **Sellettes à hauteur bornée** : aucune ne dépasse ~46 ; l'arbre reste toujours dans la même zone de la composition. Le marbre devient un socle bas et large en marbre veiné. La sellette haute devient plus basse.
- **Boutique en vitrine** :
  - en haut, un grand aperçu de la pièce de l'utilisateur ; toucher une carte y essaie l'objet en direct, sans l'acheter ;
  - des cartes plus riches : nom, courte phrase d'ambiance, prix, badges « Installé » / « Défi » ;
  - un bouton « Acheter et installer » avec une confirmation ;
  - fermer la boutique ou changer d'onglet rend la pièce telle qu'elle est installée.
- Les visuels suivent le langage lofi déjà fixé (`2026-12-19-bonsai-lofi-design.md`) : aplats mats, traits tremblés, grain, une seule lumière.

## Non-objectifs
- Changer les règles : prix, gains de pièces, défis, croissance.
- Toucher au reste de l'app.

## Anti-objectifs
- Un achat qui rend la pièce moins belle.
- Une pièce qui change quand on change le thème de l'app.
- Une boutique pressante (compte à rebours, promos) : elle reste calme.
- Du brillant, des dégradés, des couleurs saturées (le « style IA »).

## Contraintes
- react-native-svg, sur iPhone, Android et le web ; le bonsaï reste paramétrique.
- Les achats déjà faits restent valables : les identifiants (`stand:marbre`, `wall:raye`…) ne changent pas, seuls le dessin, la hauteur et les libellés changent.
- Chaque nouveau texte est traduit dans `lang/en.js` et `lang/ru.js`.

## Approches
1. **Retoucher seulement le marbre et le mur rayé** : rapide, mais la boutique reste une grille plate et la pièce sans identité. Écartée.
2. **Refaire la pièce et la boutique en SVG** (palette fixe de pièce, sellettes bornées, murs à couleurs propres, vitrine avec essayage) : **choisie**, validée par l'utilisateur.
3. **Images fixes** à la place du SVG : impossible à combiner avec la croissance et les milliers de combinaisons. Écartée.

## Décidé avec l'utilisateur
Le design ci-dessus tel que proposé : pièce « cabinet de lecture japonais du soir » indépendante du thème, sellettes bornées avec marbre bas et veiné, boutique en vitrine avec essayage, cohérence entre catégories.

## Laissé au constructeur (mes choix, à corriger au besoin)
- Valeurs exactes de la palette de pièce et de chaque mur.
- Deux murs ajoutés pour l'identité : « Papier washi » et « Enduit ocre ».
- Hauteurs exactes des sellettes (toutes ≤ 46).
- Texte des phrases d'ambiance (`desc` dans `items.js`).
- Méthode : prouver le style sur la pièce avec le marbre et le mur rayé (avant/après), puis l'étendre à la boutique.
