package tn.oliveconnect.m2_alertes.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m2_alertes.entity.Notification;

public interface NotificationRepository extends MongoRepository<Notification, String> {
    Page<Notification> findByDestinataireId(String destinataireId, Pageable pageable);
    Page<Notification> findByDestinataireIdAndLu(String destinataireId, boolean lu, Pageable pageable);
    long countByDestinataireIdAndLuFalse(String destinataireId);
}
