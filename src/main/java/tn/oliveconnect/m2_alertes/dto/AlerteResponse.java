package tn.oliveconnect.m2_alertes.dto;

import tn.oliveconnect.m2_alertes.entity.*;

import java.time.LocalDateTime;
import java.util.List;

public record AlerteResponse(
        String id, TypeAlerte type, String description, String vergerId, String agriculteurId,
        double latitude, double longitude, LocalDateTime dateCreation, StatutAlerte statut,
        String priseEnChargeParId, List<HistoriqueDto> historique) {

    public record HistoriqueDto(StatutAlerte statut, LocalDateTime date, String auteurId) {}

    public static AlerteResponse from(Alerte a) {
        return new AlerteResponse(a.getId(), a.getType(), a.getDescription(), a.getVergerId(),
                a.getAgriculteurId(), a.latitude(), a.longitude(), a.getDateCreation(), a.getStatut(),
                a.getPriseEnChargeParId(),
                a.getHistorique().stream()
                        .map(h -> new HistoriqueDto(h.getStatut(), h.getDate(), h.getAuteurId())).toList());
    }
}
