import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openDatabase } from '../../server/database/connection.js';

test('data survives reopening, and migrations run only once', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'hall-'));
  const file = path.join(folder, 'nested', 'hall.db');
  try {
    const first = openDatabase(file);
    first.exec("INSERT INTO users (github_id, login) VALUES (1, 'ada')");
    first.close();
    const second = openDatabase(file);
    assert.equal(second.prepare('SELECT login FROM users').get().login, 'ada');
    second.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});
