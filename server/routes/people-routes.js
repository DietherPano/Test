import { Router } from 'express';

export function createPeopleRoutes({ profileService }) {
  const router = Router();

  router.get('/:login', (req, res) => {
    res.set('Cache-Control', 'no-store').json(profileService.getProfile(req.params.login));
  });

  return router;
}
