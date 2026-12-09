package tn.oliveconnect.m4_carte.controller;

import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tn.oliveconnect.common.security.JwtService;
import tn.oliveconnect.common.security.RestSecurityErrorHandler;
import tn.oliveconnect.common.security.SecurityConfig;
import tn.oliveconnect.m3_ressources.service.ImportHistoryService;
import tn.oliveconnect.m3_ressources.controller.ImportHistoryController;
import tn.oliveconnect.m1_collectes.controller.UtilisateurController;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.service.UtilisateurService;
import tn.oliveconnect.m2_alertes.controller.AlerteController;
import tn.oliveconnect.m2_alertes.service.AlerteService;
import tn.oliveconnect.m4_carte.dto.PressoirDashboardResponse;
import tn.oliveconnect.m4_carte.service.PressoirDashboardService;
import tn.oliveconnect.m4_carte.controller.ReceptionController;
import tn.oliveconnect.m4_carte.service.ReceptionService;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

@WebMvcTest(controllers = {SupervisionController.class, ImportHistoryController.class, PressoirDashboardController.class, ReceptionController.class, UtilisateurController.class, AlerteController.class})
@Import({SecurityConfig.class, JwtService.class, RestSecurityErrorHandler.class})
class NewFeaturesRoleSecurityTest {
    private static final List<String> ROLES = List.of("AGRICULTEUR", "RESPONSABLE_COLLECTE", "CHEF_EQUIPE",
            "RESPONSABLE_LOGISTIQUE", "RESPONSABLE_PRESSOIR", "ADMINISTRATEUR");
    @Autowired MockMvc mvc;
    @MockitoBean MongoTemplate mongo;
    @MockitoBean PressoirDashboardService pressoirDashboard;
    @MockitoBean UtilisateurService utilisateurService;
    @MockitoBean AlerteService alerteService;
    @MockitoBean ImportHistoryService importHistoryService;
    @MockitoBean ReceptionService receptionService;

    @Test void supervisionAndImportHistoryAreAdminOnlyAcrossAllRoles() throws Exception {
        doReturn(new Document("ok", 1)).when(mongo).executeCommand(any(Document.class));
        when(importHistoryService.list()).thenReturn(List.of());
        for (String role : ROLES) {
            int expected = role.equals("ADMINISTRATEUR") ? 200 : 403;
            mvc.perform(get("/api/supervision/serveur").with(user("test-user").roles(role))).andExpect(status().is(expected));
            mvc.perform(get("/api/supervision/imports").with(user("test-user").roles(role))).andExpect(status().is(expected));
        }
        mvc.perform(get("/api/supervision/serveur").with(user("test-user").roles("ADMINISTRATEUR")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value("0.0.1-SNAPSHOT"));
    }

    @Test void pressDashboardIsOnlyForPressRoles() throws Exception {
        when(pressoirDashboard.get(eq("test-user"), any(), any()))
                .thenReturn(new PressoirDashboardResponse(0, 0, 0, 0, 0, java.util.Map.of()));
        for (String role : ROLES) {
            int expected = role.equals("RESPONSABLE_PRESSOIR") ? 200 : 403;
            mvc.perform(get("/api/dashboard/pressoir").with(user("test-user").roles(role))).andExpect(status().is(expected));
        }
    }

    @Test void receptionHistoryIsOnlyForPressRoles() throws Exception {
        for (String role : ROLES) {
            int expected = role.equals("RESPONSABLE_PRESSOIR") ? 200 : 403;
            mvc.perform(get("/api/receptions").with(user("test-user").roles(role))).andExpect(status().is(expected));
        }
    }

    @Test void profileIsAvailableToEveryAuthenticatedRole() throws Exception {
        when(utilisateurService.moi()).thenReturn(new UtilisateurResponse("test-user", "Test", "Account", "test@example.tn", null, "AGRICULTEUR", true));
        for (String role : ROLES) {
            mvc.perform(get("/api/utilisateurs/me").with(user("test-user").roles(role)))
                    .andExpect(status().isOk());
        }
    }

    @Test void nearbyAlertsAreOnlyForCollectionManagers() throws Exception {
        when(alerteService.proches(34.74, 10.76, 5)).thenReturn(List.of());
        for (String role : ROLES) {
            int expected = role.equals("RESPONSABLE_COLLECTE") ? 200 : 403;
            mvc.perform(get("/api/alertes/proches?lat=34.74&lng=10.76&rayon=5").with(user("test-user").roles(role)))
                    .andExpect(status().is(expected));
        }
    }
}
