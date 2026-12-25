/** Names a project the way GitHub does: "owner/repo", or "owner" for a profile. */
export const projectName = ({ owner, repo }) => (repo ? `${owner}/${repo}` : owner);

/** Whether someone may change a project. `user` is null for someone not signed in. */
export const canManage = (project, user) => project.isMine || Boolean(user?.isAdmin);

export const confirmBan = (login) =>
  confirm(`Ban ${login}? This deletes their projects, likes and comments, and cannot be undone.`);

/**
 * Finds an empty pedestal in a room: the preferred one, such as the nearest, or else the first.
 * Null if none is free.
 */
export function findFreeSlot({ rooms, projects }, room, preferredSlot = null) {
  const inRoom = projects.filter((project) => project.room === room);
  const taken = new Set(inRoom.map((project) => project.slot));
  if (preferredSlot !== null && !taken.has(preferredSlot)) return preferredSlot;
  for (let slot = 0; slot < rooms[room]; slot++) if (!taken.has(slot)) return slot;
  return null;
}
