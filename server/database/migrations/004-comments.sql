CREATE TABLE comments (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX comments_project_id ON comments (project_id);
CREATE INDEX comments_user_id ON comments (user_id);

-- The same shape as the reports table, which is for projects.
CREATE TABLE comment_reports (
  comment_id INTEGER NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  reporter_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  is_dismissed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (comment_id, reporter_id)
);
CREATE INDEX comment_reports_reporter_id ON comment_reports (reporter_id);
