package tn.oliveconnect.m3_ressources.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.oliveconnect.m3_ressources.entity.ImportExecution;
import tn.oliveconnect.m3_ressources.service.ImportHistoryService;
import java.util.List;

@RestController
@RequestMapping("/api/supervision/imports")
@PreAuthorize("hasRole('ADMINISTRATEUR')")
@RequiredArgsConstructor
public class ImportHistoryController {
    private final ImportHistoryService service;
    @GetMapping public List<ImportExecution> list() { return service.list(); }
    @GetMapping("/{id}") public ImportExecution get(@PathVariable String id) { return service.get(id); }
}
