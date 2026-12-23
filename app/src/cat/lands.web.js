// Où trouver les paysages peints (views.js). Sur le web : des fichiers à part (public/pieces/land-…webp, tirés de pics.js
// par scripts/vignettes.mjs) ; seul celui qu'on regarde est chargé.
import { PIECES } from './sheets.js';
import { setLandSrc } from './views.js';

setLandSrc((id) => PIECES + 'land-' + id + '.webp');
