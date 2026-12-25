/**
 * Reports about one kind of thing. `table` holds the reports and `column` names what was
 * reported. Both must be fixed names from our own code, because they go straight into the SQL.
 */
export function createReportRepository(db, { table, column }) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO ${table} (${column}, reporter_id, reason, details)
    VALUES (:itemId, :reporterId, :reason, :details)`);
  const selectOpen = db.prepare(`
    SELECT ${table}.${column} AS itemId, reason, details, users.login AS reportedBy
    FROM ${table} JOIN users ON users.id = ${table}.reporter_id
    WHERE is_dismissed = 0 ORDER BY ${table}.created_at`);
  const countItems = db.prepare(
    `SELECT COUNT(DISTINCT ${column}) AS count FROM ${table} WHERE is_dismissed = 0`,
  );
  const dismiss = db.prepare(`UPDATE ${table} SET is_dismissed = 1 WHERE ${column} = ?`);

  const deleteDismissed = db.prepare(
    `DELETE FROM ${table} WHERE ${column} = ? AND is_dismissed = 1`,
  );

  return {
    create: (report) => insert.run(report),
    listOpen: () => selectOpen.all(),
    /** How many things have at least one open report. */
    countItems: () => countItems.get().count,
    dismissByItem: (itemId) => dismiss.run(itemId),
    /** Lets people whose report was dismissed report the same thing again. */
    deleteDismissed: (itemId) => deleteDismissed.run(itemId),
  };
}
