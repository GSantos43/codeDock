import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { selectPlayer } from '../src/linuxMedia.mjs';

test('seleciona player escolhido ou o player que está reproduzindo', () => {
  const players = [{ id: 'a', state: 'paused' }, { id: 'b', state: 'playing' }];
  assert.equal(selectPlayer(players, null).id, 'b');
  assert.equal(selectPlayer(players, 'a').id, 'a');
  assert.equal(selectPlayer([], null), null);
});

test('consulta e controla um player MPRIS em uma sessão isolada', () => {
  const result = spawnSync('dbus-run-session', ['--', process.execPath, 'scripts/test-fixtures/mediaScenario.mjs'], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
