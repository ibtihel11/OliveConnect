package tn.oliveconnect.m4_carte.controller;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.util.Map;

@RestController
@RequestMapping("/api/supervision/serveur")
@PreAuthorize("hasRole('ADMINISTRATEUR')")
public class SupervisionController {
    private final MongoTemplate mongoTemplate;
    private final String version;

    public SupervisionController(MongoTemplate mongoTemplate, @Value("${oliveconnect.version:version indisponible}") String version) {
        this.mongoTemplate = mongoTemplate;
        this.version = version;
    }

    @GetMapping
    public Map<String, Object> status() {
        String mongo;
        try { mongoTemplate.executeCommand(new Document("ping", 1)); mongo = "UP"; }
        catch (RuntimeException ex) { mongo = "DOWN"; }
        return Map.of("status", mongo.equals("UP") ? "OPERATIONNEL" : "DEGRADE", "backend", "UP", "mongodb", mongo,
                "uptimeSeconds", ManagementFactory.getRuntimeMXBean().getUptime() / 1000, "version", version);
    }
}
