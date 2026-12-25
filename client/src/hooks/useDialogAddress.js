import { useEffect, useEffectEvent, useRef } from 'react';
import { DEFAULT_ROOM } from '../../../shared/rooms.js';
import { ADD_PATH, projectPath } from '../projects.js';

const PROJECT_PATH = /^\/projects\/(\d+)\/?$/;
const PROFILE_PATH = /^\/people\/([^/]+)\/?$/;
const MODERATION_PATH = '/moderation';

/** The dialog to open first, so that links to a project, a profile or moderation work. */
export function readDialogFromAddress() {
  const { pathname } = location;
  if (pathname === MODERATION_PATH) return { type: 'moderation' };
  if (pathname === ADD_PATH) return { type: 'add', room: DEFAULT_ROOM, slot: null };
  const id = pathname.match(PROJECT_PATH)?.[1];
  if (id) return { type: 'project', id: Number(id) };
  const login = pathname.match(PROFILE_PATH)?.[1];
  return login ? { type: 'profile', login: decodeURIComponent(login) } : null;
}

const PATHS = {
  profile: ({ login }) => `/people/${encodeURIComponent(login)}`,
  project: ({ id }) => projectPath(id),
  add: () => ADD_PATH,
  'sign-in': ({ returnTo }) => returnTo ?? '/',
  moderation: () => MODERATION_PATH,
};

/**
 * Keeps the address in step with the open dialog, so it can be copied and shared. An open dialog
 * is a step in the browser's history, so the Back button closes it with `onBack`.
 */
export function useDialogAddress(dialog, onBack) {
  const isOpen = dialog !== null;
  const path = PATHS[dialog?.type]?.(dialog) ?? '/';
  const wasOpen = useRef(isOpen);
  const hasHistoryStep = useRef(false);
  const goBack = useEffectEvent(onBack);

  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      history.pushState(null, '', path);
      hasHistoryStep.current = true;
    } else if (!isOpen && hasHistoryStep.current) {
      hasHistoryStep.current = false;
      history.back();
    } else if (location.pathname !== path) {
      history.replaceState(null, '', path);
    }
    wasOpen.current = isOpen;
  }, [isOpen, path]);

  useEffect(() => {
    function handlePopState() {
      // Without a step, this is our own call to `history.back` above.
      if (!hasHistoryStep.current) return;
      hasHistoryStep.current = false;
      goBack();
    }
    addEventListener('popstate', handlePopState);
    return () => removeEventListener('popstate', handlePopState);
  }, []);
}
