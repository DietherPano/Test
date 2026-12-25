import { formatDay } from '../dates.js';
import { useNotifications } from '../hooks/useNotifications.js';
import { projectName } from '../projects.js';
import { Dialog } from './Dialog.jsx';
import { ErrorText } from './ErrorText.jsx';

function Notification({ notification, onOpen }) {
  const { actor, comment, createdAt, isRead } = notification;

  return (
    <li>
      <button type="button" className={isRead ? undefined : 'unread'} onClick={onOpen}>
        <span>
          <strong>{actor}</strong> {comment === null ? 'liked' : 'commented on'}{' '}
          {projectName(notification)}
        </span>
        {comment !== null && <span className="excerpt">{comment}</span>}
        <span className="meta">
          {!isRead && <span className="new">New, </span>}
          {formatDay(createdAt)}
        </span>
      </button>
    </li>
  );
}

/** What others did with your projects. Picking one passes its project's id to `onOpenProject`. */
export function NotificationsDialog({ store, onOpenProject, onClose }) {
  const { notifications, error } = useNotifications(store);

  return (
    <Dialog title="Notifications" onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      {!notifications && !error && <p className="meta">Loading…</p>}
      {notifications?.length === 0 && (
        <p>Nothing yet. Likes and comments on your projects show up here.</p>
      )}
      <ul className="notifications">
        {notifications?.map((notification) => (
          <Notification
            key={notification.id}
            notification={notification}
            onOpen={() => onOpenProject(notification.projectId)}
          />
        ))}
      </ul>
    </Dialog>
  );
}
