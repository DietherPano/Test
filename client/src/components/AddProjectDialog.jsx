import { useEffect, useRef } from 'react';
import { useAction } from '../hooks/useAction.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
import { RoomSelect } from './RoomSelect.jsx';

/** `room` is the one chosen at first. */
export function AddProjectDialog({ room, onSubmit, onClose }) {
  const urlRef = useRef(null);
  const { isBusy, error, run } = useAction();

  useEffect(() => urlRef.current.focus(), []);

  function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    run(() => onSubmit(values));
  }

  return (
    <Dialog title="Add your project" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="meta">Link a public repository you own, or your profile.</p>
        <label>
          GitHub link
          <input
            ref={urlRef}
            name="url"
            required
            placeholder="https://github.com/you/project"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <RoomSelect defaultValue={room} />
        <label>
          What are you proud of? (optional)
          <textarea name="note" rows={3} maxLength={280} />
        </label>
        <ErrorText>{error}</ErrorText>
        <div className="actions">
          <button className="primary" disabled={isBusy}>
            Put it on display
          </button>
        </div>
      </form>
    </Dialog>
  );
}
