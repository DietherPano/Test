export function createScreenshotRepository(db) {
  const upsert = db.prepare(`
    INSERT INTO screenshots (project_id, version, image) VALUES (:projectId, :version, :image)
    ON CONFLICT (project_id) DO UPDATE
      SET version = excluded.version, image = excluded.image, created_at = datetime('now')`);
  const select = db.prepare('SELECT version, image FROM screenshots WHERE project_id = ?');
  const remove = db.prepare('DELETE FROM screenshots WHERE project_id = ?');

  return {
    /** Adds a project's screenshot, or replaces the one it has. */
    save: (screenshot) => upsert.run(screenshot),
    find: (projectId) => select.get(projectId) ?? null,
    delete: (projectId) => remove.run(projectId),
  };
}
