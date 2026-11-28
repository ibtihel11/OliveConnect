package tn.oliveconnect.m1_collectes.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import tn.oliveconnect.m1_collectes.dto.VarieteRequest;
import tn.oliveconnect.m1_collectes.dto.VarieteResponse;
import tn.oliveconnect.m1_collectes.entity.VarieteOlive;
import tn.oliveconnect.m1_collectes.repository.VarieteRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class VarieteService {

    private final VarieteRepository repository;

    public List<VarieteResponse> lister() {
        return repository.findAll(Sort.by(Sort.Direction.ASC, "nom")).stream().map(VarieteResponse::from).toList();
    }

    public VarieteResponse creer(VarieteRequest request) {
        VarieteOlive v = new VarieteOlive();
        v.setNom(request.nom().trim());
        v.setDescription(request.description());
        return VarieteResponse.from(repository.save(v));
    }
}
