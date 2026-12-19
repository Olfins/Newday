// La hauteur du dessin de l'arbre au-dessus de la sellette : une seule formule, partagée par
// artBox (Bonsai.js) et le récap de l'année (YearRecap.js), pour que leurs ensō restent alignés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treeHead, standHeightOf } from '../src/bonsai/layout.js';

test('treeHead : la marge au-dessus de la sellette (graine, arbre adulte, pousse du pomodoro)', () => {
  assert.equal(treeHead(0), 74);
  assert.equal(treeHead(1), 192);
  assert.equal(treeHead(1, 1), 206);
});

test('standHeightOf retrouve la hauteur de la sellette depuis la hauteur totale', () => {
  for (const g of [0, 0.09, 0.5, 1]) for (const sh of [22, 44, 80]) {
    assert.ok(Math.abs(standHeightOf(treeHead(g) + sh, g) - sh) < 1e-9);
  }
});
