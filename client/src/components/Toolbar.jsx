export function Toolbar({ session, hall, onOpen, onAdd }) {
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
          Reports ({hall.reportedItemCount})
        </button>
      )}
      {user && (
        <>
          <button
            type="button"
            className={hall.unreadNotificationCount > 0 ? 'has-news' : undefined}
            onClick={() => onOpen({ type: 'notifications' })}
          >
            Notifications ({hall.unreadNotificationCount})
          </button>
          <button type="button" onClick={() => onOpen({ type: 'profile', login: user.login })}>
            {user.login}
          </button>
        </>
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
