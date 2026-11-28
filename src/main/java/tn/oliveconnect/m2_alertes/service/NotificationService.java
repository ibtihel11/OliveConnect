package tn.oliveconnect.m2_alertes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.common.dto.Paging;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m2_alertes.dto.NotificationResponse;
import tn.oliveconnect.m2_alertes.entity.Notification;
import tn.oliveconnect.m2_alertes.repository.NotificationRepository;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;

    /** Service partagé : appelé par M1 (planification d'une tournée) et par AlerteService. */
    public Notification envoyer(String destinataireId, String titre, String message) {
        return repository.save(Notification.builder()
                .destinataireId(destinataireId).titre(titre).message(message)
                .dateEnvoi(LocalDateTime.now()).lu(false).build());
    }

    public PageResponse<NotificationResponse> mesNotifications(String userId, Boolean lu, int page, int size) {
        var pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "dateEnvoi"));
        var result = (lu == null)
                ? repository.findByDestinataireId(userId, pageable)
                : repository.findByDestinataireIdAndLu(userId, lu, pageable);
        return PageResponse.from(result.map(NotificationResponse::from));
    }

    public long nombreNonLues(String userId) {
        return repository.countByDestinataireIdAndLuFalse(userId);
    }

    public NotificationResponse marquerLu(String id, String userId) {
        Notification n = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Notification introuvable : " + id));
        if (!n.getDestinataireId().equals(userId)) {
            throw new ForbiddenException("Cette notification ne vous appartient pas");
        }
        n.setLu(true);
        return NotificationResponse.from(repository.save(n));
    }
}
