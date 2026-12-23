// Tous les meubles et objets en volume : une forme par article (beds.js, sofas.js, tables.js, things.js), aux mêmes mesures
// que son volume de collision (models.js, shapes.js), posée au milieu de son emprise : x vers la droite, y vers le haut,
// z vers l'avant du meuble. Module pur (des nombres), testé dans scripts/r3d.test.mjs.
import { builder } from './geo.js';
import { shapeOf } from '../shapes.js';
import { BEDS } from './beds.js';
import { SOFAS } from './sofas.js';
import { STORES, TABLES } from './tables.js';
import { ART, FLOOR, LIGHTS, OBJ } from './things.js';

// Une forme écrite dans le repère du modèle ([u, v, t]), ramenée au milieu de son emprise.
const centred = (id, fn) => () => { const sh = shapeOf(id), B = builder(); B.group({ at: [-sh.cu, 0, -sh.ct] }, fn); return B.out(); };
const family = (cat, M) => Object.fromEntries(Object.entries(M).map(([k, fn]) => [cat + ':' + k, centred(cat + ':' + k, fn)]));
export const SHAPES = { ...family('bed', BEDS), ...family('sofa', SOFAS), ...family('table', TABLES), ...family('store', STORES), ...family('floor', FLOOR), ...family('obj', OBJ) };
export { ART, LIGHTS };
