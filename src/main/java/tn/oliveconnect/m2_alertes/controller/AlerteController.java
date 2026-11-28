package tn.oliveconnect.m2_alertes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m2_alertes.dto.AlerteRequest;
import tn.oliveconnect.m2_alertes.dto.AlerteResponse;
import tn.oliveconnect.m2_alertes.dto.TransformationResponse;
import tn.oliveconnect.m2_alertes.entity.StatutAlerte;
import tn.oliveconnect.m2_alertes.service.AlerteService;

import java.util.List;

/** Principal = id utilisateur (JwtAuthenticationFilter), donc auth.getName() donne l'id. */
@RestController
@RequestMapping("/api/alertes")
@RequiredArgsConstructor
public class AlerteController {

    private final AlerteService service;

    @PostMapping
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public ResponseEntity<AlerteResponse> signaler(@Valid @RequestBody AlerteRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.signaler(request, auth.getName()));
    }

    @GetMapping
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public PageResponse<AlerteResponse> lister(@RequestParam(required = false) StatutAlerte statut,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        return service.lister(statut, page, size);
    }

    @GetMapping("/mes-alertes")
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public PageResponse<AlerteResponse> mesAlertes(Authentication auth,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "20") int size) {
        return service.mesAlertes(auth.getName(), page, size);
    }

    /** rayon en kilomètres. */
    @GetMapping("/proches")
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public List<AlerteResponse> proches(@RequestParam double lat, @RequestParam double lng,
                                        @RequestParam(defaultValue = "5") double rayon) {
        return service.proches(lat, lng, rayon);
    }

    @PatchMapping("/{id}/prendre-en-charge")
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public AlerteResponse prendreEnCharge(@PathVariable String id, Authentication auth) {
        return service.prendreEnCharge(id, auth.getName());
    }

    @PatchMapping("/{id}/resoudre")
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public AlerteResponse resoudre(@PathVariable String id, Authentication auth) {
        return service.resoudre(id, auth.getName());
    }

    /** Contrat : POST. PATCH accepté aussi car le front M3 (m2.ts) l'appelle en PATCH. */
    @RequestMapping(value = "/{id}/transformer-en-recolte", method = {RequestMethod.POST, RequestMethod.PATCH})
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public ResponseEntity<TransformationResponse> transformerEnRecolte(@PathVariable String id, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.transformerEnRecolte(id, auth.getName()));
    }
}
