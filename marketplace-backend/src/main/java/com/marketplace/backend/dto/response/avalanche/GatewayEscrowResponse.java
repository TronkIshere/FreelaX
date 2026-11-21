package com.marketplace.backend.dto.response.avalanche;

public record GatewayEscrowResponse(String environment, boolean isSimulated, long chainId, String escrowId, String status, String client, String freelancer,
                     String arbiter, String amountBaseUnits, int maxRevisions, int revisionsUsed, long submissionCount, long deliveryDueAt,
                     long reviewDueAt, String submissionHash, String resolutionHash, String termsHash, long disputeDueAt) {

    /** A response of a v1 gateway or escrow (no terms hash, no dispute deadline). */
    public GatewayEscrowResponse(String environment, boolean isSimulated, long chainId, String escrowId, String status, String client,
                                 String freelancer, String arbiter, String amountBaseUnits, int maxRevisions, int revisionsUsed,
                                 long submissionCount, long deliveryDueAt, long reviewDueAt, String submissionHash, String resolutionHash) {
        this(environment, isSimulated, chainId, escrowId, status, client, freelancer, arbiter, amountBaseUnits, maxRevisions, revisionsUsed,
                submissionCount, deliveryDueAt, reviewDueAt, submissionHash, resolutionHash, null, 0);
    }
}
