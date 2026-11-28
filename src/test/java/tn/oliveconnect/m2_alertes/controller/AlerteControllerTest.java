package tn.oliveconnect.m2_alertes.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.common.security.JwtService;
import tn.oliveconnect.common.security.RestSecurityErrorHandler;
import tn.oliveconnect.common.security.SecurityConfig;
import tn.oliveconnect.m2_alertes.dto.AlerteRequest;
import tn.oliveconnect.m2_alertes.dto.AlerteResponse;
import tn.oliveconnect.m2_alertes.dto.NotificationResponse;
import tn.oliveconnect.m2_alertes.dto.TransformationResponse;
import tn.oliveconnect.m2_alertes.entity.StatutAlerte;
import tn.oliveconnect.m2_alertes.entity.TypeAlerte;
import tn.oliveconnect.m2_alertes.service.AlerteService;
import tn.oliveconnect.m2_alertes.service.NotificationService;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({AlerteController.class, NotificationController.class})
@Import({SecurityConfig.class, JwtService.class, RestSecurityErrorHandler.class})
class AlerteControllerTest {

    private static final String CORPS = """
            {"type":"MATURITE","description":"Olives mûres","vergerId":"v1","latitude":34.74,"longitude":10.76}
            """;

    @Autowired MockMvc mockMvc;
    @MockitoBean AlerteService alerteService;
    @MockitoBean NotificationService notificationService;

    private AlerteResponse reponse(StatutAlerte statut) {
        return new AlerteResponse("a1", TypeAlerte.MATURITE, "Olives mûres", "v1", "u-agri1", 34.74, 10.76,
                LocalDateTime.of(2026, 11, 20, 8, 0), statut, null, List.of());
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void signalementNominalRenvoie201() throws Exception {
        when(alerteService.signaler(any(AlerteRequest.class), eq("u-agri1"))).thenReturn(reponse(StatutAlerte.NOUVELLE));

        mockMvc.perform(post("/api/alertes").contentType(MediaType.APPLICATION_JSON).content(CORPS))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("a1"))
                .andExpect(jsonPath("$.statut").value("NOUVELLE"))
                .andExpect(jsonPath("$.latitude").value(34.74));
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void latitudeHorsBornesRenvoie400() throws Exception {
        mockMvc.perform(post("/api/alertes").contentType(MediaType.APPLICATION_JSON)
                        .content(CORPS.replace("34.74", "95")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        verify(alerteService, never()).signaler(any(), any());
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void longitudeHorsBornesRenvoie400() throws Exception {
        mockMvc.perform(post("/api/alertes").contentType(MediaType.APPLICATION_JSON)
                        .content(CORPS.replace("10.76", "-200")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void vergerInexistantRenvoie404() throws Exception {
        when(alerteService.signaler(any(AlerteRequest.class), eq("u-agri1")))
                .thenThrow(new NotFoundException("Verger introuvable : v1"));

        mockMvc.perform(post("/api/alertes").contentType(MediaType.APPLICATION_JSON).content(CORPS))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("NOT_FOUND"));
    }

    @Test
    @WithMockUser(username = "u-collecte", roles = "RESPONSABLE_COLLECTE")
    void leResponsableDeCollecteNePeutPasSignaler() throws Exception {
        mockMvc.perform(post("/api/alertes").contentType(MediaType.APPLICATION_JSON).content(CORPS))
                .andExpect(status().isForbidden());
    }

    @Test
    void sansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/alertes")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void lAgriculteurNePeutPasListerToutesLesAlertes() throws Exception {
        mockMvc.perform(get("/api/alertes")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "u-collecte", roles = "RESPONSABLE_COLLECTE")
    void listeParStatutRenvoieLaPagination() throws Exception {
        when(alerteService.lister(StatutAlerte.NOUVELLE, 0, 20))
                .thenReturn(new PageResponse<>(List.of(reponse(StatutAlerte.NOUVELLE)), 0, 20, 1));

        mockMvc.perform(get("/api/alertes?statut=NOUVELLE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value("a1"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @WithMockUser(username = "u-collecte", roles = "RESPONSABLE_COLLECTE")
    void statutInconnuRenvoie400() throws Exception {
        mockMvc.perform(get("/api/alertes?statut=INCONNU")).andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "u-collecte", roles = "RESPONSABLE_COLLECTE")
    void resoudreUneAlerteNouvelleRenvoie409() throws Exception {
        when(alerteService.resoudre("a1", "u-collecte"))
                .thenThrow(new BusinessConflictException("Action « résolution » impossible"));

        mockMvc.perform(patch("/api/alertes/a1/resoudre"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    @WithMockUser(username = "u-collecte", roles = "RESPONSABLE_COLLECTE")
    void transformerEnRecolteAccepteLeContratPostEtLeFrontPatch() throws Exception {
        when(alerteService.transformerEnRecolte("a1", "u-collecte"))
                .thenReturn(new TransformationResponse("a1", "r9", StatutAlerte.RESOLUE));

        mockMvc.perform(post("/api/alertes/a1/transformer-en-recolte"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recolteId").value("r9"));
        mockMvc.perform(patch("/api/alertes/a1/transformer-en-recolte"))
                .andExpect(status().isCreated());
    }

    @Test
    @WithMockUser(username = "u-logistique", roles = "RESPONSABLE_LOGISTIQUE")
    void toutRoleAuthentifiePeutLireSesNotifications() throws Exception {
        when(notificationService.mesNotifications("u-logistique", null, 0, 20))
                .thenReturn(new PageResponse<>(List.of(new NotificationResponse("n1", "Titre", "Msg",
                        LocalDateTime.of(2026, 11, 20, 9, 0), false)), 0, 20, 1));

        mockMvc.perform(get("/api/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].lu").value(false));
    }

    @Test
    @WithMockUser(username = "u-agri1", roles = "AGRICULTEUR")
    void marquerLuRenvoieLaNotificationMiseAJour() throws Exception {
        when(notificationService.marquerLu("n1", "u-agri1"))
                .thenReturn(new NotificationResponse("n1", "Titre", "Msg", LocalDateTime.of(2026, 11, 20, 9, 0), true));

        mockMvc.perform(patch("/api/notifications/n1/lu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lu").value(true));
    }
}
