import { useEffect, useState } from 'react';
import { api } from '../api.js';

/** Loads one person's public profile. Give the component a `key` of the login to reset it. */
export function useProfile(login) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    api.getProfile(login).then(
      (result) => isCurrent && setProfile(result),
      (problem) => isCurrent && setError(problem.message),
    );
    return () => {
      isCurrent = false;
    };
  }, [login]);

  return { profile, error };
}
