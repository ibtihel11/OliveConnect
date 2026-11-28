package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.Parcelle;

public record ParcelleResponse(String id, String nom, Double superficie, String varieteId) {

    public static ParcelleResponse from(Parcelle p) {
        return new ParcelleResponse(p.getId(), p.getNom(), p.getSuperficie(), p.getVarieteId());
    }
}
