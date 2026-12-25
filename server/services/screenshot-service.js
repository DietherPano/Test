import { MAX_SCREENSHOTS, MAX_SCREENSHOT_SIDE } from '../../shared/screenshots.js';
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
    getImage(projectId, id) {
      const image = screenshots.findImage(projectId, id);
      if (!image) throw new HttpError(404, 'That picture is no longer here.');
      return image;
    },

    /** Only for owners, so that admins cannot put pictures on someone else's project. */
    add(user, projectId, image) {
      const project = getProject(projectId);
      if (project.userId !== user.id) {
        throw new HttpError(403, 'You can only add pictures to your own project.');
      }
      validate(image);
      if (screenshots.count(project.id) >= MAX_SCREENSHOTS) {
        throw new HttpError(409, `A project can have up to ${MAX_SCREENSHOTS} pictures.`);
      }
      screenshots.create(project.id, image);
      // People whose earlier report was dismissed have not judged this picture yet.
      projectReports.deleteDismissed(project.id);
    },

    /** Shows this picture first, in the gallery and at the project's stand. */
    makeMain(user, projectId, id) {
      const project = getProject(projectId);
      if (project.userId !== user.id) {
        throw new HttpError(403, 'You can only edit your own project.');
      }
      if (!screenshots.findImage(project.id, id)) {
        throw new HttpError(404, 'That picture is no longer here.');
      }
      projects.saveCover(project.id, Number(id));
    },

    remove(user, projectId, id) {
      const project = getProject(projectId);
      if (project.userId !== user.id && !user.isAdmin) {
        throw new HttpError(403, 'You can only change your own project.');
      }
      screenshots.delete(project.id, id);
    },
  };
}
