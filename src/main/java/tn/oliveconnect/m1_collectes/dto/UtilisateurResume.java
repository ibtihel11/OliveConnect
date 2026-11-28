package tn.oliveconnect.m1_collectes.dto;

import tn.oliveconnect.m1_collectes.entity.Utilisateur;

/** Vue minimale (sans email ni téléphone) pour les listes de choix, ex. chefs d'équipe à affecter. */
public record UtilisateurResume(String id, String nom, String prenom) {

    public static UtilisateurResume from(Utilisateur u) {
        return new UtilisateurResume(u.getId(), u.getNom(), u.getPrenom());
    }
}
