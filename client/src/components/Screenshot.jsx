import { projectName } from '../projects.js';

/** A project's picture, which opens at full size. Shows nothing if it has none. */
export function Screenshot({ project }) {
  const { id, screenshotVersion } = project;
  if (!screenshotVersion) return null;
  const address = `/api/projects/${id}/screenshot?v=${screenshotVersion}`;

  return (
    <a className="screenshot" href={address} target="_blank" rel="noreferrer">
      <img src={address} alt={`Screenshot of ${projectName(project)}`} />
    </a>
  );
}
