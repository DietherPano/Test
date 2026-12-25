import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const MIGRATIONS_DIR = path.join(import.meta.dirname, 'migrations');

function applyMigration(db, file, version) {
  const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
  db.exec('BEGIN');
  try {
    db.exec(sql);
    if (db.prepare('PRAGMA foreign_key_check').all().length > 0) {
      throw new Error('It leaves rows that point to nothing.');
    }
    db.exec(`PRAGMA user_version = ${version}`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw new Error(`Migration ${file} failed`, { cause: error });
  }
}

/**
 * Applies new migrations in file name order. SQLite's user_version records how many have run,
 * so never edit or reorder a migration that has shipped: add another file.
 */
export function migrate(db) {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  const { user_version: applied } = db.prepare('PRAGMA user_version').get();

  // Otherwise replacing a table would delete everything that belongs to its rows. This has no
  // effect inside a transaction, so it is set around all of them.
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    for (let index = applied; index < files.length; index++) {
      applyMigration(db, files[index], index + 1);
    }
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}
