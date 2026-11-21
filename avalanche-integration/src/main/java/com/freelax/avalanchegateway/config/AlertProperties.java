package com.freelax.avalanchegateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Upgrade item 8: operator alerts. Opt-in (default off); thresholds are starting values, to calibrate on Fuji. */
@ConfigurationProperties(prefix = "avalanche.alerts")
public record AlertProperties(
        @DefaultValue("false") boolean enabled,
        @DefaultValue("60000") long intervalMs,
        @DefaultValue("600000") long stuckTxMs,
        @DefaultValue("200") long maxScanLagBlocks,
        @DefaultValue("20") long maxProviderHeadGap) {
}
