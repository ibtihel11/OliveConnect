package tn.oliveconnect.m3_ressources.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import tn.oliveconnect.m3_ressources.dto.ImportErreurResponse;
import tn.oliveconnect.m3_ressources.dto.ImportRessourcesResponse;
import tn.oliveconnect.common.exception.BadRequestException;
import java.time.LocalDateTime;
import java.util.List;

@Document("import_executions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ImportExecution {
    @Id private String id;
    private LocalDateTime date;
    private String type;
    private String fileName;
    private String status;
    private int total;
    private int imported;
    private int rejected;
    private List<ImportErreurResponse> errors;
    public static ImportExecution from(ImportRessourcesResponse r, String type, String fileName) {
        String status = r.nombreRejetes() == 0 ? "REUSSI" : r.nombreImportes() == 0 ? "ECHOUE" : "PARTIEL";
        return ImportExecution.builder().date(LocalDateTime.now()).type(type).fileName(safeName(fileName)).status(status).total(r.totalLignes())
                .imported(r.nombreImportes()).rejected(r.nombreRejetes()).errors(r.erreurs()).build();
    }
    public static ImportExecution failed(String type, String fileName, RuntimeException error) {
        String message = error instanceof BadRequestException && error.getMessage() != null
                ? error.getMessage() : "Échec inattendu lors du traitement de l'import";
        return ImportExecution.builder().date(LocalDateTime.now()).type(type).fileName(safeName(fileName)).status("ECHOUE").total(0)
                .imported(0).rejected(1).errors(List.of(new ImportErreurResponse(0, message))).build();
    }

    private static String safeName(String name) {
        if (name == null || name.isBlank()) return null;
        int separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf(92));
        return name.substring(separator + 1);
    }
}
