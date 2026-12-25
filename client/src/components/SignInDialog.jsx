import { Dialog } from './Dialog.jsx';

/** `returnTo` is the page to come back to. */
export function SignInDialog({ signInUrl, returnTo = '/', onClose }) {
  return (
    <Dialog title="Sign in to take part" onClose={onClose}>
      <p>
        Use your GitHub account to add projects and like other people&apos;s. We only see your
        public username.
      </p>
      {signInUrl ? (
        <div className="actions">
          <a
            className="button primary"
            href={`${signInUrl}?return=${encodeURIComponent(returnTo)}`}
          >
            Continue with GitHub
          </a>
        </div>
      ) : (
        <p className="error">Sign-in is not set up on this server yet.</p>
      )}
    </Dialog>
  );
}
