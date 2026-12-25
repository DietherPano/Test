export function createNotificationRepository(db) {
  const insert = db.prepare(`
    INSERT INTO notifications (user_id, actor_id, project_id, comment_id)
    VALUES (:userId, :actorId, :projectId, :commentId)`);
  const removeLike = db.prepare(`
    DELETE FROM notifications WHERE project_id = ? AND actor_id = ? AND comment_id IS NULL`);
  const selectByUser = db.prepare(`
    SELECT notifications.id, actors.login AS actor, projects.id AS projectId, projects.owner,
      projects.repo, comments.body AS comment, is_read AS isRead,
      notifications.created_at AS createdAt
    FROM notifications
    JOIN users AS actors ON actors.id = notifications.actor_id
    JOIN projects ON projects.id = notifications.project_id
    LEFT JOIN comments ON comments.id = notifications.comment_id
    WHERE notifications.user_id = ? ORDER BY notifications.id DESC LIMIT ?`);
  const countUnread = db.prepare(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
  );
  const markRead = db.prepare(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0 AND id <= ?',
  );

  return {
    /** Leave out `commentId` when it is about a like. */
    create: ({ userId, actorId, projectId, commentId = null }) =>
      insert.run({ userId, actorId, projectId, commentId }),
    deleteLike: (projectId, actorId) => removeLike.run(projectId, actorId),
    /** The newest ones first. `comment` is null when it is about a like. */
    listByUser: (userId, limit) =>
      selectByUser.all(userId, limit).map((row) => ({ ...row, isRead: Boolean(row.isRead) })),
    countUnread: (userId) => countUnread.get(userId).count,
    markRead: (userId, lastId) => markRead.run(userId, lastId),
  };
}
