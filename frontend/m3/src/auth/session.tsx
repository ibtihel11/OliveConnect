import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { configureTokenProvider, configureUnauthorizedHandler } from '../api/client';
import { m1Api } from '../api/m1';
import type { Role } from '../api/types';

type Session = { token: string; role: Role | null; subject: string | null; name: string };
type SessionContextValue = Session & {
  clear: () => void;
  login: (email: string, motDePasse: string) => Promise<Role | null>;
};
const Context = createContext<SessionContextValue | null>(null);
const storageKey = 'oliveconnect.jwt';
const nameKey = 'oliveconnect.user';
const roles: Role[] = ['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'RESPONSABLE_LOGISTIQUE', 'RESPONSABLE_PRESSOIR', 'ADMINISTRATEUR'];

function decode(token: string): Pick<Session, 'role' | 'subject'> {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const role = roles.includes(payload.role) ? payload.role as Role : null;
    return { role, subject: typeof payload.sub === 'string' ? payload.sub : null };
  } catch { return { role: null, subject: null }; }
}

const read = (key: string) => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } };
const write = (key: string, value: string) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* stockage indisponible */ } };

/** La session est portée par un jeton (JWT) obtenu à la connexion : il reste interne à l'application et n'est jamais affiché. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState(() => read(storageKey));
  const [name, setName] = useState(() => read(nameKey));
  const info = useMemo(() => decode(token), [token]);

  useEffect(() => { configureTokenProvider(() => token || null); }, [token]);

  // Session expirée (401 avec jeton) : retour à la connexion
  useEffect(() => {
    configureUnauthorizedHandler(() => { write(storageKey, ''); write(nameKey, ''); setTokenState(''); setName(''); });
  }, []);

  const clear = () => { write(storageKey, ''); write(nameKey, ''); setTokenState(''); setName(''); };

  const login = async (email: string, motDePasse: string) => {
    const result = await m1Api.login(email.trim(), motDePasse);
    const display = [result.utilisateur?.prenom, result.utilisateur?.nom].filter(Boolean).join(' ');
    write(storageKey, result.token); write(nameKey, display);
    setTokenState(result.token); setName(display);
    return decode(result.token).role ?? result.utilisateur?.role ?? null;
  };

  return <Context.Provider value={{ token, ...info, name, clear, login }}>{children}</Context.Provider>;
}

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error('SessionProvider manquant.');
  return value;
}
export function hasRole(actual: Role | null, allowed: readonly Role[]) { return actual !== null && allowed.includes(actual); }
