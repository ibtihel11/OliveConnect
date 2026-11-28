package tn.oliveconnect.m1_collectes.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.security.JwtService;
import tn.oliveconnect.common.security.RestSecurityErrorHandler;
import tn.oliveconnect.common.security.SecurityConfig;
import tn.oliveconnect.m1_collectes.dto.AuthResponse;
import tn.oliveconnect.m1_collectes.dto.RecolteRequest;
import tn.oliveconnect.m1_collectes.dto.RecolteResponse;
import tn.oliveconnect.m1_collectes.dto.TourneeResponse;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.service.RecolteService;
import tn.oliveconnect.m1_collectes.service.TourneeService;
import tn.oliveconnect.m1_collectes.service.UtilisateurService;
import tn.oliveconnect.m1_collectes.service.VergerService;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Droits par rôle (403/401), validation des entrées (400) et format d'erreur (409) des endpoints M1. */
@WebMvcTest({AuthController.class, UtilisateurController.class, VergerController.class,
        RecolteController.class, TourneeController.class})
@Import({SecurityConfig.class, JwtService.class, RestSecurityErrorHandler.class})
class M1ControllerSecurityTest {

    @Autowired MockMvc mockMvc;

    @MockitoBean UtilisateurService utilisateurService;
    @MockitoBean VergerService vergerService;
    @MockitoBean RecolteService recolteService;
    @MockitoBean TourneeService tourneeService;

    private static final String RECOLTE_JSON =
            "{\"vergerId\":\"v42\",\"dateSouhaitee\":\"2099-11-25\",\"quantiteEstimee\":1800.0,\"urgente\":false}";

    private RecolteResponse recolte(String statut) {
        return new RecolteResponse("r1", "v42", "agri1", null, null, 1800.0, null, false, null, statut, List.of());
    }

    // ---------------------------------------------------------------- authentification

