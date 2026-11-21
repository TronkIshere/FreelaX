package com.freelax.avalanchegateway.alert;

import com.freelax.avalanchegateway.chain.ChainClient;
import com.freelax.avalanchegateway.config.AlertProperties;
import com.freelax.avalanchegateway.dto.response.ScanStatusResponse;
import com.freelax.avalanchegateway.entity.TxRecord;
import com.freelax.avalanchegateway.repository.TxRepository;
import com.freelax.avalanchegateway.service.GatewayStatusService;
import com.freelax.avalanchegateway.startup.ValidatedEnvironment;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Upgrade item 8: periodic operator alerts. It only reports (a log line on raise and on clear, plus the snapshot served by
 * {@code GET /api/v1/avalanche/alerts}); it never changes a transaction, the scan cursor or the ledger. Details carry ids,
 * states and numbers only, never an RPC URL or an error message.
 */
public class OperatorAlertMonitor implements AutoCloseable {

    private static final Logger log = LoggerFactory.getLogger(OperatorAlertMonitor.class);

    /** {@code subject} identifies what the alert is about (an operation key, the scanner, a provider); it keys raise/clear. */
    public record Alert(String code, String subject, String detail) {
    }

    public record Snapshot(long evaluatedAtMillis, List<Alert> alerts) {
    }

    private final AlertProperties properties;
    private final ValidatedEnvironment environment;
    private final TxRepository txRepository;
    private final GatewayStatusService statusService;
    private final ChainClient primary;
    private final ChainClient secondary;
    private final Clock clock;
    private final Set<String> active = new HashSet<>();
    private volatile Snapshot last;
    private ScheduledExecutorService executor;

    public OperatorAlertMonitor(AlertProperties properties, ValidatedEnvironment environment, TxRepository txRepository,
                                GatewayStatusService statusService, ChainClient primary, ChainClient secondary, Clock clock) {
        this.properties = properties;
        this.environment = environment;
        this.txRepository = txRepository;
        this.statusService = statusService;
        this.primary = primary;
        this.secondary = secondary;
        this.clock = clock;
    }

    /** Pure rules; a null input means "not available" (no tracking, no scanner, no second provider) and raises nothing. */
    static List<Alert> evaluate(List<TxRecord> inFlight, ScanStatusResponse scan, Long primaryHead, Long secondaryHead,
                                long nowMs, AlertProperties p) {
        List<Alert> alerts = new ArrayList<>();
        for (TxRecord tx : inFlight == null ? List.<TxRecord>of() : inFlight) {
            long since = tx.submittedAtMs() != null ? tx.submittedAtMs() : tx.createdAtMs();
            if (nowMs - since > p.stuckTxMs()) {
                alerts.add(new Alert("TX_STUCK", tx.operationKey(), "in " + tx.state() + " for "
                        + (nowMs - since) / 1000 + " s, tx " + tx.txHash()));
            }
        }
        if (scan != null && "DEGRADED".equals(scan.state())) {
            alerts.add(new Alert("SCANNER_DEGRADED", "scanner", scan.consecutiveFailures() + " failed passes, last " + scan.lastErrorClass()));
        }
        if (scan != null && scan.lagBlocks() != null && scan.lagBlocks() > p.maxScanLagBlocks()) {
            alerts.add(new Alert("SCANNER_LAG", "scanner", scan.lagBlocks() + " blocks behind the safe head"));
        }
        if (primaryHead != null && secondaryHead != null && Math.abs(primaryHead - secondaryHead) > p.maxProviderHeadGap()) {
            alerts.add(new Alert("PROVIDER_HEAD_DIVERGENCE", "providers", "primary " + primaryHead + ", secondary " + secondaryHead));
        }
        return alerts;
    }

    /** One evaluation pass; a read failure becomes an alert, never an exception. */
    public Snapshot runOnce() {
        List<Alert> alerts = new ArrayList<>();
        List<TxRecord> inFlight = null;
        if (txRepository != null) {
            try {
                inFlight = txRepository.inFlight(environment.environment().name(), environment.chainId());
            } catch (RuntimeException e) {
                alerts.add(new Alert("TX_STORE_UNREADABLE", "tx-store", e.getClass().getSimpleName()));
            }
        }
        ScanStatusResponse scan = statusService.scanStatus();
        Long primaryHead = head(primary, "PRIMARY", alerts);
        Long secondaryHead = secondary == null ? null : head(secondary, "SECONDARY", alerts);
        long now = clock.millis();
        alerts.addAll(evaluate(inFlight, "DISABLED".equals(scan.state()) ? null : scan, primaryHead, secondaryHead, now, properties));
        report(alerts);
        last = new Snapshot(now, List.copyOf(alerts));
        return last;
    }

    public Snapshot last() {
        return last;
    }

    private static Long head(ChainClient client, String which, List<Alert> alerts) {
        try {
            return client.latestBlockNumber();
        } catch (RuntimeException e) {
            alerts.add(new Alert("PROVIDER_UNREACHABLE", which, e.getClass().getSimpleName()));
            return null;
        }
    }

    /** Logs on raise and on clear only, keyed by code and subject (details such as ages change every pass). */
    private synchronized void report(List<Alert> alerts) {
        Set<String> now = new HashSet<>();
        for (Alert a : alerts) {
            String key = a.code() + ":" + a.subject();
            now.add(key);
            if (active.add(key)) log.warn("ALERT {} {}: {}", a.code(), a.subject(), a.detail());
        }
        active.removeIf(key -> {
            boolean cleared = !now.contains(key);
            if (cleared) log.info("ALERT CLEARED {}", key);
            return cleared;
        });
    }

    public synchronized void start() {
        if (properties.intervalMs() <= 0 || executor != null) {
            return;
        }
        executor = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "avalanche-operator-alerts");
            thread.setDaemon(true);
            return thread;
        });
        executor.scheduleWithFixedDelay(() -> {
            try {
                runOnce();
            } catch (RuntimeException e) {
                log.warn("alert pass failed: {}", e.getClass().getSimpleName());
            }
        }, properties.intervalMs(), properties.intervalMs(), TimeUnit.MILLISECONDS);
    }

    @Override
    public synchronized void close() {
        if (executor != null) {
            executor.shutdownNow();
            executor = null;
        }
    }
}
