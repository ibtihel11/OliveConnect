package tn.oliveconnect.m1_collectes.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Getter
@Setter
@NoArgsConstructor
@Document(collection = "varietes")
public class VarieteOlive {

    @Id
    private String id;
    private String nom;
    private String description;
}
