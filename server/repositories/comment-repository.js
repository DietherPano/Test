export function createCommentRepository(db) {
  const selectByProject = db.prepare(`
    SELECT comments.id, comments.body, comments.created_at AS createdAt,
      comments.user_id AS userId, users.login AS author
    FROM comments JOIN users ON users.id = comments.user_id
    WHERE comments.project_id = ? ORDER BY comments.id DESC LIMIT ?`);
  const selectById = db.prepare(`
    SELECT comments.id, comments.user_id AS userId, projects.user_id AS projectOwnerId
    FROM comments JOIN projects ON projects.id = comments.project_id
    WHERE comments.id = ?`);
  const selectReported = db.prepare(`
    SELECT comments.id, comments.body, comments.user_id AS authorId, users.login AS author,
      projects.owner, projects.repo, projects.url
    FROM comments
    JOIN users ON users.id = comments.user_id
    JOIN projects ON projects.id = comments.project_id
    WHERE comments.id IN (SELECT comment_id FROM comment_reports WHERE is_dismissed = 0)
    ORDER BY comments.id`);
  const insert = db.prepare('INSERT INTO comments (project_id, user_id, body) VALUES (?, ?, ?)');
  const remove = db.prepare('DELETE FROM comments WHERE id = ?');

  return {
    /** The newest comments on a project, newest first. */
    listByProject: (projectId, limit) => selectByProject.all(projectId, limit),
    listReported: () => selectReported.all(),
    findById: (id) => selectById.get(id) ?? null,
    /** Returns the new comment's id. */
    create: ({ projectId, userId, body }) => insert.run(projectId, userId, body).lastInsertRowid,
    delete: (id) => remove.run(id),
  };
}