    @Test
    void loginEstPublicEtRetourneLeJwt() throws Exception {
        UtilisateurResponse u = new UtilisateurResponse("u1", "Ben Salah", "Ali", "ali@mail.tn", null,
                "AGRICULTEUR", true);
        when(utilisateurService.connecter(any())).thenReturn(AuthResponse.bearer("jwt", u));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ali@mail.tn\",\"motDePasse\":\"motdepasse1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt"))
                .andExpect(jsonPath("$.utilisateur.role").value("AGRICULTEUR"));
    }

    @Test
    void inscriptionAvecMotDePasseTropCourtRenvoie400() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"B\",\"prenom\":\"A\",\"email\":\"a@b.tn\",\"motDePasse\":\"123\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void inscriptionAvecEmailInvalideRenvoie400() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"B\",\"prenom\":\"A\",\"email\":\"pas-un-email\",\"motDePasse\":\"motdepasse1\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void laGestionDesComptesEstReserveeALAdministrateur() throws Exception {
        mockMvc.perform(get("/api/utilisateurs")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "resp1", roles = "RESPONSABLE_COLLECTE")
    void leResponsableDeCollecteListeLesChefsDEquipe() throws Exception {
        when(utilisateurService.listerChefsEquipe())
                .thenReturn(List.of(new tn.oliveconnect.m1_collectes.dto.UtilisateurResume("c1", "Gharbi", "Mehdi")));

        mockMvc.perform(get("/api/utilisateurs/chefs-equipe"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("c1"));
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void unAgriculteurNeListePasLesChefsDEquipe() throws Exception {
        mockMvc.perform(get("/api/utilisateurs/chefs-equipe")).andExpect(status().isForbidden());
    }

    @Test
    void sansJwtLesEndpointsProtegesRenvoient401() throws Exception {
        mockMvc.perform(get("/api/recoltes")).andExpect(status().isUnauthorized());
    }

    // ---------------------------------------------------------------- récoltes

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void declarationParUnAgriculteurRenvoie201() throws Exception {
        when(recolteService.declarer(any(RecolteRequest.class))).thenReturn(recolte("EN_ATTENTE"));

        mockMvc.perform(post("/api/recoltes").contentType(MediaType.APPLICATION_JSON).content(RECOLTE_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.statut").value("EN_ATTENTE"));
    }

    @Test
    @WithMockUser(username = "resp1", roles = "RESPONSABLE_COLLECTE")
    void declarationParUnResponsableDeCollecteEstInterdite() throws Exception {
        mockMvc.perform(post("/api/recoltes").contentType(MediaType.APPLICATION_JSON).content(RECOLTE_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void quantiteNegativeRenvoie400() throws Exception {
        mockMvc.perform(post("/api/recoltes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vergerId\":\"v42\",\"dateSouhaitee\":\"2099-11-25\",\"quantiteEstimee\":-5}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void annulationRefuseeRenvoie409AuFormatDuContrat() throws Exception {
        when(recolteService.annuler(eq("r1")))
                .thenThrow(new BusinessConflictException("Annulation interdite : la tournée a démarré"));

        mockMvc.perform(patch("/api/recoltes/r1/annuler"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("CONFLICT"))
                .andExpect(jsonPath("$.message").value("Annulation interdite : la tournée a démarré"))
                .andExpect(jsonPath("$.path").value("/api/recoltes/r1/annuler"));
    }

    @Test
    @WithMockUser(username = "resp1", roles = "RESPONSABLE_COLLECTE")
    void leResponsableDeCollecteValideUneRecolte() throws Exception {
        when(recolteService.valider("r1")).thenReturn(recolte("VALIDEE"));

        mockMvc.perform(patch("/api/recoltes/r1/valider"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut").value("VALIDEE"));
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void unAgriculteurNePeutPasValiderUneRecolte() throws Exception {
        mockMvc.perform(patch("/api/recoltes/r1/valider")).andExpect(status().isForbidden());
    }

    // ---------------------------------------------------------------- vergers

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void latitudeHorsBornesRenvoie400() throws Exception {
        String json = "{\"nom\":\"V\",\"adresse\":\"A\",\"superficie\":10,\"latitude\":95,\"longitude\":10,"
                + "\"varieteDominanteId\":\"var1\",\"parcelles\":[{\"nom\":\"P\",\"superficie\":5,\"varieteId\":\"var1\"}]}";

        mockMvc.perform(post("/api/vergers").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void vergerSansParcelleRenvoie400() throws Exception {
        String json = "{\"nom\":\"V\",\"adresse\":\"A\",\"superficie\":10,\"latitude\":34,\"longitude\":10,"
                + "\"varieteDominanteId\":\"var1\",\"parcelles\":[]}";

        mockMvc.perform(post("/api/vergers").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
    }

    // ---------------------------------------------------------------- tournées

    @Test
    @WithMockUser(username = "chef1", roles = "CHEF_EQUIPE")
    void leChefDEquipeMetAJourLAvancement() throws Exception {
        when(tourneeService.mettreAJourAvancement(eq("t1"), any())).thenReturn(new TourneeResponse(
                "t1", null, null, "EN_COURS", "resp1", "chef1", List.of("r1"), List.of()));

        mockMvc.perform(patch("/api/tournees/t1/avancement").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statut\":\"EN_COURS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut").value("EN_COURS"));
    }

    @Test
    @WithMockUser(username = "resp1", roles = "RESPONSABLE_COLLECTE")
    void leResponsableDeCollecteNePeutPasMettreAJourLAvancement() throws Exception {
        mockMvc.perform(patch("/api/tournees/t1/avancement").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statut\":\"EN_COURS\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "agri1", roles = "AGRICULTEUR")
    void unAgriculteurNePeutPasConstituerUneTournee() throws Exception {
        mockMvc.perform(post("/api/tournees").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dateDebut\":\"2099-11-25T08:00:00\",\"chefEquipeId\":\"c1\",\"recolteIds\":[\"r1\"]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "resp1", roles = "RESPONSABLE_COLLECTE")
    void tourneeSansRecolteRenvoie400() throws Exception {
        mockMvc.perform(post("/api/tournees").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dateDebut\":\"2099-11-25T08:00:00\",\"chefEquipeId\":\"c1\",\"recolteIds\":[]}"))
                .andExpect(status().isBadRequest());
    }
}
