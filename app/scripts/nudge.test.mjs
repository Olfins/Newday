import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupNudge } from '../src/nudge.js';

const DAY = 86400000;
const now = new Date('2026-12-15T12:00:00').getTime();
const since = (d) => new Date(now - d * DAY).toISOString().slice(0, 10);

test('synchro active : jamais de bandeau', () => {
  assert.equal(backupNudge({ syncOn: true, last: now - 40 * DAY, snoozeUntil: 0, since: since(100), now }), null);
});
test('dernière sauvegarde il y a 20 jours : bandeau', () => {
  assert.deepEqual(backupNudge({ syncOn: false, last: now - 20 * DAY, snoozeUntil: 0, since: since(100), now }), { days: 20 });
});
test('sauvegarde récente (5 jours) : pas de bandeau', () => {
  assert.equal(backupNudge({ syncOn: false, last: now - 5 * DAY, snoozeUntil: 0, since: since(100), now }), null);
});
test('« Plus tard » encore en cours : pas de bandeau', () => {
  assert.equal(backupNudge({ syncOn: false, last: now - 20 * DAY, snoozeUntil: now + DAY, since: since(100), now }), null);
});
test('jamais sauvegardé, suivi depuis 30 jours : bandeau', () => {
  assert.deepEqual(backupNudge({ syncOn: false, last: 0, snoozeUntil: 0, since: since(30), now }), { days: null });
});
test('jamais sauvegardé, nouvel utilisateur (3 jours) : pas de bandeau', () => {
  assert.equal(backupNudge({ syncOn: false, last: 0, snoozeUntil: 0, since: since(3), now }), null);
});
