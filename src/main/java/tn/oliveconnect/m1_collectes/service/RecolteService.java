package tn.oliveconnect.m1_collectes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.dto.Paging;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.common.security.Roles;
import tn.oliveconnect.m1_collectes.dto.RecolteRequest;
import tn.oliveconnect.m1_collectes.dto.RecolteResponse;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.entity.Tournee;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.integration.NotificationPublisher;
import tn.oliveconnect.m1_collectes.repository.RecolteRepository;
import tn.oliveconnect.m1_collectes.repository.RecolteSearchRepository;
import tn.oliveconnect.m1_collectes.repository.TourneeRepository;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.time.LocalDate;

import static tn.oliveconnect.m1_collectes.service.HistoriqueRecoltes.changerStatut;

/**
 * Règles métier des récoltes (cadrage : "Règles métier uniquement dans les Services").
 * Cycle de vie : EN_ATTENTE -> VALIDEE -> PLANIFIEE -> EN_COURS -> TERMINEE, ANNULEE possible tant que la
 * tournée n'a pas démarré. Les récoltes urgentes passent en tête des listes et des tournées.
 */
@Service
@RequiredArgsConstructor
public class RecolteService {

    private static final Sort TRI_PRIORITE = Sort.by(Sort.Direction.DESC, "urgente")
            .and(Sort.by(Sort.Direction.ASC, "dateSouhaitee"));

    private final RecolteRepository repository;
    private final RecolteSearchRepository searchRepository;
    private final TourneeRepository tourneeRepository;
    private final VergerRepository vergerRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final CurrentUserProvider currentUser;
    private final NotificationPublisher notifications;

    /** Déclaration par l'agriculteur d'une récolte planifiée ou urgente sur l'un de SES vergers. */
    public RecolteResponse declarer(RecolteRequest request) {
        String uid = currentUser.id();
        Verger verger = vergerRepository.findById(request.vergerId())
                .orElseThrow(() -> new NotFoundException("Verger introuvable : " + request.vergerId()));
        if (!uid.equals(verger.getAgriculteurId())) {
            throw new ForbiddenException("Ce verger ne vous appartient pas");
        }
        boolean urgente = Boolean.TRUE.equals(request.urgente());
        Recolte recolte = new Recolte();
        recolte.setVergerId(verger.getId());
        recolte.setAgriculteurId(uid);
        recolte.setDateSouhaitee(dateInitiale(request.dateSouhaitee(), urgente));
        recolte.setQuantiteEstimee(request.quantiteEstimee());
        recolte.setUrgente(urgente);
        changerStatut(recolte, StatutRecolte.EN_ATTENTE, uid);
        Recolte saved = repository.save(recolte);
        if (urgente) {
            utilisateurRepository.findByRoleAndActifTrue(Role.RESPONSABLE_COLLECTE).forEach(r ->
                    notifications.notifier(r.getId(), "Récolte urgente",
                            "Une récolte urgente vient d'être déclarée pour le verger " + verger.getNom() + "."));
        }
        return RecolteResponse.from(saved);
    }

    /**
     * Appelé par M2 (RecolteService.creerUrgenteDepuisAlerte) quand le responsable de collecte transforme une
     * alerte en demande urgente. La récolte est créée déjà VALIDEE : c'est le responsable lui-même qui décide.
     */
    public RecolteResponse creerUrgenteDepuisAlerte(String alerteId, String vergerId, Double quantiteEstimee,
                                                    String auteurId) {
        if (alerteId == null || alerteId.isBlank()) {
            throw new BadRequestException("alerteId est obligatoire");
        }
        if (quantiteEstimee == null || quantiteEstimee <= 0) {
            throw new BadRequestException("quantiteEstimee doit être strictement positive");
        }
        if (repository.existsByAlerteId(alerteId)) {
            throw new BusinessConflictException("Cette alerte a déjà été transformée en récolte");
        }
        Verger verger = vergerRepository.findById(vergerId)
                .orElseThrow(() -> new NotFoundException("Verger introuvable : " + vergerId));
        Recolte recolte = new Recolte();
        recolte.setVergerId(verger.getId());
        recolte.setAgriculteurId(verger.getAgriculteurId());
        recolte.setDateSouhaitee(LocalDate.now());
        recolte.setQuantiteEstimee(quantiteEstimee);
        recolte.setUrgente(true);
        recolte.setAlerteId(alerteId);
        changerStatut(recolte, StatutRecolte.EN_ATTENTE, verger.getAgriculteurId());
        changerStatut(recolte, StatutRecolte.VALIDEE, auteurId);
        Recolte saved = repository.save(recolte);
        notifications.notifier(verger.getAgriculteurId(), "Récolte urgente créée",
                "Suite à votre alerte, une récolte urgente a été créée pour le verger " + verger.getNom() + ".");
        return RecolteResponse.from(saved);
    }

    /** Un agriculteur ne voit que ses récoltes. Tri : urgentes d'abord, puis date souhaitée croissante. */
    public PageResponse<RecolteResponse> lister(StatutRecolte statut, String vergerId, int page, int size) {
        Pageable pageable = Paging.of(page, size, TRI_PRIORITE);
        String agriculteurId = currentUser.aLeRole(Roles.AGRICULTEUR) ? currentUser.id() : null;
        Page<Recolte> result = searchRepository.rechercher(agriculteurId, statut, vergerId, pageable);
        return PageResponse.from(result.map(RecolteResponse::from));
    }

