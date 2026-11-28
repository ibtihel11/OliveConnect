package tn.oliveconnect.m1_collectes.entity;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Imbriquée dans Recolte (composition 1 - 0..*). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HistoriqueRecolte {

    private StatutRecolte statut;
    private LocalDateTime date;
    private String auteurId;
}
