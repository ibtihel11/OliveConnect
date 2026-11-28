package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Collection "recoltes". Références par id : vergerId, tourneeId (nullable : pas encore planifiée),
 * alerteId (nullable : récolte issue d'une alerte M2). agriculteurId est dupliqué volontairement (règle n°11).
 */
@Getter
@Setter
@NoArgsConstructor
@Document(collection = "recoltes")
@CompoundIndexes({
        @CompoundIndex(name = "agriculteur_statut_date", def = "{'agriculteurId': 1, 'statut': 1, 'dateSouhaitee': 1}")
})
public class Recolte {

    @Id
    private String id;
    private String vergerId;
    private String agriculteurId;

    @Indexed
    private String tourneeId;

    private LocalDate dateSouhaitee;
    private Double quantiteEstimee;
    private Double quantiteRecoltee;
    private Boolean urgente;
    private String alerteId;
    private StatutRecolte statut;
    private List<HistoriqueRecolte> historiqueStatuts = new ArrayList<>();
}
