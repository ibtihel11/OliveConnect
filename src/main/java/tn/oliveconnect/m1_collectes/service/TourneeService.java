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
import tn.oliveconnect.m1_collectes.dto.AvancementRecolteRequest;
import tn.oliveconnect.m1_collectes.dto.AvancementRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeRequest;
import tn.oliveconnect.m1_collectes.dto.TourneeResponse;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.entity.Tournee;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.integration.NotificationPublisher;
import tn.oliveconnect.m1_collectes.repository.RecolteRepository;
import tn.oliveconnect.m1_collectes.repository.TourneeRepository;
import tn.oliveconnect.m1_collectes.repository.UtilisateurRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static tn.oliveconnect.m1_collectes.service.HistoriqueRecoltes.changerStatut;

/**
 * Constitution et suivi des tournées. Les autres modules (M3, M4) passent par ce service (ou lisent la collection
 * "tournees") : M1 reste propriétaire des entités Tournee et Recolte.
 * NB : pas de transaction multi-documents (MongoDB standalone) ; les écritures sont ordonnées pour qu'un échec
 * en cours de route laisse des données cohérentes (la tournée est écrite avant les récoltes).
 */
@Service
@RequiredArgsConstructor
public class TourneeService {

    private final TourneeRepository repository;
    private final RecolteRepository recolteRepository;
    private final VergerRepository vergerRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final CurrentUserProvider currentUser;
    private final NotificationPublisher notifications;

    /** Le responsable de collecte constitue une tournée à partir de récoltes VALIDEES (urgentes en tête). */
    public TourneeResponse planifier(TourneeRequest request) {
        String uid = currentUser.id();
        if (request.dateFin() != null && request.dateFin().isBefore(request.dateDebut())) {
            throw new BadRequestException("dateFin doit être postérieure à dateDebut");
        }
        if (request.dateDebut().isBefore(LocalDate.now().atStartOfDay())) {
            throw new BadRequestException("dateDebut ne peut pas être dans le passé");
        }
        Utilisateur chef = utilisateurRepository.findById(request.chefEquipeId())
                .orElseThrow(() -> new NotFoundException("Chef d'équipe introuvable : " + request.chefEquipeId()));
        if (chef.getRole() != Role.CHEF_EQUIPE || !Boolean.TRUE.equals(chef.getActif())) {
            throw new BadRequestException("L'utilisateur " + chef.getId() + " n'est pas un chef d'équipe actif");
        }

        List<String> ids = request.recolteIds().stream().distinct().toList();
        List<Recolte> recoltes = new ArrayList<>(recolteRepository.findAllById(ids));
        if (recoltes.size() != ids.size()) {
            Set<String> trouvees = new HashSet<>();
            recoltes.forEach(r -> trouvees.add(r.getId()));
            List<String> manquantes = ids.stream().filter(i -> !trouvees.contains(i)).toList();
            throw new NotFoundException("Récolte(s) introuvable(s) : " + String.join(", ", manquantes));
        }
        for (Recolte r : recoltes) {
            if (r.getStatut() != StatutRecolte.VALIDEE || r.getTourneeId() != null) {
                throw new BusinessConflictException("La récolte " + r.getId()
                        + " ne peut pas être planifiée (statut " + r.getStatut() + ")");
            }
        }
        recoltes.sort(Comparator
                .comparing((Recolte r) -> !Boolean.TRUE.equals(r.getUrgente()))
                .thenComparing(Recolte::getDateSouhaitee, Comparator.nullsLast(Comparator.<LocalDate>naturalOrder())));

        Tournee tournee = new Tournee();
        tournee.setDateDebut(request.dateDebut());
        tournee.setDateFin(request.dateFin());
        tournee.setStatut(StatutTournee.PLANIFIEE);
        tournee.setResponsableCollecteId(uid);
        tournee.setChefEquipeId(chef.getId());
        tournee.setRecolteIds(new ArrayList<>(recoltes.stream().map(Recolte::getId).toList()));
        Tournee saved = repository.save(tournee);

        for (Recolte r : recoltes) {
            r.setTourneeId(saved.getId());
            changerStatut(r, StatutRecolte.PLANIFIEE, uid);
        }
        recolteRepository.saveAll(recoltes);
        recoltes.forEach(r -> notifications.notifier(r.getAgriculteurId(), "Collecte prévue",
                "La collecte de votre récolte est prévue le " + saved.getDateDebut().toLocalDate() + "."));
        return TourneeResponse.detail(saved, recoltes);
    }

