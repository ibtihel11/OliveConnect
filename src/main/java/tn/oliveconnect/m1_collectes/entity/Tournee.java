package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Collection "tournees". L'association Tournee 0..1 - 1..* Recolte est portée par recolteIds ET recoltes.tourneeId. */
@Getter
@Setter
@NoArgsConstructor
@Document(collection = "tournees")
@CompoundIndex(name = "statut_dateDebut", def = "{'statut': 1, 'dateDebut': 1}")
public class Tournee {

    @Id
    private String id;
    private LocalDateTime dateDebut;
    private LocalDateTime dateFin;
    private StatutTournee statut;
    private String responsableCollecteId;
    private String chefEquipeId;
    private List<String> recolteIds = new ArrayList<>();
}
