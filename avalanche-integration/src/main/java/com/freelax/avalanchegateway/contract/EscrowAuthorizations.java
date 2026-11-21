package com.freelax.avalanchegateway.contract;

import com.freelax.avalanchegateway.signer.Eip712Digest;
import com.freelax.avalanchegateway.signer.Signature;
import com.freelax.avalanchegateway.signer.Signer;

import java.math.BigInteger;

/**
 * EIP-712 typed data for the escrow's authorizations. Every digest binds the chain id and the verifying contract through the
 * domain, plus the escrow id, the action (the struct type), the nonce and a deadline. These builders only describe what to sign:
 * the decision WHETHER to authorize something comes from the caller's recorded business state, never from here.
 */
public final class EscrowAuthorizations {

    private static final String DOMAIN_TYPE =
            "\"EIP712Domain\":[{\"name\":\"name\",\"type\":\"string\"},{\"name\":\"version\",\"type\":\"string\"},"
                    + "{\"name\":\"chainId\",\"type\":\"uint256\"},{\"name\":\"verifyingContract\",\"type\":\"address\"}]";

    private final long chainId;
    private final String verifyingContract;
    private final int contractVersion;

    public EscrowAuthorizations(long chainId, String verifyingContract) {
        this(chainId, verifyingContract, 1);
    }

    /** {@code contractVersion} 2 is FreelaXEscrowV2: EIP-712 domain version "2" and the v2 FundAuthorization members. */
    public EscrowAuthorizations(long chainId, String verifyingContract, int contractVersion) {
        if (contractVersion != 1 && contractVersion != 2) {
            throw new IllegalArgumentException("unsupported escrow contract version " + contractVersion);
        }
        this.chainId = chainId;
        this.verifyingContract = verifyingContract;
        this.contractVersion = contractVersion;
    }

    public String fundTypedData(FundTerms t, long nonce, long deadline) {
        if (t.v2() != (contractVersion == 2)) {
            throw new IllegalArgumentException("terms of contract version " + (t.v2() ? 2 : 1) + " for a version " + contractVersion + " contract");
        }
        String v2Type = t.v2() ? "{\"name\":\"fallbackArbiter\",\"type\":\"address\"},{\"name\":\"termsHash\",\"type\":\"bytes32\"}," : "";
        String v2Message = t.v2() ? ",\"fallbackArbiter\":\"" + t.fallbackArbiter() + "\",\"termsHash\":\"" + t.termsHash() + "\"" : "";
        String type = "\"FundAuthorization\":[{\"name\":\"escrowId\",\"type\":\"bytes32\"},{\"name\":\"client\",\"type\":\"address\"},"
                + "{\"name\":\"freelancer\",\"type\":\"address\"},{\"name\":\"token\",\"type\":\"address\"},{\"name\":\"amount\",\"type\":\"uint256\"},"
                + "{\"name\":\"fundingExpiresAt\",\"type\":\"uint64\"},{\"name\":\"deliveryDueAt\",\"type\":\"uint64\"},"
                + "{\"name\":\"reviewWindowHours\",\"type\":\"uint32\"},{\"name\":\"maxRevisions\",\"type\":\"uint8\"},"
                + "{\"name\":\"highValueGrace\",\"type\":\"bool\"},{\"name\":\"arbiter\",\"type\":\"address\"}," + v2Type
                + "{\"name\":\"nonce\",\"type\":\"uint64\"},{\"name\":\"deadline\",\"type\":\"uint64\"}]";
        String message = "{\"escrowId\":\"" + t.escrowId() + "\",\"client\":\"" + t.client() + "\",\"freelancer\":\"" + t.freelancer()
                + "\",\"token\":\"" + t.token() + "\",\"amount\":\"" + t.amount() + "\",\"fundingExpiresAt\":" + t.fundingExpiresAt()
                + ",\"deliveryDueAt\":" + t.deliveryDueAt() + ",\"reviewWindowHours\":" + t.reviewWindowHours()
                + ",\"maxRevisions\":" + t.maxRevisions() + ",\"highValueGrace\":" + t.highValueGrace() + ",\"arbiter\":\""
                + t.arbiter() + "\"" + v2Message + ",\"nonce\":" + nonce + ",\"deadline\":" + deadline + "}";
        return typedData("FundAuthorization", type, message);
    }

    public String submitTypedData(String escrowId, String evidenceHash, long submissionCount, long nonce, long deadline) {
        String type = "\"SubmitAuthorization\":[{\"name\":\"escrowId\",\"type\":\"bytes32\"},{\"name\":\"evidenceHash\",\"type\":\"bytes32\"},"
                + "{\"name\":\"submissionCount\",\"type\":\"uint32\"},{\"name\":\"nonce\",\"type\":\"uint64\"},{\"name\":\"deadline\",\"type\":\"uint64\"}]";
        String message = "{\"escrowId\":\"" + escrowId + "\",\"evidenceHash\":\"" + evidenceHash + "\",\"submissionCount\":" + submissionCount
                + ",\"nonce\":" + nonce + ",\"deadline\":" + deadline + "}";
        return typedData("SubmitAuthorization", type, message);
    }

