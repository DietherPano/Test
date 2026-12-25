export const parseLook = (text) => (text ? JSON.parse(text) : null);

export function createUserRepository(db) {
  const upsert = db.prepare(`
    INSERT INTO users (github_id, login, signed_in_at)
    VALUES (:githubId, :login, strftime('%Y-%m-%d %H:%M:%f', 'now'))
    ON CONFLICT (github_id)
      DO UPDATE SET login = excluded.login, signed_in_at = excluded.signed_in_at
    RETURNING id, github_id AS githubId, login`);
  const selectByLogin = db.prepare(`
    SELECT id, login, look, created_at AS joinedAt FROM users
    WHERE login = ? COLLATE NOCASE ORDER BY signed_in_at DESC LIMIT 1`);
  const updateLook = db.prepare('UPDATE users SET look = ? WHERE id = ?');

  return {
    /** Creates the user, or updates their login if they renamed their GitHub account. */
    save: ({ githubId, login }) => upsert.get({ githubId, login }),
    findByLogin(login) {
      const user = selectByLogin.get(login);
      return user ? { ...user, look: parseLook(user.look) } : null;
    },
    saveLook: (id, look) => updateLook.run(JSON.stringify(look), id),
  };
}
