package tn.oliveconnect.m1_collectes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.dto.Paging;
import tn.oliveconnect.common.exception.BadRequestException;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.common.security.Roles;
import tn.oliveconnect.m1_collectes.dto.ParcelleRequest;
import tn.oliveconnect.m1_collectes.dto.VergerRequest;
import tn.oliveconnect.m1_collectes.dto.VergerResponse;
import tn.oliveconnect.m1_collectes.entity.Parcelle;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.entity.Verger;
import tn.oliveconnect.m1_collectes.repository.VarieteRepository;
import tn.oliveconnect.m1_collectes.repository.VergerRepository;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VergerService {

    private static final double TOLERANCE_SUPERFICIE = 0.0001;

    private final VergerRepository repository;
    private final VarieteRepository varieteRepository;
    private final CurrentUserProvider currentUser;

    /** Un agriculteur ne voit que ses vergers ; les autres profils voient tous les vergers. */
    public PageResponse<VergerResponse> lister(StatutVerger statut, int page, int size) {
        Pageable pageable = Paging.of(page, size, Sort.by(Sort.Direction.ASC, "nom"));
        Page<Verger> result;
        if (currentUser.aLeRole(Roles.AGRICULTEUR)) {
            String uid = currentUser.id();
            result = statut == null ? repository.findByAgriculteurId(uid, pageable)
                    : repository.findByAgriculteurIdAndStatut(uid, statut, pageable);
        } else {
            result = statut == null ? repository.findAll(pageable) : repository.findByStatut(statut, pageable);
        }
        return PageResponse.from(result.map(VergerResponse::from));
    }

    public VergerResponse obtenir(String id) {
        Verger verger = trouver(id);
        if (currentUser.aLeRole(Roles.AGRICULTEUR) && !currentUser.id().equals(verger.getAgriculteurId())) {
            throw new ForbiddenException("Ce verger ne vous appartient pas");
        }
        return VergerResponse.from(verger);
    }

    /** Pour les autres modules (M2 : vérifier qu'un verger existe avant de créer une alerte). */
    public boolean existe(String id) {
        return id != null && repository.existsById(id);
    }

    public VergerResponse creer(VergerRequest request) {
        verifier(request);
        Verger verger = new Verger();
        verger.setAgriculteurId(currentUser.id());
        verger.setStatut(StatutVerger.EN_ATTENTE);
        appliquer(verger, request);
        return VergerResponse.from(repository.save(verger));
    }

    public VergerResponse modifier(String id, VergerRequest request) {
        Verger verger = trouver(id);
        if (!currentUser.id().equals(verger.getAgriculteurId())) {
            throw new ForbiddenException("Ce verger ne vous appartient pas");
        }
        verifier(request);
        appliquer(verger, request); // statut et derniersReleves (alimentés par M4) sont conservés
        return VergerResponse.from(repository.save(verger));
    }

    // ------------------------------------------------------------------ interne

    private Verger trouver(String id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Verger introuvable : " + id));
    }

    private void verifier(VergerRequest request) {
        double somme = request.parcelles().stream().mapToDouble(ParcelleRequest::superficie).sum();
        if (somme > request.superficie() + TOLERANCE_SUPERFICIE) {
            throw new BadRequestException("La somme des superficies des parcelles dépasse la superficie du verger");
        }
        Set<String> ids = new LinkedHashSet<>();
        ids.add(request.varieteDominanteId());
        request.parcelles().forEach(p -> ids.add(p.varieteId()));
        long trouvees = varieteRepository.findAllById(ids).size();
        if (trouvees != ids.size()) {
            throw new NotFoundException("Variété d'olive introuvable parmi : " + String.join(", ", ids));
        }
    }

    private void appliquer(Verger verger, VergerRequest request) {
        verger.setNom(request.nom().trim());
        verger.setAdresse(request.adresse().trim());
        verger.setSuperficie(request.superficie());
        verger.setLocation(new GeoJsonPoint(request.longitude(), request.latitude()));
        verger.setVarieteDominanteId(request.varieteDominanteId());
        List<Parcelle> parcelles = new ArrayList<>();
        for (ParcelleRequest p : request.parcelles()) {
            String pid = p.id() == null || p.id().isBlank() ? UUID.randomUUID().toString().substring(0, 8) : p.id();
            parcelles.add(new Parcelle(pid, p.nom().trim(), p.superficie(), p.varieteId()));
        }
        verger.setParcelles(parcelles);
    }
}
