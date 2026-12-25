export function Toolbar({ session, onOpen, onAdd, onSignOut }) {
  const { isLoaded, user } = session;

  return (
    <nav className="toolbar">
      {isLoaded && !user && (
        <button type="button" onClick={() => onOpen('sign-in')}>
          Sign in
        </button>
      )}
      {user && (
        <button type="button" onClick={onSignOut}>
          Sign out {user.login}
        </button>
      )}
      <button type="button" onClick={() => onOpen('character')}>
        Character
      </button>
      <button type="button" onClick={() => onOpen('directory')}>
        Directory
      </button>
      <button type="button" className="primary" onClick={onAdd}>
        Add your project
      </button>
    </nav>
  );
}
