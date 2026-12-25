import { useRef } from 'react';
import { useAction } from '../hooks/useAction.js';
import { prepareScreenshot } from '../screenshot-file.js';
import { ErrorText } from './ErrorText.jsx';
import { RoomSelect } from './RoomSelect.jsx';

/** What an owner or an admin can change. Only owners can add a screenshot. */
export function ManageProject({ project, onMove, onSaveScreenshot, onRemoveScreenshot }) {
  const { id, room, isMine, screenshotVersion } = project;
  const fileRef = useRef(null);
  const { isBusy, error, run } = useAction();

  function handleFile(event) {
    const input = event.currentTarget;
    const [file] = input.files;
    // Otherwise choosing the same file again would do nothing.
    input.value = '';
    if (file) run(async () => onSaveScreenshot(id, await prepareScreenshot(file)));
  }

  function handleMove(event) {
    const { value } = event.target;
    run(() => onMove(id, value));
  }

  return (
    <section>
      <div className="actions">
        {isMine && (
          <button type="button" disabled={isBusy} onClick={() => fileRef.current.click()}>
            {screenshotVersion ? 'Replace screenshot' : 'Add screenshot'}
          </button>
        )}
        {screenshotVersion && (
          <button type="button" disabled={isBusy} onClick={() => run(() => onRemoveScreenshot(id))}>
            Remove screenshot
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
      <ErrorText>{error}</ErrorText>
      <RoomSelect value={room} disabled={isBusy} onChange={handleMove} />
    </section>
  );
}
