package tn.oliveconnect.m1_collectes.service;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Identité de l'appelant, lue dans le JWT (principal = id utilisateur, autorité = ROLE_<role>). */
@Component
public class CurrentUserProvider {

    public String id() {
        return authentication().getName();
    }

    public String role() {
        for (GrantedAuthority a : authentication().getAuthorities()) {
            String nom = a.getAuthority();
            if (nom != null && nom.startsWith("ROLE_")) {
                return nom.substring("ROLE_".length());
            }
        }
        throw new AuthenticationCredentialsNotFoundException("Rôle absent");
    }

    public boolean aLeRole(String role) {
        return role.equals(role());
    }

    private Authentication authentication() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || "anonymousUser".equals(a.getPrincipal())) {
            throw new AuthenticationCredentialsNotFoundException("Authentification requise");
        }
        return a;
    }
}
