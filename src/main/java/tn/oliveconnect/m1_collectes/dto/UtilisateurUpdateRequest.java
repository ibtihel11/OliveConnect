package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.oliveconnect.m1_collectes.entity.Role;

/** PUT /api/utilisateurs/{id} (administrateur). motDePasse facultatif : vide = inchangé. */
public record UtilisateurUpdateRequest(
        @NotBlank(message = "nom est obligatoire") String nom,
        @NotBlank(message = "prenom est obligatoire") String prenom,
        String telephone,
        @NotNull(message = "role est obligatoire") Role role,
        @NotNull(message = "actif est obligatoire") Boolean actif,
        @Size(min = 8, message = "motDePasse doit contenir au moins 8 caractères") String motDePasse) {
}
