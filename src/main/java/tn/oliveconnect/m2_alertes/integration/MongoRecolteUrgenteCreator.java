package tn.oliveconnect.m2_alertes.integration;

import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.List;

/**
 * TEMPORAIRE, en attendant RecolteService de M1 : insère une récolte urgente (statut EN_ATTENTE, urgente=true,
 * alerteId renseigné) dans la collection "recoltes" avec les champs du schéma NoSQL du cadrage.
 * A remplacer par un appel à RecolteService dès que M1 le livre.
 */
@Component
public class MongoRecolteUrgenteCreator implements RecolteUrgenteCreator {

    private final MongoTemplate mongoTemplate;

    public MongoRecolteUrgenteCreator(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public String creer(String vergerId, String agriculteurId, String alerteId, String auteurId) {
        Date maintenant = new Date();
        ObjectId id = new ObjectId();
        Document recolte = new Document("_id", id)
                .append("vergerId", vergerId)
                .append("agriculteurId", agriculteurId)
                .append("alerteId", alerteId)
                .append("dateSouhaitee", maintenant)
                .append("urgente", true)
                .append("statut", "EN_ATTENTE")
                .append("historiqueStatuts", List.of(new Document("statut", "EN_ATTENTE")
                        .append("date", maintenant).append("auteurId", auteurId)));
        mongoTemplate.getCollection("recoltes").insertOne(recolte);
        return id.toHexString();
    }
}
