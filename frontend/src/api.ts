import type { DiscoverJob, DiscoveryFilters, Job, JobApplication, JobPaymentStatus, JobSubmission, MyApplication, Notification as MarketplaceNotification, Page, RegisterInput, TaxRecord, User, UserType } from './types';
import type { CreateJobInput, UpdateJobInput } from './types';

import type { ClientBankAccount, ClientBankInput, DecimalValue, FundingResponse, PaymentFlowTimeline, EscrowFundingView, EscrowFundingBuild, EscrowActionBuild, EscrowActionStatus, EscrowMutualRefund, SubmissionPayload, EvidenceFileRef, ContractSubmission, ReviewDecision, ContractSettlement, ContractCancellationRecord, CancellationRequest, CancellationDecision } from './types';

import type { AvalancheActionInput, AvalancheChainTransaction, AvalancheContractView } from './avalancheTypes';
import type { AdminDisputeDetail, Dispute, DisputeDecision, DisputeEvidenceInput, DisputeStatus, OpenDisputeInput, SpringPage } from './types';
import type { AdminReviewDetail, ModerationAction, PortfolioInput, PortfolioItem, Profile, ProfilePatch, Review, ReviewInput } from './types';

// Same-origin by default; an optional public origin can be supplied at build time.
const configuredApiOrigin = (import.meta.env.VITE_MARKETPLACE_API_ORIGIN || '').trim().replace(/\/+$/, '');
const API_ROOT = configuredApiOrigin + '/api/v1';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: number | null = null,
    public readonly businessCode: string | null = null, public readonly requestId: string | null = null,
    public readonly retryable: boolean | null = null) {
    super(message);
    this.name = 'ApiError';
  }
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function trustedUser(value: unknown): User {
  const data = record(value);
  const role = data?.userType;
  if (!data || typeof data.id !== 'string' || typeof data.email !== 'string' ||
      typeof data.displayName !== 'string' || (role !== 'CLIENT' && role !== 'FREELANCER')) {
    throw new ApiError('Không thể xác minh vai trò tài khoản từ máy chủ.', 0);
  }
  // Missing or malformed capability data never grants UI access or invalidates identity.
  const authorities = Array.isArray(data.authorities) && data.authorities.every(
    authority => typeof authority === 'string' && authority.length > 0 && authority.trim() === authority,
  ) ? [...new Set<string>(data.authorities)] : [];
  return { id: data.id, email: data.email, displayName: data.displayName, userType: role as UserType, authorities };
}

// UI discovery only; protected endpoints still enforce server authorization.
export function hasAuthority(user: Pick<User, 'authorities'> | null | undefined, authority: string): boolean {
  return user?.authorities?.includes(authority) === true;
}

export function serverPage<T>(value: unknown): Page<T> {
  const data = record(value);
  if (!data || !Number.isInteger(data.currentPage) || !Number.isInteger(data.pageSize) ||
      !Number.isInteger(data.totalPages) || !Number.isInteger(data.totalElements) || !Array.isArray(data.data)) {
    throw new ApiError('Phản hồi phân trang từ máy chủ không hợp lệ.', 0);
  }
  return data as unknown as Page<T>;
}

export function springPage<T>(value: unknown): SpringPage<T> {
  const data = record(value);
  if (!data || !Array.isArray(data.content) || !Number.isInteger(data.number) || !Number.isInteger(data.size) ||
      !Number.isInteger(data.totalPages) || !Number.isInteger(data.totalElements)) {
    throw new ApiError('Phản hồi hàng đợi từ máy chủ không hợp lệ.', 0);
  }
  return data as unknown as SpringPage<T>;
}

async function envelope<T>(response: Response): Promise<T> {
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new ApiError(response.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : response.ok ? 'Máy chủ trả dữ liệu không hợp lệ.' : 'Dịch vụ trả phản hồi không hợp lệ (HTTP ' + response.status + '). Vui lòng tải lại trạng thái trước khi thử tiếp.', response.status);
  }
  const payload = record(value);
  if (!response.ok || !payload || payload.code !== 200) {
    const serverMessage = payload?.message || payload?.error;
    const message = typeof serverMessage === 'string' && serverMessage.trim()
      ? serverMessage : 'Yêu cầu không thành công. Vui lòng thử lại.';
    const safeToken = (value: unknown) => typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,100}$/.test(value) ? value : null;
    throw new ApiError(message, response.status, typeof payload?.status === 'number' ? payload.status : null,
      safeToken(payload?.code), safeToken(payload?.requestId ?? response.headers.get('X-Request-Id')),
      typeof payload?.retryable === 'boolean' ? payload.retryable : null);
  }
  return payload.data as T;
}

