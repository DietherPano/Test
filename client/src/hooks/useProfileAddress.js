import { useEffect } from 'react';

const PROFILE_PATH = /^\/people\/([^/]+)\/?$/;

/** The dialog to open first, so that links to a profile work. */
export function readDialogFromAddress() {
  const login = location.pathname.match(PROFILE_PATH)?.[1];
  return login ? { type: 'profile', login: decodeURIComponent(login) } : null;
}

/** Keeps the address in step with the open profile, so it can be copied and shared. */
export function useProfileAddress(dialog) {
  const path = dialog?.type === 'profile' ? `/people/${encodeURIComponent(dialog.login)}` : '/';

  useEffect(() => {
    if (location.pathname !== path) history.replaceState(null, '', path);
  }, [path]);
}
