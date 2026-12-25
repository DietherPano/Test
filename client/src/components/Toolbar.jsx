export function Toolbar({ session, reportedProjectCount, onOpen, onAdd }) {
  const { isLoaded, user } = session;

  return (
    <nav className="toolbar">
      {isLoaded && !user && (
        <>
          <button type="button" onClick={() => onOpen({ type: 'sign-in' })}>
            Sign in
          </button>
          <button type="button" onClick={() => onOpen({ type: 'character' })}>
            Character
          </button>
        </>
      )}
      {user?.isAdmin && (
        <button type="button" onClick={() => onOpen({ type: 'moderation' })}>
          Reports ({reportedProjectCount})
        </button>
      )}
      {user && (
        <button type="button" onClick={() => onOpen({ type: 'profile', login: user.login })}>
          {user.login}
        </button>
      )}
      <button type="button" onClick={() => onOpen({ type: 'directory' })}>
        Directory
      </button>
      <button type="button" className="primary" onClick={onAdd}>
        Add your project
      </button>
    </nav>
  );
}
