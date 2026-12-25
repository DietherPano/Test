import { toLook } from '../../shared/character.js';
import { HttpError } from '../lib/http-error.js';

export function createProfileService({ users, projects, achievementService }) {
  return {
    /** Everything public about one person. */
    getProfile(login) {
      const user = users.findByLogin(login);
      if (!user) throw new HttpError(404, 'Nobody by that name has signed in here.');
      return {
        id: user.id,
        login: user.login,
        look: user.look,
        joinedAt: user.joinedAt,
        projects: projects.listByUser(user.id),
        achievements: achievementService.list(user.id),
      };
    },

    /** What a link to this person's profile should say. */
    describe(name) {
      const { login, projects: own, achievements } = this.getProfile(name);
      const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`;
      return {
        title: `${login} in the Hall of Achievements`,
        description: `${count(own.length, 'project')} and ${count(achievements.length, 'achievement')}.`,
      };
    },

    saveLook(user, look) {
      const cleanLook = toLook(look);
      if (!cleanLook) throw new HttpError(400, 'That character is not available.');
      users.saveLook(user.id, cleanLook);
    },
  };
}
