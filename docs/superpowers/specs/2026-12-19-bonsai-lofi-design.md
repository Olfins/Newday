# Bonsaï et pièces en style lofi : conception (courte)

## Intention
Redessiner tout l'univers du bonsaï (pièce, fenêtre, étagères, arbre, pots, sellettes, décos, boutique, pièce de monnaie et pluie de pièces) dans un style lofi « chill », fidèle à l'ambiance sombre émeraude et or de Newday, sans rien qui fasse dessin généré. Le bonsaï est la récompense des habitudes : on doit s'y attacher.

## Objectifs
- Un seul langage visuel : aplats mats à deux tons, contours légèrement tremblés comme tracés à la main, grain de papier fin, une seule lumière (lampe chaude) dans une nuit émeraude.
- Palette courte tirée de Prestige (nuit sarcelle, bois sombre, ambre de lampe, or doux) ; pots et feuillages gardent leur teinte, désaturée.
- Pièce de monnaie : disque d'or plat, feuille frappée en creux, sans chrome. Pluie de pièces plus lente et plus douce.
- Animations plus lentes et plus calmes.

## Non-objectifs
- Changer les règles du jeu (croissance, santé, prix, défis, boutique).
- Remplacer le dessin vivant par des images fixes.

## Anti-objectifs
- Dégradés brillants, lueurs, reflets « glossy », formes parfaitement lisses partout, couleurs saturées : c'est ce qui fait « IA ».

## Contraintes
- Le bonsaï est paramétrique (7 étapes, santé, 18 pots, 10 feuillages, sellettes, décos, heure du jour, un livre par habitude) en react-native-svg : il doit le rester, sur iPhone, Android et le web.

## Approches
1. **Images anidoodle (PNG) à la place du SVG** : très beau rendu, mais des milliers de combinaisons et plus de croissance. Écartée.
2. **Redessin en SVG avec la méthode d'anidoodle** (traits, matière, lumière) et quelques textures fixes (grain) : garde tout le jeu vivant. **Choisie.**

## Méthode
Prouver le style sur une seule image (la pièce avec le bonsaï, avant/après), la faire valider, puis l'étendre au reste.
