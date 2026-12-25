import { useEffect, useState, useSyncExternalStore } from 'react';

// Changes also arrive over the live connection. This is for when that is down.
const REFRESH_MS = 60_000;
const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 10_000;

const isHallLoaded = ({ hall }) => Object.keys(hall.rooms).length > 0;

/**
 * Loads the session and the hall, trying again until both are there, then keeps the hall fresh.
 * `problem` says why loading failed, until it works.
 */
export function useHallData(store) {
  const { hall, session } = useSyncExternalStore(store.subscribe, store.getState);
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    let retryMs = FIRST_RETRY_MS;
    let timer;
    let isStopped = false;

    async function load() {
      const state = store.getState();
      try {
        await Promise.all([
          state.session.isLoaded || store.refreshSession(),
          isHallLoaded(state) || store.refreshHall(),
        ]);
        if (!isStopped) setProblem(null);
      } catch (error) {
        if (isStopped) return;
        setProblem(error.message);
        timer = setTimeout(load, retryMs);
        retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
      }
    }
    load();
    return () => {
      isStopped = true;
      clearTimeout(timer);
    };
  }, [store]);

  useEffect(() => {
    function refresh() {
      // A missed refresh is harmless: the next one catches up.
      if (!document.hidden) store.refreshHall().catch(() => {});
    }
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [store]);

  return { hall, session, problem, isLoaded: session.isLoaded && isHallLoaded({ hall }) };
}
