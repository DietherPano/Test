-- Projects can now have several pictures. AUTOINCREMENT never reuses an ID, so browsers can keep a
-- picture for good. The picture is last, so that listing IDs does not load it.
CREATE TABLE gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  image BLOB NOT NULL
);
INSERT INTO gallery (project_id, created_at, image)
  SELECT project_id, created_at, image FROM screenshots ORDER BY created_at;
DROP TABLE screenshots;
ALTER TABLE gallery RENAME TO screenshots;
CREATE INDEX screenshots_by_project ON screenshots (project_id);
