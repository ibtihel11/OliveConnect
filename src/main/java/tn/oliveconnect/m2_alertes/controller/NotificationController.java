package tn.oliveconnect.m2_alertes.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.oliveconnect.common.dto.PageResponse;
import tn.oliveconnect.m2_alertes.dto.NotificationResponse;
import tn.oliveconnect.m2_alertes.service.NotificationService;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class NotificationController {

    private final NotificationService service;

    @GetMapping
    public PageResponse<NotificationResponse> mesNotifications(Authentication auth,
                                                               @RequestParam(required = false) Boolean lu,
                                                               @RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "20") int size) {
        return service.mesNotifications(auth.getName(), lu, page, size);
    }

    /** Badge du front (polling). */
    @GetMapping("/non-lues/count")
    public Map<String, Long> nonLues(Authentication auth) {
        return Map.of("count", service.nombreNonLues(auth.getName()));
    }

    @PatchMapping("/{id}/lu")
    public NotificationResponse marquerLu(@PathVariable String id, Authentication auth) {
        return service.marquerLu(id, auth.getName());
    }
}
