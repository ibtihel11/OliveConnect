package tn.oliveconnect.m1_collectes.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.stereotype.Repository;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;

import java.util.List;

/** Filtres optionnels combinables (agriculteur, statut, verger) pour GET /api/recoltes. */
@Repository
@RequiredArgsConstructor
public class RecolteSearchRepository {

    private final MongoTemplate mongoTemplate;

    public Page<Recolte> rechercher(String agriculteurId, StatutRecolte statut, String vergerId, Pageable pageable) {
        Criteria criteria = new Criteria();
        if (agriculteurId != null) {
            criteria = criteria.and("agriculteurId").is(agriculteurId);
        }
        if (statut != null) {
            criteria = criteria.and("statut").is(statut);
        }
        if (vergerId != null && !vergerId.isBlank()) {
            criteria = criteria.and("vergerId").is(vergerId);
        }
        Query query = new Query(criteria);
        List<Recolte> content = mongoTemplate.find(Query.of(query).with(pageable), Recolte.class);
        return PageableExecutionUtils.getPage(content, pageable,
                () -> mongoTemplate.count(Query.of(query).limit(-1).skip(-1), Recolte.class));
    }
}
