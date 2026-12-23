// Où trouver les paysages peints (views.js). Sur le web : des fichiers à part, dans public/pieces ; seul celui qu'on regarde
// est chargé. land-….webp : l'image entière (tirée de pics.js par scripts/vignettes.mjs) ; plan-….webp : la même, découpée en
// plans (scripts/art/plans.mjs). Leur adresse finit par l'empreinte du fichier : une image repeinte a une autre adresse, et ni le
// navigateur ni la réserve hors connexion (public/sw.js) ne peuvent montrer l'ancienne à sa place.
import { PRINTS } from './prints.js';
import { PIECES } from './sheets.js';
import { setLandSrc } from './views.js';

setLandSrc((id, kind = 'land') => PIECES + kind + '-' + id + '.webp?v=' + PRINTS[kind + '-' + id]);
