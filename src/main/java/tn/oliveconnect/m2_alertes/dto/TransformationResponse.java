package tn.oliveconnect.m2_alertes.dto;

import tn.oliveconnect.m2_alertes.entity.StatutAlerte;

public record TransformationResponse(String alerteId, String recolteId, StatutAlerte statutAlerte) {}
