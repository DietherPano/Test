ALTER TABLE users ADD COLUMN banned_at TEXT;

-- One report per person per project. Dismissed reports stay, so they cannot be sent again.
CREATE TABLE reports (
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  reporter_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  is_dismissed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, reporter_id)
);
CREATE INDEX reports_reporter_id ON reports (reporter_id);
