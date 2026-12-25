import { createHash } from 'node:crypto';
import { MAX_SCREENSHOT_SIDE } from '../../shared/screenshots.js';
import { HttpError } from '../lib/http-error.js';
import { readJpegSize } from '../lib/jpeg.js';

const isSideAllowed = (side) => side >= 1 && side <= MAX_SCREENSHOT_SIDE;

function validate(image) {
  const size = Buffer.isBuffer(image) ? readJpegSize(image) : null;
  if (!size) throw new HttpError(400, 'Send the screenshot as a JPEG picture.');
  // A small file can still unpack into a picture big enough to freeze a browser.
  if (!isSideAllowed(size.width) || !isSideAllowed(size.height)) {
    throw new HttpError(
      400,
      `Screenshots can be at most ${MAX_SCREENSHOT_SIDE} pixels wide or tall.`,
    );
  }
}

export function createScreenshotService({ screenshots, projects, projectReports }) {
  function getProject(id) {
    const project = projects.findById(id);
    if (!project) throw new HttpError(404, 'That project is no longer here.');
    return project;
  }

  return {
    /** A project's `{ version, image }`. The version changes with the picture. */
    get(projectId) {
      const screenshot = screenshots.find(projectId);
      if (!screenshot) throw new HttpError(404, 'That project has no screenshot.');
      return screenshot;
    },

    /** Only for owners, so that admins cannot put pictures on someone else's project. */
    save(user, projectId, image) {
      const project = getProject(projectId);
      if (project.userId !== user.id) {
        throw new HttpError(403, 'You can only add a screenshot to your own project.');
      }
      validate(image);
      const version = createHash('sha256').update(image).digest('hex').slice(0, 16);
      screenshots.save({ projectId: project.id, version, image });
      // People whose earlier report was dismissed have not judged this picture yet.
      projectReports.deleteDismissed(project.id);
    },

    remove(user, projectId) {
      const project = getProject(projectId);
      if (project.userId !== user.id && !user.isAdmin) {
        throw new HttpError(403, 'You can only change your own project.');
      }
      screenshots.delete(project.id);
    },
  };
}
