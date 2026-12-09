package tn.oliveconnect.m2_alertes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.Sort;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.Metrics;
import org.springframework.data.geo.Point;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.dto.Paging;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.BusinessConflictException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m2_alertes.dto.AlerteRequest;
import tn.oliveconnect.m2_alertes.dto.AlerteResponse;
import tn.oliveconnect.m2_alertes.dto.TransformationResponse;
import tn.oliveconnect.m2_alertes.entity.Alerte;
import tn.oliveconnect.m2_alertes.entity.StatutAlerte;
import tn.oliveconnect.m2_alertes.entity.TypeAlerte;
import tn.oliveconnect.m2_alertes.integration.RecolteUrgenteCreator;
import tn.oliveconnect.m2_alertes.integration.VergerRef;
import tn.oliveconnect.m2_alertes.integration.VergerReader;
import tn.oliveconnect.m2_alertes.repository.AlerteRepository;

import java.time.LocalDateTime;
import java.util.List;

/** Règles métier de M2 (cycle de vie de l'alerte, notifications automatiques). Jamais dans les Controllers. */
@Service
@RequiredArgsConstructor
public class AlerteService {

    private final AlerteRepository repository;
    private final NotificationService notificationService;
    private final VergerReader vergerReader;
    private final RecolteUrgenteCreator recolteUrgenteCreator;

    public AlerteResponse signaler(AlerteRequest req, String agriculteurId) {
        VergerRef verger = vergerReader.findById(req.vergerId())
                .orElseThrow(() -> new NotFoundException("Verger introuvable : " + req.vergerId()));
        if (!agriculteurId.equals(verger.agriculteurId())) {
            throw new ForbiddenException("Ce verger ne vous appartient pas");
        }
        Alerte alerte = Alerte.builder()
                .type(req.type()).description(req.description())
                .vergerId(verger.id()).agriculteurId(agriculteurId)
                .location(Alerte.point(req.latitude(), req.longitude()))
                .dateCreation(LocalDateTime.now())
                .build();
        alerte.changerStatut(StatutAlerte.NOUVELLE, agriculteurId);
        return AlerteResponse.from(repository.save(alerte));
    }

    public PageResponse<AlerteResponse> lister(StatutAlerte statut, int page, int size) {
        var pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "dateCreation"));
        var result = (statut == null) ? repository.findAll(pageable) : repository.findByStatut(statut, pageable);
        return PageResponse.from(result.map(AlerteResponse::from));
    }

    public PageResponse<AlerteResponse> mesAlertes(String agriculteurId, int page, int size) {
        var pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "dateCreation"));
        return PageResponse.from(repository.findByAgriculteurId(agriculteurId, pageable).map(AlerteResponse::from));
    }

    /** @param rayonKm rayon de recherche en kilomètres */
    public List<AlerteResponse> proches(double lat, double lng, double rayonKm) {
        if (!Double.isFinite(lat) || lat < -90 || lat > 90) {
            throw new BadRequestException("lat doit être comprise entre -90 et 90");
        }
        if (!Double.isFinite(lng) || lng < -180 || lng > 180) {
            throw new BadRequestException("lng doit être comprise entre -180 et 180");
        }
        if (!Double.isFinite(rayonKm) || rayonKm <= 0 || rayonKm > 500) {
            throw new BadRequestException("rayon doit être strictement positif et inférieur ou égal à 500 km");
        }
        return repository.findByLocationNear(new Point(lng, lat), new Distance(rayonKm, Metrics.KILOMETERS))
                .stream().map(AlerteResponse::from).toList();
    }

    public AlerteResponse prendreEnCharge(String id, String responsableId) {
        Alerte a = trouver(id);
        exigerStatut(a, StatutAlerte.NOUVELLE, "prise en charge");
        a.setPriseEnChargeParId(responsableId);
        a.changerStatut(StatutAlerte.PRISE_EN_CHARGE, responsableId);
        Alerte saved = sauver(a);
        notificationService.envoyer(a.getAgriculteurId(), "Alerte prise en charge",
                "Votre alerte (" + a.getType() + ") est prise en charge par la coopérative.");
        return AlerteResponse.from(saved);
    }

    public AlerteResponse resoudre(String id, String responsableId) {
        Alerte a = trouver(id);
        exigerStatut(a, StatutAlerte.PRISE_EN_CHARGE, "résolution");
        a.changerStatut(StatutAlerte.RESOLUE, responsableId);
        Alerte saved = sauver(a);
        notificationService.envoyer(a.getAgriculteurId(), "Alerte résolue",
                "Votre alerte (" + a.getType() + ") a été résolue.");
        return AlerteResponse.from(saved);
    }

    /** Transformation d'une alerte de maturité en récolte urgente (appel M1 via RecolteUrgenteCreator). */
    public TransformationResponse transformerEnRecolte(String id, String responsableId) {
        Alerte a = trouver(id);
        if (a.getType() != TypeAlerte.MATURITE) {
            throw new BusinessConflictException("Seule une alerte de type MATURITE peut devenir une récolte urgente");
        }
        if (a.getStatut() == StatutAlerte.RESOLUE) {
            throw new BusinessConflictException("Alerte déjà résolue : transformation impossible");
        }
        // On "réserve" d'abord l'alerte (verrou optimiste) pour ne jamais créer deux récoltes si deux clics arrivent en même temps.
        StatutAlerte ancienStatut = a.getStatut();
        String ancienResponsable = a.getPriseEnChargeParId();
        if (ancienResponsable == null) {
            a.setPriseEnChargeParId(responsableId);
        }
        a.changerStatut(StatutAlerte.RESOLUE, responsableId);
        sauver(a);
        String recolteId;
        try {
            recolteId = recolteUrgenteCreator.creer(a.getVergerId(), a.getAgriculteurId(), a.getId(), responsableId);
        } catch (RuntimeException e) {
            // M1 a échoué : on remet l'alerte dans son état précédent, elle reste traitable.
            a.setPriseEnChargeParId(ancienResponsable);
            a.changerStatut(ancienStatut, responsableId);
            sauver(a);
            throw e;
        }
        notificationService.envoyer(a.getAgriculteurId(), "Récolte urgente planifiée",
                "Votre signalement de maturité a été transformé en demande de récolte urgente.");
        return new TransformationResponse(a.getId(), recolteId, a.getStatut());
    }

    private Alerte sauver(Alerte a) {
        try {
            return repository.save(a);
        } catch (OptimisticLockingFailureException e) {
            throw new BusinessConflictException("Cette alerte vient d'être modifiée par un autre utilisateur : rechargez la liste");
        }
    }

    private Alerte trouver(String id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Alerte introuvable : " + id));
    }

    private void exigerStatut(Alerte a, StatutAlerte attendu, String action) {
        if (a.getStatut() != attendu) {
            throw new BusinessConflictException("Action « " + action + " » impossible : l'alerte est "
                    + a.getStatut() + " (attendu : " + attendu + ")");
        }
    }
}
