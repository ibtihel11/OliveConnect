package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;

public record AvancementRecolteRequest(
        @NotBlank(message = "recolteId est obligatoire") String recolteId,
        @PositiveOrZero(message = "quantiteRecoltee ne peut pas être négative") Double quantiteRecoltee,
        StatutVerger statutVerger) {
}
