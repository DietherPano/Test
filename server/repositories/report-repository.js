export function createReportRepository(db) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO reports (project_id, reporter_id, reason, details)
    VALUES (:projectId, :reporterId, :reason, :details)`);
  const selectOpen = db.prepare(`
    SELECT reports.project_id AS projectId, reports.reason, reports.details,
      reports.created_at AS createdAt, reporters.login AS reportedBy
    FROM reports JOIN users AS reporters ON reporters.id = reports.reporter_id
    WHERE reports.is_dismissed = 0 ORDER BY reports.created_at`);
  const countReportedProjects = db.prepare(
    'SELECT COUNT(DISTINCT project_id) AS count FROM reports WHERE is_dismissed = 0',
  );
  const dismiss = db.prepare('UPDATE reports SET is_dismissed = 1 WHERE project_id = ?');

  return {
    create: (report) => insert.run(report),
    listOpen: () => selectOpen.all(),
    countReportedProjects: () => countReportedProjects.get().count,
    dismissByProject: (projectId) => dismiss.run(projectId),
  };
}
