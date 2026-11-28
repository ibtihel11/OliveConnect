package tn.oliveconnect.m2_alertes.dto;

import jakarta.validation.constraints.*;
import tn.oliveconnect.m2_alertes.entity.TypeAlerte;

public record AlerteRequest(
        @NotNull TypeAlerte type,
        @NotBlank @Size(max = 1000) String description,
        @NotBlank String vergerId,
        @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
        @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude) {
}
