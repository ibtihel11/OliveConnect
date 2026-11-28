package tn.oliveconnect.m1_collectes.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m1_collectes.dto.ParcelleRequest;
import tn.oliveconnect.m1_collectes.dto.VergerRequest;
import tn.oliveconnect.m1_collectes.dto.VergerResponse;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.entity.VarieteOlive;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.repository.VarieteRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class VergerServiceTest {

    @Mock VergerRepository repository;
    @Mock VarieteRepository varieteRepository;
    @Mock CurrentUserProvider currentUser;
    @InjectMocks VergerService service;

    private VergerRequest requete(double superficieParcelleA, double superficieParcelleB) {
        return new VergerRequest("Verger Sfax Nord", "Route de Tunis km 8", 10.0, 34.7406, 10.7603, "var1",
                List.of(new ParcelleRequest(null, "A", superficieParcelleA, "var1"),
                        new ParcelleRequest(null, "B", superficieParcelleB, "var1")));
    }

    private Verger verger(String agriculteurId) {
        Verger v = new Verger();
        v.setId("v1");
        v.setNom("Verger");
        v.setAgriculteurId(agriculteurId);
        v.setStatut(StatutVerger.EN_RECOLTE);
        return v;
    }

    @Test
    void creationAssigneLAgriculteurEtLeStatutEnAttente() {
        when(currentUser.id()).thenReturn("agri1");
        when(varieteRepository.findAllById(any())).thenReturn(List.of(new VarieteOlive()));
        when(repository.save(any(Verger.class))).thenAnswer(i -> {
            Verger v = i.getArgument(0);
            v.setId("v1");
            return v;
        });

        VergerResponse r = service.creer(requete(6.0, 4.0));

        assertEquals("agri1", r.agriculteurId());
        assertEquals("EN_ATTENTE", r.statut());
        assertEquals(34.7406, r.latitude());
        assertEquals(10.7603, r.longitude());
        assertEquals(2, r.parcelles().size());
    }

    @Test
    void creationRefuseDesParcellesPlusGrandesQueLeVerger() {
        assertThrows(BadRequestException.class, () -> service.creer(requete(8.0, 8.0)));
        verify(repository, never()).save(any());
    }

    @Test
    void creationAvecVarieteInexistanteRenvoie404() {
        when(varieteRepository.findAllById(any())).thenReturn(List.of());

        assertThrows(NotFoundException.class, () -> service.creer(requete(6.0, 4.0)));
    }

    @Test
    void modificationParUnAutreAgriculteurEstInterdite() {
        when(currentUser.id()).thenReturn("agri2");
        when(repository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        assertThrows(ForbiddenException.class, () -> service.modifier("v1", requete(6.0, 4.0)));
    }

    @Test
    void unAgriculteurNeConsultePasLeVergerDUnAutre() {
        when(currentUser.aLeRole("AGRICULTEUR")).thenReturn(true);
        when(currentUser.id()).thenReturn("agri2");
        when(repository.findById("v1")).thenReturn(Optional.of(verger("agri1")));

        assertThrows(ForbiddenException.class, () -> service.obtenir("v1"));
    }

    @Test
    void lAgriculteurNeListeQueSesVergers() {
        when(currentUser.aLeRole("AGRICULTEUR")).thenReturn(true);
        when(currentUser.id()).thenReturn("agri1");
        when(repository.findByAgriculteurId(eq("agri1"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(verger("agri1"))));

        PageResponse<VergerResponse> page = service.lister(null, 0, 20);

        assertEquals(1, page.totalElements());
        verify(repository, never()).findAll(any(Pageable.class));
    }
}
