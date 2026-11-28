package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.Utilisateur;

/** Ne contient jamais le mot de passe. */
public record UtilisateurResponse(String id, String nom, String prenom, String email, String telephone,
                                  String role, Boolean actif) {

    public static UtilisateurResponse from(Utilisateur u) {
        return new UtilisateurResponse(u.getId(), u.getNom(), u.getPrenom(), u.getEmail(), u.getTelephone(),
                u.getRole() == null ? null : u.getRole().name(), u.getActif());
    }
}
