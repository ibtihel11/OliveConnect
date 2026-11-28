package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.ReleveRecent;

import java.time.LocalDateTime;

public record ReleveRecentResponse(LocalDateTime date, Double niveauMaturite) {

    public static ReleveRecentResponse from(ReleveRecent r) {
        return new ReleveRecentResponse(r.getDate(), r.getNiveauMaturite());
    }
}
