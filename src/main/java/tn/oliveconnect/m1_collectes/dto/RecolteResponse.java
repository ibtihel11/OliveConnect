package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.Recolte;

import java.time.LocalDate;
import java.util.List;

public record RecolteResponse(String id, String vergerId, String agriculteurId, String tourneeId,
                              LocalDate dateSouhaitee, Double quantiteEstimee, Double quantiteRecoltee,
                              Boolean urgente, String alerteId, String statut,
                              List<HistoriqueRecolteResponse> historiqueStatuts) {

    public static RecolteResponse from(Recolte r) {
        return new RecolteResponse(r.getId(), r.getVergerId(), r.getAgriculteurId(), r.getTourneeId(),
                r.getDateSouhaitee(), r.getQuantiteEstimee(), r.getQuantiteRecoltee(), r.getUrgente(),
                r.getAlerteId(), r.getStatut() == null ? null : r.getStatut().name(),
                r.getHistoriqueStatuts() == null ? List.of()
                        : r.getHistoriqueStatuts().stream().map(HistoriqueRecolteResponse::from).toList());
    }
}
