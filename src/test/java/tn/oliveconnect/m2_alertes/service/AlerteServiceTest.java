package tn.oliveconnect.m2_alertes.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.OptimisticLockingFailureException;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m2_alertes.dto.AlerteRequest;
import tn.oliveconnect.m2_alertes.dto.AlerteResponse;
import tn.oliveconnect.m2_alertes.dto.TransformationResponse;
import tn.oliveconnect.m2_alertes.entity.Alerte;
import tn.oliveconnect.m2_alertes.entity.StatutAlerte;
import tn.oliveconnect.m2_alertes.entity.TypeAlerte;
import tn.oliveconnect.m2_alertes.integration.RecolteUrgenteCreator;
import tn.oliveconnect.m2_alertes.integration.VergerReader;
import tn.oliveconnect.m2_alertes.integration.VergerRef;
import tn.oliveconnect.m2_alertes.repository.AlerteRepository;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AlerteServiceTest {

    @Mock AlerteRepository repository;
    @Mock NotificationService notificationService;
    @Mock VergerReader vergerReader;
    @Mock RecolteUrgenteCreator recolteUrgenteCreator;
    @InjectMocks AlerteService service;

    private AlerteRequest request;

    @BeforeEach
    void setUp() {
        request = new AlerteRequest(TypeAlerte.MATURITE, "Olives mûres", "v1", 34.74, 10.76);
    }

    private Alerte alerte(StatutAlerte statut, TypeAlerte type) {
        return Alerte.builder().id("a1").type(type).vergerId("v1").agriculteurId("u-agri1")
                .location(Alerte.point(34.74, 10.76)).dateCreation(LocalDateTime.now()).statut(statut).build();
    }

    // ---------- nominal ----------
    @Test
    void signalerNominalCreeUneAlerteNouvelleAvecHistorique() {
        when(vergerReader.findById("v1")).thenReturn(Optional.of(new VergerRef("v1", "u-agri1", "Verger Sfax Nord")));
        when(repository.save(any(Alerte.class))).thenAnswer(i -> i.getArgument(0));

        AlerteResponse r = service.signaler(request, "u-agri1");

        assertThat(r.statut()).isEqualTo(StatutAlerte.NOUVELLE);
        assertThat(r.agriculteurId()).isEqualTo("u-agri1");
        assertThat(r.latitude()).isEqualTo(34.74);
        assertThat(r.longitude()).isEqualTo(10.76);
        assertThat(r.historique()).hasSize(1);
    }

    @Test
    void prendreEnChargePuisResoudreEnvoieDeuxNotifications() {
        Alerte a = alerte(StatutAlerte.NOUVELLE, TypeAlerte.PLUIE);
        when(repository.findById("a1")).thenReturn(Optional.of(a));
        when(repository.save(any(Alerte.class))).thenAnswer(i -> i.getArgument(0));

        assertThat(service.prendreEnCharge("a1", "u-collecte").statut()).isEqualTo(StatutAlerte.PRISE_EN_CHARGE);
        assertThat(service.resoudre("a1", "u-collecte").statut()).isEqualTo(StatutAlerte.RESOLUE);

        verify(notificationService, times(2)).envoyer(eq("u-agri1"), anyString(), anyString());
        assertThat(a.getPriseEnChargeParId()).isEqualTo("u-collecte");
        assertThat(a.getHistorique()).hasSize(2);
    }

    @Test
    void transformerEnRecolteNominal() {
        Alerte a = alerte(StatutAlerte.PRISE_EN_CHARGE, TypeAlerte.MATURITE);
        when(repository.findById("a1")).thenReturn(Optional.of(a));
        when(recolteUrgenteCreator.creer("v1", "u-agri1", "a1", "u-collecte")).thenReturn("r9");

        TransformationResponse r = service.transformerEnRecolte("a1", "u-collecte");

        assertThat(r.recolteId()).isEqualTo("r9");
        assertThat(r.statutAlerte()).isEqualTo(StatutAlerte.RESOLUE);
        verify(notificationService).envoyer(eq("u-agri1"), anyString(), anyString());
    }

    // ---------- alternatifs ----------
    @Test
    void signalerSurVergerInexistantRenvoie404() {
        when(vergerReader.findById("v1")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.signaler(request, "u-agri1")).isInstanceOf(NotFoundException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void signalerSurLeVergerDunAutreAgriculteurRenvoie403() {
        when(vergerReader.findById("v1")).thenReturn(Optional.of(new VergerRef("v1", "u-agri2", "V")));
        assertThatThrownBy(() -> service.signaler(request, "u-agri1")).isInstanceOf(ForbiddenException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void resoudreUneAlerteNouvelleRenvoie409() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.NOUVELLE, TypeAlerte.PLUIE)));
        assertThatThrownBy(() -> service.resoudre("a1", "u-collecte")).isInstanceOf(BusinessConflictException.class);
    }

    @Test
    void prendreEnChargeDeuxFoisRenvoie409() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.PRISE_EN_CHARGE, TypeAlerte.PLUIE)));
        assertThatThrownBy(() -> service.prendreEnCharge("a1", "u-collecte")).isInstanceOf(BusinessConflictException.class);
    }

    @Test
    void transformerUneAlertePluieRenvoie409() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.NOUVELLE, TypeAlerte.PLUIE)));
        assertThatThrownBy(() -> service.transformerEnRecolte("a1", "u-collecte"))
                .isInstanceOf(BusinessConflictException.class);
        verifyNoInteractions(recolteUrgenteCreator);
    }

    @Test
    void transformerUneAlerteDejaResolueRenvoie409() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.RESOLUE, TypeAlerte.MATURITE)));
        assertThatThrownBy(() -> service.transformerEnRecolte("a1", "u-collecte"))
                .isInstanceOf(BusinessConflictException.class);
    }

    @Test
    void alerteInconnueRenvoie404() {
        when(repository.findById("zzz")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.prendreEnCharge("zzz", "u-collecte")).isInstanceOf(NotFoundException.class);
    }

    @Test
    void procheAvecCoordonneesOuRayonInvalidesRenvoie400() {
        assertThatThrownBy(() -> service.proches(95, 10, 5)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.proches(34, -200, 5)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.proches(34, 10, 0)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.proches(Double.NaN, 10, 5)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.proches(34, 10, Double.POSITIVE_INFINITY)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.proches(34, 10, 501)).isInstanceOf(BadRequestException.class);
    }

    // ---------- accès simultanés / échec de M1 ----------
    @Test
    void prendreEnChargeSimultaneeRenvoie409() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.NOUVELLE, TypeAlerte.PLUIE)));
        when(repository.save(any(Alerte.class))).thenThrow(new OptimisticLockingFailureException("version"));

        assertThatThrownBy(() -> service.prendreEnCharge("a1", "u-collecte"))
                .isInstanceOf(BusinessConflictException.class);
        verifyNoInteractions(notificationService);
    }

    @Test
    void transformerSimultaneeNeCreePasDeRecolte() {
        when(repository.findById("a1")).thenReturn(Optional.of(alerte(StatutAlerte.NOUVELLE, TypeAlerte.MATURITE)));
        when(repository.save(any(Alerte.class))).thenThrow(new OptimisticLockingFailureException("version"));

        assertThatThrownBy(() -> service.transformerEnRecolte("a1", "u-collecte"))
                .isInstanceOf(BusinessConflictException.class);
        verifyNoInteractions(recolteUrgenteCreator);
    }

    @Test
    void transformerRestaureLAlerteSiM1Echoue() {
        Alerte a = alerte(StatutAlerte.NOUVELLE, TypeAlerte.MATURITE);
        when(repository.findById("a1")).thenReturn(Optional.of(a));
        when(recolteUrgenteCreator.creer(anyString(), anyString(), anyString(), anyString()))
                .thenThrow(new IllegalStateException("M1 indisponible"));

        assertThatThrownBy(() -> service.transformerEnRecolte("a1", "u-collecte"))
                .isInstanceOf(IllegalStateException.class);

        assertThat(a.getStatut()).isEqualTo(StatutAlerte.NOUVELLE);
        assertThat(a.getPriseEnChargeParId()).isNull();
        verify(repository, times(2)).save(a);
        verifyNoInteractions(notificationService);
    }
}
