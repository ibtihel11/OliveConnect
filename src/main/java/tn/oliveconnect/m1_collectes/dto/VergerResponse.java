package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.Verger;

import java.util.List;

public record VergerResponse(String id, String nom, String adresse, Double superficie, Double latitude,
                             Double longitude, String statut, String agriculteurId, String varieteDominanteId,
                             List<ParcelleResponse> parcelles, List<ReleveRecentResponse> derniersReleves) {

    public static VergerResponse from(Verger v) {
        Double lat = null;
        Double lng = null;
        if (v.getLocation() != null) {
            lng = v.getLocation().getX();
            lat = v.getLocation().getY();
        }
        return new VergerResponse(v.getId(), v.getNom(), v.getAdresse(), v.getSuperficie(), lat, lng,
                v.getStatut() == null ? null : v.getStatut().name(), v.getAgriculteurId(), v.getVarieteDominanteId(),
                v.getParcelles() == null ? List.of() : v.getParcelles().stream().map(ParcelleResponse::from).toList(),
                v.getDerniersReleves() == null ? List.of()
                        : v.getDerniersReleves().stream().map(ReleveRecentResponse::from).toList());
    }
}
