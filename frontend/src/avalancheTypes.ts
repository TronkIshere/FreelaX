export type TransactionState =
  | 'CREATED' | 'SIGNED' | 'SUBMITTED' | 'PENDING' | 'CONFIRMED'
  | 'FINALIZED' | 'REVERTED' | 'FAILED' | 'REPLACED' | 'UNKNOWN';

export type AvalancheEnvironmentInfo = {
  environment: 'LOCAL_SIMULATION' | 'AVALANCHE_FUJI';
  chainId: number;
  simulated: boolean;
  explorerBaseUrl: string | null;
  backendSignersAvailable: boolean;
};

export type AvalancheChainTransaction = {
  id: number;
  contractId: string;
  milestoneId: string | null;
  networkId: string;
  environment: string;
  chainId: number;
  escrowId: string;
  action: string;
  operationKey: string;
  txHash: string | null;
  status: TransactionState;
  errorClass: string | null;
  businessApplied: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AvalancheEscrowSnapshot = {
  status: string;
  client: string;
  freelancer: string;
  amountBaseUnits: string;
  maxRevisions: number;
  revisionsUsed: number;
  deliveryDueAt: number;
  reviewDueAt: number;
  /** Escrow v2 (R14): hash of the terms both parties accepted, anchored at funding; null on a v1 escrow. */
  termsHash?: string | null;
  /** Escrow v2 (R14): after this second the fallback arbiter may also decide a dispute; 0 when not disputed. */
  disputeDueAt?: number;
};

export type AvalancheContractView = {
  networkId: string | null;
  avalancheEnabled: boolean;
  environment: AvalancheEnvironmentInfo | null;
  escrowId: string | null;
  chain: AvalancheEscrowSnapshot | null;
  transactions: AvalancheChainTransaction[];
  notice: string | null;
  /** Pending mutual-refund authorization (F13): which party has signed the shared typed data, and until when. */
  mutualRefund?: AvalancheMutualRefundState | null;
  /** P3-C4: token issuer controls (blacklist, pause) blocking this escrow; stuck and reported, never bypassed (O-6). */
  issuerAlerts?: AvalancheIssuerAlert[] | null;
  /** R12: mutual-settlement proposals for a Disputed escrow, one per outcome, with which party has signed. */
  mutualSettlements?: AvalancheMutualSettlementState[] | null;
};

export type AvalancheMutualSettlementState = AvalancheMutualRefundState & { releaseToFreelancer: boolean };

export type AvalancheIssuerAlert = { code: string; address: string | null; blocks: string[] };

export type AvalancheMutualRefundState = {
  authorizationDeadline: number;
  typedDataDigest: string;
  clientSigned: boolean;
  freelancerSigned: boolean;
};

export type EvmWalletChallenge = { challengeId: string; walletAddress: string; message: string; expiresAt: string };

export type AvalancheActionInput = {
  idempotencyKey?: string;
  submissionId?: string;
  disputeId?: string;
  newDeliveryDueAt?: number;
  by?: string;
  clientSignature?: string;
  freelancerSignature?: string;
  authorizationDeadline?: number;
  /** R12 mutual settlement: the outcome both parties sign (true = release to the freelancer, false = refund to the client). */
  releaseToFreelancer?: boolean;
  /** R14 item 4: the client's EIP-2612 permit signature and its deadline (escrow v2 funding without an approval). */
  permitSignature?: string;
  permitDeadline?: number;
};

/** Phase 3 non-custodial payout (Avalanche rail). On-chain transfer and fiat payout confirmations are separate fields. */
export type AvalanchePayoutStatus = 'AWAITING_USER_TRANSFER' | 'TRANSFER_SUBMITTED' | 'TRANSFER_FAILED' | 'TRANSFER_CONFIRMED'
  | 'FIAT_PAYOUT_PENDING' | 'FIAT_PAYOUT_CONFIRMED' | 'FIAT_PAYOUT_FAILED';

export type AvalanchePayoutView = {
  id: string; contractId: string; networkId: string; environment: string; chainId: number; tokenAddress: string;
  amountBaseUnits: string; fromAddress: string; depositAddress: string; partnerId: string; partnerSimulated: boolean;
  partnerReportedFee: string | null; partnerReportedRate: string | null; status: AvalanchePayoutStatus;
  transferTxHash: string | null; transferChainState: string | null; transferMatch: string | null;
  onChainTransferConfirmed: boolean; transferConfirmedAt: string | null;
  fiatPayoutConfirmed: boolean; fiatReference: string | null; fiatConfirmedAt: string | null;
  failureReason: string | null; taxTreatment: string; notice: string;
  /** Owner decision 2026-11-05: simulated figures from the existing Solana-rail rules (null on payouts created before V9). */
  platformFeeUsd?: number | null; taxUsdToVndRate?: number | null; taxRateSource?: string | null; taxableAmountVnd?: number | null;
  /** Built by the backend; present only while a transfer is awaited. The UI sends it unchanged from the user's wallet. */
  preparedTransfer: { chainId: number; to: string; data: string; value: string } | null;
};

export type AvalanchePayoutRequestResult = {
  outcome: 'CREATED' | 'EXISTING' | 'UNSUPPORTED_RAIL'; reason: string | null; payout: AvalanchePayoutView | null;
};
