package tn.oliveconnect.m2_alertes.seed;

import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;

/**
 * Données de démonstration M2 (profil dev) : alertes et notifications, pour travailler le front sans saisie.
 * Chaque collection n'est remplie que si elle est vide. Utilisateurs/vergers = ceux du seeder de M4
 * (u-agri1 : v1 et v4 ; u-agri2 : v2 et v3 ; u-collecte : responsable de collecte).
 */
@Component
@Profile("dev")
@ConditionalOnProperty(name = "oliveconnect.seed.enabled", havingValue = "true", matchIfMissing = true)
@Slf4j
public class M2DevDataSeeder implements CommandLineRunner {

    private final MongoTemplate mongo;
    private final LocalDateTime now = LocalDateTime.now();

    public M2DevDataSeeder(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @Override
    public void run(String... args) {
        seed("alertes", List.of(
                alerte("a1", "PLUIE", "Fortes pluies annoncées, risque pour la récolte", "v1", "u-agri1",
                        34.7406, 10.7603, now.minusHours(5), "NOUVELLE", null,
                        List.of(h("NOUVELLE", now.minusHours(5), "u-agri1"))),
                alerte("a2", "MATURITE", "Olives à maturité optimale sur la parcelle B", "v3", "u-agri2",
                        36.4029, 10.1429, now.minusHours(3), "NOUVELLE", null,
                        List.of(h("NOUVELLE", now.minusHours(3), "u-agri2"))),
                alerte("a3", "RAVAGEURS", "Mouche de l'olive repérée sur plusieurs arbres", "v1", "u-agri1",
                        34.7412, 10.7590, now.minusDays(1), "PRISE_EN_CHARGE", "u-collecte",
                        List.of(h("NOUVELLE", now.minusDays(1), "u-agri1"),
                                h("PRISE_EN_CHARGE", now.minusHours(20), "u-collecte"))),
                alerte("a4", "MATURITE", "Maturité atteinte, récolte urgente demandée", "v4", "u-agri1",
                        36.7256, 9.1817, now.minusDays(4), "RESOLUE", "u-collecte",
                        List.of(h("NOUVELLE", now.minusDays(4), "u-agri1"),
                                h("PRISE_EN_CHARGE", now.minusDays(4).plusHours(2), "u-collecte"),
                                h("RESOLUE", now.minusDays(3), "u-collecte")))));

        seed("notifications", List.of(
                notif("n1", "u-agri1", "Alerte prise en charge",
                        "Votre alerte (RAVAGEURS) est prise en charge par la coopérative.", now.minusHours(20), false),
                notif("n2", "u-agri1", "Alerte résolue",
                        "Votre alerte (MATURITE) a été résolue.", now.minusDays(3), true),
                notif("n3", "u-agri2", "Collecte prévue",
                        "Une collecte est prévue dans votre verger Zaghouan.", now.minusHours(8), false),
                notif("n4", "u-collecte", "Nouvelle alerte",
                        "Une alerte de maturité a été signalée sur le verger v3.", now.minusHours(3), false)));
    }

    private Document alerte(String id, String type, String description, String vergerId, String agriculteurId,
                            double lat, double lng, LocalDateTime creation, String statut, String priseEnChargeParId,
                            List<Document> historique) {
        Document d = new Document("_id", id).append("version", 0L)
                .append("type", type).append("description", description)
                .append("vergerId", vergerId).append("agriculteurId", agriculteurId)
                .append("location", new Document("type", "Point").append("coordinates", List.of(lng, lat)))
                .append("dateCreation", date(creation)).append("statut", statut)
                .append("historique", historique);
        if (priseEnChargeParId != null) {
            d.append("priseEnChargeParId", priseEnChargeParId);
        }
        return d;
    }

    private Document h(String statut, LocalDateTime date, String auteurId) {
        return new Document("statut", statut).append("date", date(date)).append("auteurId", auteurId);
    }

    private Document notif(String id, String destinataireId, String titre, String message, LocalDateTime date, boolean lu) {
        return new Document("_id", id).append("destinataireId", destinataireId).append("titre", titre)
                .append("message", message).append("dateEnvoi", date(date)).append("lu", lu);
    }

    private void seed(String collection, List<Document> docs) {
        if (mongo.getCollection(collection).countDocuments() == 0) {
            mongo.getCollection(collection).insertMany(docs);
            log.info("Seed dev M2 : {} document(s) insérés dans '{}'", docs.size(), collection);
        } else {
            log.info("Seed dev M2 : '{}' déjà peuplée, ignorée", collection);
        }
    }

    private static Date date(LocalDateTime t) {
        return Date.from(t.atZone(ZoneId.systemDefault()).toInstant());
    }
}
