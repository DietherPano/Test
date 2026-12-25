import { toLook } from '../../shared/character.js';

export const parseLook = (text) => (text ? toLook(JSON.parse(text)) : null);

export function createUserRepository(db) {
  const upsert = db.prepare(`
    INSERT INTO users (github_id, login, signed_in_at)
    VALUES (:githubId, :login, strftime('%Y-%m-%d %H:%M:%f', 'now'))
    ON CONFLICT (github_id)
      DO UPDATE SET login = excluded.login, signed_in_at = excluded.signed_in_at
    RETURNING id, github_id AS githubId, login, banned_at AS bannedAt`);
  const selectById = db.prepare('SELECT id, github_id AS githubId FROM users WHERE id = ?');
  const selectBanned = db.prepare(`
    SELECT id, login, banned_at AS bannedAt FROM users
    WHERE banned_at IS NOT NULL ORDER BY banned_at DESC`);
  const setBanned = db.prepare("UPDATE users SET banned_at = datetime('now') WHERE id = ?");
  const clearBanned = db.prepare('UPDATE users SET banned_at = NULL WHERE id = ?');
  const deleteActivity = [
    'DELETE FROM sessions WHERE user_id = ?',
    'DELETE FROM projects WHERE user_id = ?',
    'DELETE FROM likes WHERE user_id = ?',
    'DELETE FROM notifications WHERE ?1 IN (user_id, actor_id)',
    'DELETE FROM comments WHERE user_id = ?',
    'DELETE FROM reports WHERE reporter_id = ?',
    'DELETE FROM comment_reports WHERE reporter_id = ?',
  ].map((sql) => db.prepare(sql));
  const selectByLogin = db.prepare(`
    SELECT id, login, look, created_at AS joinedAt FROM users
    WHERE login = ? COLLATE NOCASE AND banned_at IS NULL ORDER BY signed_in_at DESC LIMIT 1`);
  const updateLook = db.prepare('UPDATE users SET look = ? WHERE id = ?');

  return {
    /** Creates the user, or updates their login if they renamed their GitHub account. */
    save: ({ githubId, login }) => upsert.get({ githubId, login }),
    findById: (id) => selectById.get(id) ?? null,
    findByLogin(login) {
      const user = selectByLogin.get(login);
      return user ? { ...user, look: parseLook(user.look) } : null;
    },
    listBanned: () => selectBanned.all(),
    /** Marks someone as banned and deletes what they did here, all or nothing. */
    ban(id) {
      db.exec('BEGIN');
      try {
        deleteActivity.forEach((statement) => statement.run(id));
        setBanned.run(id);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    unban: (id) => clearBanned.run(id),
    saveLook: (id, look) => updateLook.run(JSON.stringify(look), id),
  };
}
