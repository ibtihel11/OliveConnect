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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m1_collectes.dto.RecolteRequest;
import tn.oliveconnect.m1_collectes.dto.RecolteResponse;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;
import tn.oliveconnect.m1_collectes.service.RecolteService;

@RestController
@RequestMapping("/api/recoltes")
@RequiredArgsConstructor
public class RecolteController {

    private final RecolteService service;

    @PostMapping
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public ResponseEntity<RecolteResponse> declarer(@Valid @RequestBody RecolteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.declarer(request));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public PageResponse<RecolteResponse> lister(@RequestParam(required = false) StatutRecolte statut,
                                                @RequestParam(required = false) String vergerId,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return service.lister(statut, vergerId, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public RecolteResponse obtenir(@PathVariable String id) {
        return service.obtenir(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public RecolteResponse modifier(@PathVariable String id, @Valid @RequestBody RecolteRequest request) {
        return service.modifier(id, request);
    }

    @PatchMapping("/{id}/annuler")
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public RecolteResponse annuler(@PathVariable String id) {
        return service.annuler(id);
    }

    @PatchMapping("/{id}/valider")
    @PreAuthorize("hasRole('RESPONSABLE_COLLECTE')")
    public RecolteResponse valider(@PathVariable String id) {
        return service.valider(id);
    }
}
