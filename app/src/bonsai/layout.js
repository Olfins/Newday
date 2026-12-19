// Mise en page du dessin du bonsaï (sans dessin) : la hauteur réservée à l'arbre au-dessus de la
// sellette. Une seule formule, utilisée par artBox (Bonsai.js) et par le récap de l'année.
// g : croissance (0 à 1) ; bud : la pousse du pomodoro (0 à 1), qui demande un peu plus de place.
export const treeHead = (g, bud = 0) => 40 + 118 * Math.pow(g, 0.85) + 34 + 14 * bud;

// La hauteur de la sellette, retrouvée depuis la hauteur totale H d'un artBox.
export const standHeightOf = (H, g, bud = 0) => H - treeHead(g, bud);
