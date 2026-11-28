package tn.oliveconnect.m1_collectes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.m1_collectes.dto.VarieteRequest;
import tn.oliveconnect.m1_collectes.dto.VarieteResponse;
import tn.oliveconnect.m1_collectes.service.VarieteService;

import java.util.List;

/** Référentiel des variétés (ajout au contrat : nécessaire au formulaire de verger). */
@RestController
@RequestMapping("/api/varietes")
@RequiredArgsConstructor
public class VarieteController {

    private final VarieteService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public List<VarieteResponse> lister() {
        return service.lister();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public ResponseEntity<VarieteResponse> creer(@Valid @RequestBody VarieteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creer(request));
    }
}
