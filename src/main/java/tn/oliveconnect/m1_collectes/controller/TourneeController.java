package tn.oliveconnect.m1_collectes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m1_collectes.dto.AvancementRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeResponse;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.service.TourneeService;

@RestController
@RequestMapping("/api/tournees")
@RequiredArgsConstructor
public class TourneeController {

    private final TourneeService service;

    @PostMapping
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public ResponseEntity<TourneeResponse> planifier(@Valid @RequestBody TourneeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.planifier(request));
    }

    /** Ajout au contrat : liste des tournées (le chef d'équipe ne voit que les siennes). */
    @GetMapping
    @PreAuthorize("hasAnyRole('RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'RESPONSABLE_LOGISTIQUE', 'ADMINISTRATEUR')")
    public PageResponse<TourneeResponse> lister(@RequestParam(required = false) StatutTournee statut,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return service.lister(statut, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public TourneeResponse obtenir(@PathVariable String id) {
        return service.obtenir(id);
    }

    @PatchMapping("/{id}/avancement")
    @PreAuthorize("hasRole('CHEF_EQUIPE')")
    public TourneeResponse avancement(@PathVariable String id, @Valid @RequestBody AvancementRequest request) {
        return service.mettreAJourAvancement(id, request);
    }

    /** Ajout au contrat : annuler une tournée pas encore démarrée. */
    @PatchMapping("/{id}/annuler")
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public TourneeResponse annuler(@PathVariable String id) {
        return service.annuler(id);
    }
}
