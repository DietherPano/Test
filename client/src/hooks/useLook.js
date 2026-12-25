import { useEffect, useState } from 'react';
import { createRandomLook, isLook } from '../../../shared/character.js';

const STORAGE_KEY = 'hall-look';

function loadLook() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (isLook(saved)) return saved;
  } catch {
    // Storage is blocked or damaged, so fall through to a new look.
  }
  return createRandomLook();
}

function storeLook(look) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(look));
  } catch {
    // Storage is blocked: the look still lasts until the page closes.
  }
}

/**
 * The visitor's character. Guests keep it in this browser, and signed-in people in their
 * account. New visitors get a random one.
 */
export function useLook(store, user, onError) {
  const [browserLook, setBrowserLook] = useState(() => {
    const initial = loadLook();
    storeLook(initial);
    return initial;
  });
  const hasNoSavedLook = user !== null && user.look === null;

  // The first time someone signs in, their account takes on the character they already have.
  useEffect(() => {
    if (hasNoSavedLook) store.saveLook(browserLook).catch((error) => onError(error.message));
  }, [store, hasNoSavedLook, browserLook, onError]);

  function changeLook(next) {
    setBrowserLook(next);
    storeLook(next);
    if (user) store.saveLook(next).catch((error) => onError(error.message));
  }

  return [user?.look ?? browserLook, changeLook];
}
