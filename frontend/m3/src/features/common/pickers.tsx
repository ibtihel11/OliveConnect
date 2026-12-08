import { useEffect, useState } from 'react';
import { m1Api } from '../../api/m1';
import { fmtDateTime } from '../m1/shared';

export type Option = { id: string; label: string };

/**
 * Liste déroulante quand des options sont disponibles, sinon saisie libre :
 * certains rôles n'ont pas le droit de lister la ressource (le serveur reste l'autorité).
 */
export function SelectOrText({ label, value, onChange, options, loading, hint, required = true }: {
  label: string; value: string; onChange: (v: string) => void; options: Option[]; loading?: boolean; hint?: string; required?: boolean;
}) {
  return <label className="field">
    <span>{label}</span>
    {options.length > 0
      ? <select required={required} className="field-input" value={value} onChange={e => onChange(e.target.value)}>
          <option value="">— Choisir —</option>
          {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      : <input required={required} className="field-input" value={value} onChange={e => onChange(e.target.value)} placeholder={loading ? 'Chargement…' : hint ?? 'Identifiant'} />}
  </label>;
}

/** Tournées proposées en liste ; reste vide (saisie libre) si le rôle n'a pas accès à la liste. */
export function useTourneeOptions(enabled = true) {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(enabled);
  useEffect(() => {
    if (!enabled) { setLoading(false); return; }
    let alive = true;
    m1Api.tournees(0)
      .then(page => { if (alive) setOptions(page.content.filter(t => t.statut !== 'ANNULEE').map(t => ({ id: t.id, label: `${fmtDateTime(t.dateDebut)} · ${t.statut} · ${t.recolteIds.length} récolte(s)` }))); })
      .catch(() => { if (alive) setOptions([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [enabled]);
  return { options, loading };
}
