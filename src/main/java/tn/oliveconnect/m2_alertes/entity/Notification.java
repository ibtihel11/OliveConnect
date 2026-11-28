package tn.oliveconnect.m2_alertes.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "notifications")
@CompoundIndex(name = "destinataire_lu", def = "{'destinataireId': 1, 'lu': 1}")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Notification {
    @Id
    private String id;
    private String destinataireId;
    private String titre;
    private String message;
    private LocalDateTime dateEnvoi;
    private boolean lu;
}
