package tn.oliveconnect.m4_carte.service;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.oliveconnect.common.exception.NotFoundException;
import tn.oliveconnect.m4_carte.dto.PressoirDashboardResponse;
import tn.oliveconnect.m4_carte.entity.QualiteReception;
import tn.oliveconnect.m4_carte.repository.PressoirRepository;
import tn.oliveconnect.m4_carte.repository.ReceptionRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
@Service @RequiredArgsConstructor
public class PressoirDashboardService {
 private final PressoirRepository presses; private final ReceptionRepository receptions;
 public PressoirDashboardResponse get(String userId, LocalDate from, LocalDate to) {
  var press=presses.findByResponsableId(userId).orElseThrow(()->new NotFoundException("Aucun pressoir associé à ce compte"));
  var rows=(from==null&&to==null)?receptions.findByPressoirId(press.getId()):receptions.findByPressoirIdAndDateReceptionBetween(press.getId(),
    (from==null?LocalDate.of(1970,1,1):from).atStartOfDay(), (to==null?LocalDate.now():to).plusDays(1).atStartOfDay().minusNanos(1));
  double total=rows.stream().mapToDouble(r->r.getPoids()==null?0:r.getPoids()).sum();
  Map<String,Integer> qualities=new java.util.LinkedHashMap<>(); for(QualiteReception q:QualiteReception.values())qualities.put(q.name(),0);
  rows.forEach(r->{if(r.getQualite()!=null)qualities.compute(r.getQualite().name(),(k,v)->v+1);});
  double capacity=press.getCapaciteTraitement()==null?0:press.getCapaciteTraitement();
  return new PressoirDashboardResponse(rows.size(),total,capacity,total,Math.max(0,capacity-total),Map.copyOf(qualities));
 }
}
