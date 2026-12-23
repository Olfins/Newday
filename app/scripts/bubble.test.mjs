// La bulle du chat suit sa tête, sans demander sa taille à chaque image (src/cat/bubble.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { follower } from '../src/cat/bubble.js';

// une bulle comme dans la page : le texte (dont on compte les mesures), puis la pointe
const bubble = (w, h) => { const body = { reads: 0, w, h, style: {}, get offsetWidth() { this.reads++; return this.w; }, get offsetHeight() { return this.h; } }; return { firstChild: body, lastChild: { style: {} } }; };
class Watch { constructor(f) { Watch.last = this; this.f = f; this.on = null; } observe(el) { this.on = el; } disconnect() { this.on = null; } }
const xy = (el) => el.style.transform.match(/-?[\d.]+(?=px)/g).map(Number);

test('elle se centre au-dessus de sa tête, sans sortir de la pièce', () => {
  const f = follower(Watch), b = bubble(100, 30); f.place(b, [160, 120], 328); assert.deepEqual(xy(b.firstChild), [110, 90]); assert.deepEqual(xy(b.lastChild).slice(0, 2), [154.5, 113]);
  f.place(b, [10, 120], 328); assert.equal(xy(b.firstChild)[0], 8); f.place(b, [320, 120], 328); assert.equal(xy(b.firstChild)[0], 220); f.place(b, [160, 5], 328); assert.equal(xy(b.firstChild)[1], 10, 'jamais au-dessus du plafond');
});

test('il marche : sa taille n’est lue qu’une fois', () => {
  const f = follower(Watch), b = bubble(100, 30); for (let i = 0; i < 200; i++) f.place(b, [100 + i / 2, 120], 328); assert.equal(b.firstChild.reads, 1);
});

test('il dit autre chose : la taille est relue, et la bulle se recentre', () => {
  const f = follower(Watch), b = bubble(100, 30); f.place(b, [160, 120], 328); b.firstChild.w = 60; Watch.last.f(); f.place(b, [160, 120], 328); assert.deepEqual(xy(b.firstChild), [130, 90]);
});

test('une nouvelle bulle remplace l’ancienne, qu’on ne regarde plus', () => {
  const f = follower(Watch), a = bubble(100, 30), b = bubble(40, 20); f.place(a, [160, 120], 328); const old = Watch.last; f.place(b, [160, 120], 328); assert.equal(old.on, null); assert.deepEqual(xy(b.firstChild), [140, 100]); const w = Watch.last; f.stop(); assert.equal(w.on, null);
});

test('un vieux navigateur sans ResizeObserver : elle est mesurée à chaque fois, comme avant', () => {
  const f = follower(null), b = bubble(100, 30); f.place(b, [160, 120], 328); b.firstChild.w = 60; f.place(b, [160, 120], 328); assert.deepEqual(xy(b.firstChild), [130, 90]);
});
