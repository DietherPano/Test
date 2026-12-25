-- Tells the owner of a project what someone else did. With a comment it is about that comment,
-- and without one it is about a like.
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  comment_id INTEGER REFERENCES comments (id) ON DELETE CASCADE,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX notifications_user_id ON notifications (user_id, is_read);
CREATE INDEX notifications_actor_id ON notifications (actor_id);
CREATE INDEX notifications_comment_id ON notifications (comment_id);
CREATE INDEX notifications_project_id ON notifications (project_id);
