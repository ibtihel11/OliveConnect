package tn.oliveconnect.m1_collectes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m1_collectes.dto.ProfilUpdateRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurCreateRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResume;
import tn.oliveconnect.m1_collectes.dto.UtilisateurUpdateRequest;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.service.UtilisateurService;

import java.util.List;

@RestController
@RequestMapping("/api/utilisateurs")
@RequiredArgsConstructor
public class UtilisateurController {

    private final UtilisateurService service;

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public UtilisateurResponse moi() {
        return service.moi();
    }

    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public UtilisateurResponse modifierMoi(@Valid @RequestBody ProfilUpdateRequest request) {
        return service.modifierMonProfil(request);
    }

    /** Ajout au contrat : liste de choix des chefs d'équipe (id, nom, prénom). */
    @GetMapping("/chefs-equipe")
    @PreAuthorize("hasAnyRole('RESPONSABLE_COLLECTE', 'ADMINISTRATEUR')")
    public List<UtilisateurResume> chefsEquipe() {
        return service.listerChefsEquipe();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public PageResponse<UtilisateurResponse> lister(@RequestParam(required = false) Role role,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "20") int size) {
        return service.lister(role, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public UtilisateurResponse obtenir(@PathVariable String id) {
        return service.obtenir(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public ResponseEntity<UtilisateurResponse> creer(@Valid @RequestBody UtilisateurCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creer(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public UtilisateurResponse modifier(@PathVariable String id, @Valid @RequestBody UtilisateurUpdateRequest request) {
        return service.modifier(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public ResponseEntity<Void> supprimer(@PathVariable String id) {
        service.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}
