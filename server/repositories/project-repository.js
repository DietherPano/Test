export function createProjectRepository(db) {
  const selectAll = db.prepare(`
    SELECT projects.id, slot, url, owner, repo, description, language, stars, note,
      users.login AS addedBy, users.id AS addedById,
      projects.user_id = :viewerId AS isMine,
      (SELECT COUNT(*) FROM likes WHERE project_id = projects.id) AS likes,
      (SELECT COUNT(*) FROM comments WHERE project_id = projects.id) AS commentCount,
      EXISTS (
        SELECT 1 FROM likes WHERE project_id = projects.id AND user_id = :viewerId
      ) AS isLiked
    FROM projects JOIN users ON users.id = projects.user_id
    ORDER BY slot`);
  const selectByUser = db.prepare(`
    SELECT id, slot, owner, repo,
      (SELECT COUNT(*) FROM likes WHERE project_id = projects.id) AS likes
    FROM projects WHERE user_id = ? ORDER BY likes DESC, slot`);
  const selectById = db.prepare('SELECT id, user_id AS userId FROM projects WHERE id = ?');
  const selectByUrl = db.prepare('SELECT id FROM projects WHERE url = ?');
  const selectBySlot = db.prepare('SELECT id FROM projects WHERE slot = ?');
  const selectLastSlot = db.prepare('SELECT MAX(slot) AS lastSlot FROM projects');
  const insert = db.prepare(`
    INSERT INTO projects
      (user_id, slot, url, owner, repo, description, language, stars, note)
    VALUES
      (:userId, :slot, :url, :owner, :repo, :description, :language, :stars, :note)`);
  const remove = db.prepare('DELETE FROM projects WHERE id = ?');
  const insertLike = db.prepare('INSERT OR IGNORE INTO likes (project_id, user_id) VALUES (?, ?)');
  const removeLike = db.prepare('DELETE FROM likes WHERE project_id = ? AND user_id = ?');

  const insertVisit = db.prepare(
    'INSERT OR IGNORE INTO visits (project_id, user_id) VALUES (?, ?)',
  );

  return {
    /** Lists every project as seen by one viewer. Pass null for someone not signed in. */
    list: (viewerId) =>
      selectAll.all({ viewerId }).map((row) => ({
        ...row,
        isMine: Boolean(row.isMine),
        isLiked: Boolean(row.isLiked),
      })),
    listByUser: (userId) => selectByUser.all(userId),
    findById: (id) => selectById.get(id) ?? null,
    existsByUrl: (url) => selectByUrl.get(url) !== undefined,
    existsBySlot: (slot) => selectBySlot.get(slot) !== undefined,
    /** The highest slot in use, or null when the hall is empty. */
    findLastSlot: () => selectLastSlot.get().lastSlot,
    create: (project) => insert.run(project),
    delete: (id) => remove.run(id),
    like: (projectId, userId) => insertLike.run(projectId, userId),
    unlike: (projectId, userId) => removeLike.run(projectId, userId),
    visit: (projectId, userId) => insertVisit.run(projectId, userId),
  };
}
