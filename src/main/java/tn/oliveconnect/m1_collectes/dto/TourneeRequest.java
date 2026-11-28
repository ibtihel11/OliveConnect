package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;

public record TourneeRequest(
        @NotNull(message = "dateDebut est obligatoire") LocalDateTime dateDebut,
        LocalDateTime dateFin,
        @NotBlank(message = "chefEquipeId est obligatoire") String chefEquipeId,
        @NotEmpty(message = "une tournée regroupe au moins une récolte") List<String> recolteIds) {
}
