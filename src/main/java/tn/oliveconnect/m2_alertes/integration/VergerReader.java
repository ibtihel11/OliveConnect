package tn.oliveconnect.m2_alertes.integration;

import java.util.Optional;

/**
 * Port d'accès à M1 (VergerService). Implémentation actuelle : lecture seule de la collection "vergers".
 * Quand M1 livre VergerService, remplacer l'implémentation sans toucher au reste de M2.
 */
public interface VergerReader {
    Optional<VergerRef> findById(String id);
}
