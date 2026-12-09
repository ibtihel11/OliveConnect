package tn.oliveconnect.m1_collectes.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m1_collectes.entity.Role;
import tn.oliveconnect.m1_collectes.entity.Utilisateur;

import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends MongoRepository<Utilisateur, String> {

    Optional<Utilisateur> findByEmail(String email);

    boolean existsByEmail(String email);
    boolean existsByEmailAndIdNot(String email, String id);

    boolean existsByRole(Role role);

    List<Utilisateur> findByRoleAndActifTrue(Role role);

    Page<Utilisateur> findByRole(Role role, Pageable pageable);
}
