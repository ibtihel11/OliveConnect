import { Link } from 'react-router-dom';
import { useNotifications } from './NotificationsProvider';

export function NotificationBell() {
  const { unread } = useNotifications();
  return (
    <Link to="/notifications" className="bell-link" aria-label={`Notifications${unread ? `, ${unread} non lues` : ''}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" />
      </svg>
      {unread > 0 && <span className="bell-badge">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}