-- The character, as JSON. NULL until the person has one saved.
ALTER TABLE users ADD COLUMN look TEXT;

-- GitHub usernames can be given up and taken by someone else. When two rows share a login, the
-- one that signed in last is the current owner.
ALTER TABLE users ADD COLUMN signed_in_at TEXT;
CREATE INDEX users_login ON users (login COLLATE NOCASE);

-- Which projects someone has opened.
CREATE TABLE visits (
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX visits_user_id ON visits (user_id);

-- Stored rather than worked out each time, so nobody loses one when a like is taken back.
CREATE TABLE user_achievements (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  achievement TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  is_seen INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, achievement)
);
