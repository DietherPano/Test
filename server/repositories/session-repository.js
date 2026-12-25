import { parseLook } from './user-repository.js';

export function createSessionRepository(db) {
  const insert = db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (:tokenHash, :userId, :expiresAt)',
  );
  const selectUser = db.prepare(`
    SELECT users.id, users.github_id AS githubId, users.login, users.look
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = :tokenHash AND sessions.expires_at > :now AND users.banned_at IS NULL`);
  const remove = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const removeExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  return {
    create: ({ tokenHash, userId, expiresAt }) => insert.run({ tokenHash, userId, expiresAt }),
    findUser({ tokenHash, now }) {
      const user = selectUser.get({ tokenHash, now });
      return user ? { ...user, look: parseLook(user.look) } : null;
    },
    delete: (tokenHash) => remove.run(tokenHash),
    deleteExpired: (now) => removeExpired.run(now),
  };
}
