import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { m2Api } from '../../api/m2';
import type { AppNotification } from '../../api/types';
import { useSession } from '../../auth/session';

const POLL_MS = 15_000;
const TOAST_MS = 7_000;

type Value = {
  items: AppNotification[]; unread: number; loading: boolean; error: unknown;
  reload: () => Promise<void>; markRead: (id: string) => Promise<void>;
};
const Context = createContext<Value | null>(null);

/**
 * Le serveur renvoie uniquement les notifications de l'utilisateur identifié par la session :
 * le front n'indique jamais de destinataire. Le chargement est périodique ; une nouvelle notification
 * non lue déclenche un bandeau.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { token } = useSession();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>();
  const [toast, setToast] = useState<AppNotification | null>(null);
  const known = useRef<Set<string> | null>(null);

  const reload = useCallback(async () => {
    if (!token) { setItems([]); return; }
    try {
      const next = await m2Api.notifications();
      setItems(next); setError(undefined);
      if (known.current) {
        const fresh = next.filter(n => !n.lu && !known.current!.has(n.id))
          .sort((a, b) => (b.dateEnvoi ?? '').localeCompare(a.dateEnvoi ?? ''))[0];
        if (fresh) setToast(fresh);
      }
      known.current = new Set(next.map(n => n.id));
    } catch (e) { setError(e); }
  }, [token]);

  useEffect(() => {
    setItems([]); setToast(null); known.current = null;
    if (!token) return;
    setLoading(true);
    reload().finally(() => setLoading(false));
    const timer = window.setInterval(reload, POLL_MS);
    const onFocus = () => { void reload(); };
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, [token, reload]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const markRead = useCallback(async (id: string) => {
    setItems(prev => prev.map(n => (n.id === id ? { ...n, lu: true } : n)));
    try { await m2Api.markNotificationRead(id); } catch (e) { setError(e); await reload(); }
  }, [reload]);

  const value = useMemo<Value>(() => ({
    items, unread: items.filter(n => !n.lu).length, loading, error, reload, markRead,
  }), [items, loading, error, reload, markRead]);

  return <Context.Provider value={value}>
    {children}
    {toast && <div className="toast" role="status" aria-live="polite">
      <Link to="/notifications" onClick={() => setToast(null)}>
        <strong>{toast.titre}</strong>
        <span>{toast.message}</span>
      </Link>
      <button type="button" aria-label="Fermer" onClick={() => setToast(null)}>×</button>
    </div>}
  </Context.Provider>;
}

export function useNotifications() {
  const value = useContext(Context);
  if (!value) throw new Error('NotificationsProvider manquant.');
  return value;
}
