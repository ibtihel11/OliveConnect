package tn.oliveconnect.m1_collectes.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m1_collectes.entity.StatutTournee;
import tn.oliveconnect.m1_collectes.entity.Tournee;

public interface TourneeRepository extends MongoRepository<Tournee, String> {

    Page<Tournee> findByStatut(StatutTournee statut, Pageable pageable);

    Page<Tournee> findByChefEquipeId(String chefEquipeId, Pageable pageable);

    Page<Tournee> findByChefEquipeIdAndStatut(String chefEquipeId, StatutTournee statut, Pageable pageable);
}
