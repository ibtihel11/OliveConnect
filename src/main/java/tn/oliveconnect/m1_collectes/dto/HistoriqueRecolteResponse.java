package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.HistoriqueRecolte;

import java.time.LocalDateTime;

public record HistoriqueRecolteResponse(String statut, LocalDateTime date, String auteurId) {

    public static HistoriqueRecolteResponse from(HistoriqueRecolte h) {
        return new HistoriqueRecolteResponse(h.getStatut() == null ? null : h.getStatut().name(), h.getDate(),
                h.getAuteurId());
    }
}
