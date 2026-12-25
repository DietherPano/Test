import { useEffect, useState } from 'react';
import { api } from '../api.js';

/** The signed-in person's profile and public repositories. `choices` is null while loading. */
export function useProjectChoices() {
  const [state, setState] = useState({ choices: null, error: null });

  useEffect(() => {
    let isCurrent = true;
    const update = (next) => isCurrent && setState(next);
    api.getProjectChoices().then(
      ({ choices }) => update({ choices, error: null }),
      (error) => update({ choices: null, error: error.message }),
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  return state;
}
