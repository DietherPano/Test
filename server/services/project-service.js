import { DEFAULT_ROOM, ROOMS, isRoom } from '../../shared/rooms.js';
import { buildGitHubUrl, parseGitHubUrl } from '../lib/github-url.js';
import { HttpError } from '../lib/http-error.js';

const SLOTS_PER_ROW = 4;
const MIN_ROWS = 3;
const DAYS_IN_WEEK = 7;
const MAX_NOTE_LENGTH = 280;

export function createProjectService({
  projects,
  achievementService,
  notificationService,
  projectReports,
  github,
}) {
  /** Keeps a full empty row beyond a room's last project, so no room ever fills up. */
  function countSlots(room) {
    const lastSlot = projects.listSlots(room).at(-1);
    const usedRows = lastSlot === undefined ? 0 : Math.floor(lastSlot / SLOTS_PER_ROW) + 1;
    return Math.max(MIN_ROWS, usedRows + 1) * SLOTS_PER_ROW;
  }

  function findFreeSlot(room) {
    const taken = new Set(projects.listSlots(room));
    let slot = 0;
    while (taken.has(slot)) slot++;
    return slot;
  }

  function validateRoom(room) {
    if (!isRoom(room)) throw new HttpError(400, 'That room does not exist.');
  }

  function validateNote(note) {
    if (typeof note !== 'string' || note.trim().length > MAX_NOTE_LENGTH) {
      throw new HttpError(400, `The note can be at most ${MAX_NOTE_LENGTH} characters.`);
    }
    return note.trim();
  }

  function validate({ url, slot, note = '', room = DEFAULT_ROOM }) {
    const link = parseGitHubUrl(url);
    if (!link) throw new HttpError(400, 'Use a link like https://github.com/you/project.');
    const cleanNote = validateNote(note);
    validateRoom(room);
    if (!Number.isInteger(slot) || slot < 0 || slot >= countSlots(room)) {
      throw new HttpError(400, 'That pedestal does not exist.');
    }
    return { link, room, slot, note: cleanNote };
  }

  function getProject(id) {
    const project = projects.findById(id);
    if (!project) throw new HttpError(404, 'That project is no longer here.');
    return project;
  }

  /** A project this person may change: their own, or any for an admin. */
  function getManagedProject(user, id) {
    const project = getProject(id);
    if (project.userId !== user.id && !user.isAdmin) {
      throw new HttpError(403, 'You can only change your own project.');
    }
    return project;
  }

  /** Only for owners, so that admins cannot put words in someone's mouth. */
  function getOwnProject(user, id) {
    const project = getProject(id);
    if (project.userId !== user.id) {
      throw new HttpError(403, 'You can only edit your own project.');
    }
    return project;
  }

  return {
    getHall: (user) => ({
      /** How many pedestals each room has. */
      rooms: Object.fromEntries(Object.keys(ROOMS).map((room) => [room, countSlots(room)])),
      projects: projects.list(user?.id ?? null),
      projectOfTheWeekId: projects.findMostLikedId(DAYS_IN_WEEK),
      newAchievements: user ? achievementService.listUnseenIds(user.id) : [],
    }),

    /** What a link to this project should say. */
    describe(id, baseUrl) {
      const { owner, repo, note, description } = getProject(id);
      const [picture] = projects
        .list(null)
        .find((project) => project.id === Number(id)).screenshotIds;
      return {
        title: `${repo ? `${owner}/${repo}` : owner} in the Hall of Achievements`,
        description: note || description || `A project by ${owner}.`,
        image: picture ? `${baseUrl}/api/projects/${id}/screenshots/${picture}` : null,
      };
    },

    /** What this person could add: their profile and public repositories. */
    async listChoices(user) {
      const describe = ({ owner, repo, description, language, isFork }) => {
        const url = buildGitHubUrl({ owner, repo });
        return { url, repo, description, language, isFork, isOnDisplay: projects.existsByUrl(url) };
      };
      const repositories = await github.fetchRepositories(user.login);
      return [
        // Someone else may have taken over an old username, so check who owns them.
        ...repositories.filter(({ ownerId }) => ownerId === user.githubId),
        { owner: user.login, repo: null, description: null, language: null, isFork: false },
      ].map(describe);
    },

    async add(user, input) {
      const { link, room, slot, note } = validate(input);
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
      if (projects.listSlots(room).includes(slot)) {
        throw new HttpError(409, 'Someone just took that pedestal. Pick another one.');
      }
      projects.create({ ...details, url, room, slot, note, userId: user.id });
      achievementService.review(user.id);
    },

    editNote(user, id, { note }) {
      const project = getOwnProject(user, id);
      projects.saveNote(project.id, validateNote(note));
      // People whose earlier report was dismissed have not judged these words yet.
      projectReports.deleteDismissed(project.id);
    },

    /** Fetches the description, language and stars again. */
    async refreshDetails(user, id) {
      const project = getOwnProject(user, id);
      projects.saveDetails(project.id, await github.fetchProject(project));
    },

    /** Moves a project to the first free pedestal in another room. */
    move(user, id, { room }) {
      const project = getManagedProject(user, id);
      validateRoom(room);
      if (project.room !== room) projects.move(project.id, { room, slot: findFreeSlot(room) });
    },

    remove: (user, id) => projects.delete(getManagedProject(user, id).id),

    like(user, id) {
      const project = getProject(id);
      const isNew = projects.like(project.id, user.id);
      if (isNew) notificationService.addLike(project, user);
      achievementService.review(user.id);
      achievementService.review(project.userId);
    },

    unlike(user, id) {
      const project = getProject(id);
      projects.unlike(project.id, user.id);
      notificationService.removeLike(project, user);
    },

    /** Remembers that someone opened a project. */
    visit(user, id) {
      projects.visit(getProject(id).id, user.id);
      achievementService.review(user.id);
    },
  };
}
