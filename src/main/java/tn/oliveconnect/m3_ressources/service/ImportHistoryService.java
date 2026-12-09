package tn.oliveconnect.m3_ressources.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tn.oliveconnect.m3_ressources.entity.ImportExecution;
import java.util.List;

@Service @RequiredArgsConstructor
public class ImportHistoryService {
    private final MongoTemplate mongo;
    public List<ImportExecution> list() {
        return mongo.find(new Query().with(Sort.by(Sort.Direction.DESC, "date")).limit(100), ImportExecution.class);
    }
    public ImportExecution get(String id) {
        ImportExecution record = mongo.findById(id, ImportExecution.class);
        if (record == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return record;
    }
}
