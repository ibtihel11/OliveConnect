package tn.oliveconnect.m1_collectes.dto;

import jakarta.validation.Valid;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;

import java.util.List;

/** PATCH /api/tournees/{id}/avancement : statut (EN_COURS puis TERMINEE) et/ou quantités par récolte. */
public record AvancementRequest(
        StatutTournee statut,
        List<@Valid AvancementRecolteRequest> recoltes) {
}
