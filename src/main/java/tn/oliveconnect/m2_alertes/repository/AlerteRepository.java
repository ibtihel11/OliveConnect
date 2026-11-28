package tn.oliveconnect.m2_alertes.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.Point;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m2_alertes.entity.Alerte;
import tn.oliveconnect.m2_alertes.entity.StatutAlerte;

import java.util.List;

public interface AlerteRepository extends MongoRepository<Alerte, String> {
    Page<Alerte> findByStatut(StatutAlerte statut, Pageable pageable);
    Page<Alerte> findByAgriculteurId(String agriculteurId, Pageable pageable);
    /** Recherche géospatiale (index 2dsphere). */
    List<Alerte> findByLocationNear(Point point, Distance distance);
}
