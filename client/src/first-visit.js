const STORAGE_KEY = 'hall-welcomed';

/** Whether this browser has never been here. Answers yes only once. */
export function takeFirstVisit() {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return false;
    localStorage.setItem(STORAGE_KEY, 'yes');
    return true;
  } catch {
    // Storage is blocked: better no introduction than the same one every time.
    return false;
  }
}
