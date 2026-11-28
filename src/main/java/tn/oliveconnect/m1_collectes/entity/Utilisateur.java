package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Collection "utilisateurs". L'héritage du diagramme (Agriculteur, ChefEquipe...) est aplati
 * en une seule collection avec le champ role (règle de transformation n°2).
 */
@Getter
@Setter
@NoArgsConstructor
@Document(collection = "utilisateurs")
public class Utilisateur {

    @Id
    private String id;
    private String nom;
    private String prenom;

    @Indexed(unique = true)
    private String email;

    /** Haché BCrypt, jamais exposé dans un DTO. */
    private String motDePasse;
    private String telephone;
    private Role role;
    private Boolean actif;
}
