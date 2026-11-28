package tn.oliveconnect.m2_alertes.dto;

import tn.oliveconnect.m2_alertes.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(String id, String titre, String message, LocalDateTime dateEnvoi, boolean lu) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getTitre(), n.getMessage(), n.getDateEnvoi(), n.isLu());
    }
}
