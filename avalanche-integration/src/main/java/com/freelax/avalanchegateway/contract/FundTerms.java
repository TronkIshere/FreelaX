package com.freelax.avalanchegateway.contract;

import java.math.BigInteger;

/**
 * The terms of an escrow as authorized by the backend and funded by the client (mirrors IFreelaXEscrow.FundTerms, and
 * IFreelaXEscrowV2.FundTerms when {@code termsHash} is set: v2 adds the fallback arbiter snapshot and the terms hash).
 */
public record FundTerms(String escrowId, String client, String freelancer, String token, BigInteger amount,
                        long fundingExpiresAt, long deliveryDueAt, int reviewWindowHours, int maxRevisions,
                        boolean highValueGrace, String arbiter, String fallbackArbiter, String termsHash) {

    /** Version 1 terms (no fallback arbiter, no terms hash). */
    public FundTerms(String escrowId, String client, String freelancer, String token, BigInteger amount, long fundingExpiresAt,
                     long deliveryDueAt, int reviewWindowHours, int maxRevisions, boolean highValueGrace, String arbiter) {
        this(escrowId, client, freelancer, token, amount, fundingExpiresAt, deliveryDueAt, reviewWindowHours, maxRevisions,
                highValueGrace, arbiter, null, null);
    }

    public boolean v2() {
        return termsHash != null;
    }
}
