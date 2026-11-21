package com.freelax.avalanchegateway.controller;

import com.freelax.avalanchegateway.alert.OperatorAlertMonitor;
import com.freelax.avalanchegateway.dto.response.AlertsResponse;
import com.freelax.avalanchegateway.dto.response.StatusResponse;
import java.util.List;
import org.springframework.beans.factory.ObjectProvider;
import com.freelax.avalanchegateway.service.GatewayStatusService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/avalanche")
public class StatusController {

    private final GatewayStatusService statusService;

    private final ObjectProvider<OperatorAlertMonitor> alerts;

    public StatusController(GatewayStatusService statusService, ObjectProvider<OperatorAlertMonitor> alerts) {
        this.statusService = statusService;
        this.alerts = alerts;
    }

    @GetMapping("/status")
    public StatusResponse status() {
        return statusService.status();
    }

    /** Upgrade item 8: last alert snapshot (read-only; the monitor never acts on what it reports). */
    @GetMapping("/alerts")
    public AlertsResponse alerts() {
        OperatorAlertMonitor monitor = alerts.getIfAvailable();
        if (monitor == null) return new AlertsResponse(false, null, List.of());
        OperatorAlertMonitor.Snapshot last = monitor.last();
        return last == null ? new AlertsResponse(true, null, List.of()) : new AlertsResponse(true, last.evaluatedAtMillis(), last.alerts());
    }
}
