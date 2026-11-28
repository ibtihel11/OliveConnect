package tn.oliveconnect.m2_alertes.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.geo.Point;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "alertes")
@CompoundIndex(name = "statut_dateCreation", def = "{'statut': 1, 'dateCreation': -1}")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Alerte {
    @Id
    private String id;

    /** Verrou optimiste : deux responsables ne peuvent pas traiter la même alerte en même temps. */
    @Version
    private Long version;

    private TypeAlerte type;
    private String description;

    @Indexed
    private String vergerId;
    /** Duplication contrôlée (règle n°11) : évite une jointure sur "mes alertes". */
    @Indexed
    private String agriculteurId;

    /** GeoJSON Point [lng, lat] (règle n°9). */
    @GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
    private GeoJsonPoint location;

    private LocalDateTime dateCreation;
    private StatutAlerte statut;
    private String priseEnChargeParId;

    @Builder.Default
    private List<HistoriqueAlerte> historique = new ArrayList<>();

    public void changerStatut(StatutAlerte nouveau, String auteurId) {
        this.statut = nouveau;
        this.historique.add(new HistoriqueAlerte(nouveau, LocalDateTime.now(), auteurId));
    }

    public double latitude()  { return location.getY(); }
    public double longitude() { return location.getX(); }

    public static GeoJsonPoint point(double lat, double lng) {
        return new GeoJsonPoint(new Point(lng, lat));
    }
}
