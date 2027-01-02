// Tous les meubles et objets en volume : une forme par article (beds.js, sofas.js, tables.js, things.js), aux mêmes mesures
// que son volume de collision (models.js, shapes.js), posée au milieu de son emprise : x vers la droite, y vers le haut,
// z vers l'avant du meuble. Module pur (des nombres), testé dans scripts/r3d.test.mjs.
import { builder } from './geo.js';
import { shapeOf } from '../shapes.js';
import { BEDS } from './beds.js';
import { SOFAS } from './sofas.js';
import { STORES, TABLES } from './tables.js';
import { BOARD_ART, BOARDS } from './boards.js';
import { LUEURS, MUR, OBJETS, PEINT, SOL } from './deco.js';
import { ART as ART0, FLOOR, LIGHTS as LIGHTS0, OBJ } from './things.js';

// Une forme écrite dans le repère du modèle ([u, v, t]), ramenée au milieu de son emprise.
const centred = (id, fn) => () => { const sh = shapeOf(id), B = builder(); B.group({ at: [-sh.cu, 0, -sh.ct] }, fn); return B.out(); };
const family = (cat, M) => Object.fromEntries(Object.entries(M).map(([k, fn]) => [cat + ':' + k, centred(cat + ':' + k, fn)]));
const hung = (cat, M) => Object.fromEntries(Object.entries(M).map(([k, fn]) => [cat + ':' + k, () => { const B = builder(); fn(B); return B.out(); }])); // au mur : le milieu de sa place
export const SHAPES = { ...family('bed', BEDS), ...family('sofa', SOFAS), ...family('table', TABLES), ...family('store', STORES), ...family('floor', FLOOR), ...family('obj', OBJ), ...family('obj', OBJETS), ...family('sol', SOL), ...hung('mur', MUR), ...hung('board', BOARDS) };
export const ART = { ...ART0, ...PEINT, ...BOARD_ART }, LIGHTS = { ...LIGHTS0, ...LUEURS };
