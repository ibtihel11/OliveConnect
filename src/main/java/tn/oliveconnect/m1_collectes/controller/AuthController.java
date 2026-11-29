package tn.oliveconnect.m1_collectes.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.m1_collectes.dto.AuthResponse;
import tn.oliveconnect.m1_collectes.dto.LoginRequest;
import tn.oliveconnect.m1_collectes.dto.RegisterRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.service.UtilisateurService;

/** Endpoints publics (SecurityConfig : /api/auth/** est en permitAll). */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UtilisateurService service;

    @PostMapping("/register")
    public ResponseEntity<UtilisateurResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.inscrire(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return service.connecter(request);
    }
}
