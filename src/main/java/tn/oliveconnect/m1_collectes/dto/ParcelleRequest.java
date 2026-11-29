package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** id facultatif : fourni lors d'une modification pour conserver l'identité de la parcelle. */
public record ParcelleRequest(
        String id,
        @NotBlank(message = "parcelle.nom est obligatoire") String nom,
        @NotNull(message = "parcelle.superficie est obligatoire")
        @Positive(message = "parcelle.superficie doit être strictement positive") Double superficie,
        @NotBlank(message = "parcelle.varieteId est obligatoire") String varieteId) {
}
