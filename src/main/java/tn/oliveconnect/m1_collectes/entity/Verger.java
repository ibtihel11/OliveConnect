package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

/**
 * Collection "vergers". latitude/longitude du diagramme sont regroupées en un GeoJSON Point
 * (règle n°9) pour l'index 2dsphere. coordinates = [longitude, latitude].
 */
@Getter
@Setter
@NoArgsConstructor
@Document(collection = "vergers")
public class Verger {

    @Id
    private String id;
    private String nom;
    private String adresse;
    private Double superficie;

    @Indexed
    private String agriculteurId;

    @Indexed
    private StatutVerger statut;

    @GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
    private GeoJsonPoint location;

    private String varieteDominanteId;
    private List<Parcelle> parcelles = new ArrayList<>();
    private List<ReleveRecent> derniersReleves = new ArrayList<>();
}
