package com.freelax.avalanchegateway.alert;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.freelax.avalanchegateway.chain.ChainClient;
import com.freelax.avalanchegateway.config.AlertProperties;
import com.freelax.avalanchegateway.dto.response.ScanStatusResponse;
import com.freelax.avalanchegateway.entity.TxRecord;
import com.freelax.avalanchegateway.entity.TxState;
import com.freelax.avalanchegateway.env.AvalancheEnvironment;
import com.freelax.avalanchegateway.exception.ChainClientException;
import com.freelax.avalanchegateway.repository.TxRepository;
import com.freelax.avalanchegateway.service.GatewayStatusService;
import com.freelax.avalanchegateway.startup.ValidatedEnvironment;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Upgrade item 8: the alert rules and one monitor pass; the monitor only reports. */
class OperatorAlertMonitorTest {

    private static final AlertProperties P = new AlertProperties(true, 0, 600_000, 200, 20);
    private static final long NOW = 10_000_000;
    private static final ScanStatusResponse SCAN_OK = new ScanStatusResponse("OK", 5, 0, null, NOW, 100L, 110L, 10L);

    private static TxRecord tx(String key, TxState state, Long submittedAt, long createdAt) {
        return new TxRecord(1, key, "LOCAL_SIMULATION", 31337, "RELAYER", "0x1", "0x2", "0x", 21000, null, null, 0, null, "0xabc",
                null, state, null, null, null, null, null, 0, false, 1, 0, createdAt, createdAt, submittedAt, null);
    }

    private static List<String> codes(List<OperatorAlertMonitor.Alert> alerts) {
        return alerts.stream().map(OperatorAlertMonitor.Alert::code).toList();
    }

    @Test
    void healthyInputsRaiseNothing() {
        List<TxRecord> fresh = List.of(tx("op-1", TxState.PENDING, NOW - 60_000, NOW - 70_000));
        assertEquals(List.of(), OperatorAlertMonitor.evaluate(fresh, SCAN_OK, 1000L, 1010L, NOW, P));
        assertEquals(List.of(), OperatorAlertMonitor.evaluate(null, null, null, null, NOW, P), "nothing available, nothing raised");
    }

    @Test
    void eachRuleFiresPastItsThreshold() {
        List<TxRecord> old = List.of(
                tx("op-unknown", TxState.UNKNOWN, NOW - 600_001, NOW - 700_000),
                tx("op-unsent", TxState.SIGNED, null, NOW - 600_001));
        ScanStatusResponse degraded = new ScanStatusResponse("DEGRADED", 9, 3, "ChainClientException", NOW, 100L, 301L, 201L);

        List<OperatorAlertMonitor.Alert> alerts = OperatorAlertMonitor.evaluate(old, degraded, 1000L, 1021L, NOW, P);

        assertEquals(List.of("TX_STUCK", "TX_STUCK", "SCANNER_DEGRADED", "SCANNER_LAG", "PROVIDER_HEAD_DIVERGENCE"), codes(alerts));
        assertEquals("op-unknown", alerts.get(0).subject());
        assertTrue(alerts.get(0).detail().contains("UNKNOWN"));
        assertEquals("op-unsent", alerts.get(1).subject(), "falls back to the creation time when never submitted");
    }

    @Test
    void aPassTurnsReadFailuresIntoAlertsAndNeverThrows() {
        TxRepository repo = mock(TxRepository.class);
        when(repo.inFlight("LOCAL_SIMULATION", 31337)).thenReturn(List.of(tx("op-1", TxState.UNKNOWN, 0L, 0)));
        GatewayStatusService status = mock(GatewayStatusService.class);
        when(status.scanStatus()).thenReturn(new ScanStatusResponse("DISABLED", 0, 0, null, null, null, null, null));
        ChainClient primary = mock(ChainClient.class);
        when(primary.latestBlockNumber()).thenReturn(1000L);
        ChainClient secondary = mock(ChainClient.class);
        when(secondary.latestBlockNumber()).thenThrow(new ChainClientException("down"));
        ValidatedEnvironment env = new ValidatedEnvironment(AvalancheEnvironment.LOCAL_SIMULATION, 31337, "anvil", "127.0.0.1");
        Clock clock = Clock.fixed(Instant.ofEpochMilli(NOW), ZoneOffset.UTC);

        try (OperatorAlertMonitor monitor = new OperatorAlertMonitor(P, env, repo, status, primary, secondary, clock)) {
            OperatorAlertMonitor.Snapshot snapshot = monitor.runOnce();
            assertEquals(List.of("PROVIDER_UNREACHABLE", "TX_STUCK"), codes(snapshot.alerts()));
            assertEquals("SECONDARY", snapshot.alerts().get(0).subject());
            assertEquals(NOW, snapshot.evaluatedAtMillis());
            assertEquals(snapshot, monitor.last());
        }
    }
}