export class MarketplaceApi {
  private accessToken: string | null = null;
  onSessionExpired: (() => void) | null = null;

  private async raw<T>(path: string, init: RequestInit = {}, authorized = false): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    if (authorized && this.accessToken) headers.set('Authorization', 'Bearer ' + this.accessToken);
    let response: Response;
    try {
      response = await fetch(API_ROOT + path, { ...init, headers, credentials: 'include' });
    } catch {
      throw new ApiError('Không thể kết nối Marketplace. Kiểm tra máy chủ và thử lại.', 0);
    }
    return envelope<T>(response);
  }

  private async authorized<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!this.accessToken) throw new ApiError('Phiên đăng nhập đã hết hạn.', 401);
    try {
      return await this.raw<T>(path, init, true);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      try {
        await this.restore();
        return await this.raw<T>(path, init, true);
      } catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401) {
          this.clear();
          this.onSessionExpired?.();
        }
        throw retryError;
      }
    }
  }

  clear(): void {
    this.accessToken = null;
  }

  async restore(): Promise<User> {
    const refreshed = await this.raw<{ accessToken: string }>('/auth/refresh-token', { method: 'POST' });
    if (!refreshed || typeof refreshed.accessToken !== 'string' || !refreshed.accessToken) {
      throw new ApiError('Không thể khôi phục phiên đăng nhập.', 0);
    }
    this.accessToken = refreshed.accessToken;
    return trustedUser(await this.raw<unknown>('/auth/me', {}, true));
  }

  async register(input: RegisterInput): Promise<User> {
    return trustedUser(await this.raw<unknown>('/auth/register', {
      method: 'POST', body: JSON.stringify(input),
    }));
  }

  async signIn(email: string, password: string): Promise<User> {
    const signedIn = await this.raw<{ status: string; accessToken: string }>('/auth/sign-in', {
      method: 'POST', body: JSON.stringify({ email, password }),
    });
    if (!signedIn || signedIn.status !== 'SUCCESS' || typeof signedIn.accessToken !== 'string' || !signedIn.accessToken) {
      throw new ApiError('Đăng nhập không thành công.', 401);
    }
    this.accessToken = signedIn.accessToken;
    try {
      return trustedUser(await this.raw<unknown>('/auth/me', {}, true));
    } catch (error) {
      this.clear();
      throw error;
    }
  }

  async me(): Promise<User> {
    return trustedUser(await this.authorized<unknown>('/auth/me'));
  }

  async signOut(): Promise<void> {
    if (!this.accessToken) return;
    try {
      await this.raw<void>('/auth/sign-out', {
        method: 'POST', body: JSON.stringify({ accessToken: this.accessToken }),
      }, true);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      await this.restore();
      await this.raw<void>('/auth/sign-out', {
        method: 'POST', body: JSON.stringify({ accessToken: this.accessToken }),
      }, true);
    }
    this.clear();
  }

  async clientJobs(page: number, size = 10): Promise<Page<Job>> {
    return serverPage<Job>(await this.authorized<unknown>('/marketplace/jobs?page=' + page + '&size=' + size));
  }

  async discoverJobs(page: number, filters: DiscoveryFilters, size = 10): Promise<Page<DiscoverJob>> {
    const query = new URLSearchParams({ page: String(page), size: String(size), sort: filters.sort, application: filters.application });
    if (filters.keyword.trim()) query.set('keyword', filters.keyword.trim());
    if (filters.minBudgetUsd) query.set('minBudgetUsd', filters.minBudgetUsd);
    if (filters.maxBudgetUsd) query.set('maxBudgetUsd', filters.maxBudgetUsd);
    if (filters.category) query.set('category', filters.category);
    for (const skill of filters.skills ?? []) query.append('skills', skill);
    return serverPage<DiscoverJob>(await this.authorized<unknown>('/marketplace/jobs/discover?' + query));
  }

  async myJobs(page: number, size = 10): Promise<Page<Job>> {
    return this.clientJobs(page, size);
  }

  async job(jobId: string): Promise<Job> {
    return this.authorized<Job>('/marketplace/jobs/' + encodeURIComponent(jobId));
  }

  async createJob(input: CreateJobInput): Promise<Job> {
    const { title, description, category, skills, budgetUsd, deliveryDueAt, reviewWindowHours, maxRevisions, deliverables, acceptanceCriteria } = input;
    return this.authorized('/marketplace/jobs', { method: 'POST', body: JSON.stringify({ title, description, category, skills,
      budgetUsd, deliveryDueAt, reviewWindowHours, maxRevisions, deliverables, acceptanceCriteria }) });
  }

  async updateJob(jobId: string, input: UpdateJobInput): Promise<Job> {
    const { title, description, category, skills } = input;
    return this.authorized('/marketplace/jobs/' + encodeURIComponent(jobId), { method: 'PATCH', body: JSON.stringify({ title, description, category, skills }) });
  }

  async findDiscoverJob(jobId: string): Promise<DiscoverJob | null> {
    const filters: DiscoveryFilters = { keyword: '', minBudgetUsd: '', maxBudgetUsd: '', sort: 'NEWEST', application: 'ALL' };
    let page = 0;
    let totalPages = 1;
    while (page < totalPages) {
      const result = await this.discoverJobs(page, filters, 100);
      const found = result.data.find(job => job.id === jobId);
      if (found) return found;
      totalPages = result.totalPages;
      page++;
    }
    return null;
  }

  async apply(jobId: string, acceptedTermsFingerprint?: string): Promise<JobApplication> {
    return this.authorized<JobApplication>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/apply',
      { method: 'POST', body: JSON.stringify({ acceptedTermsFingerprint }) });
  }

  async myApplications(page: number, status: string = 'ALL', size = 10): Promise<Page<MyApplication>> {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (status !== 'ALL') query.set('status', status);
    return serverPage<MyApplication>(await this.authorized<unknown>('/marketplace/jobs/applications/me?' + query));
  }

  async applicants(jobId: string): Promise<JobApplication[]> {
    return this.authorized<JobApplication[]>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/applications');
  }

  async assign(jobId: string, freelancerId: string, acceptedTermsFingerprint?: string): Promise<Job> {
    return this.authorized<Job>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/assignments',
      { method: 'POST', body: JSON.stringify({ freelancerId, acceptedTermsFingerprint }) });
  }
  async submissions(jobId: string): Promise<JobSubmission[]> {
    return this.authorized<JobSubmission[]>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/submissions');
  }

  async submitWork(jobId: string, summary: string, deliverableUrl: string | null): Promise<JobSubmission> {
    return this.authorized<JobSubmission>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/submit-work',
      { method: 'POST', body: JSON.stringify({ summary, deliverableUrl }) });
  }

  async requestRevision(jobId: string, feedback: string): Promise<JobSubmission> {
    return this.authorized<JobSubmission>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/request-revision',
      { method: 'POST', body: JSON.stringify({ feedback }) });
  }

  async approveWork(jobId: string): Promise<Job> {
    return this.authorized<Job>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/approve',
      { method: 'POST', body: '{}' });
  }
  async paymentStatus(jobId: string): Promise<JobPaymentStatus> {
    return this.authorized<JobPaymentStatus>('/marketplace/jobs/' + encodeURIComponent(jobId) + '/payment-status');
  }

  async clientBank(): Promise<ClientBankAccount> {
    return this.authorized('/payment-methods/bank-account');
  }
  async saveClientBank(input: ClientBankInput): Promise<ClientBankAccount> {
    return this.authorized('/payment-methods/bank-account', { method: 'PUT', body: JSON.stringify(input) });
  }
  async funding(contractId: string, milestoneId: string, transactionId?: string): Promise<FundingResponse | null> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/' + encodeURIComponent(milestoneId)
      + '/fund' + (transactionId ? '/' + encodeURIComponent(transactionId) : ''));
  }
  async paymentFlow(contractId: string, milestoneId: string): Promise<PaymentFlowTimeline> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/payment-flow');
  }
  async openUnifiedUsdOrder(contractId: string, milestoneId: string, key: string): Promise<PaymentFlowTimeline> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/payment-flow/usd-order',
      { method: 'POST', headers: { 'Idempotency-Key': key } });
  }
  async submitUnifiedUsdOrder(contractId: string, milestoneId: string): Promise<PaymentFlowTimeline> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/payment-flow/usd-order/submit', { method: 'POST' });
  }
  async prepareUnifiedWithdrawal(contractId: string, milestoneId: string): Promise<{
    paymentFlowId: string; kind: 'PAYOUT' | 'REFUND'; buildSessionId: string;
    transactionBase64: string; wallet: string; withdrawalId: string;
    grossUsdc: DecimalValue; feeUsdc: DecimalValue; vndRate: DecimalValue; payoutVnd: DecimalValue;
    quoteExpiresAt: string; simulation: boolean;
  }> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/payment-flow/withdrawal/prepare', { method: 'POST' });
  }
  async submitUnifiedWithdrawal(contractId: string, milestoneId: string,
    buildSessionId: string, transactionBase64: string): Promise<PaymentFlowTimeline> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/payment-flow/withdrawal/submit',
      { method: 'POST', body: JSON.stringify({ buildSessionId, transactionBase64 }) });
  }
  async fund(contractId: string, milestoneId: string, key: string, amount: string, currency: string): Promise<FundingResponse> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/' + encodeURIComponent(milestoneId) + '/fund',
      { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify({ paymentMethodId: 'BANK_ACCOUNT_ON_FILE', expectedAmount: { amount, currency } }) });
  }
  async partnerFunding(contractId: string, milestoneId: string): Promise<FundingResponse | null> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/' + encodeURIComponent(milestoneId) + '/partner-escrow/fund');
  }
  async fundPartner(contractId: string, milestoneId: string, key: string): Promise<FundingResponse> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/' + encodeURIComponent(milestoneId) + '/partner-escrow/fund',
      { method: 'POST', headers: { 'Idempotency-Key': key } });
  }
  async partnerReconciliation(): Promise<{
    partnerBalanceUsd: number | string; ledgerLiabilityUsd: number | string; differenceUsd: number | string;
    matched: boolean; pendingFunding: number; differences: { milestoneId: string; reason: string; amountUsd: number | string }[];
    statementAt: string; simulation: boolean;
  }> { return this.authorized('/admin/partner-reconciliation'); }
  async unifiedReconciliation(): Promise<{
    paymentFlowId: string; jobId: string; contractId: string; milestoneId: string;
    grossUsd: DecimalValue; escrowUsdc: DecimalValue; simulation: boolean;
    usdToClientUsdc: { code: string; status: string; evidenceSource: string; observedAt: string; blocksNextAction: boolean };
    clientUsdcToVault: { code: string; status: string; evidenceSource: string; observedAt: string; blocksNextAction: boolean };
    vaultToRecipient: { code: string; status: string; evidenceSource: string; observedAt: string; blocksNextAction: boolean };
    withdrawalToFiat: { code: string; status: string; evidenceSource: string; observedAt: string; blocksNextAction: boolean };
    reviews?: { boundary: string; decision: string; note: string; adminId: string; reviewedAt: string }[];
  }[]> { return this.authorized('/admin/payment-flows/reconciliation'); }
  async unifiedLedgerSummary(): Promise<{ observedAt: string; flows: number; simulation: boolean;
    currencies: { currency: 'USD' | 'USDC' | 'VND'; unknownSteps: number;
      buckets: { code: string; label: string; amount: DecimalValue; flows: number }[] }[] }> {
    return this.authorized('/admin/payment-flows/summary');
  }
  async cancelExpiredUnifiedFunding(contractId: string, note: string): Promise<unknown> {
    return this.authorized('/admin/contracts/' + encodeURIComponent(contractId) + '/payment-flow/expired-funding-cancel',
      { method: 'POST', body: JSON.stringify({ note }) });
  }
  async reviewUnifiedReconciliation(paymentFlowId: string, boundary: string, decision: string, note: string): Promise<unknown> {
    return this.authorized('/admin/payment-flows/' + encodeURIComponent(paymentFlowId) + '/reconciliation-reviews',
      { method: 'POST', body: JSON.stringify({ boundary, decision, note }) });
  }
  async escrowFunding(contractId: string, milestoneId: string): Promise<EscrowFundingView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/escrow');
  }
  async boundSolanaWallet(): Promise<{ walletAddress: string } | null> {
    return this.authorized('/solana/wallet-link');
  }
  async autoSolanaWallet(): Promise<{ walletAddress: string }> {
    return this.authorized('/solana/wallet-link/auto', { method: 'POST' });
  }
  async signAutoSolanaTransaction(transactionBase64: string): Promise<{ transactionBase64: string }> {
    return this.authorized('/solana/wallet-link/auto/sign',
      { method: 'POST', body: JSON.stringify({ transactionBase64 }) });
  }
  async avalancheStatus(contractId: string): Promise<AvalancheContractView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche');
  }
  async avalancheEnable(contractId: string): Promise<AvalancheContractView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/enable', { method: 'POST' });
  }
  async avalanchePrepare(contractId: string, action: string, input: AvalancheActionInput = {}): Promise<import('./evmWallet').PreparedEvmAction> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/actions/' + encodeURIComponent(action) + '/prepare',
      { method: 'POST', body: JSON.stringify(input) });
  }
  async avalancheExecute(contractId: string, action: string, input: AvalancheActionInput = {}): Promise<AvalancheChainTransaction> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/actions/' + encodeURIComponent(action) + '/execute',
      { method: 'POST', body: JSON.stringify(input) });
  }
  async avalancheRecordTransaction(contractId: string, action: string, txHash: string, input: AvalancheActionInput = {}): Promise<AvalancheChainTransaction> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/actions/' + encodeURIComponent(action) + '/transactions',
      { method: 'POST', body: JSON.stringify({ txHash, input }) });
  }
  async avalancheMutualRefundSignature(contractId: string, body: { authorizationDeadline: number; typedDataDigest: string; signature: string }): Promise<AvalancheContractView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/mutual-refund/signatures',
      { method: 'POST', body: JSON.stringify(body) });
  }
  /** R12: one party's own wallet signature of the shared mutual-settlement typed data for a Disputed escrow. */
  async avalancheMutualSettlementSignature(contractId: string, body: { disputeId: string; releaseToFreelancer: boolean;
    authorizationDeadline: number; typedDataDigest: string; signature: string }): Promise<AvalancheContractView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/mutual-settle/signatures',
      { method: 'POST', body: JSON.stringify(body) });
  }
  async evmWalletCurrent(): Promise<{ walletAddress: string } | null> {
    return this.authorized('/avalanche/wallet-link');
  }
  async evmWalletChallenge(walletAddress: string): Promise<import('./avalancheTypes').EvmWalletChallenge> {
    return this.authorized('/avalanche/wallet-link/challenge', { method: 'POST', body: JSON.stringify({ walletAddress }) });
  }
  async evmWalletVerify(challengeId: string, signature: string): Promise<{ walletAddress: string }> {
    return this.authorized('/avalanche/wallet-link/verify', { method: 'POST', body: JSON.stringify({ challengeId, signature }) });
  }
  async avalancheRefresh(contractId: string): Promise<AvalancheContractView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/avalanche/refresh', { method: 'POST' });
  }
  async avalanchePayout(contractId: string): Promise<import('./avalancheTypes').AvalanchePayoutView | null> {
    return this.authorized('/avalanche/payouts/contracts/' + encodeURIComponent(contractId));
  }
  async avalanchePayoutRequest(contractId: string): Promise<import('./avalancheTypes').AvalanchePayoutRequestResult> {
    return this.authorized('/avalanche/payouts/contracts/' + encodeURIComponent(contractId), { method: 'POST' });
  }
  async avalanchePayoutTransfer(payoutId: string, txHash: string): Promise<import('./avalancheTypes').AvalanchePayoutView> {
    return this.authorized('/avalanche/payouts/' + encodeURIComponent(payoutId) + '/transfer', { method: 'POST', body: JSON.stringify({ txHash }) });
  }
  async avalanchePayoutRefresh(payoutId: string): Promise<import('./avalancheTypes').AvalanchePayoutView> {
    return this.authorized('/avalanche/payouts/' + encodeURIComponent(payoutId) + '/refresh', { method: 'POST' });
  }
  async solanaWalletChallenge(walletAddress: string): Promise<{
    challengeId: string; walletAddress: string; message: string; expiresAt: string;
  }> {
    return this.authorized('/solana/wallet-link/challenge',
      { method: 'POST', body: JSON.stringify({ walletAddress }) });
  }
  async verifySolanaWallet(challengeId: string, signatureBase64: string): Promise<{ walletAddress: string }> {
    return this.authorized('/solana/wallet-link/verify',
      { method: 'POST', body: JSON.stringify({ challengeId, signatureBase64 }) });
  }
  async prepareEscrowFunding(contractId: string, milestoneId: string, walletAddress: string): Promise<EscrowFundingBuild> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/escrow/fund/build',
    { method: 'POST', body: JSON.stringify({ walletAddress }) });
  }
  async submitEscrowFunding(contractId: string, milestoneId: string, buildSessionId: string,
    transactionBase64: string): Promise<EscrowFundingView> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/milestones/'
      + encodeURIComponent(milestoneId) + '/escrow/fund/submit',
    { method: 'POST', body: JSON.stringify({ buildSessionId, transactionBase64 }) });
  }
  async buildEscrowAction(contractId: string, action: string, payload: {
    submission?: SubmissionPayload; review?: ReviewDecision; newDueAt?: string;
    reasonCode?: string; description?: string;
  }): Promise<EscrowActionBuild> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/escrow/actions/'
      + encodeURIComponent(action) + '/build', { method: 'POST', body: JSON.stringify(payload) });
  }
  async submitEscrowAction(contractId: string, intentId: string,
    transactionBase64: string): Promise<EscrowActionStatus> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/escrow/actions/'
      + encodeURIComponent(intentId) + '/submit',
    { method: 'POST', body: JSON.stringify({ transactionBase64 }) });
  }
  async buildMutualRefund(contractId: string): Promise<EscrowMutualRefund> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId)
      + '/escrow/actions/mutual-refund/build', { method: 'POST' });
  }
  async signMutualRefund(contractId: string, intentId: string,
    transactionBase64: string): Promise<EscrowMutualRefund> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId)
      + '/escrow/actions/mutual-refund/' + encodeURIComponent(intentId) + '/client-sign',
    { method: 'POST', body: JSON.stringify({ transactionBase64 }) });
  }
  async pendingMutualRefund(contractId: string): Promise<EscrowMutualRefund | null> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId)
      + '/escrow/actions/mutual-refund/pending');
  }
  async finishMutualRefund(contractId: string, intentId: string,
    transactionBase64: string): Promise<EscrowActionStatus> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId)
      + '/escrow/actions/mutual-refund/' + encodeURIComponent(intentId) + '/finish',
    { method: 'POST', body: JSON.stringify({ transactionBase64 }) });
  }
  async contractSubmissions(contractId: string): Promise<ContractSubmission[]> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/submissions');
  }
  /** R14 item 3: stores a delivery evidence file under the SHA-256 of its bytes (freelancer of the contract only). */
  async uploadEvidenceFile(contractId: string, file: File): Promise<EvidenceFileRef> {
    const body = new FormData();
    body.append('file', file);
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/evidence-files', { method: 'POST', body });
  }
  async downloadEvidenceFile(contractId: string, sha256: string): Promise<Blob> {
    return this.authorizedBlob('/contracts/' + encodeURIComponent(contractId) + '/evidence-files/' + encodeURIComponent(sha256));
  }
  async submitContract(contractId: string, key: string, payload: SubmissionPayload): Promise<ContractSubmission> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/submissions',
      { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify(payload) });
  }
  async decideSubmission(contractId: string, submissionId: string, decision: ReviewDecision): Promise<ContractSubmission> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/submissions/' + encodeURIComponent(submissionId) + '/decisions',
      { method: 'POST', body: JSON.stringify(decision) });
  }

  async settlement(contractId: string): Promise<ContractSettlement | null> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/settlement');
  }

  async dispute(contractId: string): Promise<Dispute | null> {
    return (await this.authorized<Dispute | undefined>('/contracts/' + encodeURIComponent(contractId) + '/disputes')) ?? null;
  }
  async negotiateDispute(contractId: string, disputeId: string,
    outcome: 'RELEASE_TO_FREELANCER' | 'REFUND_TO_CLIENT', reason: string): Promise<Dispute> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/disputes/' + encodeURIComponent(disputeId)
      + '/negotiation', { method: 'POST', body: JSON.stringify({ outcome, reason }) });
  }
  async openDispute(contractId: string, payload: OpenDisputeInput): Promise<Dispute> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/disputes', { method: 'POST', body: JSON.stringify(payload) });
  }
  async appendDisputeEvidence(contractId: string, disputeId: string, key: string, payload: DisputeEvidenceInput[]): Promise<Dispute> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/disputes/' + encodeURIComponent(disputeId) + '/evidence',
      { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify(payload) });
  }
  async adminDisputes(status: DisputeStatus, page: number, size = 20): Promise<SpringPage<Dispute>> {
    return springPage<Dispute>(await this.authorized('/admin/disputes?status=' + encodeURIComponent(status) + '&page=' + page + '&size=' + size));
  }
  async adminDispute(id: string): Promise<AdminDisputeDetail> { return this.authorized('/admin/disputes/' + encodeURIComponent(id)); }

  async ownProfile(): Promise<Profile> { return this.authorized('/profiles/me'); }
  async profile(id: string): Promise<Profile> { return this.authorized('/profiles/' + encodeURIComponent(id)); }
  async patchProfile(input: ProfilePatch): Promise<Profile> {
    const fields = ['version', 'displayName', 'avatarUrl', 'headline', 'bio', 'countryCode', 'languages', 'hourlyRateUsd', 'availability', 'companyName', 'companyWebsite'];
    const body = Object.fromEntries(fields.filter(key => key in input).map(key => [key, input[key as keyof ProfilePatch]]));
    return this.authorized('/profiles/me', { method: 'PATCH', body: JSON.stringify(body) });
  }
  async replaceSkills(version: number, skills: string[]): Promise<Profile> {
    return this.authorized('/profiles/me/skills', { method: 'PUT', body: JSON.stringify({ version, skills }) });
  }
  async portfolio(id: string): Promise<PortfolioItem[]> { return this.authorized('/profiles/' + encodeURIComponent(id) + '/portfolio'); }
  async savePortfolio(input: PortfolioInput, item?: { id: string; version: number }): Promise<PortfolioItem> {
    const { title, description, projectUrl, thumbnailUrl, skills, completedAt, sortOrder } = input;
    return this.authorized('/profiles/me/portfolio' + (item ? '/' + encodeURIComponent(item.id) : ''), {
      method: item ? 'PATCH' : 'POST', body: JSON.stringify({ ...(item ? { version: item.version } : {}), title, description, projectUrl, thumbnailUrl, skills, completedAt, sortOrder }),
    });
  }
  async deletePortfolio(id: string): Promise<void> { return this.authorized('/profiles/me/portfolio/' + encodeURIComponent(id), { method: 'DELETE' }); }
  async contractReviews(id: string): Promise<Review[]> { return this.authorized('/contracts/' + encodeURIComponent(id) + '/reviews'); }
  async submitReview(id: string, input: ReviewInput): Promise<Review> {
    const { overall, dimensions: { communication, requirementsOrQuality, timeliness }, comment } = input;
    return this.authorized('/contracts/' + encodeURIComponent(id) + '/reviews', { method: 'POST', body: JSON.stringify({ overall, dimensions: { communication, requirementsOrQuality, timeliness }, comment }) });
  }
  async publicReviews(id: string, page: number, size = 20): Promise<Review[]> {
    return this.authorized('/profiles/' + encodeURIComponent(id) + '/reviews?page=' + page + '&size=' + size);
  }
  async reportReview(contractId: string, id: string, reason: string): Promise<Review> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/reviews/' + encodeURIComponent(id) + '/reports', { method: 'POST', body: JSON.stringify({ reason }) });
  }
  async reportedReviews(size = 20): Promise<Review[]> { return this.authorized('/admin/reviews/reported?size=' + size); }
  async adminReview(id: string): Promise<AdminReviewDetail> { return this.authorized('/admin/reviews/' + encodeURIComponent(id)); }
  async moderateReview(id: string, action: ModerationAction, reason: string): Promise<Review> {
    return this.authorized('/admin/reviews/' + encodeURIComponent(id) + '/moderation', { method: 'POST', body: JSON.stringify({ action, reason }) });
  }
  async claimDispute(id: string): Promise<Dispute> { return this.authorized('/admin/disputes/' + encodeURIComponent(id) + '/claim', { method: 'POST' }); }
  async resolveDispute(id: string, key: string, payload: DisputeDecision): Promise<Dispute> {
    return this.authorized('/admin/disputes/' + encodeURIComponent(id) + '/resolve',
      { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify(payload) });
  }
  async cancellation(contractId: string): Promise<ContractCancellationRecord | null> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/cancellations');
  }
  async requestCancellation(contractId: string, payload: CancellationRequest): Promise<ContractCancellationRecord> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/cancellations',
      { method: 'POST', body: JSON.stringify(payload) });
  }
  async requestLateRefund(contractId: string): Promise<ContractCancellationRecord> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/cancellations/late-delivery', { method: 'POST' });
  }
  async decideCancellation(contractId: string, cancellationId: string, decision: CancellationDecision): Promise<ContractCancellationRecord> {
    return this.authorized('/contracts/' + encodeURIComponent(contractId) + '/cancellations/' + encodeURIComponent(cancellationId) + '/decisions',
      { method: 'POST', body: JSON.stringify({ decision }) });
  }

  async taxRecords(page: number, size = 10): Promise<Page<TaxRecord>> {
    return serverPage<TaxRecord>(await this.authorized<unknown>('/marketplace/tax-records?page=' + page + '&size=' + size));
  }

  async taxRecord(taxRecordId: string): Promise<TaxRecord> {
    return this.authorized<TaxRecord>('/marketplace/tax-records/' + encodeURIComponent(taxRecordId));
  }

  async taxRecordForJob(jobId: string): Promise<TaxRecord> {
    return this.authorized<TaxRecord>('/marketplace/tax-records/jobs/' + encodeURIComponent(jobId));
  }

  async syncTaxRecord(taxRecordId: string): Promise<TaxRecord> {
    return this.authorized<TaxRecord>('/marketplace/tax-records/' + encodeURIComponent(taxRecordId) + '/sync',
      { method: 'POST' });
  }

  async retryTaxExport(taxRecordId: string): Promise<TaxRecord> {
    return this.authorized<TaxRecord>('/marketplace/tax-records/' + encodeURIComponent(taxRecordId) + '/retry-export',
      { method: 'POST' });
  }

  async notifications(page: number, size = 10): Promise<Page<MarketplaceNotification>> {
    return serverPage<MarketplaceNotification>(
      await this.authorized<unknown>('/notifications?page=' + page + '&size=' + size));
  }

  async markNotificationRead(id: string): Promise<MarketplaceNotification> {
    return this.authorized<MarketplaceNotification>('/notifications/' + encodeURIComponent(id) + '/read',
      { method: 'PATCH' });
  }

  private async authorizedBlob(path: string): Promise<Blob> {
    if (!this.accessToken) throw new ApiError('Phiên đăng nhập đã hết hạn.', 401);
    const request = async (): Promise<Response> => {
      const headers = new Headers({ Authorization: 'Bearer ' + this.accessToken });
      try {
        return await fetch(API_ROOT + path, { headers, credentials: 'include' });
      } catch {
        throw new ApiError('Không thể kết nối Marketplace. Kiểm tra máy chủ và thử lại.', 0);
      }
    };
    let response = await request();
    if (response.status === 401) {
      try {
        await this.restore();
        response = await request();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          this.clear();
          this.onSessionExpired?.();
        }
        throw error;
      }
    }
    if (!response.ok || response.headers.get('content-type')?.includes('application/json')) {
      try {
        await envelope<unknown>(response);
        throw new ApiError('Máy chủ không trả tệp chứng từ hợp lệ.', 0);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          this.clear();
          this.onSessionExpired?.();
        }
        throw error;
      }
    }
    return response.blob();
  }

  async downloadTaxFile(taxRecordId: string, format: 'pdf' | 'xml'): Promise<Blob> {
    return this.authorizedBlob('/marketplace/tax-records/' + encodeURIComponent(taxRecordId) + '/' + format);
  }

}

export const api = new MarketplaceApi();
