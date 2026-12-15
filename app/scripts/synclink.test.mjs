import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncLink, tokenFrom } from '../src/synclink.js';

test('tokenFrom : clé seule, avec espaces', () => {
  assert.equal(tokenFrom('  ghp_AbC123xyz  '), 'ghp_AbC123xyz');
});
test('tokenFrom : clé à grain fin', () => {
  assert.equal(tokenFrom('github_pat_11AB_cd34'), 'github_pat_11AB_cd34');
});
test('tokenFrom : lien de synchro complet', () => {
  assert.equal(tokenFrom('https://olfins.github.io/Newday/#sync=ghp_AbC123'), 'ghp_AbC123');
});
test('tokenFrom : texte quelconque tel quel (ancienne façon de coller)', () => {
  assert.equal(tokenFrom(' abc '), 'abc');
  assert.equal(tokenFrom(''), '');
  assert.equal(tokenFrom(null), '');
});
test('syncLink : la clé va après #, jamais dans le chemin ni la requête', () => {
  const l = syncLink('https://olfins.github.io/Newday/', 'ghp_AbC123');
  assert.equal(l, 'https://olfins.github.io/Newday/#sync=ghp_AbC123');
  assert.equal(tokenFrom(l), 'ghp_AbC123');
});
