// Les étapes du chat. Les seuils sont ceux de src/bonsai/growth.js (0 à 420 habitudes cochées) ; elles ne reculent jamais.
export const STAGES = ['Chaton', 'Petit curieux', 'Jeune explorateur', 'Bon compagnon', 'Chat malin', 'Grand chat', 'Mini-boss'];
// Elles se regroupent en quatre âges, qui donnent son allure (grow.js), ses phrases (speech.js) et le rythme de ses gestes.
export const AGES = ['chaton', 'jeune', 'adulte', 'boss'];
// L'âge de l'étape st (0 à 6) ; sans étape connue, celui du chat de toujours, le « Bon compagnon ».
export const ageOf = (st) => AGES[STAGES[st] ? st >> 1 : 1];
