-- Pictures are kept here rather than in files, so that one backup has everything and they go away
-- with their project. The picture is last, so that reading a version does not load it.
CREATE TABLE screenshots (
  project_id INTEGER PRIMARY KEY REFERENCES projects (id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  image BLOB NOT NULL
);
