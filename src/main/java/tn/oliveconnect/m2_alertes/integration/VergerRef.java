package tn.oliveconnect.m2_alertes.integration;

/** Vue en lecture seule d'un verger de M1 : id, propriétaire (agriculteurId) et nom. */
public record VergerRef(String id, String agriculteurId, String nom) {
}
