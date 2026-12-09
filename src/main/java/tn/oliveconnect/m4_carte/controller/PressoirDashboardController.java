package tn.oliveconnect.m4_carte.controller;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.oliveconnect.m4_carte.dto.PressoirDashboardResponse;
import tn.oliveconnect.m4_carte.service.PressoirDashboardService;
import java.time.LocalDate;
@RestController @RequestMapping("/api/dashboard/pressoir") @RequiredArgsConstructor
public class PressoirDashboardController {
 private final PressoirDashboardService service;
 @GetMapping @PreAuthorize("hasRole('RESPONSABLE_PRESSOIR')")
 public PressoirDashboardResponse dashboard(Authentication auth,
   @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
   @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to) {
  if(from!=null&&to!=null&&from.isAfter(to)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"La date de début doit précéder la date de fin");
  return service.get(auth.getName(),from,to);
 }
}
