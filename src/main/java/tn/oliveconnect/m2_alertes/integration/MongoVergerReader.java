package tn.oliveconnect.m2_alertes.integration;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class MongoVergerReader implements VergerReader {

    private final MongoTemplate mongoTemplate;

    public MongoVergerReader(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public Optional<VergerRef> findById(String id) {
        Document d = mongoTemplate.getCollection("vergers")
                .find(MongoIds.filtre(id))
                .projection(new Document("agriculteurId", 1).append("nom", 1))
                .first();
        if (d == null) {
            return Optional.empty();
        }
        return Optional.of(new VergerRef(String.valueOf(d.get("_id")),
                d.get("agriculteurId") == null ? null : d.get("agriculteurId").toString(),
                d.getString("nom")));
    }
}
