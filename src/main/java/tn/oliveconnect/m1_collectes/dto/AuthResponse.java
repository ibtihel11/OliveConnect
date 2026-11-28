package tn.oliveconnect.m1_collectes.dto;

public record AuthResponse(String token, String type, UtilisateurResponse utilisateur) {

    public static AuthResponse bearer(String token, UtilisateurResponse utilisateur) {
        return new AuthResponse(token, "Bearer", utilisateur);
    }
}