    public String revisionTypedData(String escrowId, String feedbackHash, int revisionsUsed, long nonce, long deadline) {
        String type = "\"RevisionAuthorization\":[{\"name\":\"escrowId\",\"type\":\"bytes32\"},{\"name\":\"feedbackHash\",\"type\":\"bytes32\"},"
                + "{\"name\":\"revisionsUsed\",\"type\":\"uint8\"},{\"name\":\"nonce\",\"type\":\"uint64\"},{\"name\":\"deadline\",\"type\":\"uint64\"}]";
        String message = "{\"escrowId\":\"" + escrowId + "\",\"feedbackHash\":\"" + feedbackHash + "\",\"revisionsUsed\":" + revisionsUsed
                + ",\"nonce\":" + nonce + ",\"deadline\":" + deadline + "}";
        return typedData("RevisionAuthorization", type, message);
    }

    public String mutualRefundTypedData(String escrowId, long nonce, long deadline) {
        String type = "\"MutualRefund\":[{\"name\":\"escrowId\",\"type\":\"bytes32\"},{\"name\":\"nonce\",\"type\":\"uint64\"},{\"name\":\"deadline\",\"type\":\"uint64\"}]";
        String message = "{\"escrowId\":\"" + escrowId + "\",\"nonce\":" + nonce + ",\"deadline\":" + deadline + "}";
        return typedData("MutualRefund", type, message);
    }

    /**
     * R12: typed data both parties sign to settle a Disputed escrow. It binds the outcome, the full amount, the settlement
     * record hash and the dispute being settled ({@code disputedAt}), so a pair signed for another dispute or amount is invalid.
     */
    public String mutualSettlementTypedData(String escrowId, boolean releaseToFreelancer, BigInteger amount, String settlementHash,
                                            long disputedAt, long nonce, long deadline) {
        String type = "\"MutualSettlement\":[{\"name\":\"escrowId\",\"type\":\"bytes32\"},{\"name\":\"releaseToFreelancer\",\"type\":\"bool\"},"
                + "{\"name\":\"amount\",\"type\":\"uint256\"},{\"name\":\"settlementHash\",\"type\":\"bytes32\"},"
                + "{\"name\":\"disputedAt\",\"type\":\"uint64\"},{\"name\":\"nonce\",\"type\":\"uint64\"},{\"name\":\"deadline\",\"type\":\"uint64\"}]";
        String message = "{\"escrowId\":\"" + escrowId + "\",\"releaseToFreelancer\":" + releaseToFreelancer + ",\"amount\":\"" + amount
                + "\",\"settlementHash\":\"" + settlementHash + "\",\"disputedAt\":" + disputedAt + ",\"nonce\":" + nonce
                + ",\"deadline\":" + deadline + "}";
        return typedData("MutualSettlement", type, message);
    }

    /**
     * EIP-2612 permit typed data of the token (Circle USDC on Fuji, MockUSDC locally): the client signs it in the wallet so
     * {@code fundWithPermit} needs no prior approval. Name, version and nonce are read from the token itself.
     */
    public static String permitTypedData(long chainId, String token, String tokenName, String tokenVersion, String owner, String spender,
                                         BigInteger value, BigInteger nonce, long deadline) {
        return "{\"types\":{" + DOMAIN_TYPE + ",\"Permit\":[{\"name\":\"owner\",\"type\":\"address\"},{\"name\":\"spender\",\"type\":\"address\"},"
                + "{\"name\":\"value\",\"type\":\"uint256\"},{\"name\":\"nonce\",\"type\":\"uint256\"},{\"name\":\"deadline\",\"type\":\"uint256\"}]},"
                + "\"primaryType\":\"Permit\",\"domain\":{\"name\":" + jsonString(tokenName) + ",\"version\":" + jsonString(tokenVersion)
                + ",\"chainId\":" + chainId + ",\"verifyingContract\":\"" + token + "\"},\"message\":{\"owner\":\"" + owner
                + "\",\"spender\":\"" + spender + "\",\"value\":\"" + value + "\",\"nonce\":\"" + nonce + "\",\"deadline\":\"" + deadline + "\"}}";
    }

    private static String jsonString(String value) {
        StringBuilder out = new StringBuilder("\"");
        for (char c : value.toCharArray()) {
            if (c == '"' || c == '\\') out.append('\\').append(c);
            else if (c < 0x20) out.append(String.format("\\u%04x", (int) c));
            else out.append(c);
        }
        return out.append('"').toString();
    }

    public static byte[] digest(String typedDataJson) {
        return Eip712Digest.hash(typedDataJson);
    }

    /** Signs a typed-data digest with the given signer (the AUTHORIZATION signer, or a party's own development wallet). */
    public static Signature sign(Signer signer, String typedDataJson) {
        return signer.sign(Eip712Digest.hash(typedDataJson));
    }

    private String typedData(String primaryType, String structType, String message) {
        return "{\"types\":{" + DOMAIN_TYPE + "," + structType + "},\"primaryType\":\"" + primaryType
                + "\",\"domain\":{\"name\":\"FreelaXEscrow\",\"version\":\"" + contractVersion + "\",\"chainId\":" + chainId
                + ",\"verifyingContract\":\"" + verifyingContract + "\"},\"message\":" + message + "}";
    }
}
