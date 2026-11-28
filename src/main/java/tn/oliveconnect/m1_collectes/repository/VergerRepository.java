package tn.oliveconnect.m1_collectes.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m1_collectes.entity.StatutVerger;
import tn.oliveconnect.m1_collectes.entity.Verger;

public interface VergerRepository extends MongoRepository<Verger, String> {

    Page<Verger> findByAgriculteurId(String agriculteurId, Pageable pageable);

    Page<Verger> findByAgriculteurIdAndStatut(String agriculteurId, StatutVerger statut, Pageable pageable);

    Page<Verger> findByStatut(StatutVerger statut, Pageable pageable);
}
