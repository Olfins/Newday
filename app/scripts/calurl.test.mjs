import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calUrl, due } from '../src/calurl.js';

test('calUrl : webcal devient https', () => {
  assert.equal(calUrl(' webcal://p01-calendars.icloud.com/x.ics '), 'https://p01-calendars.icloud.com/x.ics');
});
test('calUrl : https gardé, http refusé, texte quelconque refusé', () => {
  assert.equal(calUrl('https://calendar.google.com/calendar/ical/a/private-b/basic.ics'), 'https://calendar.google.com/calendar/ical/a/private-b/basic.ics');
  assert.equal(calUrl('http://example.com/a.ics'), null);
  assert.equal(calUrl('mon agenda'), null);
  assert.equal(calUrl(''), null);
});
test('calUrl : http seulement en local (tests)', () => {
  assert.equal(calUrl('http://localhost:8081/cal.ics'), 'http://localhost:8081/cal.ics');
  assert.equal(calUrl('http://localhost.evil.com/cal.ics'), null);
});
test('due : jamais mis à jour, ou il y a plus d’une heure', () => {
  const now = 10 * 3600000;
  assert.equal(due(0, now), true);
  assert.equal(due(now - 2 * 3600000, now), true);
  assert.equal(due(now - 10 * 60000, now), false);
});
