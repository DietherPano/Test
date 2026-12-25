import { isLook } from '../../shared/character.js';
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
      if (!isLook(look)) throw new HttpError(400, 'That character is not available.');
      const { hair, skin, outfit } = look;
      users.saveLook(user.id, { hair, skin, outfit });
    },
  };
}
