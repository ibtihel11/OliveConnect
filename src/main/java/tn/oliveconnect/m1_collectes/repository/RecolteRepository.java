package tn.oliveconnect.m1_collectes.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m1_collectes.entity.Recolte;

import java.util.List;

public interface RecolteRepository extends MongoRepository<Recolte, String> {

    List<Recolte> findByTourneeId(String tourneeId);

    boolean existsByAlerteId(String alerteId);
}
