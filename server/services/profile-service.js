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

    saveLook(user, look) {
      const cleanLook = toLook(look);
      if (!cleanLook) throw new HttpError(400, 'That character is not available.');
      users.saveLook(user.id, cleanLook);
    },
  };
}
