package tn.oliveconnect.m4_carte.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m4_carte.entity.Pressoir;
import tn.oliveconnect.m4_carte.entity.QualiteReception;
import tn.oliveconnect.m4_carte.entity.Reception;
import tn.oliveconnect.m4_carte.repository.PressoirRepository;
import tn.oliveconnect.m4_carte.repository.ReceptionRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PressoirDashboardServiceTest {
    @Mock PressoirRepository pressoirs;
    @Mock ReceptionRepository receptions;
    @InjectMocks PressoirDashboardService service;

    private static Reception row(String id, double weight, QualiteReception quality) {
        return Reception.builder().id(id).poids(weight).qualite(quality).build();
    }

    @Test
    void calculeLesIndicateursDepuisLesReceptionsDuPressoirLie() {
        when(pressoirs.findByResponsableId("responsable-1")).thenReturn(Optional.of(
                Pressoir.builder().id("p1").capaciteTraitement(1000d).build()));
        when(receptions.findByPressoirId("p1")).thenReturn(List.of(
                row("r1", 200, QualiteReception.BONNE), row("r2", 300, QualiteReception.EXCELLENTE)));

        var dashboard = service.get("responsable-1", null, null);

        assertEquals(2, dashboard.nombreReceptions());
        assertEquals(500, dashboard.poidsTotalKg());
        assertEquals(1000, dashboard.capaciteTraitement());
        assertEquals(500, dashboard.capaciteUtilisee());
        assertEquals(500, dashboard.capaciteRestante());
        assertEquals(1, dashboard.qualites().get("BONNE"));
        assertEquals(1, dashboard.qualites().get("EXCELLENTE"));
    }

    @Test
    void filtreLesReceptionsSurLaPeriodeDemandee() {
        when(pressoirs.findByResponsableId("responsable-1")).thenReturn(Optional.of(
                Pressoir.builder().id("p1").capaciteTraitement(1000d).build()));
        when(receptions.findByPressoirIdAndDateReceptionBetween("p1",
                LocalDate.of(2026, 12, 1).atStartOfDay(),
                LocalDate.of(2026, 12, 4).plusDays(1).atStartOfDay().minusNanos(1)))
                .thenReturn(List.of(row("r1", 125, QualiteReception.MOYENNE)));

        var dashboard = service.get("responsable-1", LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 4));

        assertEquals(1, dashboard.nombreReceptions());
        assertEquals(125, dashboard.poidsTotalKg());
        verify(receptions).findByPressoirIdAndDateReceptionBetween("p1",
                LocalDate.of(2026, 12, 1).atStartOfDay(),
                LocalDate.of(2026, 12, 4).plusDays(1).atStartOfDay().minusNanos(1));
    }

    @Test
    void associationAbsenteRenvoieUneErreurExplicite() {
        when(pressoirs.findByResponsableId("responsable-inconnu")).thenReturn(Optional.empty());
        assertThrows(NotFoundException.class, () -> service.get("responsable-inconnu", null, null));
    }
}
