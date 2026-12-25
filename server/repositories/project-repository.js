export function createProjectRepository(db) {
  const selectAll = db.prepare(`
    SELECT projects.id, room, slot, url, owner, repo, description, language, stars, note,
      users.login AS addedBy, users.id AS addedById,
      projects.user_id = :viewerId AS isMine,
      (SELECT COUNT(*) FROM likes WHERE project_id = projects.id) AS likes,
      (SELECT json_group_array(id ORDER BY id IS NOT projects.cover_id, id) FROM screenshots
        WHERE project_id = projects.id) AS screenshotIds,
      (SELECT COUNT(*) FROM comments WHERE project_id = projects.id) AS commentCount,
      EXISTS (
        SELECT 1 FROM likes WHERE project_id = projects.id AND user_id = :viewerId
      ) AS isLiked
    FROM projects JOIN users ON users.id = projects.user_id
    ORDER BY room, slot`);
  const selectByUser = db.prepare(`
    SELECT id, room, slot, owner, repo,
      (SELECT COUNT(*) FROM likes WHERE project_id = projects.id) AS likes
    FROM projects WHERE user_id = ? ORDER BY likes DESC, slot`);
  const selectById = db.prepare(
    'SELECT id, user_id AS userId, room, owner, repo, description, note FROM projects WHERE id = ?',
  );
  const selectByUrl = db.prepare('SELECT id FROM projects WHERE url = ?');
  const selectSlots = db.prepare('SELECT slot FROM projects WHERE room = ? ORDER BY slot');
  const updatePlace = db.prepare('UPDATE projects SET room = ?, slot = ? WHERE id = ?');
  // When two are level, the one that got there first wins.
  const selectMostLiked = db.prepare(`
    SELECT projects.id FROM likes JOIN projects ON projects.id = likes.project_id
    WHERE likes.user_id <> projects.user_id
      AND likes.created_at >= datetime('now', '-' || ? || ' days')
    GROUP BY projects.id
    ORDER BY COUNT(*) DESC, MAX(likes.created_at), projects.id LIMIT 1`);
  const insert = db.prepare(`
    INSERT INTO projects
      (user_id, room, slot, url, owner, repo, description, language, stars, note)
    VALUES
      (:userId, :room, :slot, :url, :owner, :repo, :description, :language, :stars, :note)`);
  const updateNote = db.prepare('UPDATE projects SET note = ? WHERE id = ?');
  const updateCover = db.prepare('UPDATE projects SET cover_id = ? WHERE id = ?');
  const updateDetails = db.prepare(`
    UPDATE projects SET description = :description, language = :language, stars = :stars
    WHERE id = :id`);
  const remove = db.prepare('DELETE FROM projects WHERE id = ?');
  const insertLike = db.prepare('INSERT OR IGNORE INTO likes (project_id, user_id) VALUES (?, ?)');
  const removeLike = db.prepare('DELETE FROM likes WHERE project_id = ? AND user_id = ?');

  const insertVisit = db.prepare(
    'INSERT OR IGNORE INTO visits (project_id, user_id) VALUES (?, ?)',
  );

  return {
    /** Lists every project as seen by one viewer. Pass null for someone not signed in. */
    list: (viewerId) =>
      selectAll.all({ viewerId }).map((row) => ({
        ...row,
        isMine: Boolean(row.isMine),
        isLiked: Boolean(row.isLiked),
        screenshotIds: JSON.parse(row.screenshotIds),
      })),
    listByUser: (userId) => selectByUser.all(userId),
    /** The id of the project that others liked most in the last days, or null if none was. */
    findMostLikedId: (days) => selectMostLiked.get(days)?.id ?? null,
    findById: (id) => selectById.get(id) ?? null,
    existsByUrl: (url) => selectByUrl.get(url) !== undefined,
    /** The pedestals in use in a room, in order. */
    listSlots: (room) => selectSlots.all(room).map((row) => row.slot),
    move: (id, { room, slot }) => updatePlace.run(room, slot, id),
    saveNote: (id, note) => updateNote.run(note, id),
    saveCover: (id, screenshotId) => updateCover.run(screenshotId, id),
    /** Saves what GitHub says about it now. */
    saveDetails: (id, { description, language, stars }) =>
      updateDetails.run({ id, description, language, stars }),
    create: (project) => insert.run(project),
    delete: (id) => remove.run(id),
    /** Returns false if this person already liked it. */
    like: (projectId, userId) => insertLike.run(projectId, userId).changes > 0,
    unlike: (projectId, userId) => removeLike.run(projectId, userId),
    visit: (projectId, userId) => insertVisit.run(projectId, userId),
  };
}
