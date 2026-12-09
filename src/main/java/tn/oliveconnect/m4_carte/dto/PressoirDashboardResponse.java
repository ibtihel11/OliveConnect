package tn.oliveconnect.m4_carte.dto;
import java.util.Map;
public record PressoirDashboardResponse(int nombreReceptions, double poidsTotalKg, double capaciteTraitement,
        double capaciteUtilisee, double capaciteRestante, Map<String, Integer> qualites) { }
