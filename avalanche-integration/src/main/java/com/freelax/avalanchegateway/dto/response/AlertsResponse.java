package com.freelax.avalanchegateway.dto.response;

import com.freelax.avalanchegateway.alert.OperatorAlertMonitor;
import java.util.List;

/** Upgrade item 8: {@code enabled=false} when the monitor is off; {@code evaluatedAtMillis} is null before the first pass. */
public record AlertsResponse(boolean enabled, Long evaluatedAtMillis, List<OperatorAlertMonitor.Alert> alerts) {
}
