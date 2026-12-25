import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

test('adding rooms keeps every project, like and comment', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'hall-'));
  const file = path.join(folder, 'hall.db');
  const migrations = path.join(import.meta.dirname, '../../server/database/migrations');
  try {
    const old = new DatabaseSync(file);
    for (const name of readdirSync(migrations).sort().slice(0, 4)) {
      old.exec(readFileSync(path.join(migrations, name), 'utf8'));
    }
    old.exec(`PRAGMA user_version = 4;
      INSERT INTO users (id, github_id, login) VALUES (1, 1, 'ada'), (2, 2, 'bob');
      INSERT INTO projects (id, user_id, slot, url, owner, repo, note)
        VALUES (7, 1, 3, 'https://github.com/ada/engine', 'ada', 'engine', 'Proud');
      INSERT INTO likes (project_id, user_id) VALUES (7, 2);
      INSERT INTO visits (project_id, user_id) VALUES (7, 2);
      INSERT INTO reports (project_id, reporter_id, reason) VALUES (7, 2, 'spam');
      INSERT INTO comments (project_id, user_id, body) VALUES (7, 2, 'Nice');`);
    old.close();

    const db = openDatabase(file);
    const { room, slot, note } = db.prepare('SELECT * FROM projects WHERE id = 7').get();
    assert.deepEqual([room, slot, note], ['main', 3, 'Proud']);
    const count = (table) => db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
    const children = ['likes', 'visits', 'reports', 'comments'];
    assert.deepEqual(children.map(count), [1, 1, 1, 1]);
    db.exec('DELETE FROM projects');
    assert.deepEqual(children.map(count), [0, 0, 0, 0], 'they still belong to the project');
    db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('the gallery keeps the picture each project already had', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'hall-'));
  const file = path.join(folder, 'hall.db');
  const migrations = path.join(import.meta.dirname, '../../server/database/migrations');
  try {
    const old = new DatabaseSync(file);
    for (const name of readdirSync(migrations).sort().slice(0, 7)) {
      old.exec(readFileSync(path.join(migrations, name), 'utf8'));
    }
    old.exec(`PRAGMA user_version = 7;
      INSERT INTO users (id, github_id, login) VALUES (1, 1, 'ada');
      INSERT INTO projects (id, user_id, room, slot, url, owner, note)
        VALUES (7, 1, 'web', 0, 'https://github.com/ada', 'ada', '');
      INSERT INTO screenshots (project_id, version, image) VALUES (7, 'v', x'ffd8');`);
    old.close();

    const db = openDatabase(file);
    const { project_id: projectId, image } = db.prepare('SELECT * FROM screenshots').get();
    assert.deepEqual([projectId, ...image], [7, 0xff, 0xd8]);
    db.exec('DELETE FROM projects');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM screenshots').get().count, 0);
    db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});
