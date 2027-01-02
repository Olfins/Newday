// Les matières du design « Univers » (bois de noyer, velours côtelé, feutre, tissu écossais) et la forêt. Hors du web : leurs couleurs seules.
// Sur le web (matieres.web.js) : des images à part, dans public/univers.
import { FILES } from './etoffe.js';

export { FILES };
export const src = () => null;
export const wearFonts = () => {};
// Le style d'une matière posée sur une surface. veil : un dégradé par-dessus (texte CSS) ; size : la largeur d'un carreau de matière.
export const mat = (name) => ({ backgroundColor: FILES[name] });
