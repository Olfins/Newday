// Le chat, seul, sur n'importe quel écran. Sur le web il est en volume (Cat.web.js) ; ailleurs, c'est le dessin à plat.
// look : son allure (catalog.js) ; state : { stage (son étape, now.js), pose ('front', 'sleep'), mood, care, weight, wear, wave (il fait coucou), cup,
// work (ce qu'il fait à sa table, work.js) } ; size : sa hauteur en points ; view : le cadrage (shots.js), sinon le chat entier ;
// head : seulement la tête ; label : le texte lu par le lecteur d'écran ; live : il bouge ; turn : on peut le tourner du doigt,
// et le caresser ; flat : ce qui le dessine à plat, si ce n'est pas CatFlat.js ; onReady() : son dessin est là.
import React from 'react';
import CatFlat from './CatFlat';

export const canTurn = () => false; // (à plat, il n'a que sa face)
export default function Cat({ flat: Flat = CatFlat, ...P }) { return <Flat {...P} />; }
