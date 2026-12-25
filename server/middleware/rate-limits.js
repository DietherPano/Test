import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { HttpError } from '../lib/http-error.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const TOO_MANY = 429;

/** How many requests are allowed in each window of time. */
export const DEFAULT_LIMITS = {
  signIn: { limit: 30, windowMs: 10 * MINUTE },
  api: { limit: 300, windowMs: MINUTE },
  addProject: { limit: 20, windowMs: HOUR },
  listChoices: { limit: 60, windowMs: HOUR },
  refreshDetails: { limit: 30, windowMs: HOUR },
  addComment: { limit: 30, windowMs: HOUR },
  addScreenshot: { limit: 60, windowMs: HOUR },
  like: { limit: 60, windowMs: MINUTE },
  report: { limit: 10, windowMs: HOUR },
};

/** Counts signed-in people by account and guests by address. */
const identify = (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip));

function createLimiter(options, onLimit) {
  return rateLimit({
    ...options,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: identify,
    handler: onLimit,
  });
}

export function createRateLimiters(limits) {
  const reject = (message) => () => {
    throw new HttpError(TOO_MANY, message);
  };
  return {
    // Sign-in is a full page load, so send people back to the hall instead of to raw JSON.
    signIn: createLimiter(limits.signIn, (_req, res) => res.redirect('/?sign-in=busy')),
    api: createLimiter(limits.api, reject('You are going too fast. Wait a minute and try again.')),
    addProject: createLimiter(
      limits.addProject,
      reject('You have added a lot of projects. Try again in an hour.'),
    ),
    listChoices: createLimiter(
      limits.listChoices,
      reject('You have loaded your repositories a lot. Paste a link instead.'),
    ),
    refreshDetails: createLimiter(
      limits.refreshDetails,
      reject('You have asked GitHub a lot. Try again in an hour.'),
    ),
    addComment: createLimiter(
      limits.addComment,
      reject('You have written a lot of comments. Try again in an hour.'),
    ),
    addScreenshot: createLimiter(
      limits.addScreenshot,
      reject('You have uploaded a lot of pictures. Try again in an hour.'),
    ),
    like: createLimiter(limits.like, reject('That is a lot of likes. Try again in a minute.')),
    report: createLimiter(
      limits.report,
      reject('You have sent a lot of reports. Try again in an hour.'),
    ),
  };
}
