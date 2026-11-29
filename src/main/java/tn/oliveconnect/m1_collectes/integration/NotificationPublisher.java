package tn.oliveconnect.m1_collectes.integration;

/**
 * Point d'envoi des notifications de M1 (collecte prévue, récolte validée...).
 * M2 possède le NotificationService "officiel" : quand il est livré, il suffit de fournir une implémentation de
 * cette interface qui l'appelle (ou de remplacer MongoNotificationPublisher). M1 ne dépend jamais des entités de M2.
 */
public interface NotificationPublisher {

    void notifier(String destinataireId, String titre, String message);
}
