package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Copie imbriquée des 5 derniers relevés de maturité. Alimentée par M4 : M1 la lit et la conserve. */
@Getter
@Setter
@NoArgsConstructor
public class ReleveRecent {

    private LocalDateTime date;
    private Double niveauMaturite;
}
