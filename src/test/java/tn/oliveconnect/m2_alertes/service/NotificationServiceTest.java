package tn.oliveconnect.m2_alertes.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.oliveconnect.common.exception.ForbiddenException;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m2_alertes.entity.Notification;
import tn.oliveconnect.m2_alertes.repository.NotificationRepository;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock NotificationRepository repository;
    @InjectMocks NotificationService service;

    @Test
    void envoyerCreeUneNotificationNonLue() {
        when(repository.save(any(Notification.class))).thenAnswer(i -> i.getArgument(0));
        Notification n = service.envoyer("u1", "Titre", "Message");
        assertThat(n.isLu()).isFalse();
        assertThat(n.getDateEnvoi()).isNotNull();
        assertThat(n.getDestinataireId()).isEqualTo("u1");
    }

    @Test
    void marquerLuNominal() {
        Notification n = Notification.builder().id("n1").destinataireId("u1").build();
        when(repository.findById("n1")).thenReturn(Optional.of(n));
        when(repository.save(any(Notification.class))).thenAnswer(i -> i.getArgument(0));
        assertThat(service.marquerLu("n1", "u1").lu()).isTrue();
    }

    @Test
    void marquerLuLaNotificationDunAutreRenvoie403() {
        when(repository.findById("n1")).thenReturn(Optional.of(
                Notification.builder().id("n1").destinataireId("u2").build()));
        assertThatThrownBy(() -> service.marquerLu("n1", "u1")).isInstanceOf(ForbiddenException.class);
    }

    @Test
    void marquerLuInexistanteRenvoie404() {
        when(repository.findById("x")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.marquerLu("x", "u1")).isInstanceOf(NotFoundException.class);
    }
}
