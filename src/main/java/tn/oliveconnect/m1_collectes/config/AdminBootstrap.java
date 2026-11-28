package tn.oliveconnect.m1_collectes.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;

/**
 * Crée le premier administrateur s'il n'en existe aucun (sinon personne ne pourrait créer les comptes du
 * personnel). Identifiants surchargeables : OLIVECONNECT_ADMIN_EMAIL / OLIVECONNECT_ADMIN_PASSWORD.
 * A CHANGER en production.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AdminBootstrap implements ApplicationRunner {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;

    @Value("${oliveconnect.bootstrap-admin.email:admin@oliveconnect.tn}")
    private String email;

    @Value("${oliveconnect.bootstrap-admin.password:Admin@12345}")
    private String password;

    @Override
    public void run(ApplicationArguments args) {
        if (repository.existsByRole(Role.ADMINISTRATEUR)) {
            return;
        }
        Utilisateur admin = new Utilisateur();
        admin.setNom("Administrateur");
        admin.setPrenom("OliveConnect");
        admin.setEmail(email.trim().toLowerCase());
        admin.setMotDePasse(passwordEncoder.encode(password));
        admin.setRole(Role.ADMINISTRATEUR);
        admin.setActif(true);
        repository.save(admin);
        log.warn("Compte administrateur initial créé ({}). Changez son mot de passe.", admin.getEmail());
    }
}
