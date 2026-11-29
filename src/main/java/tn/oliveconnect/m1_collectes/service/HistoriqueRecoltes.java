package tn.oliveconnect.m1_collectes.service;

import tn.oliveconnect.m1_collectes.entity.HistoriqueRecolte;
import tn.oliveconnect.m1_collectes.entity.Recolte;
import tn.oliveconnect.m1_collectes.entity.StatutRecolte;

import java.time.LocalDateTime;
import java.util.ArrayList;

/** Change le statut d'une récolte et ajoute la ligne correspondante à son historique imbriqué. */
final class HistoriqueRecoltes {

    private HistoriqueRecoltes() {
    }

    static void changerStatut(Recolte recolte, StatutRecolte statut, String auteurId) {
        recolte.setStatut(statut);
        if (recolte.getHistoriqueStatuts() == null) {
            recolte.setHistoriqueStatuts(new ArrayList<>());
        }
        recolte.getHistoriqueStatuts().add(new HistoriqueRecolte(statut, LocalDateTime.now(), auteurId));
    }
}
