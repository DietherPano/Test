import { useState } from 'react';

/** Runs one async action at a time and keeps its error message for display. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setIsBusy(true);
    setError('');
    try {
      await action();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setIsBusy(false);
    }
  }

  return { isBusy, error, run };
}
