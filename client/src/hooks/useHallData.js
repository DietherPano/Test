import { useEffect, useSyncExternalStore } from 'react';

const REFRESH_MS = 10_000;

/** Loads the session and the hall, then keeps the hall fresh. */
export function useHallData(store, onError) {
  useEffect(() => {
    Promise.all([store.refreshSession(), store.refreshHall()]).catch((error) =>
      onError(error.message),
    );
    const timer = setInterval(() => {
      // A missed refresh is harmless: the next one catches up.
      if (!document.hidden) store.refreshHall().catch(() => {});
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [store, onError]);

  return useSyncExternalStore(store.subscribe, store.getState);
}
