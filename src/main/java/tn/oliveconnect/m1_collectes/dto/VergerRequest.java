package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record VergerRequest(
        @NotBlank(message = "nom est obligatoire") String nom,
        @NotBlank(message = "adresse est obligatoire") String adresse,
        @NotNull(message = "superficie est obligatoire")
        @Positive(message = "superficie doit être strictement positive") Double superficie,
        @NotNull(message = "latitude est obligatoire")
        @DecimalMin(value = "-90.0", message = "latitude doit être comprise entre -90 et 90")
        @DecimalMax(value = "90.0", message = "latitude doit être comprise entre -90 et 90") Double latitude,
        @NotNull(message = "longitude est obligatoire")
        @DecimalMin(value = "-180.0", message = "longitude doit être comprise entre -180 et 180")
        @DecimalMax(value = "180.0", message = "longitude doit être comprise entre -180 et 180") Double longitude,
        @NotBlank(message = "varieteDominanteId est obligatoire") String varieteDominanteId,
        @NotEmpty(message = "un verger contient au moins une parcelle") List<@Valid ParcelleRequest> parcelles) {
}
