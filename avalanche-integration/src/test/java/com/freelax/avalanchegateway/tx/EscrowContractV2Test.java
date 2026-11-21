package com.freelax.avalanchegateway.tx;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.freelax.avalanchegateway.chain.ChainClient;
import com.freelax.avalanchegateway.contract.EscrowAuthorizations;
import com.freelax.avalanchegateway.contract.EscrowCalls;
import com.freelax.avalanchegateway.contract.EscrowErrors;
import com.freelax.avalanchegateway.contract.EscrowEvents;
import com.freelax.avalanchegateway.contract.EscrowReader;
import com.freelax.avalanchegateway.contract.EscrowState;
import com.freelax.avalanchegateway.contract.FundTerms;
import com.freelax.avalanchegateway.dto.request.SubmitRequest;
import com.freelax.avalanchegateway.entity.TxRecord;
import com.freelax.avalanchegateway.entity.TxState;
import com.freelax.avalanchegateway.signer.Signature;
import com.freelax.avalanchegateway.signer.SignerRegistry;
import com.freelax.avalanchegateway.signer.SignerRole;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.generated.Bytes32;
import org.web3j.crypto.Hash;
import org.web3j.utils.Numeric;

/**
 * Owner decision R14 (2026-11-22): the compiled FreelaXEscrowV2 on Anvil, driven by the gateway's Java bindings. Digest parity
 * for the v2 FundAuthorization, the 22-word state read, the TermsAnchored event, fundWithPermit with a Java-built EIP-2612
 * permit (no approval), and the fallback arbiter after the dispute deadline.
 */
@Testcontainers(disabledWithoutDocker = true)
class EscrowContractV2Test {

    private static SignerRegistry registry;
    private static String usdc;
    private static String escrow;
    private static Harness harness;
    private static ChainClient client;
    private static int sequence;

    @BeforeAll
    static void deploy() {
        LocalStack.start();
        String url = LocalStack.anvilUrl();
        registry = Harness.newRegistry();
        for (SignerRole role : SignerRole.values()) {
            AnvilRpc.fund(url, registry.get(role).address());
        }
        usdc = ContractFixtures.deploy(url, ContractFixtures.resource("MockUSDC.bin"));
        String args = FunctionEncoder.encodeConstructor(List.of(new Address(ContractFixtures.ANVIL_ACCOUNT_0), new Address(usdc),
                new Address(addr(SignerRole.ARBITER)), new Address(addr(SignerRole.RELAYER))));
        escrow = ContractFixtures.deploy(url, ContractFixtures.resource("FreelaXEscrowV2.bin") + args);
        ContractFixtures.sendFromAdmin(url, escrow, FunctionEncoder.encode(new Function("grantRole", List.of(
                new Bytes32(Numeric.hexStringToByteArray(Hash.sha3String("AUTH_SIGNER_ROLE"))),
                new Address(addr(SignerRole.AUTHORIZATION))), List.of())));
        harness = new Harness(LocalStack.dataSource(), url, 5000, Harness.props(30_000, 2), registry);
        client = harness.client;
    }

    @AfterAll
    static void close() {
        if (harness != null) {
            harness.close();
        }
    }

    private static String addr(SignerRole role) {
        return registry.get(role).address().toLowerCase(Locale.ROOT);
    }

    private static long now() {
        return AnvilRpc.blockTimestamp(LocalStack.anvilUrl());
    }

    private static byte[] bytes(Signature s) {
        return Numeric.hexStringToByteArray(s.toHex());
    }

    private static EscrowAuthorizations auth() {
        return new EscrowAuthorizations(31337, escrow, 2);
    }

    private static EscrowReader reader() {
        return new EscrowReader(client, escrow);
    }

    private static FundTerms terms(String id, long amount, String termsHash) {
        long t = now();
        return new FundTerms(id, addr(SignerRole.TEST_BUYER), addr(SignerRole.TEST_FREELANCER), usdc, BigInteger.valueOf(amount),
                t + 3600, t + 7 * 86400, 72, 2, false, reader().defaultArbiter(), reader().defaultFallbackArbiter(), termsHash);
    }

    private TxRecord send(SignerRole role, String to, String data, long gas) {
        TxRecord submitted = harness.submission.submit(new SubmitRequest("v2-" + (++sequence) + "-" + System.nanoTime(), role, to, data, gas));
        TxRecord record = submitted;
        for (int i = 0; i < 80 && record.state() != TxState.CONFIRMED && record.state() != TxState.FINALIZED && record.state() != TxState.REVERTED; i++) {
            try {
                Thread.sleep(100);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            }
            record = harness.tracker.reconcile(submitted.id());
        }
        return record;
    }

    private void mint(long amount) {
        ContractFixtures.sendFromAdmin(LocalStack.anvilUrl(), usdc, EscrowCalls.erc20Mint(addr(SignerRole.TEST_BUYER), BigInteger.valueOf(amount)));
    }

