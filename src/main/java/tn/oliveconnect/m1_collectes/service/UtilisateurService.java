package tn.oliveconnect.m1_collectes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.dto.Paging;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.common.security.JwtService;
import tn.oliveconnect.m1_collectes.dto.AuthResponse;
import tn.oliveconnect.m1_collectes.dto.LoginRequest;
import tn.oliveconnect.m1_collectes.dto.ProfilUpdateRequest;
import tn.oliveconnect.m1_collectes.dto.RegisterRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurCreateRequest;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResponse;
import tn.oliveconnect.m1_collectes.dto.UtilisateurResume;
import tn.oliveconnect.m1_collectes.dto.UtilisateurUpdateRequest;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UtilisateurService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserProvider currentUser;

    /** Inscription publique : toujours un compte AGRICULTEUR. Le personnel est créé par l'administrateur. */
    public UtilisateurResponse inscrire(RegisterRequest request) {
        Utilisateur u = nouveau(request.nom(), request.prenom(), request.email(), request.motDePasse(),
                request.telephone(), Role.AGRICULTEUR);
        return UtilisateurResponse.from(repository.save(u));
    }

    public AuthResponse connecter(LoginRequest request) {
        Utilisateur u = repository.findByEmail(normaliser(request.email()))
                .filter(x -> passwordEncoder.matches(request.motDePasse(), x.getMotDePasse()))
                .orElseThrow(() -> new BadCredentialsException("Identifiants invalides"));
        if (!Boolean.TRUE.equals(u.getActif())) {
            throw new ForbiddenException("Compte désactivé");
        }
        String token = jwtService.generate(u.getId(), u.getRole().name());
        return AuthResponse.bearer(token, UtilisateurResponse.from(u));
    }

    public UtilisateurResponse moi() {
        return UtilisateurResponse.from(trouver(currentUser.id()));
    }

    public UtilisateurResponse modifierMonProfil(ProfilUpdateRequest request) {
        Utilisateur u = trouver(currentUser.id());
        String email = normaliser(request.email());
        if (repository.existsByEmailAndIdNot(email, u.getId())) {
            throw new BusinessConflictException("Un compte existe déjà avec cet email");
        }
        u.setNom(request.nom().trim());
        u.setPrenom(request.prenom().trim());
        u.setEmail(email);
        u.setTelephone(request.telephone());
        if (request.nouveauMotDePasse() != null && !request.nouveauMotDePasse().isBlank()) {
            if (request.ancienMotDePasse() == null
                    || !passwordEncoder.matches(request.ancienMotDePasse(), u.getMotDePasse())) {
                throw new BadRequestException("ancienMotDePasse incorrect");
            }
            u.setMotDePasse(passwordEncoder.encode(request.nouveauMotDePasse()));
        }
        return UtilisateurResponse.from(repository.save(u));
    }

    /** Chefs d'équipe actifs, pour que le responsable de collecte en désigne un lors de la planification. */
    public List<UtilisateurResume> listerChefsEquipe() {
        return repository.findByRoleAndActifTrue(Role.CHEF_EQUIPE).stream().map(UtilisateurResume::from).toList();
    }

    // ------------------------------------------------------------------ administrateur

    public PageResponse<UtilisateurResponse> lister(Role role, int page, int size) {
        Pageable pageable = Paging.of(page, size, Sort.by(Sort.Direction.ASC, "nom", "prenom"));
        Page<Utilisateur> result = role == null ? repository.findAll(pageable) : repository.findByRole(role, pageable);
        return PageResponse.from(result.map(UtilisateurResponse::from));
    }

    public UtilisateurResponse obtenir(String id) {
        return UtilisateurResponse.from(trouver(id));
    }

    public UtilisateurResponse creer(UtilisateurCreateRequest request) {
        Utilisateur u = nouveau(request.nom(), request.prenom(), request.email(), request.motDePasse(),
                request.telephone(), request.role());
        return UtilisateurResponse.from(repository.save(u));
    }

    public UtilisateurResponse modifier(String id, UtilisateurUpdateRequest request) {
        Utilisateur u = trouver(id);
        boolean soiMeme = id.equals(currentUser.id());
        if (soiMeme && (request.role() != u.getRole() || !Boolean.TRUE.equals(request.actif()))) {
            throw new BusinessConflictException("Un administrateur ne peut pas modifier son propre rôle ni se désactiver");
        }
        u.setNom(request.nom().trim());
        u.setPrenom(request.prenom().trim());
        u.setTelephone(request.telephone());
        u.setRole(request.role());
        u.setActif(request.actif());
        if (request.motDePasse() != null && !request.motDePasse().isBlank()) {
            u.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        }
        return UtilisateurResponse.from(repository.save(u));
    }

    public void supprimer(String id) {
        Utilisateur u = trouver(id);
        if (id.equals(currentUser.id())) {
            throw new BusinessConflictException("Un administrateur ne peut pas supprimer son propre compte");
        }
        repository.delete(u);
    }

    // ------------------------------------------------------------------ interne

    private Utilisateur nouveau(String nom, String prenom, String email, String motDePasse, String telephone,
                                Role role) {
        String mail = normaliser(email);
        if (repository.existsByEmail(mail)) {
            throw new BusinessConflictException("Un compte existe déjà avec cet email");
        }
        Utilisateur u = new Utilisateur();
        u.setNom(nom.trim());
        u.setPrenom(prenom.trim());
        u.setEmail(mail);
        u.setMotDePasse(passwordEncoder.encode(motDePasse));
        u.setTelephone(telephone);
        u.setRole(role);
        u.setActif(true);
        return u;
    }

    private Utilisateur trouver(String id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Utilisateur introuvable : " + id));
    }

    private static String normaliser(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
