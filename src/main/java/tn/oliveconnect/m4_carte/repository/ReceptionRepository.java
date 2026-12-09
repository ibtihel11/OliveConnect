package tn.oliveconnect.m4_carte.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.oliveconnect.m4_carte.entity.Reception;
import java.time.LocalDateTime;
import java.util.List;

public interface ReceptionRepository extends MongoRepository<Reception, String> {

    Page<Reception> findByTourneeId(String tourneeId, Pageable pageable);
    Page<Reception> findByPressoirId(String pressoirId, Pageable pageable);
    Page<Reception> findByTourneeIdAndPressoirId(String tourneeId, String pressoirId, Pageable pageable);
    List<Reception> findByPressoirIdAndDateReceptionBetween(String pressoirId, LocalDateTime from, LocalDateTime to);
    List<Reception> findByPressoirId(String pressoirId);
}
