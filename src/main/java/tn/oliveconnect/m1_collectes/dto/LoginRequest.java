package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "email est obligatoire") String email,
        @NotBlank(message = "motDePasse est obligatoire") String motDePasse) {
}
