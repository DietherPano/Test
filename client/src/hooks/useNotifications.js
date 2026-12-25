import { useEffect, useState } from 'react';
import { api } from '../api.js';

/** Loads the newest notifications once, and marks them as read. */
export function useNotifications(store) {
  const [notifications, setNotifications] = useState(null); // null while loading
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const { notifications: loaded } = await api.getNotifications();
      if (!isCurrent) return;
      // This list keeps showing which ones were new.
      setNotifications(loaded);
      const hasNew = loaded.some((notification) => !notification.isRead);
      if (hasNew) await store.markNotificationsRead(loaded[0].id);
    }
    load().catch((problem) => isCurrent && setError(problem.message));
    return () => {
      isCurrent = false;
    };
  }, [store]);

  return { notifications, error };
}
