export function createAchievementRepository(db) {
  const selectStats = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM projects WHERE user_id = :userId) AS ownProjects,
      (SELECT COUNT(*) FROM projects WHERE user_id <> :userId) AS otherProjects,
      (SELECT COUNT(*) FROM visits JOIN projects ON projects.id = visits.project_id
        WHERE visits.user_id = :userId AND projects.user_id <> :userId) AS otherProjectsVisited,
      (SELECT COUNT(*) FROM likes JOIN projects ON projects.id = likes.project_id
        WHERE likes.user_id = :userId AND projects.user_id <> :userId) AS likesGiven,
      (SELECT COUNT(*) FROM likes JOIN projects ON projects.id = likes.project_id
        WHERE likes.user_id <> :userId AND projects.user_id = :userId) AS likesReceived`);
  const insert = db.prepare(
    'INSERT OR IGNORE INTO user_achievements (user_id, achievement) VALUES (?, ?)',
  );
  const selectAll = db.prepare(
    'SELECT achievement AS id, earned_at AS earnedAt FROM user_achievements WHERE user_id = ?',
  );
  const selectUnseen = db.prepare(`
    SELECT achievement FROM user_achievements
    WHERE user_id = ? AND is_seen = 0 ORDER BY rowid`);
  const markSeen = db.prepare(
    'UPDATE user_achievements SET is_seen = 1 WHERE user_id = ? AND achievement = ?',
  );

  return {
    /** Counts what achievements depend on. A person's likes on their own projects are left out. */
    getStats: (userId) => selectStats.get({ userId }),
    award: (userId, achievementId) => insert.run(userId, achievementId),
    list: (userId) => selectAll.all(userId),
    listUnseenIds: (userId) => selectUnseen.all(userId).map((row) => row.achievement),
    markSeen: (userId, achievementId) => markSeen.run(userId, achievementId),
  };
}
