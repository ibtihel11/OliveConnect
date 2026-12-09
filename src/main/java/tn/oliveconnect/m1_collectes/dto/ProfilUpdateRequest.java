package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Email;

/** PUT /api/utilisateurs/me. Pour changer de mot de passe, fournir l'ancien ET le nouveau. */
public record ProfilUpdateRequest(
        @NotBlank(message = "nom est obligatoire") String nom,
        @NotBlank(message = "prenom est obligatoire") String prenom,
        @Email(message = "email invalide") @NotBlank(message = "email est obligatoire") String email,
        String telephone,
        String ancienMotDePasse,
        @Size(min = 8, message = "nouveauMotDePasse doit contenir au moins 8 caractères") String nouveauMotDePasse) {
}
