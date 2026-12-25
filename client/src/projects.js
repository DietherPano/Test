/** Names a project the way GitHub does: "owner/repo", or "owner" for a profile. */
export const projectName = ({ owner, repo }) => (repo ? `${owner}/${repo}` : owner);

export const confirmBan = (login) =>
  confirm(`Ban ${login}? This deletes their projects, likes and comments, and cannot be undone.`);

/** Prefers a slot such as the nearest pedestal, then the first free one. Null if none is free. */
export function findFreeSlot({ slots, projects }, preferredSlot) {
  const taken = new Set(projects.map((project) => project.slot));
  if (preferredSlot !== null && !taken.has(preferredSlot)) return preferredSlot;
  for (let slot = 0; slot < slots; slot++) if (!taken.has(slot)) return slot;
  return null;
}
