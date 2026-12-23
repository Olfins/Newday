// Où trouver les paysages peints (views.js). Hors du web, ils sont dans l'app (pics.js).
import { LAND } from './pics.js';
import { setLandSrc } from './views.js';

setLandSrc((id) => LAND[id]);
