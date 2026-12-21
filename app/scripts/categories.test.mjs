// Les catégories d'habitudes : migration, proposition d'après le nom, modification.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, categoryOf, guessCategory, migrateCategories, setCategory } from '../src/cat/categories.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

test('les anciennes habitudes passent en « Autre » et l’app propose de les trier', () => {
  const s = { h: [{ id: 'a', n: 'Lire' }, { id: 'b', n: 'Courir', c: 'sport' }, { id: 'c', n: 'X', c: 'inconnu' }] };
  migrateCategories(s);
  assert.deepEqual(s.h.map((h) => h.c), ['autre', 'sport', 'autre']);
  assert.equal(s.sortHabits, 1);
});

test('des habitudes déjà triées ne redemandent rien', () => {
  const s = { h: [{ id: 'a', n: 'Lire', c: 'tete' }, { id: 'b', n: 'Divers', c: 'autre' }] };
  migrateCategories(s);
  assert.equal('sortHabits' in s, false);
});

test('la proposition suit le nom, dans les trois langues', () => {
  const cases = { Salle: 'sport', Lecture: 'tete', Étude: 'tete', Vitamines: 'repas', 'Meal prep': 'repas', 'Se brosser les dents': 'soin', 'Boire de l’eau': 'repas', Зал: 'sport', Чтение: 'tete', 'Чистить зубы': 'soin', 'Пить воду': 'repas', Running: 'sport', 'Read 20 pages': 'tete', Skincare: 'soin', 'Appeler maman': 'autre', '': 'autre' };
  for (const [n, c] of Object.entries(cases)) assert.equal(guessCategory(n), c, n);
});

test('changer de catégorie refuse une valeur inconnue', () => {
  const s = { h: [{ id: 'a', n: 'Lire', c: 'autre' }] };
  setCategory(s, 'a', 'tete'); assert.equal(categoryOf(s.h[0]), 'tete');
  setCategory(s, 'a', 'zzz'); assert.equal(categoryOf(s.h[0]), 'tete');
});

test('les noms des catégories sont traduits', () => {
  for (const c of CATEGORIES) { assert.ok(ru[c.label], c.label); assert.ok(en[c.label], c.label); }
});
