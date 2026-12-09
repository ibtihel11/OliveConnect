import { useState } from 'react';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice } from '../common/states';
import { useNotifications } from './NotificationsProvider';

export const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';

/** « il y a 5 min », « hier », sinon la date. */
export function formatRelative(value: string | null) {
  if (!value) return '—';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'hier';
  if (days < 7) return `il y a ${days} jours`;
  return formatDate(value);
}

export function NotificationsPage() {
  const { items, unread, loading, error, reload, markRead } = useNotifications();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const shown = (onlyUnread ? items.filter(n => !n.lu) : items)
    .slice().sort((a, b) => (b.dateEnvoi ?? '').localeCompare(a.dateEnvoi ?? ''));

  async function markAll() {
    for (const n of items.filter(n => !n.lu)) await markRead(n.id);
  }

  return <div className="page-enter">
    {error ? <ErrorNotice error={error} /> : null}
    <Card>
      <div className="card-heading">
        <div><span className="eyebrow eyebrow-dark">{unread} NON LUE{unread > 1 ? 'S' : ''}</span><h2>Mes notifications</h2></div>
        <div className="inline-actions">
          <label className="field-check"><input type="checkbox" checked={onlyUnread} onChange={e => setOnlyUnread(e.target.checked)} /><span>Non lues seulement</span></label>
          <Button variant="secondary" type="button" onClick={() => reload()}>Actualiser</Button>
          <Button variant="secondary" type="button" disabled={!unread} onClick={markAll}>Tout marquer comme lu</Button>
        </div>
      </div>
      {loading && !items.length ? <div className="loading-line"><span />Chargement…</div>
        : !shown.length ? <div className="empty-panel">{onlyUnread ? 'Aucune notification non lue.' : 'Aucune notification pour le moment.'}</div>
        : <ul className="notif-list">{shown.map(n => <li key={n.id} className={n.lu ? 'notif is-read' : 'notif'}>
            <span className="notif-dot" aria-hidden="true" />
            <div className="notif-body"><strong>{n.titre}</strong><p>{n.message}</p><small title={formatDate(n.dateEnvoi)}>{formatRelative(n.dateEnvoi)}</small></div>
            {!n.lu && <Button variant="quiet" type="button" onClick={() => markRead(n.id)}>Marquer comme lue</Button>}
          </li>)}</ul>}
    </Card>
  </div>;
}