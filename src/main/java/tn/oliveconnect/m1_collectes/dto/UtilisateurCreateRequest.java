package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.oliveconnect.m1_collectes.entity.Role;

/** POST /api/utilisateurs (administrateur). */
public record UtilisateurCreateRequest(
        @NotBlank(message = "nom est obligatoire") String nom,
        @NotBlank(message = "prenom est obligatoire") String prenom,
        @NotBlank(message = "email est obligatoire") @Email(message = "email invalide") String email,
        @NotBlank(message = "motDePasse est obligatoire")
        @Size(min = 8, message = "motDePasse doit contenir au moins 8 caractères") String motDePasse,
        String telephone,
        @NotNull(message = "role est obligatoire") Role role) {
}
