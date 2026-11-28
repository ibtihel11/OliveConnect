package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;

public record VarieteRequest(
        @NotBlank(message = "nom est obligatoire") String nom,
        String description) {
}
