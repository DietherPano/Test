import { useState } from 'react';
import { useAction } from '../hooks/useAction.js';
import { useProjectChoices } from '../hooks/useProjectChoices.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';
import { NoteField } from './NoteField.jsx';
import { PictureField } from './PictureField.jsx';
import { ProjectPicker } from './ProjectPicker.jsx';
import { RoomSelect } from './RoomSelect.jsx';

function LinkInput({ url, onChange }) {
  return (
    <label>
      GitHub link
      <input
        required
        placeholder="https://github.com/you/project"
        autoComplete="off"
        spellCheck={false}
        value={url}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

/** Asks which project to add: one from a list or, if that fails or they prefer, a link. */
function ProjectSource({ url, onChange }) {
  const { choices, error } = useProjectChoices();
  const [isTyping, setIsTyping] = useState(false);

  function switchSource() {
    onChange('');
    setIsTyping(!isTyping);
  }

  if (error) {
    return (
      <>
        <p className="meta">Your repositories could not be loaded. {error}</p>
        <LinkInput url={url} onChange={onChange} />
      </>
    );
  }
  return (
    <>
      {isTyping && <LinkInput url={url} onChange={onChange} />}
      {!isTyping && !choices && <p role="status">Loading your repositories…</p>}
      {!isTyping && choices && (
        <ProjectPicker choices={choices} chosenUrl={url} onPick={onChange} />
      )}
      <button type="button" className="switch-source" onClick={switchSource}>
        {isTyping ? 'Choose from a list' : 'Paste a link instead'}
      </button>
    </>
  );
}

/** `room` is the one chosen at first. */
export function AddProjectDialog({ room, onSubmit, onClose }) {
  const [url, setUrl] = useState('');
  const [pictures, setPictures] = useState([]);
  const preparing = useAction();
  const { isBusy, error, run } = useAction();

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = { url, room: form.get('room'), note: form.get('note') };
    run(() => onSubmit(values, pictures));
  }

  return (
    <Dialog title="Add your project" hasUnsaved={pictures.length > 0} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <ProjectSource url={url} onChange={setUrl} />
        <RoomSelect defaultValue={room} />
        <NoteField />
        <PictureField pictures={pictures} action={preparing} onChange={setPictures} />
        <ErrorText>{error}</ErrorText>
        <div className="actions">
          <button className="primary" disabled={isBusy || preparing.isBusy || !url.trim()}>
            {isBusy ? 'Adding…' : 'Put it on display'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