    public RecolteResponse obtenir(String id) {
        Recolte recolte = trouver(id);
        if (currentUser.aLeRole(Roles.AGRICULTEUR) && !currentUser.id().equals(recolte.getAgriculteurId())) {
            throw new ForbiddenException("Cette récolte ne vous appartient pas");
        }
        return RecolteResponse.from(recolte);
    }

    /** Modification par son propriétaire, tant que la tournée n'a pas démarré. Le verger ne peut pas changer. */
    public RecolteResponse modifier(String id, RecolteRequest request) {
        Recolte recolte = trouver(id);
        verifierProprietaire(recolte);
        verifierModifiable(recolte, "Modification");
        if (!recolte.getVergerId().equals(request.vergerId())) {
            throw new BadRequestException("Le verger d'une récolte ne peut pas être modifié");
        }
        boolean urgente = Boolean.TRUE.equals(request.urgente());
        LocalDate date = request.dateSouhaitee();
        if (date == null) {
            if (!urgente) {
                throw new BadRequestException("dateSouhaitee est obligatoire pour une récolte planifiée");
            }
            date = recolte.getDateSouhaitee() != null ? recolte.getDateSouhaitee() : LocalDate.now();
        } else if (!date.equals(recolte.getDateSouhaitee())) {
            dateInitiale(date, urgente); // refuse une nouvelle date dans le passé
        }
        recolte.setDateSouhaitee(date);
        recolte.setQuantiteEstimee(request.quantiteEstimee());
        recolte.setUrgente(urgente);
        return RecolteResponse.from(repository.save(recolte));
    }

    /** Annulation par son propriétaire. 409 "Annulation interdite : la tournée a démarré" si c'est trop tard. */
    public RecolteResponse annuler(String id) {
        Recolte recolte = trouver(id);
        verifierProprietaire(recolte);
        verifierModifiable(recolte, "Annulation");
        if (recolte.getTourneeId() != null) {
            tourneeRepository.findById(recolte.getTourneeId()).ifPresent(tournee -> {
                tournee.getRecolteIds().remove(recolte.getId());
                if (tournee.getRecolteIds().isEmpty()) {
                    tournee.setStatut(StatutTournee.ANNULEE);
                }
                tourneeRepository.save(tournee);
            });
            recolte.setTourneeId(null);
        }
        changerStatut(recolte, StatutRecolte.ANNULEE, currentUser.id());
        return RecolteResponse.from(repository.save(recolte));
    }

    /** Validation par le responsable de collecte : EN_ATTENTE -> VALIDEE uniquement. */
    public RecolteResponse valider(String id) {
        Recolte recolte = trouver(id);
        if (recolte.getStatut() != StatutRecolte.EN_ATTENTE) {
            throw new BusinessConflictException(
                    "Validation impossible : la récolte est au statut " + recolte.getStatut());
        }
        changerStatut(recolte, StatutRecolte.VALIDEE, currentUser.id());
        Recolte saved = repository.save(recolte);
        notifications.notifier(saved.getAgriculteurId(), "Récolte validée",
                "Votre demande de récolte du " + saved.getDateSouhaitee() + " a été validée.");
        return RecolteResponse.from(saved);
    }

    // ------------------------------------------------------------------ interne

    private Recolte trouver(String id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Récolte introuvable : " + id));
    }

    private void verifierProprietaire(Recolte recolte) {
        if (!currentUser.id().equals(recolte.getAgriculteurId())) {
            throw new ForbiddenException("Cette récolte ne vous appartient pas");
        }
    }

    private void verifierModifiable(Recolte recolte, String action) {
        StatutRecolte statut = recolte.getStatut();
        if (statut == StatutRecolte.ANNULEE) {
            throw new BusinessConflictException(action + " interdite : la récolte est déjà annulée");
        }
        if (statut == StatutRecolte.TERMINEE) {
            throw new BusinessConflictException(action + " interdite : la récolte est déjà terminée");
        }
        if (statut == StatutRecolte.EN_COURS || tourneeDemarree(recolte)) {
            throw new BusinessConflictException(action + " interdite : la tournée a démarré");
        }
    }

    private boolean tourneeDemarree(Recolte recolte) {
        if (recolte.getTourneeId() == null) {
            return false;
        }
        return tourneeRepository.findById(recolte.getTourneeId())
                .map(Tournee::getStatut)
                .map(s -> s == StatutTournee.EN_COURS || s == StatutTournee.TERMINEE)
                .orElse(false);
    }

    private LocalDate dateInitiale(LocalDate date, boolean urgente) {
        if (date == null) {
            if (urgente) {
                return LocalDate.now();
            }
            throw new BadRequestException("dateSouhaitee est obligatoire pour une récolte planifiée");
        }
        if (!urgente && date.isBefore(LocalDate.now())) {
            throw new BadRequestException("dateSouhaitee ne peut pas être dans le passé");
        }
        return date;
    }
}
