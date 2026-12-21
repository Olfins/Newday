// La pièce du bonsaï : sa propre palette (indépendante du thème de l'app), les murs à couleurs
// propres, les sellettes à hauteur bornée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookOf, CATS, palette, setupOf, STANDS, WALLS } from '../src/bonsai/items.js';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const HEX = /^#[0-9A-F]{6}$/i;

test('palette : toujours la même pièce, sombre, quel que soit le thème', () => {
  const a = palette(setupOf({}));
  const b = palette(setupOf({}));
  assert.deepEqual(a, b);
  assert.equal(a.dark, true);
  assert.equal(a.wall, WALLS.base.color);
});

test('chaque mur a ses deux couleurs à lui', () => {
  for (const [id, w] of Object.entries(WALLS)) {
    assert.match(w.color, HEX, id);
    assert.match(w.color2, HEX, id);
  }
});

test('le papier rayé a ses propres rayures', () => {
  const p = palette({ ...setupOf({}), wall: 'raye' });
  assert.equal(p.motif, 'stripes');
  assert.equal(p.stripe, '#2C4236');
  assert.equal(p.wall, WALLS.raye.color);
});

test('deux nouveaux murs : papier washi et enduit ocre', () => {
  assert.equal(WALLS.washi.price, 320);
  assert.equal(WALLS.ocre.price, 280);
  assert.equal(palette({ ...setupOf({}), wall: 'washi' }).motif, 'washi');
});

test('les achats déjà faits restent installés', () => {
  const s = setupOf({ lib: { set: { wall: 'raye', stand: 'marbre' } } });
  assert.equal(s.wall, 'raye');
  assert.equal(s.stand, 'marbre');
});

test('aucune sellette ne soulève l’arbre hors de la composition', () => {
  for (const [id, s] of Object.entries(STANDS)) assert.ok(s.h <= 46, id + ' : ' + s.h);
});

test('le marbre devient un socle bas', () => {
  assert.equal(STANDS.marbre.h, 30);
  assert.equal(STANDS.marbre.label, 'Socle de marbre');
  assert.equal(STANDS.sellette.label, 'Sellette basse');
});

test('chaque objet a une phrase d’ambiance courte, traduite', () => {
  for (const c of CATS) for (const [k, it] of Object.entries(c.items)) {
    if (k === 'none') continue;
    const where = c.id + ':' + k;
    assert.equal(typeof it.desc, 'string', where);
    assert.ok(it.desc.length >= 10 && it.desc.length <= 60, where + ' : ' + it.desc.length);
    for (const [lang, dict] of [['en', en], ['ru', ru]]) {
      assert.ok(dict[it.label], `${lang} libellé ${where}`);
      assert.ok(dict[it.desc], `${lang} phrase ${where}`);
    }
  }
});

test('la pièce ne lit jamais le thème de l’app', async () => {
  const fs = await import('node:fs');
  for (const f of ['bonsai/items.js', 'cat/roomArt.js', 'cat/Room.js']) {
    const src = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /from '\.\.\/theme'|\bC\.(room|dark|glass)\b/, f);
  }
});

test('pas de neige dans la pièce : le chat est à l’intérieur, même en design Noël', async () => {
  const fs = await import('node:fs');
  for (const f of ['roomArt.js', 'Room.js', 'Life.js']) assert.doesNotMatch(fs.readFileSync(new URL('../src/cat/' + f, import.meta.url), 'utf8'), /C\.snow|SnowPad|Snow\b/, f);
});

test('la tranche d’une habitude a la couleur de son livre dans la pièce', () => {
  const books = palette(setupOf({})).books;
  for (const i of [0, 1, 6, 7, 13]) assert.equal(bookOf(i), books[i % books.length]);
});
