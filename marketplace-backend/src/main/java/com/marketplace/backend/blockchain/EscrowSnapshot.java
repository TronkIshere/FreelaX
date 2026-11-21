package com.marketplace.backend.blockchain;

public record EscrowSnapshot(EscrowReference reference, AssetReference asset, NeutralEscrowStatus status, String client, String freelancer,
                             String arbiter, String amountBaseUnits, int maxRevisions, int revisionsUsed, long submissionCount,
                             long deliveryDueAt, long reviewDueAt, String submissionHash, String resolutionHash, String termsHash,
                             long disputeDueAt) {

    /** A snapshot without a terms hash or dispute deadline (escrow contract v1). */
    public EscrowSnapshot(EscrowReference reference, AssetReference asset, NeutralEscrowStatus status, String client, String freelancer,
                          String arbiter, String amountBaseUnits, int maxRevisions, int revisionsUsed, long submissionCount,
                          long deliveryDueAt, long reviewDueAt, String submissionHash, String resolutionHash) {
        this(reference, asset, status, client, freelancer, arbiter, amountBaseUnits, maxRevisions, revisionsUsed, submissionCount,
                deliveryDueAt, reviewDueAt, submissionHash, resolutionHash, null, 0);
    }
}
