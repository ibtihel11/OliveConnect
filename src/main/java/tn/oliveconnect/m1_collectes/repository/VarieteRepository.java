package tn.oliveconnect.m1_collectes.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m1_collectes.entity.VarieteOlive;

public interface VarieteRepository extends MongoRepository<VarieteOlive, String> {
}
