package com.marketplace.backend.dto.request.avalanche;

import java.util.UUID;

/** {@code permitSignature} and {@code permitDeadline} (R14 item 4): the client's EIP-2612 permit for escrow v2 funding. */
public record AvalancheActionInput(String idempotencyKey, UUID submissionId, UUID disputeId, Long newDeliveryDueAt, String by,
                    String clientSignature, String freelancerSignature, Long authorizationDeadline, Boolean releaseToFreelancer,
                    String permitSignature, Long permitDeadline) {
    public AvalancheActionInput(String idempotencyKey, UUID submissionId, UUID disputeId, Long newDeliveryDueAt, String by,
                 String clientSignature, String freelancerSignature, Long authorizationDeadline, Boolean releaseToFreelancer) {
        this(idempotencyKey, submissionId, disputeId, newDeliveryDueAt, by, clientSignature, freelancerSignature, authorizationDeadline,
                releaseToFreelancer, null, null);
    }

    public AvalancheActionInput(String idempotencyKey, UUID submissionId, UUID disputeId, Long newDeliveryDueAt, String by,
                 String clientSignature, String freelancerSignature) {
        this(idempotencyKey, submissionId, disputeId, newDeliveryDueAt, by, clientSignature, freelancerSignature, null, null);
    }

    public AvalancheActionInput(String idempotencyKey, UUID submissionId, UUID disputeId, Long newDeliveryDueAt, String by,
                 String clientSignature, String freelancerSignature, Long authorizationDeadline) {
        this(idempotencyKey, submissionId, disputeId, newDeliveryDueAt, by, clientSignature, freelancerSignature, authorizationDeadline, null);
    }

    public static AvalancheActionInput empty() {
        return new AvalancheActionInput(null, null, null, null, null, null, null, null, null);
    }
}
