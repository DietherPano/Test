import { useState } from 'react';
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

function saveLook(look) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(look));
  } catch {
    // Storage is blocked: the look still lasts until the page closes.
  }
}

/** The visitor's character, remembered in this browser. New visitors get a random one. */
export function useLook() {
  const [look, setLook] = useState(() => {
    const initial = loadLook();
    saveLook(initial);
    return initial;
  });

  function changeLook(next) {
    setLook(next);
    saveLook(next);
  }

  return [look, changeLook];
}
