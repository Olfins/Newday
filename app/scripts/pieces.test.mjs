// Les vignettes et les paysages, en fichiers à part (public/pieces) : rien ne manque, et chaque feuille a toutes ses cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FURN } from '../src/cat/furn.js';
import { itemOf, TINTS } from '../src/cat/home.js';
import { LAND } from '../src/cat/pics.js';
import { PLANS } from '../src/cat/plans.js';
import { cellOf, fileOf, SHEET_IDS, SHEETS, SHOT_H, SHOT_W } from '../src/cat/sheets.js';
import { painted } from '../src/cat/views.js';
import { PAINTED } from '../src/cat/views4.js';

const dir = new URL('../public/pieces/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, dir));
// La taille d'une image WebP, lue dans son en-tête.
function sizeOf(b) {
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test('chaque article de l’appartement a sa feuille, une case par couleur', () => {
  assert.ok(SHEET_IDS.length >= 69); assert.equal(new Set(SHEET_IDS).size, SHEET_IDS.length, 'chacun une seule fois');
  for (const id of SHEET_IDS) assert.deepEqual(sizeOf(read(fileOf(id))), [SHOT_W * SHEETS(id).keys.length, SHOT_H], id);
});

test('la case d’une couleur', () => {
  assert.equal(cellOf('sofa:velours', null).i, 0); assert.ok(cellOf('sofa:velours', null).n > 4);
  const third = Object.keys(TINTS.fabric)[2]; assert.equal(cellOf('sofa:velours', third).i, 2);
  assert.equal(cellOf('sofa:velours', 'inconnue').i, 0);
  assert.deepEqual(cellOf('bed:bois', null, 'sauge'), { n: 5, i: 2 }); assert.deepEqual(cellOf('table:ronde', 'x', 'sauge'), { n: 1, i: 0 });
  assert.ok(itemOf('sofa:velours').tints);
});

test('les paysages en fichiers sont ceux de pics.js', () => {
  for (const [k, src] of Object.entries(LAND)) { assert.ok(painted(k), k); assert.ok(read('land-' + k + '.webp').equals(Buffer.from(src.split(',')[1], 'base64')), k); }
});

test('la liste pour hors connexion est complète', () => {
  const list = JSON.parse(read('liste.json').toString()), all = [...SHEET_IDS.map(fileOf), ...Object.keys(LAND).map((k) => 'land-' + k + '.webp'), ...Object.keys(PLANS).map((k) => 'plan-' + k + '.webp')];
  assert.deepEqual([...list].sort(), [...all].sort());
});

test('les meubles peints en quatre vues : la liste suit les images', () => assert.deepEqual([...PAINTED].sort(), Object.keys(FURN).sort()));
