// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Interface of the FreelaX milestone escrow, version 2 (owner decision R14, 2026-11-22). Same lifecycle as v1 plus:
/// a terms hash bound into the funding authorization (item 1), a dispute deadline after which a fallback arbiter snapshotted
/// at funding may also decide (item 2, option A), and funding with an EIP-2612 permit that anyone may submit with the
/// client's own signature (item 4). Events keep the v1 signatures; v2 adds TermsAnchored and DisputeDueAt data.
interface IFreelaXEscrowV2 {
    enum Status {
        None,
        Funded,
        Submitted,
        Revision,
        Disputed,
        Released,
        Refunded
    }

    struct FundTerms {
        bytes32 escrowId;
        address client;
        address freelancer;
        address token;
        uint256 amount;
        uint64 fundingExpiresAt;
        uint64 deliveryDueAt;
        uint32 reviewWindowHours;
        uint8 maxRevisions;
        bool highValueGrace;
        address arbiter;
        address fallbackArbiter;
        bytes32 termsHash;
    }

    struct Permit {
        uint256 deadline;
        uint8 v;
        bytes32 r;
        bytes32 s;
    }

    struct Escrow {
        address client;
        address freelancer;
        address arbiter;
        uint128 amount;
        Status status;
        uint8 maxRevisions;
        uint8 revisionsUsed;
        bool extensionUsed;
        uint32 reviewWindowSeconds;
        uint32 submissionCount;
        uint64 authNonce;
        uint64 deliveryDueAt;
        uint64 originalDeliveryDueAt;
        uint64 requestedDeliveryDueAt;
        uint64 reviewDueAt;
        bytes32 submissionHash;
        bytes32 resolutionHash;
        address disputedBy;
        uint64 disputedAt;
        address fallbackArbiter;
        uint64 disputeDueAt;
        bytes32 termsHash;
    }

    event Funded(
        bytes32 indexed escrowId,
        address indexed client,
        address indexed freelancer,
        address arbiter,
        uint256 amount,
        uint64 deliveryDueAt,
        uint32 reviewWindowSeconds,
        uint8 maxRevisions
    );
    /// Emitted right after Funded: the hash of the canonical terms both parties accepted, and the fallback arbiter snapshot.
    event TermsAnchored(bytes32 indexed escrowId, bytes32 termsHash, address fallbackArbiter);
    event ExtensionRequested(bytes32 indexed escrowId, uint64 requestedDeliveryDueAt);
    event ExtensionApproved(bytes32 indexed escrowId, uint64 deliveryDueAt);
    event WorkSubmitted(bytes32 indexed escrowId, bytes32 evidenceHash, uint32 submissionCount, uint64 reviewDueAt);
    event RevisionRequested(bytes32 indexed escrowId, bytes32 feedbackHash, uint8 revisionsUsed);
    event DisputeOpened(bytes32 indexed escrowId, address indexed by, bytes32 reasonHash);
    event DisputeResolved(bytes32 indexed escrowId, bool releasedToFreelancer, bytes32 resolutionHash);
    event DisputeSettledByParties(bytes32 indexed escrowId, bool releasedToFreelancer, bytes32 settlementHash);
    event Released(bytes32 indexed escrowId, address indexed to, uint256 amount, address indexed by);
    event Refunded(bytes32 indexed escrowId, address indexed to, uint256 amount, bool mutual);
    event DefaultArbiterChanged(address indexed previousArbiter, address indexed newArbiter);
    event DefaultFallbackArbiterChanged(address indexed previousArbiter, address indexed newArbiter);

    error InvalidState(Status current);
    error NotClient();
    error NotFreelancer();
    error NotParticipant();
    error NotArbiter();
    error RevisionsExhausted();
    error AlreadyExists();
    error UnknownEscrow();
    error WrongToken();
    error BadTerms();
    error BadArbiter();
    error FundingExpired();
    error AuthorizationExpired();
    error InvalidAuthorization();
    error TooEarly();
    error TooLate();
    error ZeroHash();

    function fund(FundTerms calldata terms, uint64 deadline, bytes calldata signature) external;
    function fundWithPermit(
        FundTerms calldata terms,
        uint64 deadline,
        bytes calldata signature,
        bytes calldata clientSignature,
        Permit calldata permit
    ) external;
    function requestExtension(bytes32 escrowId, uint64 newDeliveryDueAt) external;
    function approveExtension(bytes32 escrowId) external;
    function submit(bytes32 escrowId, bytes32 evidenceHash, uint64 deadline, bytes calldata signature) external;
    function requestRevision(bytes32 escrowId, bytes32 feedbackHash, uint64 deadline, bytes calldata signature) external;
    function openDispute(bytes32 escrowId, bytes32 reasonHash) external;
    function release(bytes32 escrowId) external;
    function resolveDispute(bytes32 escrowId, bool releaseToFreelancer, bytes32 resolutionHash) external;
    function mutualRefund(bytes32 escrowId, uint64 deadline, bytes calldata clientSignature, bytes calldata freelancerSignature) external;
    function mutualSettleDispute(
        bytes32 escrowId,
        bool releaseToFreelancer,
        bytes32 settlementHash,
        uint64 deadline,
        bytes calldata clientSignature,
        bytes calldata freelancerSignature
    ) external;
    function getEscrow(bytes32 escrowId) external view returns (Escrow memory);
}
