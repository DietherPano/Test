import { HttpError } from '../lib/http-error.js';

/** Runs a lookup, and gives null if there is no such thing. */
function findOrNull(lookUp) {
  try {
    return lookUp();
  } catch (error) {
    // A URIError means an address with broken escapes, such as "/people/%".
    if (error instanceof HttpError || error instanceof URIError) return null;
    throw error;
  }
}

/**
 * Finds out what a shared link is about, for the preview that chat apps and social sites show.
 * Leaves `{ title, description, image }` in `res.locals.page` for whoever serves the page.
 */
export function describePages({ projectService, profileService, baseUrl }) {
  return (req, res, next) => {
    const [, kind, key] = req.path.match(/^\/(projects|people)\/([^/]+)\/?$/) ?? [];
    if (kind === 'projects') {
      res.locals.page = findOrNull(() => projectService.describe(key, baseUrl));
    } else if (kind === 'people') {
      res.locals.page = findOrNull(() => profileService.describe(decodeURIComponent(key)));
    }
    next();
  };
}
