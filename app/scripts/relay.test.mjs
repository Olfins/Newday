import test from 'node:test';
import assert from 'node:assert/strict';
import { viaRelay, relayErr, keyBytes, mustSend, PUSH_KEY, RELAY, RESEND } from '../src/relay.js';

test('les agendas passent par le relais, les liens locaux non', () => {
  const g = 'https://calendar.google.com/calendar/ical/a%40b.com/private-x/basic.ics';
  assert.equal(viaRelay(g), RELAY + '/ics?u=' + encodeURIComponent(g));
  assert.equal(viaRelay('http://localhost:8081/cal.ics'), 'http://localhost:8081/cal.ics');
  assert.equal(viaRelay('http://127.0.0.1/cal.ics'), 'http://127.0.0.1/cal.ics');
});

test('les réponses du relais deviennent des messages', () => {
  assert.equal(relayErr(404), 'gone');
  assert.equal(relayErr(422), 'notcal');
  assert.equal(relayErr(400), 'url');
  assert.equal(relayErr(502), 'server');
});

test('la clé publique fait 65 octets (point P-256 non compressé)', () => {
  const k = keyBytes(PUSH_KEY);
  assert.equal(k.length, 65);
  assert.equal(k[0], 4);
});

test('on ne renvoie la liste que si elle change, ou toutes les 6 heures', () => {
  assert.equal(mustSend(null, '[]', 0), true);
  assert.equal(mustSend({ body: '[]', at: 0 }, '[]', 1000), false);
  assert.equal(mustSend({ body: '[]', at: 0 }, '[1]', 1000), true);
  assert.equal(mustSend({ body: '[]', at: 0 }, '[]', RESEND), true);
});
