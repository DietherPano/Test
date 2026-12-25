export function createUserRepository(db) {
  const upsert = db.prepare(`
    INSERT INTO users (github_id, login) VALUES (:githubId, :login)
    ON CONFLICT (github_id) DO UPDATE SET login = excluded.login
    RETURNING id, github_id AS githubId, login`);

  return {
    /** Creates the user, or updates their login if they renamed their GitHub account. */
    save: ({ githubId, login }) => upsert.get({ githubId, login }),
  };
}
