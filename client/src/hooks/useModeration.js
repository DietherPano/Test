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
    dismissReports: (projectId) => decide(() => api.dismissReports(projectId)),
    removeProject: (projectId) =>
      decide(async () => {
        await api.removeProject(projectId);
        return api.getModeration();
      }),
    ban: (userId) => decide(() => api.ban(userId)),
    unban: (userId) => decide(() => api.unban(userId)),
  };
}