    private String callWord(String data) {
        ChainClient.CallResult r = client.call(escrow, data);
        assertTrue(!r.reverted(), "digest view reverted");
        return r.data();
    }

    private String fundWithPermit(String id, long amount, String termsHash) {
        mint(amount);
        FundTerms t = terms(id, amount, termsHash);
        long deadline = now() + 3600;
        Signature authorization = EscrowAuthorizations.sign(registry.get(SignerRole.AUTHORIZATION), auth().fundTypedData(t, 0, deadline));
        String permitData = EscrowAuthorizations.permitTypedData(31337, usdc, reader().tokenString(usdc, "name()"),
                reader().tokenString(usdc, "version()"), t.client(), escrow, t.amount(), reader().permitNonce(usdc, t.client()), deadline);
        Signature permit = EscrowAuthorizations.sign(registry.get(SignerRole.TEST_BUYER), permitData);
        TxRecord funded = send(SignerRole.TEST_BUYER, escrow, EscrowCalls.fundWithPermit(t, deadline, bytes(authorization), new byte[0],
                deadline, permit.v(), permit.r(), permit.s()), 1_200_000);
        assertEquals(TxState.CONFIRMED, funded.state(), "fundWithPermit must mine with status 1");
        return id;
    }

    @Test
    void javaAndSolidityAgreeOnTheV2FundDigest() {
        FundTerms t = terms(Hash.sha3String("parity-v2"), 12_345_678, Hash.sha3String("terms"));
        long deadline = now() + 3600;
        assertEquals(callWord(EscrowCalls.fundDigest(t, 0, deadline)), Numeric.toHexString(EscrowAuthorizations.digest(auth().fundTypedData(t, 0, deadline))));
    }

    @Test
    void permitFundingAnchorsTheTermsWithoutAnApproval() {
        String id = Hash.sha3String("permit-" + System.nanoTime());
        String termsHash = Hash.sha3String("canonical terms");
        fundWithPermit(id, 7_000_000, termsHash);
        EscrowState s = reader().read(id);
        assertEquals("Funded", s.statusName());
        assertEquals(termsHash, s.termsHash());
        assertEquals(addr(SignerRole.RELAYER), s.fallbackArbiter());
        assertEquals(0, s.disputeDueAt());
    }

    @Test
    void theFallbackArbiterDecidesOnlyAfterTheDisputeDeadline() {
        String id = fundWithPermit(Hash.sha3String("fallback-" + System.nanoTime()), 3_000_000, Hash.sha3String("t"));
        EscrowState funded = reader().read(id);
        long deadline = now() + 3600;
        String evidence = Hash.sha3String("evidence");
        Signature submit = EscrowAuthorizations.sign(registry.get(SignerRole.AUTHORIZATION),
                auth().submitTypedData(id, evidence, funded.submissionCount(), funded.authNonce(), deadline));
        assertEquals(TxState.CONFIRMED, send(SignerRole.TEST_FREELANCER, escrow, EscrowCalls.submit(id, evidence, deadline, bytes(submit)), 500_000).state());
        assertEquals(TxState.CONFIRMED, send(SignerRole.TEST_BUYER, escrow, EscrowCalls.openDispute(id, Hash.sha3String("reason")), 300_000).state());
        EscrowState disputed = reader().read(id);
        assertEquals(disputed.disputedAt() + 14 * 86400, disputed.disputeDueAt());

        String resolve = EscrowCalls.resolveDispute(id, false, Hash.sha3String("decision"));
        ChainClient.CallResult early = client.call(addr(SignerRole.RELAYER), escrow, resolve);
        assertTrue(early.reverted());
        assertEquals("NotArbiter", EscrowErrors.decode(early.data()).orElse("unknown"));

        AnvilRpc.call(LocalStack.anvilUrl(), "evm_increaseTime", "1209601");
        AnvilRpc.mine(LocalStack.anvilUrl());
        assertEquals(TxState.CONFIRMED, send(SignerRole.RELAYER, escrow, resolve, 500_000).state());
        assertEquals("Refunded", reader().read(id).statusName());
    }

    @Test
    void theV2AbiHasEveryJavaEventSignature() throws Exception {
        JsonNode abi;
        try (var in = getClass().getResourceAsStream("/abi/FreelaXEscrowV2.abi.json")) {
            abi = new ObjectMapper().readTree(in);
        }
        Set<String> events = new HashSet<>();
        for (JsonNode entry : abi) {
            if (!entry.path("type").asText().equals("event")) continue;
            List<String> types = new ArrayList<>();
            entry.path("inputs").forEach(input -> types.add(input.path("type").asText()));
            events.add(entry.path("name").asText() + "(" + String.join(",", types) + ")");
        }
        assertTrue(events.containsAll(EscrowEvents.SIGNATURES), "missing in the v2 ABI: " + EscrowEvents.SIGNATURES.stream().filter(s -> !events.contains(s)).toList());
    }
}
