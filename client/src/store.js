import { api } from './api.js';

/** Holds what the server last told us. Works with React's useSyncExternalStore. */
export function createStore() {
  const listeners = new Set();
  let state = {
    hall: { slots: 0, projects: [], newAchievements: [] },
    session: { isLoaded: false, user: null, signInUrl: null },
  };
  let changeCount = 0;
  let lastLookSave = Promise.resolve();

  function set(patch) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  /** Runs an API call that changes the hall and answers with its new state. */
  async function change(call) {
    changeCount++;
    try {
      set({ hall: await call() });
    } catch (error) {
      if (error.status === 401) set({ session: { ...state.session, user: null } });
      throw error;
    } finally {
      changeCount++;
    }
  }

  async function refreshSession() {
    set({ session: { ...(await api.getSession()), isLoaded: true } });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    refreshSession,
    async refreshHall() {
      const countBefore = changeCount;
      const hall = await api.getHall();
      // Drop this answer if a change overtook it, or it would briefly undo that change.
      if (countBefore === changeCount) set({ hall });
    },
    async signOut() {
      await api.signOut();
      await Promise.all([refreshSession(), change(api.getHall)]);
    },
    /** Shows the new look at once. Saves run in order, so the last choice wins. */
    saveLook(look) {
      set({ session: { ...state.session, user: { ...state.session.user, look } } });
      const save = () => api.saveLook(look);
      lastLookSave = lastLookSave.then(save, save);
      return lastLookSave;
    },
    markAchievementSeen: (id) =>
      change(async () => {
        await api.markAchievementSeen(id);
        return api.getHall();
      }),
    visitProject: (id) => change(() => api.visitProject(id)),
    addProject: (project) => change(() => api.addProject(project)),
    removeProject: (id) => change(() => api.removeProject(id)),
    toggleLike: ({ id, isLiked }) => change(() => (isLiked ? api.unlike(id) : api.like(id))),
  };
}