    public TourneeResponse obtenir(String id) {
        Tournee tournee = trouver(id);
        List<Recolte> recoltes = chargerRecoltes(tournee);
        if (currentUser.aLeRole(Roles.AGRICULTEUR)
                && recoltes.stream().noneMatch(r -> currentUser.id().equals(r.getAgriculteurId()))) {
            throw new ForbiddenException("Cette tournée ne concerne aucune de vos récoltes");
        }
        return TourneeResponse.detail(tournee, recoltes);
    }

    /** Un chef d'équipe ne voit que les tournées qu'il dirige. */
    public PageResponse<TourneeResponse> lister(StatutTournee statut, int page, int size) {
        Pageable pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "dateDebut"));
        Page<Tournee> result;
        if (currentUser.aLeRole(Roles.CHEF_EQUIPE)) {
            String uid = currentUser.id();
            result = statut == null ? repository.findByChefEquipeId(uid, pageable)
                    : repository.findByChefEquipeIdAndStatut(uid, statut, pageable);
        } else {
            result = statut == null ? repository.findAll(pageable) : repository.findByStatut(statut, pageable);
        }
        return PageResponse.from(result.map(TourneeResponse::resume));
    }

    /**
     * Avancement par le chef d'équipe : PLANIFIEE -> EN_COURS -> TERMINEE, quantités récoltées par récolte et
     * statut du verger. A la fin, chaque récolte doit avoir une quantité.
     */
    public TourneeResponse mettreAJourAvancement(String id, AvancementRequest request) {
        Tournee tournee = trouver(id);
        String uid = currentUser.id();
        if (!uid.equals(tournee.getChefEquipeId())) {
            throw new ForbiddenException("Cette tournée n'est pas dirigée par vous");
        }
        if (tournee.getStatut() != StatutTournee.PLANIFIEE && tournee.getStatut() != StatutTournee.EN_COURS) {
            throw new BusinessConflictException("Mise à jour impossible : la tournée est " + tournee.getStatut());
        }
        StatutTournee cible = request.statut() == null ? tournee.getStatut() : request.statut();
        if (cible != tournee.getStatut() && !transitionAutorisee(tournee.getStatut(), cible)) {
            throw new BusinessConflictException(
                    "Transition interdite : " + tournee.getStatut() + " vers " + cible);
        }

        List<Recolte> recoltes = chargerRecoltes(tournee);
        Map<String, Recolte> parId = new LinkedHashMap<>();
        recoltes.forEach(r -> parId.put(r.getId(), r));
        Map<String, Verger> vergers = new HashMap<>();
        Set<String> vergersExplicites = new HashSet<>();

        if (cible == StatutTournee.EN_COURS && tournee.getStatut() == StatutTournee.PLANIFIEE) {
            tournee.setStatut(StatutTournee.EN_COURS);
            for (Recolte r : recoltes) {
                changerStatut(r, StatutRecolte.EN_COURS, uid);
                changerStatutVerger(vergers, r.getVergerId(), StatutVerger.EN_RECOLTE);
            }
            recoltes.forEach(r -> notifications.notifier(r.getAgriculteurId(), "Collecte démarrée",
                    "La collecte de votre récolte a démarré."));
        }

        if (request.recoltes() != null && !request.recoltes().isEmpty()) {
            if (tournee.getStatut() != StatutTournee.EN_COURS) {
                throw new BusinessConflictException(
                        "Les quantités ne peuvent être saisies que lorsque la tournée est en cours");
            }
            for (AvancementRecolteRequest item : request.recoltes()) {
                Recolte r = parId.get(item.recolteId());
                if (r == null) {
                    throw new BadRequestException("La récolte " + item.recolteId() + " n'appartient pas à cette tournée");
                }
                if (item.quantiteRecoltee() != null) {
                    r.setQuantiteRecoltee(item.quantiteRecoltee());
                }
                if (item.statutVerger() != null) {
                    changerStatutVerger(vergers, r.getVergerId(), item.statutVerger());
                    vergersExplicites.add(r.getVergerId());
                }
            }
        }

        if (cible == StatutTournee.TERMINEE) {
            for (Recolte r : recoltes) {
                if (r.getQuantiteRecoltee() == null) {
                    throw new BusinessConflictException("Quantité récoltée manquante pour la récolte " + r.getId());
                }
            }
            tournee.setStatut(StatutTournee.TERMINEE);
            if (tournee.getDateFin() == null) {
                tournee.setDateFin(LocalDateTime.now());
            }
            for (Recolte r : recoltes) {
                changerStatut(r, StatutRecolte.TERMINEE, uid);
                if (!vergersExplicites.contains(r.getVergerId())) {
                    changerStatutVerger(vergers, r.getVergerId(), StatutVerger.RECOLTE_TERMINEE);
                }
            }
            recoltes.forEach(r -> notifications.notifier(r.getAgriculteurId(), "Collecte terminée",
                    "La collecte de votre récolte est terminée : " + r.getQuantiteRecoltee() + " kg récoltés."));
        }

        Tournee saved = repository.save(tournee);
        recolteRepository.saveAll(recoltes);
        if (!vergers.isEmpty()) {
            vergerRepository.saveAll(vergers.values());
        }
        return TourneeResponse.detail(saved, recoltes);
    }

    /** Annulation d'une tournée pas encore démarrée : ses récoltes redeviennent VALIDEE et replanifiables. */
    public TourneeResponse annuler(String id) {
        Tournee tournee = trouver(id);
        if (tournee.getStatut() != StatutTournee.PLANIFIEE) {
            throw new BusinessConflictException("Annulation impossible : la tournée est " + tournee.getStatut());
        }
        String uid = currentUser.id();
        List<Recolte> recoltes = chargerRecoltes(tournee);
        tournee.setStatut(StatutTournee.ANNULEE);
        tournee.setRecolteIds(new ArrayList<>());
        Tournee saved = repository.save(tournee);
        for (Recolte r : recoltes) {
            r.setTourneeId(null);
            changerStatut(r, StatutRecolte.VALIDEE, uid);
        }
        recolteRepository.saveAll(recoltes);
        recoltes.forEach(r -> notifications.notifier(r.getAgriculteurId(), "Collecte reportée",
                "La tournée prévue pour votre récolte a été annulée ; elle sera replanifiée."));
        return TourneeResponse.detail(saved, List.of());
    }

    // ------------------------------------------------------------------ interne

    private Tournee trouver(String id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Tournée introuvable : " + id));
    }

    private List<Recolte> chargerRecoltes(Tournee tournee) {
        if (tournee.getRecolteIds() == null || tournee.getRecolteIds().isEmpty()) {
            return new ArrayList<>();
        }
        return new ArrayList<>(recolteRepository.findAllById(tournee.getRecolteIds()));
    }

    private static boolean transitionAutorisee(StatutTournee de, StatutTournee vers) {
        return (de == StatutTournee.PLANIFIEE && vers == StatutTournee.EN_COURS)
                || (de == StatutTournee.EN_COURS && vers == StatutTournee.TERMINEE);
    }

    private void changerStatutVerger(Map<String, Verger> cache, String vergerId, StatutVerger statut) {
        Verger verger = cache.get(vergerId);
        if (verger == null) {
            verger = vergerRepository.findById(vergerId).orElse(null);
            if (verger == null) {
                return;
            }
            cache.put(vergerId, verger);
        }
        verger.setStatut(statut);
    }
}
