package tn.oliveconnect.m2_alertes.entity;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

/** Composition imbriquée dans Alerte (règle de transformation n°4). */
@Getter @NoArgsConstructor @AllArgsConstructor
public class HistoriqueAlerte {
    private StatutAlerte statut;
    private LocalDateTime date;
    private String auteurId;
}
