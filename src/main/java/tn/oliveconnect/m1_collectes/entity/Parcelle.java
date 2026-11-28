package tn.oliveconnect.m1_collectes.entity;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Imbriquée dans Verger (composition 1 - 1..*, règle de transformation n°4). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Parcelle {

    private String id;
    private String nom;
    private Double superficie;
    private String varieteId;
}
