package tn.oliveconnect.m1_collectes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m1_collectes.dto.VergerRequest;
import tn.oliveconnect.m1_collectes.dto.VergerResponse;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.service.VergerService;

@RestController
@RequestMapping("/api/vergers")
@RequiredArgsConstructor
public class VergerController {

    private final VergerService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public PageResponse<VergerResponse> lister(@RequestParam(required = false) StatutVerger statut,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        return service.lister(statut, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public VergerResponse obtenir(@PathVariable String id) {
        return service.obtenir(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public ResponseEntity<VergerResponse> creer(@Valid @RequestBody VergerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creer(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public VergerResponse modifier(@PathVariable String id, @Valid @RequestBody VergerRequest request) {
        return service.modifier(id, request);
    }
}
