package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

/** dateSouhaitee facultative pour une récolte urgente (par défaut : aujourd'hui). */
public record RecolteRequest(
        @NotBlank(message = "vergerId est obligatoire") String vergerId,
        LocalDate dateSouhaitee,
        @NotNull(message = "quantiteEstimee est obligatoire")
        @Positive(message = "quantiteEstimee doit être strictement positive") Double quantiteEstimee,
        Boolean urgente) {
}
