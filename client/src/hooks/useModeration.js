import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAction } from './useAction.js';

/** Loads the moderation overview and keeps it current as decisions are made. */
export function useModeration(store) {
  const [overview, setOverview] = useState(null);
  const [loadError, setLoadError] = useState('');
  const { isBusy, error, run } = useAction();

  useEffect(() => {
    let isCurrent = true;
    api.getModeration().then(
      (result) => isCurrent && setOverview(result),
      (problem) => isCurrent && setLoadError(problem.message),
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  const decide = (call) => run(async () => setOverview(await store.moderate(call)));

  return {
    overview,
    isBusy,
    error: error || loadError,
    dismissProjectReports: (id) => decide(() => api.dismissProjectReports(id)),
    dismissCommentReports: (id) => decide(() => api.dismissCommentReports(id)),
    removeProject: (id) => decide(() => api.removeProject(id).then(api.getModeration)),
    removeScreenshot: (projectId, id) =>
      decide(() => api.removeScreenshot(projectId, id).then(api.getModeration)),
    removeComment: (id) => decide(() => api.removeComment(id).then(api.getModeration)),
    ban: (userId) => decide(() => api.ban(userId)),
    unban: (userId) => decide(() => api.unban(userId)),
  };
}
