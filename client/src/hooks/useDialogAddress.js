import { useEffect } from 'react';

const PROFILE_PATH = /^\/people\/([^/]+)\/?$/;
const MODERATION_PATH = '/moderation';

/** The dialog to open first, so that links to a profile or to moderation work. */
export function readDialogFromAddress() {
  if (location.pathname === MODERATION_PATH) return { type: 'moderation' };
  const login = location.pathname.match(PROFILE_PATH)?.[1];
  return login ? { type: 'profile', login: decodeURIComponent(login) } : null;
}

function pathFor(dialog) {
  if (dialog?.type === 'profile') return `/people/${encodeURIComponent(dialog.login)}`;
  if (dialog?.type === 'moderation') return MODERATION_PATH;
  return '/';
}

/** Keeps the address in step with the open dialog, so it can be copied and shared. */
export function useDialogAddress(dialog) {
  const path = pathFor(dialog);

  useEffect(() => {
    if (location.pathname !== path) history.replaceState(null, '', path);
  }, [path]);
}
