export function createScreenshotRepository(db) {
  const insert = db.prepare('INSERT INTO screenshots (project_id, image) VALUES (?, ?)');
  const count = db.prepare('SELECT COUNT(*) AS count FROM screenshots WHERE project_id = ?');
  const select = db.prepare('SELECT image FROM screenshots WHERE project_id = ? AND id = ?');
  const remove = db.prepare('DELETE FROM screenshots WHERE project_id = ? AND id = ?');

  return {
    create: (projectId, image) => insert.run(projectId, image),
    count: (projectId) => count.get(projectId).count,
    /** The picture itself, or null if the project has no such picture. */
    findImage: (projectId, id) => select.get(projectId, id)?.image ?? null,
    delete: (projectId, id) => remove.run(projectId, id),
  };
}
