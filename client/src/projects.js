import { ROOMS } from '../../shared/rooms.js';

/** Names a project the way GitHub does: "owner/repo", or "owner" for a profile. */
export const projectName = ({ owner, repo }) => (repo ? `${owner}/${repo}` : owner);

/** The page that opens the hall with this project's window. */
export const projectPath = (id) => `/projects/${id}`;

/** The page that opens the form for a new project. */
export const ADD_PATH = '/add';

export const screenshotAddress = (projectId, id) => `/api/projects/${projectId}/screenshots/${id}`;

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

/** The projects in the order a tour shows them: room by room, most liked first. */
export function planTour(projects) {
  const rooms = Object.keys(ROOMS);
  return projects.toSorted(
    (a, b) => rooms.indexOf(a.room) - rooms.indexOf(b.room) || b.likes - a.likes || a.id - b.id,
  );
}

/** Narrows down what someone can add. The chosen one always stays, so it can't get lost. */
export function filterChoices(choices, search, chosenUrl) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return choices.filter(({ url, repo, description, language }) => {
    const text = [repo ?? 'my profile', description, language].join(' ').toLowerCase();
    return url === chosenUrl || words.every((word) => text.includes(word));
  });
}
