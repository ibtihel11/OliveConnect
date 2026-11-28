package tn.oliveconnect.m2_alertes.integration;

import com.mongodb.client.model.Filters;
import org.bson.conversions.Bson;
import org.bson.types.ObjectId;

/** Filtre _id acceptant la chaîne ("v1") ou l'ObjectId (ids générés par Spring Data). Même règle que M4. */
final class MongoIds {

    private MongoIds() {
    }

    static Bson filtre(String id) {
        if (id != null && ObjectId.isValid(id)) {
            return Filters.or(Filters.eq("_id", id), Filters.eq("_id", new ObjectId(id)));
        }
        return Filters.eq("_id", id);
    }
}
