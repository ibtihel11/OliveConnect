package tn.oliveconnect.m1_collectes.integration;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.Date;

/**
 * Implémentation par défaut : écrit dans la collection "notifications" au format du cadrage
 * (destinataireId, titre, message, dateEnvoi, lu). Un échec d'envoi ne fait jamais échouer l'opération métier.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class MongoNotificationPublisher implements NotificationPublisher {

    private final MongoTemplate mongoTemplate;

    @Override
    public void notifier(String destinataireId, String titre, String message) {
        if (destinataireId == null) {
            return;
        }
        try {
            mongoTemplate.getCollection("notifications").insertOne(new Document()
                    .append("destinataireId", destinataireId)
                    .append("titre", titre)
                    .append("message", message)
                    .append("dateEnvoi", new Date())
                    .append("lu", false));
        } catch (RuntimeException e) {
            log.warn("Notification non envoyée à {} : {}", destinataireId, e.getMessage());
        }
    }
}
