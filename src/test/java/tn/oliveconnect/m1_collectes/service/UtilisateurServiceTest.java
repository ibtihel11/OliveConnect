package tn.oliveconnect.m1_collectes.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.security.JwtService;
import tn.oliveconnect.m1_collectes.dto.AuthResponse;
import tn.oliveconnect.m1_collectes.dto.LoginRequest;
import tn.oliveconnect.m1_collectes.dto.ProfilUpdateRequest;
import tn.oliveconnect.m1_collectes.dto.RegisterRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class UtilisateurServiceTest {

    @Mock UtilisateurRepository repository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtService jwtService;
    @Mock CurrentUserProvider currentUser;
    @InjectMocks UtilisateurService service;

    private Utilisateur compte(boolean actif) {
        Utilisateur u = new Utilisateur();
        u.setId("u1");
        u.setNom("Ben Salah");
        u.setPrenom("Ali");
        u.setEmail("ali@mail.tn");
        u.setMotDePasse("HASH");
        u.setRole(Role.AGRICULTEUR);
        u.setActif(actif);
        return u;
    }

    @Test
    void inscriptionCreeToujoursUnAgriculteurAvecMotDePasseHache() {
        when(repository.existsByEmail("ali@mail.tn")).thenReturn(false);
        when(passwordEncoder.encode("motdepasse1")).thenReturn("HASH");
        when(repository.save(any(Utilisateur.class))).thenAnswer(i -> {
            Utilisateur u = i.getArgument(0);
            u.setId("u1");
            return u;
        });

        UtilisateurResponse r = service.inscrire(
                new RegisterRequest("Ben Salah", "Ali", "  ALI@Mail.tn ", "motdepasse1", "20123456"));

        assertEquals("AGRICULTEUR", r.role());
        assertEquals("ali@mail.tn", r.email());
        assertTrue(r.actif());
    }

    @Test
    void profilModifieUniquementLesDonneesDuCompteConnecteEtNeRetournePasLeHash() {
        Utilisateur u = compte(true);
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(u));
        when(repository.existsByEmailAndIdNot("nouveau@mail.tn", "u1")).thenReturn(false);
        when(repository.save(any(Utilisateur.class))).thenAnswer(i -> i.getArgument(0));

        UtilisateurResponse result = service.modifierMonProfil(new ProfilUpdateRequest(
                "  NouveauNom ", " NouveauPrenom ", "Nouveau@mail.tn", "555", null, null));

        assertEquals("NouveauNom", result.nom());
        assertEquals("NouveauPrenom", result.prenom());
        assertEquals("nouveau@mail.tn", result.email());
        assertEquals("555", result.telephone());
        assertEquals("AGRICULTEUR", result.role());
        assertEquals("HASH", u.getMotDePasse());
        verify(repository).save(u);
    }

    @Test
    void profilRefuseEmailDejaUtilise() {
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(compte(true)));
        when(repository.existsByEmailAndIdNot("autre@mail.tn", "u1")).thenReturn(true);
        assertThrows(BusinessConflictException.class, () -> service.modifierMonProfil(
                new ProfilUpdateRequest("Nom", "Prenom", "autre@mail.tn", null, null, null)));
        verify(repository, never()).save(any());
    }

    @Test
    void changementMotDePasseExigeAncienEtRefuseUnAncienIncorrect() {
        Utilisateur u = compte(true);
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(u));
        when(repository.existsByEmailAndIdNot("ali@mail.tn", "u1")).thenReturn(false);
        when(passwordEncoder.matches("mauvais", "HASH")).thenReturn(false);
        assertThrows(BadRequestException.class, () -> service.modifierMonProfil(
                new ProfilUpdateRequest("Nom", "Prenom", "ali@mail.tn", null, "mauvais", "nouveau123")));
        verify(repository, never()).save(any());
    }

    @Test
    void changementMotDePasseSansAncienEstRefuse() {
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(compte(true)));
        when(repository.existsByEmailAndIdNot("ali@mail.tn", "u1")).thenReturn(false);
        assertThrows(BadRequestException.class, () -> service.modifierMonProfil(
                new ProfilUpdateRequest("Nom", "Prenom", "ali@mail.tn", null, null, "nouveau123")));
        verify(passwordEncoder, never()).encode("nouveau123");
        verify(repository, never()).save(any());
    }

    @Test
    void changementMotDePasseEncodeLeNouveauHash() {
        Utilisateur u = compte(true);
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(u));
        when(repository.existsByEmailAndIdNot("ali@mail.tn", "u1")).thenReturn(false);
        when(passwordEncoder.matches("ancien123", "HASH")).thenReturn(true);
        when(passwordEncoder.encode("nouveau123")).thenReturn("NEW_HASH");
        when(repository.save(any(Utilisateur.class))).thenAnswer(i -> i.getArgument(0));

        service.modifierMonProfil(new ProfilUpdateRequest("Nom", "Prenom", "ali@mail.tn", null, "ancien123", "nouveau123"));

        assertEquals("NEW_HASH", u.getMotDePasse());
        verify(repository).save(u);
    }

    @Test
    void inscriptionAvecEmailDejaUtiliseRenvoieUnConflit() {
        when(repository.existsByEmail("ali@mail.tn")).thenReturn(true);

        assertThrows(BusinessConflictException.class, () -> service.inscrire(
                new RegisterRequest("Ben Salah", "Ali", "ali@mail.tn", "motdepasse1", null)));
        verify(repository, never()).save(any());
    }

    @Test
    void connexionValideRetourneUnJwtPortantIdEtRole() {
        when(repository.findByEmail("ali@mail.tn")).thenReturn(Optional.of(compte(true)));
        when(passwordEncoder.matches("motdepasse1", "HASH")).thenReturn(true);
        when(jwtService.generate("u1", "AGRICULTEUR")).thenReturn("jwt-token");

        AuthResponse r = service.connecter(new LoginRequest("ali@mail.tn", "motdepasse1"));

        assertEquals("jwt-token", r.token());
        assertEquals("Bearer", r.type());
        assertEquals("u1", r.utilisateur().id());
    }

    @Test
    void connexionAvecMauvaisMotDePasseEstRefusee() {
        when(repository.findByEmail("ali@mail.tn")).thenReturn(Optional.of(compte(true)));
        when(passwordEncoder.matches("faux", "HASH")).thenReturn(false);

        assertThrows(BadCredentialsException.class,
                () -> service.connecter(new LoginRequest("ali@mail.tn", "faux")));
    }

    @Test
    void connexionAvecEmailInconnuEstRefusee() {
        when(repository.findByEmail("x@mail.tn")).thenReturn(Optional.empty());

        assertThrows(BadCredentialsException.class,
                () -> service.connecter(new LoginRequest("x@mail.tn", "motdepasse1")));
    }

    @Test
    void compteDesactiveNePeutPasSeConnecter() {
        when(repository.findByEmail("ali@mail.tn")).thenReturn(Optional.of(compte(false)));
        when(passwordEncoder.matches("motdepasse1", "HASH")).thenReturn(true);

        assertThrows(ForbiddenException.class,
                () -> service.connecter(new LoginRequest("ali@mail.tn", "motdepasse1")));
        verify(jwtService, never()).generate(any(), any());
    }

    @Test
    void unAdministrateurNePeutPasSupprimerSonPropreCompte() {
        when(currentUser.id()).thenReturn("u1");
        when(repository.findById("u1")).thenReturn(Optional.of(compte(true)));

        assertThrows(BusinessConflictException.class, () -> service.supprimer("u1"));
        verify(repository, never()).delete(any());
    }

    @Test
    void laListeDesChefsDEquipeNExposeQueIdNomPrenom() {
        Utilisateur chef = compte(true);
        chef.setRole(Role.CHEF_EQUIPE);
        when(repository.findByRoleAndActifTrue(Role.CHEF_EQUIPE)).thenReturn(java.util.List.of(chef));

        var chefs = service.listerChefsEquipe();

        assertEquals(1, chefs.size());
        assertEquals("u1", chefs.get(0).id());
        assertEquals("Ali", chefs.get(0).prenom());
    }
}
