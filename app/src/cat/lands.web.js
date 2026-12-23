// Où trouver les paysages peints (views.js). Sur le web : des fichiers à part, dans public/pieces ; seul celui qu'on regarde
// est chargé. land-….webp : l'image entière (tirée de pics.js par scripts/vignettes.mjs) ; plan-….webp : la même, découpée en
// plans (scripts/art/plans.mjs).
import { PIECES } from './sheets.js';
import { setLandSrc } from './views.js';

setLandSrc((id, kind = 'land') => PIECES + kind + '-' + id + '.webp');
