import { useAction } from '../hooks/useAction.js';
import { ErrorText } from './ErrorText.jsx';
import { NoteField } from './NoteField.jsx';
import { PictureButton } from './PictureButton.jsx';
import { RoomSelect } from './RoomSelect.jsx';

function NoteForm({ note, isBusy, onSave }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSave(event.currentTarget.elements.note.value);
  }

  return (
    <form onSubmit={handleSubmit}>
      <NoteField defaultValue={note} />
      <div className="actions">
        <button disabled={isBusy}>Save note</button>
      </div>
    </form>
  );
}

/** What an owner or an admin can change. Admins can only move other people's projects. */
export function ManageProject({ project, store }) {
  const { id, room, isMine, screenshotIds } = project;
  const action = useAction();

  function handleMove(event) {
    const { value } = event.target;
    action.run(() => store.moveProject(id, value));
  }

  const roomSelect = <RoomSelect value={room} disabled={action.isBusy} onChange={handleMove} />;
  return (
    <section>
      {isMine && (
        <div className="actions">
          <PictureButton
            count={screenshotIds.length}
            action={action}
            onPick={(images) => store.addScreenshots(id, images)}
          />
        </div>
      )}
      <ErrorText>{action.error}</ErrorText>
      {isMine ? (
        <details>
          <summary>Edit project</summary>
          <NoteForm
            note={project.note ?? ''}
            isBusy={action.isBusy}
            onSave={(note) => action.run(() => store.editNote(id, note))}
          />
          {roomSelect}
          <p className="meta">Changed the description or got new stars on GitHub?</p>
          <button
            type="button"
            disabled={action.isBusy}
            onClick={() => action.run(() => store.refreshDetails(id))}
          >
            Update from GitHub
          </button>
        </details>
      ) : (
        roomSelect
      )}
    </section>
  );
}
