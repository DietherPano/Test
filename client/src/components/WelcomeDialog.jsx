import { Dialog } from './Dialog.jsx';

/** Explains the hall to someone new. Leave out `onSignIn` for people who already did. */
export function WelcomeDialog({ hasProjects, onTour, onSignIn, onClose }) {
  return (
    <Dialog title="Welcome to the Hall of Achievements" onClose={onClose}>
      <p>This museum shows GitHub projects that people are proud of. Each stand holds one.</p>
      <dl className="controls-help">
        <dt>Walk</dt>
        <dd>
          Click or tap where you want to go<span className="keys">, or use WASD</span>.
        </dd>
        <dt>See a project</dt>
        <dd>
          Click or tap its stand
          <span className="keys">
            , or press <kbd>E</kbd> beside it
          </span>
          .
        </dd>
        <dt>Change rooms</dt>
        <dd>
          Go through a door, or open the map
          <span className="keys">
            {' '}
            with <kbd>M</kbd>
          </span>
          .
        </dd>
        <dt>Say hello</dt>
        <dd>
          Wave, clap or send a heart
          <span className="keys">
            {' '}
            with <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>
          </span>
          .
        </dd>
      </dl>
      <div className="actions">
        {hasProjects && (
          <button type="button" className="primary" onClick={onTour}>
            Take the tour
          </button>
        )}
        <button type="button" onClick={onClose}>
          Look around
        </button>
        {onSignIn && (
          <button type="button" onClick={onSignIn}>
            Sign in
          </button>
        )}
      </div>
    </Dialog>
  );
}
