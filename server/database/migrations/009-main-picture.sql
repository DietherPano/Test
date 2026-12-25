-- The picture an owner wants shown first. NULL, or the ID of one that is gone, means the oldest.
ALTER TABLE projects ADD COLUMN cover_id INTEGER;
