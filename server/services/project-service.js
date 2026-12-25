import { buildGitHubUrl, parseGitHubUrl } from '../lib/github-url.js';
import { HttpError } from '../lib/http-error.js';

const SLOTS_PER_ROW = 4;
const MIN_ROWS = 3;
const MAX_NOTE_LENGTH = 280;

export function createProjectService({ projects, achievementService, github }) {
  /** Keeps a full empty row beyond the last project, so the hall never fills up. */
  function countSlots() {
    const lastSlot = projects.findLastSlot();
    const usedRows = lastSlot === null ? 0 : Math.floor(lastSlot / SLOTS_PER_ROW) + 1;
    return Math.max(MIN_ROWS, usedRows + 1) * SLOTS_PER_ROW;
  }

  function validate({ url, slot, note = '' }) {
    const link = parseGitHubUrl(url);
    if (!link) throw new HttpError(400, 'Use a link like https://github.com/you/project.');
    if (typeof note !== 'string' || note.trim().length > MAX_NOTE_LENGTH) {
      throw new HttpError(400, `The note can be at most ${MAX_NOTE_LENGTH} characters.`);
    }
    if (!Number.isInteger(slot) || slot < 0 || slot >= countSlots()) {
      throw new HttpError(400, 'That pedestal does not exist.');
    }
    return { link, slot, note: note.trim() };
  }

  function getProject(id) {
    const project = projects.findById(id);
    if (!project) throw new HttpError(404, 'That project is no longer here.');
    return project;
  }

  return {
    getHall: (user) => ({
      slots: countSlots(),
      projects: projects.list(user?.id ?? null),
      newAchievements: user ? achievementService.listUnseenIds(user.id) : [],
    }),

    async add(user, input) {
      const { link, slot, note } = validate(input);
      const { ownerId, ...details } = await github.fetchProject(link);
      if (ownerId !== user.githubId) {
        throw new HttpError(
          403,
          `Only ${details.owner} can add that. Use a link from your account.`,
        );
      }
      const url = buildGitHubUrl(details);
      if (projects.existsByUrl(url)) {
        throw new HttpError(409, 'That project is already in the hall.');
      }
      if (projects.existsBySlot(slot)) {
        throw new HttpError(409, 'Someone just took that pedestal. Pick another one.');
      }
      projects.create({ ...details, url, slot, note, userId: user.id });
      achievementService.review(user.id);
    },

    remove(user, id) {
      if (getProject(id).userId !== user.id && !user.isAdmin) {
        throw new HttpError(403, 'You can only remove your own project.');
      }
      projects.delete(id);
    },

    like(user, id) {
      const project = getProject(id);
      projects.like(project.id, user.id);
      achievementService.review(user.id);
      achievementService.review(project.userId);
    },
    /** Remembers that someone opened a project. */
    visit(user, id) {
      projects.visit(getProject(id).id, user.id);
      achievementService.review(user.id);
    },

    unlike: (user, id) => projects.unlike(getProject(id).id, user.id),
  };
}
