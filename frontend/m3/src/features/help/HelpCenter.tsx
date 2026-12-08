import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useSession } from '../../auth/session';
import { Button } from '../../components/ui/Primitives';
import { helpFor } from './helpContent';

type TourStep = { selector: string | null; mobileSelector?: string; title: string; text: string };
type HelpValue = { panelOpen: boolean; togglePanel: () => void; closePanel: () => void; startTour: () => void };
const Context = createContext<HelpValue | null>(null);

export function useHelp() {
  const value = useContext(Context);
  if (!value) throw new Error('HelpProvider manquant.');
  return value;
}

const tourKey = (subject: string | null) => `oliveconnect.tour.${subject ?? 'visiteur'}`;

export function HelpProvider({ children }: { children: ReactNode }) {
  const { token, subject } = useSession();
  const { pathname } = useLocation();
  const [panelOpen, setPanelOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const startTour = useCallback(() => { setPanelOpen(false); setTourOpen(true); }, []);
  const closeTour = useCallback(() => {
    try { localStorage.setItem(tourKey(token ? subject : null), 'done'); } catch { /* stockage indisponible */ }
    setTourOpen(false);
  }, [token, subject]);

  // Visite proposée automatiquement une seule fois par utilisateur (et une fois pour le visiteur sur l'accueil)
  useEffect(() => {
    const visitorHome = !token && pathname === '/';
    const connected = Boolean(token) && pathname !== '/connexion';
    if (!visitorHome && !connected) return;
    let seen = false;
    try { seen = localStorage.getItem(tourKey(token ? subject : null)) === 'done'; } catch { seen = true; }
    if (seen) return;
    const timer = window.setTimeout(() => setTourOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, [token, subject, pathname]);

  useEffect(() => { setPanelOpen(false); }, [pathname]);

  const value = useMemo<HelpValue>(() => ({
    panelOpen, togglePanel: () => setPanelOpen(v => !v), closePanel: () => setPanelOpen(false), startTour,
  }), [panelOpen, startTour]);

  return <Context.Provider value={value}>
    {children}
    {panelOpen && <HelpPanel onClose={() => setPanelOpen(false)} onTour={startTour} />}
    {tourOpen && <GuidedTour onClose={closeTour} connected={Boolean(token)} />}
  </Context.Provider>;
}

export function HelpButton() {
  const { panelOpen, togglePanel } = useHelp();
  return <button type="button" className="help-button" aria-expanded={panelOpen} aria-label="Aide sur cette page" onClick={togglePanel}>?</button>;
}

function HelpPanel({ onClose, onTour }: { onClose: () => void; onTour: () => void }) {
  const { pathname } = useLocation();
  const entry = helpFor(pathname);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <>
    <button type="button" className="help-scrim" aria-label="Fermer l’aide" onClick={onClose} />
    <aside className="help-panel" role="dialog" aria-label="Aide">
      <div className="help-panel-head"><span className="eyebrow eyebrow-dark">AIDE</span><button type="button" className="help-close" onClick={onClose} aria-label="Fermer">×</button></div>
      <h2>{entry.title}</h2>
      <ol>{entry.steps.map(s => <li key={s}>{s}</li>)}</ol>
      <div className="help-actions"><Button type="button" onClick={onTour}>Visite guidée</Button></div>
    </aside>
  </>;
}

function stepsFor(connected: boolean): TourStep[] {
  const steps: TourStep[] = [
    { selector: null, title: 'Bienvenue sur OliveConnect', text: 'Une visite rapide de l’interface. Échap pour quitter.' },
    { selector: '.primary-nav', mobileSelector: '.nav-toggle', title: 'Menu', text: 'Les rubriques affichées dépendent de votre profil.' },
  ];
  if (connected) steps.push({ selector: '.bell-link', title: 'Notifications', text: 'La pastille rouge indique les messages non lus.' });
  steps.push({ selector: '.help-button', title: 'Aide', text: 'Sur chaque page, ce bouton explique l’écran et relance cette visite.' });
  steps.push({ selector: '.account-link', title: connected ? 'Mon compte' : 'Connexion', text: connected ? 'Votre nom et votre profil. « Déconnexion » ferme la session.' : 'Connectez-vous ou créez un compte adhérent.' });
  return steps;
}

function visibleRect(selector: string | null) {
  if (!selector) return null;
  const el = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  return el ? el.getBoundingClientRect() : null;
}

function GuidedTour({ onClose, connected }: { onClose: () => void; connected: boolean }) {
  const steps = useMemo(() => stepsFor(connected), [connected]);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  const measure = useCallback(() => {
    const primary = visibleRect(step.selector);
    setRect(primary ?? visibleRect(step.mobileSelector ?? null));
  }, [step]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [measure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex(i => Math.min(i + 1, steps.length - 1));
      if (e.key === 'ArrowLeft') setIndex(i => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, steps.length]);

  const pad = 8;
  const vw = window.innerWidth, vh = window.innerHeight;
  const cardWidth = Math.min(360, vw - 24);
  let cardStyle: React.CSSProperties;
  if (rect) {
    const top = Math.min(rect.top, vh - 60);
    const below = rect.bottom + 14;
    const placeBelow = below + 190 < vh || top < 200;
    cardStyle = {
      width: cardWidth,
      left: Math.max(12, Math.min(rect.left, vw - cardWidth - 12)),
      top: placeBelow ? Math.min(below, vh - 210) : undefined,
      bottom: placeBelow ? undefined : vh - Math.max(rect.top, 12) + 14,
    };
  } else {
    cardStyle = { width: cardWidth, left: (vw - cardWidth) / 2, top: Math.max(24, vh / 2 - 110) };
  }

  return <div className="tour-root" role="dialog" aria-modal="true" aria-label="Visite guidée">
    {rect
      ? <div className="tour-spot" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: Math.min(rect.height, vh * 0.5) + pad * 2 }} />
      : <div className="tour-dim" />}
    <div className="tour-card" style={cardStyle}>
      <span className="eyebrow eyebrow-dark">ÉTAPE {index + 1} SUR {steps.length}</span>
      <h3>{step.title}</h3>
      <p>{step.text}</p>
      <div className="tour-actions">
        <Button variant="quiet" type="button" onClick={onClose}>Passer</Button>
        <span className="tour-spacer" />
        {index > 0 && <Button variant="secondary" type="button" onClick={() => setIndex(index - 1)}>Précédent</Button>}
        <Button type="button" onClick={() => (last ? onClose() : setIndex(index + 1))}>{last ? 'Terminer' : 'Suivant'}</Button>
      </div>
    </div>
  </div>;
}
