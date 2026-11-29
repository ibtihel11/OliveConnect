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
import tn.oliveconnect.m1_collectes.dto.RecolteRequest;
import tn.oliveconnect.m1_collectes.dto.RecolteResponse;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.entity.Tournee;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.integration.NotificationPublisher;
import tn.oliveconnect.m1_collectes.repository.RecolteRepository;
import tn.oliveconnect.m1_collectes.repository.RecolteSearchRepository;
import tn.oliveconnect.m1_collectes.repository.TourneeRepository;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class RecolteServiceTest {

    @Mock RecolteRepository repository;
    @Mock RecolteSearchRepository searchRepository;
    @Mock TourneeRepository tourneeRepository;
    @Mock VergerRepository vergerRepository;
    @Mock UtilisateurRepository utilisateurRepository;
    @Mock CurrentUserProvider currentUser;
    @Mock NotificationPublisher notifications;
    @InjectMocks RecolteService service;

    @BeforeEach
    void init() {
        when(currentUser.id()).thenReturn("agri1");
        when(repository.save(any(Recolte.class))).thenAnswer(i -> {
            Recolte r = i.getArgument(0);
            if (r.getId() == null) {
                r.setId("r1");
            }
            return r;
        });
    }

    private Verger verger(String agriculteurId) {
        Verger v = new Verger();
        v.setId("v1");
        v.setNom("Verger Nord");
        v.setAgriculteurId(agriculteurId);
        return v;
    }

    private Recolte recolte(StatutRecolte statut, String tourneeId) {
        Recolte r = new Recolte();
        r.setId("r1");
        r.setVergerId("v1");
        r.setAgriculteurId("agri1");
        r.setDateSouhaitee(LocalDate.now().plusDays(5));
        r.setQuantiteEstimee(1800.0);
        r.setUrgente(false);
        r.setStatut(statut);
        r.setTourneeId(tourneeId);
        r.setHistoriqueStatuts(new ArrayList<>());
        return r;
    }

    private Tournee tournee(StatutTournee statut) {
        Tournee t = new Tournee();
        t.setId("t1");
        t.setStatut(statut);
        t.setRecolteIds(new ArrayList<>(List.of("r1", "r2")));
        return t;
    }

    // ---------------------------------------------------------------- déclaration

    @Test
    void declarationPlanifieeCreeUneRecolteEnAttenteAvecHistorique() {
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        RecolteResponse r = service.declarer(
                new RecolteRequest("v1", LocalDate.now().plusDays(3), 1800.0, false));

        assertEquals("EN_ATTENTE", r.statut());
        assertEquals("agri1", r.agriculteurId());
        assertEquals(1, r.historiqueStatuts().size());
        assertNull(r.tourneeId());
    }

    @Test
    void declarationUrgenteSansDateUtiliseAujourdhui() {
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        RecolteResponse r = service.declarer(new RecolteRequest("v1", null, 900.0, true));

        assertTrue(r.urgente());
        assertEquals(LocalDate.now(), r.dateSouhaitee());
    }

    @Test
    void declarationSurLeVergerDUnAutreAgriculteurEstInterdite() {
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(verger("agri2")));

        assertThrows(ForbiddenException.class, () -> service.declarer(
                new RecolteRequest("v1", LocalDate.now().plusDays(3), 1800.0, false)));
        verify(repository, never()).save(any());
    }

    @Test
    void declarationSurUnVergerInexistantRenvoie404() {
        when(vergerRepository.findById("v9")).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.declarer(
                new RecolteRequest("v9", LocalDate.now().plusDays(3), 1800.0, false)));
    }

    @Test
    void declarationPlanifieeDansLePasseEstRefusee() {
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        assertThrows(BadRequestException.class, () -> service.declarer(
                new RecolteRequest("v1", LocalDate.now().minusDays(1), 1800.0, false)));
    }

    // ---------------------------------------------------------------- validation

    @Test
    void validationPasseUneRecolteEnAttenteAValidee() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.EN_ATTENTE, null)));

        RecolteResponse r = service.valider("r1");

        assertEquals("VALIDEE", r.statut());
        verify(notifications).notifier(eq("agri1"), any(), any());
    }

    @Test
    void validationDUneRecolteDejaValideeRenvoieUnConflit() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.VALIDEE, null)));

        assertThrows(BusinessConflictException.class, () -> service.valider("r1"));
        verify(repository, never()).save(any());
    }

    // ---------------------------------------------------------------- annulation / modification

    @Test
    void annulationAvantLeDemarrageDeLaTourneeReussitEtLibereLaTournee() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.PLANIFIEE, "t1")));
        Tournee t = tournee(StatutTournee.PLANIFIEE);
        when(tourneeRepository.findById("t1")).thenReturn(Optional.of(t));

        RecolteResponse r = service.annuler("r1");

        assertEquals("ANNULEE", r.statut());
        assertNull(r.tourneeId());
        assertEquals(List.of("r2"), t.getRecolteIds());
        verify(tourneeRepository).save(t);
    }

    @Test
    void annulationDuneRecolteEnAttenteSansTourneeReussit() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.EN_ATTENTE, null)));

        assertEquals("ANNULEE", service.annuler("r1").statut());
    }

    @Test
    void annulationApresLeDemarrageDeLaTourneeEstRefusee() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.PLANIFIEE, "t1")));
        when(tourneeRepository.findById("t1")).thenReturn(Optional.of(tournee(StatutTournee.EN_COURS)));

        BusinessConflictException e = assertThrows(BusinessConflictException.class, () -> service.annuler("r1"));

        assertEquals("Annulation interdite : la tournée a démarré", e.getMessage());
        verify(repository, never()).save(any());
    }

    @Test
    void annulationParUnAutreAgriculteurEstInterdite() {
        Recolte r = recolte(StatutRecolte.EN_ATTENTE, null);
        r.setAgriculteurId("agri2");
        when(repository.findById("r1")).thenReturn(Optional.of(r));

        assertThrows(ForbiddenException.class, () -> service.annuler("r1"));
    }

    @Test
    void modificationDUneRecolteTermineeEstRefusee() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.TERMINEE, "t1")));

        assertThrows(BusinessConflictException.class, () -> service.modifier("r1",
                new RecolteRequest("v1", LocalDate.now().plusDays(4), 2000.0, false)));
    }

    @Test
    void modificationAvantLeDemarrageMetAJourLaQuantite() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.VALIDEE, null)));

        RecolteResponse r = service.modifier("r1",
                new RecolteRequest("v1", LocalDate.now().plusDays(6), 2500.0, false));

        assertEquals(2500.0, r.quantiteEstimee());
        assertEquals(LocalDate.now().plusDays(6), r.dateSouhaitee());
    }

    @Test
    void modificationNePeutPasChangerDeVerger() {
        when(repository.findById("r1")).thenReturn(Optional.of(recolte(StatutRecolte.VALIDEE, null)));

        assertThrows(BadRequestException.class, () -> service.modifier("r1",
                new RecolteRequest("v2", LocalDate.now().plusDays(6), 2500.0, false)));
    }

    // ---------------------------------------------------------------- appel de M2

    @Test
    void alerteTransformeeEnRecolteUrgenteCreeUneRecolteDejaValidee() {
        when(repository.existsByAlerteId("a1")).thenReturn(false);
        when(vergerRepository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        RecolteResponse r = service.creerUrgenteDepuisAlerte("a1", "v1", 1200.0, "resp1");

        assertEquals("VALIDEE", r.statut());
        assertTrue(r.urgente());
        assertEquals("a1", r.alerteId());
        assertEquals(2, r.historiqueStatuts().size());
    }

    @Test
    void uneAlerteNePeutEtreTransformeeQuUneFois() {
        when(repository.existsByAlerteId("a1")).thenReturn(true);

        assertThrows(BusinessConflictException.class,
                () -> service.creerUrgenteDepuisAlerte("a1", "v1", 1200.0, "resp1"));
    }
}
