# Design « Univers » : fichiers de référence

Cette branche sert seulement à transmettre les fichiers. Ne pas la fusionner dans `main`.

- `maquettes/` : ce qu'il faut obtenir. `univers.webp` montre les 5 écrans, `meteo.webp` les 6 autres météos. Écrans de 412 × 892 points, images au double.
- `images/foret-*.webp` : la forêt dans ses 7 météos (824 × 1000), même cadrage, sans pluie, neige qui tombe, éclair, étoiles ni lune : l'app les ajoute.
- `images/masque-ciel.webp` : blanc = ciel, noir = arbres proches. Même cadrage. La lune, les étoiles et l'éclair passent derrière les arbres grâce à lui.
  Dans la maquette, la lune est centrée en (600, 220), rayon 92, dans ce cadrage.
- `images/noyer, cotele, feutre, ecossais` : les matières, en 824 × 824, affichées sur 412 points. Noyer, côtelé et feutre se répètent sans raccord visible.
- `polices/` : Young Serif (titres) et Alegreya Sans (textes), licence OFL, caractères latins seulement.
- `reference/maquette.html` et `maquette.py` : couleurs, tailles et tracés SVG des maquettes (pétales, fleurs, rosace, icônes, tampons). À lire, pas à reprendre tel quel.
- `reference/meteo.py` : comment la pluie, la neige, l'éclair et la lune ont été dessinés.

Dans les maquettes, le chat et la pièce ont été retouchés à la main. Dans l'app, ils viennent du moteur 3D.
