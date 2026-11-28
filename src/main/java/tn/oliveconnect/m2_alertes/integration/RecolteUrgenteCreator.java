package tn.oliveconnect.m2_alertes.integration;

/**
 * Port d'accès à M1 (RecolteService) : création d'une récolte urgente à partir d'une alerte
 * (contrat : POST /api/alertes/{id}/transformer-en-recolte "appelle M1").
 */
public interface RecolteUrgenteCreator {
    /** @return l'id de la récolte urgente créée. */
    String creer(String vergerId, String agriculteurId, String alerteId, String auteurId);
}
