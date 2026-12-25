import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const MIGRATIONS_DIR = path.join(import.meta.dirname, 'migrations');

/**
 * Applies new migrations in file name order. SQLite's user_version records how many have run,
 * so never edit or reorder a migration that has shipped: add another file.
 */
export function migrate(db) {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  const { user_version: applied } = db.prepare('PRAGMA user_version').get();

  for (let index = applied; index < files.length; index++) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, files[index]), 'utf8');
    db.exec('BEGIN');
    try {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${index + 1}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`Migration ${files[index]} failed`, { cause: error });
    }
  }
}
