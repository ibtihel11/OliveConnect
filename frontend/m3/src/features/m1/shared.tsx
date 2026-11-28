import { Badge } from '../../components/ui/Primitives';

type Tone = 'neutral' | 'positive' | 'warning' | 'negative';

const tones: Record<string, Tone> = {
  EN_ATTENTE: 'warning', VALIDEE: 'neutral', PLANIFIEE: 'neutral', EN_COURS: 'warning',
  TERMINEE: 'positive', ANNULEE: 'negative', EN_RECOLTE: 'warning', RECOLTE_TERMINEE: 'positive',
};

export function StatutBadge({ statut }: { statut: string }) {
  return <Badge tone={tones[statut] ?? 'neutral'}>{statut.replace(/_/g, ' ')}</Badge>;
}

export function fmtDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('fr-FR');
}

export function fmtDateTime(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

/** <input type="datetime-local"> donne "2026-11-26T08:00" ; le backend attend des secondes. */
export function toIsoDateTime(value: string) {
  if (!value) return undefined;
  return value.length === 16 ? `${value}:00` : value;
}

export const STATUTS_RECOLTE = ['EN_ATTENTE', 'VALIDEE', 'PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE'] as const;
export const STATUTS_TOURNEE = ['PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE'] as const;
export const STATUTS_VERGER = ['EN_ATTENTE', 'EN_RECOLTE', 'RECOLTE_TERMINEE'] as const;
