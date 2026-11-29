package tn.oliveconnect.m1_collectes.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.Tournee;

import java.time.LocalDateTime;
import java.util.List;

/** recoltes n'est renseigné que dans le détail (null, donc omis, dans les listes). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record TourneeResponse(String id, LocalDateTime dateDebut, LocalDateTime dateFin, String statut,
                              String responsableCollecteId, String chefEquipeId, List<String> recolteIds,
                              List<RecolteResponse> recoltes) {

    public static TourneeResponse resume(Tournee t) {
        return build(t, null);
    }

    public static TourneeResponse detail(Tournee t, List<Recolte> recoltes) {
        return build(t, recoltes.stream().map(RecolteResponse::from).toList());
    }

    private static TourneeResponse build(Tournee t, List<RecolteResponse> recoltes) {
        return new TourneeResponse(t.getId(), t.getDateDebut(), t.getDateFin(),
                t.getStatut() == null ? null : t.getStatut().name(), t.getResponsableCollecteId(),
                t.getChefEquipeId(), t.getRecolteIds() == null ? List.of() : List.copyOf(t.getRecolteIds()),
                recoltes);
    }
}
