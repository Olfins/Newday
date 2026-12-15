import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTask, withIds, findTask } from '../src/tasks.js';

test('newTask : un identifiant unique, pas cochée, datée', () => {
  const a = newTask('Courses', '2026-12-15'), b = newTask('Mail', '2026-12-15');
  assert.equal(a.t, 'Courses'); assert.equal(a.x, false); assert.equal(a.d, '2026-12-15');
  assert.ok(a.id && b.id && a.id !== b.id);
});
test('withIds : donne un identifiant aux anciennes tâches, garde ceux qui existent', () => {
  const list = [{ t: 'a', x: false }, { id: 'keep', t: 'b', x: true }];
  withIds(list);
  assert.ok(list[0].id);
  assert.equal(list[1].id, 'keep');
});
test('findTask : retrouve la tâche par identifiant même si la liste a bougé', () => {
  const list = [{ id: 'x1', t: 'a' }, { id: 'x2', t: 'b' }];
  assert.equal(findTask(list, 'x2'), 1);
  list.splice(0, 1);
  assert.equal(findTask(list, 'x2'), 0);
  assert.equal(findTask(list, 'gone'), -1);
});
