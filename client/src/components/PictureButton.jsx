import { useRef } from 'react';
import { MAX_SCREENSHOTS } from '../../../shared/screenshots.js';
import { prepareScreenshots } from '../screenshot-file.js';

/**
 * Lets someone choose pictures for a project that already has `count`. Passes them to `onPick`,
 * ready to upload. `action` comes from useAction.
 */
export function PictureButton({ count, action, onPick }) {
  const inputRef = useRef(null);
  const isFull = count >= MAX_SCREENSHOTS;

  function handleFiles(event) {
    const input = event.currentTarget;
    const files = [...input.files];
    // Otherwise choosing the same file again would do nothing.
    input.value = '';
    if (files.length === 0) return;
    action.run(async () => onPick(await prepareScreenshots(files, MAX_SCREENSHOTS - count)));
  }

  return (
    <>
      <button
        type="button"
        disabled={action.isBusy || isFull}
        onClick={() => inputRef.current.click()}
      >
        Add pictures ({count}/{MAX_SCREENSHOTS})
      </button>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
    </>
  );
}
