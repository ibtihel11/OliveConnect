package tn.oliveconnect.m1_collectes.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m1_collectes.dto.AvancementRecolteRequest;
import tn.oliveconnect.m1_collectes.dto.AvancementRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeResponse;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.entity.Tournee;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.integration.NotificationPublisher;
import tn.oliveconnect.m1_collectes.repository.RecolteRepository;
import tn.oliveconnect.m1_collectes.repository.TourneeRepository;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class TourneeServiceTest {

    @Mock TourneeRepository repository;
    @Mock RecolteRepository recolteRepository;
    @Mock VergerRepository vergerRepository;
    @Mock UtilisateurRepository utilisateurRepository;
    @Mock CurrentUserProvider currentUser;
    @Mock NotificationPublisher notifications;
    @InjectMocks TourneeService service;

    @BeforeEach
    void init() {
        when(repository.save(any(Tournee.class))).thenAnswer(i -> {
            Tournee t = i.getArgument(0);
            if (t.getId() == null) {
                t.setId("t1");
            }
            return t;
        });
    }

    private Utilisateur chef(Role role, boolean actif) {
        Utilisateur u = new Utilisateur();
        u.setId("chef1");
        u.setRole(role);
        u.setActif(actif);
        return u;
    }

    private Recolte recolte(String id, boolean urgente, int jours, StatutRecolte statut) {
        Recolte r = new Recolte();
        r.setId(id);
        r.setVergerId("v1");
        r.setAgriculteurId("agri1");
        r.setUrgente(urgente);
        r.setDateSouhaitee(LocalDate.now().plusDays(jours));
        r.setStatut(statut);
        r.setHistoriqueStatuts(new ArrayList<>());
        return r;
    }

    private Tournee tournee(StatutTournee statut, String... recolteIds) {
        Tournee t = new Tournee();
        t.setId("t1");
        t.setChefEquipeId("chef1");
        t.setStatut(statut);
        t.setRecolteIds(new ArrayList<>(List.of(recolteIds)));
        return t;
    }

    private Verger verger() {
        Verger v = new Verger();
        v.setId("v1");
        v.setStatut(StatutVerger.EN_ATTENTE);
        return v;
    }

    private TourneeRequest requete(String... ids) {
        return new TourneeRequest(LocalDateTime.now().plusDays(2), null, "chef1", List.of(ids));
    }

    // ---------------------------------------------------------------- planification

    @Test
    void planificationMetLesRecoltesUrgentesEnTeteEtLesPasseEnPlanifiee() {
        when(currentUser.id()).thenReturn("resp1");
        when(utilisateurRepository.findById("chef1")).thenReturn(Optional.of(chef(Role.CHEF_EQUIPE, true)));
        Recolte normale = recolte("r1", false, 5, StatutRecolte.VALIDEE);
        Recolte urgente = recolte("r2", true, 9, StatutRecolte.VALIDEE);
        when(recolteRepository.findAllById(any())).thenReturn(List.of(normale, urgente));

        TourneeResponse r = service.planifier(requete("r1", "r2"));

        assertEquals("PLANIFIEE", r.statut());
        assertEquals("resp1", r.responsableCollecteId());
        assertEquals(List.of("r2", "r1"), r.recolteIds());
        assertEquals(StatutRecolte.PLANIFIEE, normale.getStatut());
        assertEquals("t1", normale.getTourneeId());
        assertEquals("t1", urgente.getTourneeId());
        verify(recolteRepository).saveAll(any());
    }

    @Test
    void planificationRefuseUneRecolteNonValidee() {
        when(currentUser.id()).thenReturn("resp1");
        when(utilisateurRepository.findById("chef1")).thenReturn(Optional.of(chef(Role.CHEF_EQUIPE, true)));
        when(recolteRepository.findAllById(any()))
                .thenReturn(List.of(recolte("r1", false, 5, StatutRecolte.EN_ATTENTE)));

        assertThrows(BusinessConflictException.class, () -> service.planifier(requete("r1")));
        verify(repository, never()).save(any());
    }

    @Test
    void planificationRefuseUneRecolteDejaPlanifieeDansUneAutreTournee() {
        when(currentUser.id()).thenReturn("resp1");
        when(utilisateurRepository.findById("chef1")).thenReturn(Optional.of(chef(Role.CHEF_EQUIPE, true)));
        Recolte r = recolte("r1", false, 5, StatutRecolte.VALIDEE);
        r.setTourneeId("t0");
        when(recolteRepository.findAllById(any())).thenReturn(List.of(r));

        assertThrows(BusinessConflictException.class, () -> service.planifier(requete("r1")));
    }

    @Test
    void planificationAvecUneRecolteInexistanteRenvoie404() {
        when(currentUser.id()).thenReturn("resp1");
        when(utilisateurRepository.findById("chef1")).thenReturn(Optional.of(chef(Role.CHEF_EQUIPE, true)));
        when(recolteRepository.findAllById(any())).thenReturn(List.of());

        assertThrows(NotFoundException.class, () -> service.planifier(requete("r9")));
    }

    @Test
    void planificationExigeUnVraiChefDEquipe() {
        when(currentUser.id()).thenReturn("resp1");
        when(utilisateurRepository.findById("chef1")).thenReturn(Optional.of(chef(Role.AGRICULTEUR, true)));

        assertThrows(BadRequestException.class, () -> service.planifier(requete("r1")));
    }

    @Test
    void planificationRefuseUneDateDeFinAvantLeDebut() {
        when(currentUser.id()).thenReturn("resp1");
        LocalDateTime debut = LocalDateTime.now().plusDays(2);

        assertThrows(BadRequestException.class, () -> service.planifier(
                new TourneeRequest(debut, debut.minusHours(3), "chef1", List.of("r1"))));
    }

    // ---------------------------------------------------------------- avancement

    @Test
    void ledemarrageMetLaTourneeEtLesRecoltesEnCoursEtLeVergerEnRecolte() {
        when(currentUser.id()).thenReturn("chef1");
        Tournee t = tournee(StatutTournee.PLANIFIEE, "r1");
        when(repository.findById("t1")).thenReturn(Optional.of(t));
        Recolte r1 = recolte("r1", false, 1, StatutRecolte.PLANIFIEE);
        when(recolteRepository.findAllById(any())).thenReturn(List.of(r1));
        Verger v = verger();
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(v));

        TourneeResponse r = service.mettreAJourAvancement("t1",
                new AvancementRequest(StatutTournee.EN_COURS, null));

        assertEquals("EN_COURS", r.statut());
        assertEquals(StatutRecolte.EN_COURS, r1.getStatut());
        assertEquals(StatutVerger.EN_RECOLTE, v.getStatut());
    }

    @Test
    void laFinDeTourneeEnregistreLesQuantitesEtTermineRecolteEtVerger() {
        when(currentUser.id()).thenReturn("chef1");
        Tournee t = tournee(StatutTournee.EN_COURS, "r1");
        when(repository.findById("t1")).thenReturn(Optional.of(t));
        Recolte r1 = recolte("r1", false, 1, StatutRecolte.EN_COURS);
        when(recolteRepository.findAllById(any())).thenReturn(List.of(r1));
        Verger v = verger();
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(v));

        TourneeResponse r = service.mettreAJourAvancement("t1", new AvancementRequest(StatutTournee.TERMINEE,
                List.of(new AvancementRecolteRequest("r1", 2000.0, null))));

        assertEquals("TERMINEE", r.statut());
        assertEquals(2000.0, r1.getQuantiteRecoltee());
        assertEquals(StatutRecolte.TERMINEE, r1.getStatut());
        assertEquals(StatutVerger.RECOLTE_TERMINEE, v.getStatut());
        assertNotNull(t.getDateFin());
    }

    @Test
    void terminerSansQuantiteRecolteeEstRefuse() {
        when(currentUser.id()).thenReturn("chef1");
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.EN_COURS, "r1")));
        when(recolteRepository.findAllById(any()))
                .thenReturn(List.of(recolte("r1", false, 1, StatutRecolte.EN_COURS)));

        assertThrows(BusinessConflictException.class, () -> service.mettreAJourAvancement("t1",
                new AvancementRequest(StatutTournee.TERMINEE, null)));
        verify(repository, never()).save(any());
    }

    @Test
    void onNePeutPasSauterDePlanifieeATerminee() {
        when(currentUser.id()).thenReturn("chef1");
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.PLANIFIEE, "r1")));

        assertThrows(BusinessConflictException.class, () -> service.mettreAJourAvancement("t1",
                new AvancementRequest(StatutTournee.TERMINEE, null)));
    }

    @Test
    void seulLeChefDeLaTourneeMetAJourSonAvancement() {
        when(currentUser.id()).thenReturn("autreChef");
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.PLANIFIEE, "r1")));

        assertThrows(ForbiddenException.class, () -> service.mettreAJourAvancement("t1",
                new AvancementRequest(StatutTournee.EN_COURS, null)));
    }

    @Test
    void uneQuantiteSurUneRecolteHorsTourneeEstRefusee() {
        when(currentUser.id()).thenReturn("chef1");
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.EN_COURS, "r1")));
        when(recolteRepository.findAllById(any()))
                .thenReturn(List.of(recolte("r1", false, 1, StatutRecolte.EN_COURS)));

        assertThrows(BadRequestException.class, () -> service.mettreAJourAvancement("t1",
                new AvancementRequest(null, List.of(new AvancementRecolteRequest("r9", 10.0, null)))));
    }

    @Test
    void uneTourneeTermineeNePeutPlusEtreMiseAJour() {
        when(currentUser.id()).thenReturn("chef1");
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.TERMINEE, "r1")));

        assertThrows(BusinessConflictException.class, () -> service.mettreAJourAvancement("t1",
                new AvancementRequest(StatutTournee.EN_COURS, null)));
    }

    // ---------------------------------------------------------------- annulation

    @Test
    void annulerUneTourneePlanifieeRendLesRecoltesReplanifiables() {
        when(currentUser.id()).thenReturn("resp1");
        Tournee t = tournee(StatutTournee.PLANIFIEE, "r1");
        when(repository.findById("t1")).thenReturn(Optional.of(t));
        Recolte r1 = recolte("r1", false, 1, StatutRecolte.PLANIFIEE);
        r1.setTourneeId("t1");
        when(recolteRepository.findAllById(any())).thenReturn(List.of(r1));

        TourneeResponse r = service.annuler("t1");

        assertEquals("ANNULEE", r.statut());
        assertEquals(StatutRecolte.VALIDEE, r1.getStatut());
        assertNull(r1.getTourneeId());
    }

    @Test
    void annulerUneTourneeEnCoursEstRefuse() {
        when(repository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.EN_COURS, "r1")));

        assertThrows(BusinessConflictException.class, () -> service.annuler("t1"));
    }
}
