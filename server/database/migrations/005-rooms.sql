-- Pedestal numbers used to be unique in the whole hall, and are now unique in each room. SQLite
-- cannot change that on an existing table, so this copies the projects into a new one.
CREATE TABLE new_projects (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  room TEXT NOT NULL DEFAULT 'main',
  slot INTEGER NOT NULL,
  url TEXT NOT NULL UNIQUE COLLATE NOCASE,
  owner TEXT NOT NULL,
  repo TEXT,
  description TEXT,
  language TEXT,
  stars INTEGER,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (room, slot)
);
INSERT INTO new_projects
  (id, user_id, slot, url, owner, repo, description, language, stars, note, created_at)
SELECT id, user_id, slot, url, owner, repo, description, language, stars, note, created_at
FROM projects;
DROP TABLE projects;
ALTER TABLE new_projects RENAME TO projects;
CREATE INDEX projects_user_id ON projects (user_id);
