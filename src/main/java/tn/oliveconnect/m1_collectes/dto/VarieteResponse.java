package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.VarieteOlive;

public record VarieteResponse(String id, String nom, String description) {

    public static VarieteResponse from(VarieteOlive v) {
        return new VarieteResponse(v.getId(), v.getNom(), v.getDescription());
    }
}
