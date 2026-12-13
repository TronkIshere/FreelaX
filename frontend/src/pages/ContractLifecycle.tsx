import { adminDisputesShared2Class, adminDisputesShared3Class, adminDisputesSharedClass, authSharedClass, buttonClass, buttonSecondaryClass, contractCancellationShared2Class, contractCancellationSharedClass, contractDisputeSharedClass, feedbackDocumentClass, ledgerBodyClass, ledgerRowClass, metadataClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '@/api/client';
import { ActionGroup, EvidenceDisclosure, FactGrid, SectionHeading } from '@/components/ui/PageBlocks';
import { ContractCancellation, type CancellationState } from './ContractCancellation';
import { ContractDispute } from './ContractDispute';
import { ContractReviews } from './ContractReviews';
import { activeDispute } from '@/lib/disputeContracts';
import { FundingPanel } from './Funding';
import { MutualRefundPanel } from './MutualRefund';
import { AvalancheEscrowPanel, avalancheUiEnabled } from './AvalancheEscrowPanel';
import { connectSolanaWallet, signEscrowTransaction } from '@/api/escrowWallet';
import { avalancheContract, financialCopy, financialMoneyTone, settlementMoneyLabel, settlementNeedsRefresh, settlementStageLabel } from '@/lib/financeStatus';
import { disputeLabel, submissionLabel } from '@/lib/status';
import { attemptScope, clearAttempt, httpsUrl, localInstant, readAttempt, saveAttempt, sha256Hex, smallReview, validateSubmission } from '@/lib/workflowContracts';
import type { Dispute, ContractSettlement, ContractSubmission, ContractSummary, EscrowFundingView, EvidenceFileRef, Job, OpenDisputeInput, Requirement, ReviewDecision, SubmissionPayload, User } from '@/api/types';
import { ArrowRight, ClipboardCheck } from 'lucide-react';

type SubmissionAttempt = { key: string; payload: SubmissionPayload; baselineVersion: number;
  onchainSubmitted?: boolean; onchainHash?: string };
type ReviewAttempt = { submissionId: string; body: ReviewDecision; onchainHash?: string };
type DraftEvidence = Record<string, { selected: boolean; url: string; text: string; file?: EvidenceFileRef }>;
// Presentation only; ContractReviews owns eligibility and the parent supplies participant-derived copy.
export function CompletedReviewCallout({ counterpart }: { counterpart: 'Client' | 'Freelancer' }) {
  return <section className="completed-review-callout grid grid-cols-[70px_minmax(0,_1fr)_auto] items-center gap-6 m-[24px_0_28px] p-6 bg-mint [border-width:2px] border-solid border-ink [border-left-width:8px] [border-left-style:solid] border-l-[color:var(--progress-success)] [box-shadow:4px_4px_0_var(--color-ink)] [&_h2]:text-[27px] [&_h2]:leading-[1.25] [&_h2]:tracking-[-.025em] [&_h2]:m-[8px_0_10px] [&_h2]:wrap-anywhere [&_p]:max-w-[65ch] [&_p]:text-[16px] [&_p]:leading-[1.5] [&_p]:m-0 upto-1100:grid-cols-[64px_minmax(0,_1fr)] upto-1100:gap-[18px_22px] upto-1100:p-[22px] upto-1100:[&_h2]:text-[25px]" aria-labelledby="completed-review-title">
    <div className="relative grid [place-items:center] w-[62px] h-18 [border-width:2px] border-solid border-ink bg-cream [box-shadow:3px_3px_0_var(--color-ink)] [transform:rotate(-2deg)] [&_span]:absolute [&_span]:w-[26px] [&_span]:h-[10px] [&_span]:top-[-6px] [&_span]:right-[9px] [&_span]:[border-width:1px] [&_span]:border-solid [&_span]:border-ink [&_span]:bg-acid [&_span]:[transform:rotate(4deg)] motion-reduce:[transform:none] motion-reduce:[&_span]:[transform:none]" aria-hidden="true"><ClipboardCheck size={34} /><span /></div>
    <div className="min-w-0"><span className="text-[13px] font-[800] tracking-[.035em]">CÔNG VIỆC ĐÃ HOÀN THÀNH</span>
      <h2 id="completed-review-title">Chia sẻ đánh giá về {counterpart}.</h2>
      <p>{counterpart === 'Freelancer' ? 'Marketplace đã xác nhận công việc và giải ngân đủ điều kiện đánh giá. Bạn có thể chia sẻ trải nghiệm làm việc để bổ sung uy tín hợp đồng.' : 'Marketplace đã mở lời mời đánh giá cho hợp đồng đã hoàn tất. Bạn có thể chia sẻ trải nghiệm làm việc với Client.'}</p>
    </div>
    <a className="button [.ku-card_&]:bg-ink [.ku-card_&]:text-cream min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream text-center leading-[1.35] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] inline-flex items-center justify-center gap-3 text-[16px] [text-decoration:none] whitespace-normal [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [&_svg]:shrink-0 [&_svg]:[transition:transform_160ms_ease-out] [&:is(:hover,_:focus-visible)_svg]:[transform:translateX(4px)] upto-1100:col-[2] upto-1100:[justify-self:start] motion-reduce:[&:is(:hover,_:focus-visible)_svg]:[transform:none] motion-reduce:[&_svg]:[transition:none] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" href="#contract-reviews">Đánh giá {counterpart}<ArrowRight size={20} aria-hidden="true" /></a>
  </section>;
}
const errorText = (cause: unknown) => cause instanceof ApiError && cause.code === 4026 ? 'Lần gửi trước có xung đột nội dung. Đối chiếu lại lịch sử; không đổi payload hoặc key.'
  : cause instanceof ApiError && cause.status === 409 ? 'Trạng thái đã thay đổi. Đang tải lại bản mới nhất trước khi tiếp tục.'
  : 'Chưa xác nhận được thao tác. Hãy đối chiếu trạng thái từ Marketplace trước khi thử lại.';

function ExternalEvidence({ url }: { url: string | null }) {
  const safe = url ? httpsUrl(url) : null;
  if (!safe) return url ? <p>Liên kết không có định dạng HTTPS an toàn.</p> : null;
  return <div className={contractDisputeSharedClass}><span className="wrap-anywhere">{safe.hostname} · {safe.href}</span><a href={safe.href} target="_blank" rel="noopener noreferrer">Mở bằng chứng ↗</a></div>;
}
/** R14 item 3: downloads a stored evidence file and recomputes its SHA-256 against the hash recorded in the submission. */
export function EvidenceFileCheck({ contractId, sha256 }: { contractId: string; sha256: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'match' | 'mismatch' | 'error'>('idle');
  async function check() {
    setState('busy');
    try {
      const blob = await api.downloadEvidenceFile(contractId, sha256);
      const actual = await sha256Hex(blob);
      setState(actual === sha256 ? 'match' : 'mismatch');
      if (actual === sha256 && typeof URL.createObjectURL === 'function') {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = 'evidence-' + sha256.slice(0, 12);
        link.click(); URL.revokeObjectURL(link.href);
      }
    } catch { setState('error'); }
  }
  return <div className="evidence-file">
    <span className={metadataClass}>Tệp bằng chứng · SHA-256 <code>{sha256.slice(0, 16)}…</code></span>
    <button type="button" className="secondary" disabled={state === 'busy'} onClick={check}>Tải và kiểm tra hash</button>
    {state === 'match' && <p role="status">Nội dung khớp với hash đã ghi nhận.</p>}
    {state === 'mismatch' && <p role="alert">Cảnh báo: nội dung tải về KHÔNG khớp với hash đã ghi nhận.</p>}
    {state === 'error' && <p role="alert">Chưa tải được tệp bằng chứng.</p>}
  </div>;
}
function EvidenceRecord({ submission, contract }: { submission: ContractSubmission; contract: ContractSummary }) {
  return <>
    {submission.reviewerFeedback && <section className={feedbackDocumentClass} aria-label={'Phản hồi cho bản #' + submission.version}>
      <SectionHeading title="Phản hồi Client" level={3} /><p>{submission.reviewerFeedback}</p>
      {[...(submission.reviewDeliverableIds || []), ...(submission.reviewCriterionIds || [])].map(id => <p className={metadataClass} key={id}>Liên quan: {[...contract.deliverables, ...contract.acceptanceCriteria].find(r => r.id === id)?.title || [...contract.deliverables, ...contract.acceptanceCriteria].find(r => r.id === id)?.description || 'Yêu cầu trong hợp đồng'}</p>)}
    </section>}
    <p className={contractCancellationSharedClass}>{submission.summary}</p>
    {(['deliverables', 'acceptanceEvidence'] as const).map(kind => submission[kind]?.length > 0 && <section className="evidence-record [&>div]:py-4 [&>div]:px-0 [&>div]:[border-bottom-width:1px] [&>div]:[border-bottom-style:solid] [&>div]:border-b-line [&>div]:wrap-anywhere [&_p]:whitespace-pre-wrap [&_p]:max-w-[var(--content-measure)]" key={kind}>
      <SectionHeading level={3} title={kind === 'deliverables' ? 'Sản phẩm bàn giao' : 'Bằng chứng nghiệm thu'} />
      {submission[kind].map(item => <div key={item.requirementId}>
        <strong>{(kind === 'deliverables' ? contract.deliverables : contract.acceptanceCriteria).find(r => r.id === item.requirementId)?.title || (kind === 'deliverables' ? contract.deliverables : contract.acceptanceCriteria).find(r => r.id === item.requirementId)?.description || 'Bằng chứng trong hợp đồng'}</strong>
        {item.description && <p>{item.description}</p>}<ExternalEvidence url={item.url} />
        {item.contentSha256 ? <EvidenceFileCheck contractId={contract.id} sha256={item.contentSha256} /> : <p className={metadataClass}>Chỉ có URL</p>}
      </div>)}
    </section>)}
    <p className={metadataClass}>Gửi {localInstant(submission.submittedAt)}{submission.submittedLate && ' · Nộp muộn'}{submission.reviewedAutomatically && ' · Máy chủ tự động duyệt'}</p>
  </>;
}

export function ReviewTiming({ submission, contract, now }: { submission: ContractSubmission; contract: ContractSummary; now: number }) {
  let small: boolean | null = null; try { small = smallReview(contract.amount); } catch { /* No fabricated policy when amount is invalid. */ }
  const due = submission.reviewDueAt ? new Date(submission.reviewDueAt).getTime() : NaN;
  const remaining = due - now;
  return <section className="review-timing py-3 px-0 [border-top-width:1px] [border-top-style:solid] border-t-line [&_p]:max-w-[var(--content-measure)]" aria-label="Thời hạn review">
    {submission.reviewDueAt && <p>Hạn nghiệm thu: <time dateTime={submission.reviewDueAt}>{localInstant(submission.reviewDueAt)}</time></p>}
    {submission.reviewGraceDueAt && <p>Hạn gia hạn: <time dateTime={submission.reviewGraceDueAt}>{localInstant(submission.reviewGraceDueAt)}</time></p>}
    {submission.status === 'SUBMITTED' && <>
      <p className={metadataClass}>Cửa sổ review hợp đồng: {contract.reviewWindowHours} giờ. {contract.paymentRail === 'UNIFIED_USDC_PAYOUT'
        ? 'Hết hạn mà Client chưa quyết định thì tự duyệt và giải ngân USDC; không gia hạn thêm.'
        : small === null ? '' : small ? 'Đủ điều kiện tự duyệt tại hạn review.' : 'Trên 500 USD: thêm 24 giờ gia hạn theo máy chủ.'}</p>
      {Number.isFinite(due) && <p role="status">{remaining > 0 ? 'Còn ' + Math.ceil(remaining / 60000) + ' phút đến hạn review' : 'Đang chờ máy chủ xử lý'}</p>}
    </>}
  </section>;
}

export function ContractLifecycle({ job, user, onJobUpdated, children, footer }: {
  job: Job; user: User; onJobUpdated: (job: Job) => void; children?: ReactNode; footer?: ReactNode;
}) {
  const contract = job.contract!;
  const client = user.userType === 'CLIENT' && job.clientUserId === user.id;
  const freelancer = user.userType === 'FREELANCER' && job.freelancerId === user.id;
  // Unified contracts hold USDC in the same Solana vault, so work actions are wallet-signed escrow actions.
  const escrowRail = contract.paymentRail === 'SOLANA_ESCROW' || contract.paymentRail === 'UNIFIED_USDC_PAYOUT';
  // Avalanche rail: funding and release run through the Avalanche escrow panel; the legacy bank funding and settlement
  // sections would show records that never exist for this contract.
  const avalancheRail = avalancheContract(job);
  const scope = attemptScope('submit', user.id, contract.id, contract.milestoneId || 'missing');
  const escrowReviewScope = attemptScope('escrow-review', user.id, contract.id,
    contract.milestoneId || 'missing');
  const [list, setList] = useState<ContractSubmission[]>([]);
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [disputeBusy, setDisputeBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState('');
  const [deliverables, setDeliverables] = useState<DraftEvidence>({});
  const [acceptance, setAcceptance] = useState<DraftEvidence>({});
  const [pending, setPending] = useState<SubmissionAttempt | null>(null);
  const [decision, setDecision] = useState<ReviewDecision['decision'] | null>(null);
  const [reviewAttempt, setReviewAttempt] = useState<ReviewAttempt | null>(null);
  const [feedback, setFeedback] = useState('');
  const [criterionIds, setCriterionIds] = useState<string[]>([]);
  const [deliverableIds, setDeliverableIds] = useState<string[]>([]);
  const [reason, setReason] = useState('QUALITY');
  const [description, setDescription] = useState('');
  const [decisionUncertain, setDecisionUncertain] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [extensionDue, setExtensionDue] = useState('');
  const [cancellation, setCancellation] = useState<CancellationState>({ record: null, ready: false, busy: false, uncertain: false });
  const [fundingBusy, setFundingBusy] = useState(false);
  const [settlement, setSettlement] = useState<ContractSettlement | null>(null);
  const [escrowView, setEscrowView] = useState<EscrowFundingView | null>(null);
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [settlementError, setSettlementError] = useState('');
  const [settlementTick, setSettlementTick] = useState(0);
  const [settlementAttempt, setSettlementAttempt] = useState(0);
  const reviewScope = job.id + ':' + contract.id + ':' + user.id;
  const [reviewEntry, setReviewEntry] = useState<{ scope: string; available: boolean } | null>(null);
  const onReviewOpportunityChange = useCallback((available: boolean) => {
    setReviewEntry(previous => previous?.scope === reviewScope && previous.available === available ? previous : { scope: reviewScope, available });
  }, [reviewScope]);
  const lock = useRef(false);
  const alive = useRef(true);
  const recovery = useRef<SubmissionAttempt | null>(null);
  const syncing = useRef<Promise<void> | null>(null);
  const latest = list[0];
  const disputed = activeDispute(dispute) || (!dispute && (contract.status === 'DISPUTED' || contract.milestoneStatus === 'DISPUTED'));
  const releaseRelevant = dispute?.status === 'DECISION_PENDING_RELEASE' || dispute?.status === 'RESOLVED_RELEASE' || contract.milestoneStatus === 'RELEASE_PENDING' || contract.milestoneStatus === 'RELEASED' || contract.status === 'COMPLETED' || latest?.status === 'APPROVED';
  const releaseConfirmed = settlement?.moneyStatus === 'SUCCEEDED';
  const releaseFailed = settlement?.moneyStatus === 'FAILED' && !settlement.retryable;
  const completed = contract.status === 'COMPLETED' || contract.milestoneStatus === 'RELEASED' || job.status === 'COMPLETED';
  const releasedPending = releaseRelevant && !releaseConfirmed && !completed;
  const refundPending = dispute?.status === 'DECISION_PENDING_REFUND' || contract.milestoneStatus === 'REFUND_PENDING' || cancellation.record?.cancellationStatus === 'REFUND_PENDING';
  const cancelled = contract.status === 'CANCELLED' || job.status === 'CANCELLED' || cancellation.record?.cancellationStatus === 'CANCELLED';
  const workAllowed = (escrowRail || cancellation.ready) && !cancellation.busy && !cancellation.uncertain && !refundPending && !cancelled && !fundingBusy && !disputeBusy && !dispute;
  const canSubmit = freelancer && workAllowed && verified && !disputed && !releaseRelevant && !loading &&
    ['ACTIVE', 'REVISION'].includes(contract.status) && ['FUNDED', 'IN_PROGRESS'].includes(contract.milestoneStatus || '') &&
    ['IN_PROGRESS', 'REVISION_REQUESTED'].includes(job.status) && (!latest || latest.status === 'REVISION_REQUESTED') &&
    (!escrowRail || !!pending?.onchainHash && escrowView?.status === 'Submitted'
      || (escrowView?.status === 'Funded' || escrowView?.status === 'Revision')
        && (contract.status === 'REVISION' || !!escrowView?.deliveryDueAt
          && now <= Number(escrowView.deliveryDueAt) * 1000));
  const canReview = client && workAllowed && verified && !disputed && !releaseRelevant && !loading && !decisionUncertain && latest?.status === 'SUBMITTED' && contract.status === 'UNDER_REVIEW' && contract.milestoneStatus === 'SUBMITTED'
    && (!escrowRail || reviewAttempt?.submissionId === latest.id
      || escrowView?.status === 'Submitted' && !!escrowView.reviewDueAt
        && now < Number(escrowView.reviewDueAt) * 1000);
  const revisionAvailable = contract.revisionsUsed < contract.maxRevisions;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!escrowRail || !client) return;
    try {
      const saved = readAttempt<ReviewAttempt>(escrowReviewScope);
      if (saved?.submissionId && saved.body?.decision) setReviewAttempt(saved);
    } catch { setError('Không đọc được lần duyệt ký quỹ trước.'); }
  }, [escrowRail, client, escrowReviewScope]);
  useEffect(() => {
    if (!escrowRail) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [escrowRail]);
  // Before the Client signs funding no escrow record exists yet (404): that is "no vault", not a failure.
  const readEscrow = () => escrowRail && contract.milestoneId
    ? api.escrowFunding(contract.id, contract.milestoneId)
      .catch(cause => cause instanceof ApiError && cause.status === 404 ? null : Promise.reject(cause))
    : Promise.resolve(null);
  useEffect(() => {
    if (!client && !freelancer) { setLoading(false); return; }
    let active = true;
    setLoading(true); setError('');
    (async () => {
      const saved = freelancer ? readAttempt<SubmissionAttempt>(scope) : null;
      if (saved && (!saved.key || !saved.payload || !Number.isInteger(saved.baselineVersion))) throw new Error();
      recovery.current = saved; setPending(saved);
      const [returned, currentDispute, chain] = await Promise.all([api.contractSubmissions(contract.id), api.dispute(contract.id),
        readEscrow()]);
      if (!active) return;
      const ordered = [...returned].sort((a, b) => b.version - a.version); setList(ordered); setDispute(currentDispute); setEscrowView(chain); setVerified(true);
      if (saved && (ordered[0]?.version || 0) > saved.baselineVersion) { clearAttempt(scope); recovery.current = null; setPending(null); const fresh = await api.job(job.id); if (active) onJobUpdated(fresh); }
    })().catch(() => { if (active) setError('Không thể đối chiếu lịch sử hoặc lần gửi trước. Hãy tải lại.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [contract.id, contract.milestoneId, escrowRail, scope, client, freelancer, job.id]);

  const synchronize = useCallback((): Promise<void> => {
    if (syncing.current) return syncing.current;
    const work = (async () => {
      const [fresh, returned, currentDispute, chain] = await Promise.all([api.job(job.id), api.contractSubmissions(contract.id), api.dispute(contract.id),
        readEscrow()]);
      if (!alive.current) return;
      const ordered = [...returned].sort((a, b) => b.version - a.version);
      setList(ordered); setDispute(currentDispute); setEscrowView(chain); setVerified(true); onJobUpdated(fresh);
      if (!escrowRail || ordered[0]?.status !== 'SUBMITTED') setDecision(null);
      if (escrowRail && ordered[0]?.status !== 'SUBMITTED') {
        clearAttempt(escrowReviewScope); setReviewAttempt(null);
      }
      setDecisionUncertain(false);
      if (recovery.current && (ordered[0]?.version || 0) > recovery.current.baselineVersion) { clearAttempt(scope); recovery.current = null; setPending(null); }
    })().catch(cause => { if (alive.current) setVerified(false); throw cause; }).finally(() => { syncing.current = null; });
    syncing.current = work; return work;
  }, [contract.id, contract.milestoneId, escrowRail, escrowReviewScope, job.id, scope, onJobUpdated]);

  async function signedEscrowAction(action: string, payload: {
    submission?: SubmissionPayload; review?: ReviewDecision; newDueAt?: string;
    reasonCode?: string; description?: string;
  }, expectedStatus: string, onSubmitted?: () => void,
  verified?: (state: EscrowFundingView) => boolean,
  onBuilt?: (hash: string | null) => void): Promise<EscrowFundingView> {
    if (!contract.milestoneId) throw new Error('Thiếu Milestone ID.');
    const built = await api.buildEscrowAction(contract.id, action, payload);
    onBuilt?.(built.payloadHash);
    const connected = await connectSolanaWallet();
    if (connected.address !== built.actorWallet) throw new Error('Ví kết nối không khớp ví đã đăng ký cho hợp đồng.');
    const signed = await signEscrowTransaction(connected.wallet, built.transactionBase64);
    await api.submitEscrowAction(contract.id, built.intentId, signed);
    onSubmitted?.();
    for (let attempt = 0; attempt < 8; attempt++) {
      const state = await api.escrowFunding(contract.id, contract.milestoneId);
      if (state.status === expectedStatus && (!verified || verified(state))) { setEscrowView(state); return state; }
      await new Promise(resolve => window.setTimeout(resolve, 1500));
    }
    throw new Error('Giao dịch đã gửi nhưng chain chưa xác nhận trạng thái. Hãy đối soát trước khi thử lại.');
  }
  async function openEscrowDispute(input: OpenDisputeInput) {
    if (!contract.milestoneId) throw new Error('Thiếu Milestone ID.');
    const current = await api.escrowFunding(contract.id, contract.milestoneId);
    if (current.status === 'Disputed') return;
    await signedEscrowAction('open-dispute', {
      reasonCode: input.reasonCode, description: input.description,
    }, 'Disputed');
  }
  async function requestExtension() {
    if (lock.current || !freelancer || !escrowRail || !contract.deliveryDueAt) return;
    const seconds = Math.floor(new Date(extensionDue).getTime() / 1000);
    const original = Math.floor(new Date(contract.deliveryDueAt).getTime() / 1000);
    if (!Number.isFinite(seconds) || seconds <= original || seconds > original + 7 * 86400) {
      setError('Hạn gia hạn phải sau hạn gốc và không quá 7 ngày.'); return;
    }
    lock.current = true; setBusy(true); setError('');
    try {
      await signedEscrowAction('request-extension', { newDueAt: String(seconds) }, 'Funded',
        undefined, state => state.requestedDeliveryDueAt === String(seconds));
      setNotice('Đã ghi nhận yêu cầu gia hạn; đang chờ Client chấp thuận.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : errorText(cause)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function approveExtension() {
    if (lock.current || !client || !escrowRail) return;
    lock.current = true; setBusy(true); setError('');
    try {
      await signedEscrowAction('approve-extension', {}, 'Funded', undefined,
        state => state.extensionUsed);
      setNotice('Đã chấp thuận hạn mới.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : errorText(cause)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function claimEscrow() {
    if (lock.current || !freelancer || !escrowRail) return;
    lock.current = true; setBusy(true); setError('');
    try {
      await signedEscrowAction('claim', {}, 'Released');
      setNotice('Đã gửi khoản thanh toán; đang xác nhận trạng thái công việc.');
      await synchronize();
    } catch (cause) { setError(cause instanceof Error ? cause.message : errorText(cause)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function refresh() {
    if (lock.current) return;
    setBusy(true);
    try { await synchronize(); if (alive.current) setError(''); }
    catch { if (alive.current) setError('Không tải lại được trạng thái. Chưa gửi thao tác mới.'); }
    finally { if (alive.current) setBusy(false); }
  }
  useEffect(() => {
    if (!client && !freelancer) return;
    let active = true;
    const refetch = () => {
      if (lock.current || document.visibilityState === 'hidden') return;
      void synchronize().catch(() => { if (active) setError('Chưa đối chiếu được hồ sơ tranh chấp. Hãy tải lại trước khi thao tác.'); });
    };
    const event = (value: Event) => { if ((value as CustomEvent<{ jobId: string }>).detail?.jobId === job.id) refetch(); };
    const timer = dispute && ['OPEN', 'UNDER_REVIEW', 'DECISION_PENDING_RELEASE', 'DECISION_PENDING_REFUND'].includes(dispute.status) ? window.setInterval(refetch, 30000) : null;
    window.addEventListener('focus', refetch); window.addEventListener('freelax:review-update', event);
    return () => { active = false; if (timer) clearInterval(timer); window.removeEventListener('focus', refetch); window.removeEventListener('freelax:review-update', event); };
  }, [client, freelancer, dispute?.status, synchronize, job.id]);
  useEffect(() => {
    if (latest?.status !== 'SUBMITTED' || disputed || releasedPending) return;
    let active = true; let inFlight = false; let lastFetch = 0;
    const reached = new Set<string>();
    async function refetch() {
      if (inFlight || lock.current || Date.now() - lastFetch < 3000) return;
      inFlight = true; lastFetch = Date.now();
      try { await synchronize(); } catch { if (active) setError('Chưa cập nhật được review từ máy chủ.'); }
      finally { inFlight = false; }
    }
    const clock = window.setInterval(() => {
      const time = Date.now(); setNow(time);
      for (const boundary of [latest.reviewDueAt, latest.reviewGraceDueAt]) {
        if (boundary && new Date(boundary).getTime() <= time && !reached.has(boundary)) { reached.add(boundary); void refetch(); }
      }
    }, 1000);
    const poll = window.setInterval(() => { if (document.visibilityState !== 'hidden' && latest.reviewDueAt && Date.now() >= new Date(latest.reviewDueAt).getTime()) void refetch(); }, 30000);
    const focus = () => { setNow(Date.now()); void refetch(); };
    const notification = (event: Event) => { if ((event as CustomEvent<{ jobId: string }>).detail?.jobId === job.id) void refetch(); };
    window.addEventListener('focus', focus); window.addEventListener('freelax:review-update', notification);
    return () => { active = false; clearInterval(clock); clearInterval(poll); window.removeEventListener('focus', focus); window.removeEventListener('freelax:review-update', notification); };
  }, [latest?.id, latest?.status, latest?.reviewDueAt, latest?.reviewGraceDueAt, disputed, releasedPending, synchronize, job.id]);

  useEffect(() => {
    if ((!client && !freelancer) || !releaseRelevant) return;
    let active = true;
    setSettlementLoading(true);
    api.settlement(contract.id).then(async value => {
      if (!active) return;
      setSettlement(value); setSettlementError('');
      if (value?.moneyStatus === 'SUCCEEDED' && !completed) await synchronize();
    }).catch(() => { if (active) setSettlementError('Chưa đối chiếu đầy đủ giải ngân/workflow; không suy ra kết quả từ nạp tiền hoặc checkout.'); })
      .finally(() => { if (active) setSettlementLoading(false); });
    return () => { active = false; };
  }, [client, freelancer, contract.id, contract.status, contract.milestoneStatus, releaseRelevant, completed, settlementAttempt, synchronize]);

  useEffect(() => {
    if ((!client && !freelancer) || !releaseRelevant || settlementLoading || (!settlementError && !settlementNeedsRefresh(settlement))) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      if (document.visibilityState !== 'hidden' && !lock.current) {
        try {
          const value = await api.settlement(contract.id);
          if (!active) return;
          setSettlement(value); setSettlementError('');
          await synchronize();
        } catch { if (active) setSettlementError('Chưa cập nhật được giải ngân. Giữ bằng chứng đã xác nhận và tiếp tục đối soát.'); }
      }
      if (active) setSettlementTick(value => value + 1);
    }, 30000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [client, freelancer, releaseRelevant, settlement, settlementError, settlementLoading, settlementTick, contract.id, synchronize]);

  function payload(): SubmissionPayload {
    return { summary: summary.trim(),
      deliverables: contract.deliverables.filter(r => deliverables[r.id]?.selected).map(r => ({ requirementId: r.id, url: deliverables[r.id].url.trim(), description: deliverables[r.id].text.trim(),
        ...(deliverables[r.id].file ? { contentSha256: deliverables[r.id].file!.sha256 } : {}) })),
      acceptanceEvidence: contract.acceptanceCriteria.filter(r => acceptance[r.id]?.selected).map(r => ({ criterionId: r.id, url: acceptance[r.id].url.trim(), note: acceptance[r.id].text.trim(),
        ...(acceptance[r.id].file ? { contentSha256: acceptance[r.id].file!.sha256 } : {}) })) };
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (lock.current || !canSubmit) return;
    const value = recovery.current?.payload || payload();
    const invalid = validateSubmission(value, contract); if (invalid) { setError(invalid); return; }
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      if (recovery.current) {
        await synchronize();
        if (!recovery.current) { setNotice('Bản bàn giao đã được máy chủ ghi nhận.'); return; }
      }
      const saved = recovery.current || { key: crypto.randomUUID(), payload: value, baselineVersion: latest?.version || 0 };
      saveAttempt(scope, saved); recovery.current = saved; setPending(saved);
      if (escrowRail && !saved.onchainSubmitted) {
        const current = saved.onchainHash && contract.milestoneId
          ? await api.escrowFunding(contract.id, contract.milestoneId) : null;
        if (current?.status === 'Submitted' && current.submissionHash === saved.onchainHash
            && current.submissionCount === saved.baselineVersion + 1) {
          saved.onchainSubmitted = true; saveAttempt(scope, saved); recovery.current = saved;
        } else {
          await signedEscrowAction('submit', { submission: saved.payload }, 'Submitted', () => {
            saved.onchainSubmitted = true; saveAttempt(scope, saved); recovery.current = saved;
          }, undefined, hash => {
            if (hash) { saved.onchainHash = hash; saveAttempt(scope, saved); recovery.current = saved; }
          });
        }
      }
      const returned = await api.submitContract(contract.id, saved.key, saved.payload);
      if (!alive.current) return;
      clearAttempt(scope); recovery.current = null; setPending(null);
      setList(current => [returned, ...current.filter(item => item.id !== returned.id)].sort((a, b) => b.version - a.version));
      setSummary(''); setDeliverables({}); setAcceptance({}); setNotice('Đã ghi nhận bàn giao #' + returned.version + '.');
      await synchronize();
    } catch (cause) {
      if (alive.current) setError(errorText(cause));
      try { await synchronize(); } catch { /* Retain key and exact payload; no automatic repost. */ }
      if (cause instanceof ApiError && cause.status !== 0 && cause.status < 500 && cause.code !== 4026) {
        clearAttempt(scope); recovery.current = null; if (alive.current) setPending(null);
      }
    } finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  async function decide(event: React.FormEvent) {
    event.preventDefault(); if (lock.current || !canReview || !latest || (!decision && !reviewAttempt)) return;
    let body: ReviewDecision;
    if (reviewAttempt) {
      if (reviewAttempt.submissionId !== latest.id) { setError('Bản bàn giao đã thay đổi. Hãy đối soát lại.'); return; }
      body = reviewAttempt.body;
    } else if (decision === 'REQUEST_REVISION') {
      if (!revisionAvailable || !feedback.trim() || feedback.length > 10000 || (!criterionIds.length && !deliverableIds.length)) { setError('Cần phản hồi và ít nhất một tiêu chí hoặc sản phẩm liên quan trong số lượt sửa còn lại.'); return; }
      body = { decision, feedback: feedback.trim(), criterionIds, deliverableIds };
    } else if (decision === 'OPEN_DISPUTE') {
      if (!reason.trim() || reason.length > 60 || !description.trim() || description.length > 2000) { setError('Cần mã lý do (tối đa 60 ký tự) và mô tả (tối đa 2.000 ký tự).'); return; }
      body = { decision, reasonCode: reason.trim(), description: description.trim() };
    } else body = { decision: 'APPROVE' };
    lock.current = true; setBusy(true); setError(''); setDecisionUncertain(true);
    try {
      if (escrowRail) {
        const saved = reviewAttempt || { submissionId: latest.id, body };
        if (!reviewAttempt) { saveAttempt(escrowReviewScope, saved); setReviewAttempt(saved); }
        const expected = body.decision === 'APPROVE' ? 'Released'
          : body.decision === 'REQUEST_REVISION' ? 'Revision' : 'Disputed';
        const action = body.decision === 'APPROVE' ? 'release'
          : body.decision === 'REQUEST_REVISION' ? 'request-revision' : 'review-dispute';
        const current = contract.milestoneId
          ? await api.escrowFunding(contract.id, contract.milestoneId) : null;
        if (current?.status !== expected) await signedEscrowAction(action, { review: body }, expected,
          undefined, undefined, hash => {
            if (hash) { saved.onchainHash = hash; saveAttempt(escrowReviewScope, saved); setReviewAttempt(saved); }
          });
        else if (body.decision === 'OPEN_DISPUTE' && saved.onchainHash
            && current.disputeHash !== saved.onchainHash) {
          throw new Error('Nội dung tranh chấp khác lần gửi trước.');
        }
      }
      const returned = await api.decideSubmission(contract.id, latest.id, body);
      if (escrowRail) { clearAttempt(escrowReviewScope); setReviewAttempt(null); }
      if (alive.current) { setList(current => [returned, ...current.filter(s => s.id !== returned.id)]); setNotice('Đã ghi nhận quyết định từ máy chủ.'); }
      await synchronize();
    } catch (cause) { if (alive.current) setError(errorText(cause)); try { await synchronize(); } catch { /* Keep stale decisions disabled until state can be read. */ } }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  function evidenceInputs(title: string, items: Requirement[], draft: DraftEvidence, setDraft: (value: DraftEvidence) => void) {
    return <fieldset><legend>{title}</legend>{items.map(item => {
      const value = draft[item.id] || { selected: false, url: '', text: '' };
      const update = (patch: Partial<typeof value>) => setDraft({ ...draft, [item.id]: { ...value, ...patch } });
      return <div className="evidence-input [&_input:not([type=checkbox])]:w-full [&_input:not([type=checkbox])]:min-w-0 [&_input:not([type=checkbox])]:p-3 [&_input:not([type=checkbox])]:[border-width:2px] [&_input:not([type=checkbox])]:border-solid [&_input:not([type=checkbox])]:border-ink [&_input:not([type=checkbox])]:bg-cream [&_input:not([type=checkbox])]:text-ink [&_input:not([type=checkbox])]:[font:inherit] grid gap-3 mb-4" key={item.id}><label className={adminDisputesShared3Class}><input type="checkbox" checked={value.selected} disabled={busy || !!pending} onChange={e => update({ selected: e.target.checked })} />{item.title || item.description}</label>
        {value.selected && <><label>URL HTTPS<input type="url" maxLength={2048} value={value.url} disabled={busy || !!pending} onChange={e => update({ url: e.target.value })} /></label>
          <label>Tệp bằng chứng (tùy chọn: PDF, PNG, JPEG, ZIP, TXT, tối đa 5 MB; lưu theo SHA-256 của nội dung)<input type="file" accept=".pdf,.png,.jpg,.jpeg,.zip,.txt" disabled={busy || !!pending} onChange={async e => {
            const file = e.target.files?.[0];
            if (!file) { update({ file: undefined }); return; }
            try { update({ file: await api.uploadEvidenceFile(contract.id, file) }); } catch { setError('Chưa tải được tệp bằng chứng. Kiểm tra loại và kích thước tệp.'); }
          }} /></label>
          {value.file && <p className={metadataClass}>Đã lưu {value.file.fileName} · SHA-256 <code>{value.file.sha256.slice(0, 16)}…</code></p>}<label>{title === 'Sản phẩm bàn giao' ? 'Mô tả' : 'Ghi chú nghiệm thu'}<textarea maxLength={2000} value={value.text} disabled={busy || !!pending} onChange={e => update({ text: e.target.value })} /></label></>}
      </div>;
    })}</fieldset>;
  }
  if (!client && !freelancer) return null;
  const next = dispute && !activeDispute(dispute) ? disputeLabel(dispute.status)
    : cancelled ? cancellation.record?.refundStatus === 'SUCCEEDED' ? 'Hợp đồng đã hủy; hoàn tiền đã xác nhận' : 'Hợp đồng đã hủy'
    : refundPending ? 'Đang đối soát hoàn tiền; chưa hủy cuối cùng'
    : cancellation.busy ? 'Đang ghi nhận thao tác hủy hợp đồng'
    : cancellation.uncertain ? 'Đang đối soát ý định hủy; chưa gửi thao tác khác'
    : disputed ? 'Đang chờ Admin xử lý'
    : releaseConfirmed ? settlement.simulation ? 'Đã xác nhận giải ngân mô phỏng' : 'Đã xác nhận giải ngân'
    : completed ? 'Phần việc đã hoàn tất theo Marketplace'
    : releaseFailed ? 'Phần việc đã duyệt; giải ngân cần xử lý lỗi'
    : releasedPending ? 'Đã duyệt; đang đối soát giải ngân'
    : !cancellation.ready ? 'Đang đối soát trạng thái hợp đồng'
    : job.status === 'AWAITING_PAYMENT' ? client ? 'Cần bạn nạp tiền cho hợp đồng' : 'Đang chờ Client hoàn tất nạp tiền'
    : canSubmit ? job.status === 'REVISION_REQUESTED' ? 'Bạn cần chỉnh sửa theo phản hồi' : 'Đến lượt bạn bàn giao công việc'
    : canReview ? 'Cần bạn duyệt bàn giao' : contract.status === 'REVISION' ? 'Đang chờ Freelancer gửi bản sửa'
    : contract.status === 'UNDER_REVIEW' ? 'Đang chờ Client phản hồi' : 'Đang chờ Freelancer bàn giao';
  return <div className={'lifecycle min-w-0 mt-4 [&_:is(#latest-submission,_#work-primary-action)]:[scroll-margin-top:--spacing(6)] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-width:3px] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-style:solid] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:outline-cobalt [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-offset:3px] lifecycle-' + (disputed || refundPending ? 'revision' : releaseRelevant || cancelled ? 'complete' : contract.status === 'REVISION' ? 'revision' : contract.status === 'UNDER_REVIEW' ? 'review' : 'working') +
    (releasedPending ? ' lifecycle-money-' + (settlementError && !settlement ? 'error' : financialMoneyTone(settlement?.moneyStatus)) : '')}>
    <section className="ownership-band flex justify-between flex-wrap items-center gap-y-3 gap-x-6 p-4 bg-pale-mint [.lifecycle-review_&]:bg-pale-vermilion [.lifecycle-revision_&]:[border-top-width:4px] [.lifecycle-revision_&]:[border-top-style:solid] [.lifecycle-revision_&]:border-t-acid [.lifecycle-revision_&]:pt-3 [.lifecycle-revision_&]:bg-cream [.lifecycle-complete_&]:bg-pale-mint [&>div]:min-w-0 [&_h2]:m-0 [&_h2]:text-subsection [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:wrap-anywhere [&_p]:max-w-[var(--content-measure)] [&_p]:mt-2 [&_p]:mx-0 [&_p]:mb-0 [&_p]:text-[14px] upto-780:items-start upto-780:flex-col upto-780:gap-[9px] [.lifecycle-money-pending_&]:bg-cream [.lifecycle-money-pending_&]:[border-top-width:4px] [.lifecycle-money-pending_&]:[border-top-style:solid] [.lifecycle-money-pending_&]:border-t-acid [.lifecycle-money-active_&]:bg-cream [.lifecycle-money-active_&]:[border-top-width:4px] [.lifecycle-money-active_&]:[border-top-style:solid] [.lifecycle-money-active_&]:border-t-acid [.lifecycle-money-error_&]:bg-cream [.lifecycle-money-error_&]:[border-top-width:4px] [.lifecycle-money-error_&]:[border-top-style:solid] [.lifecycle-money-error_&]:border-t-vermilion" aria-label="Lượt thực hiện"><h2>{next}</h2><ActionGroup>
      {canSubmit && <a className={adminDisputesShared2Class} href="#work-primary-action">{job.status === 'REVISION_REQUESTED' ? 'Soạn bản sửa ↓' : 'Soạn bàn giao ↓'}</a>}
      {latest && <a className={adminDisputesShared2Class} href="#latest-submission">{latest.reviewerFeedback && contract.status === 'REVISION' ? 'Xem phản hồi ↓' : 'Xem bản bàn giao ↓'}</a>}
      {releaseRelevant && <Link className={adminDisputesShared2Class} to={'/finance?jobId=' + encodeURIComponent(job.id)}>Xem trạng thái tài chính →</Link>}
    </ActionGroup></section>
    {reviewEntry?.scope === reviewScope && reviewEntry.available && <CompletedReviewCallout counterpart={user.id === job.clientUserId ? 'Freelancer' : 'Client'} />}
    {children}
    {job.status === 'AWAITING_PAYMENT' && !cancelled && !avalancheRail && <FundingPanel job={job} user={user} onJobUpdated={onJobUpdated}
      blocked={!workAllowed || busy} operationLock={lock} onMutationChange={setFundingBusy} />}
    {latest && <section className="latest-submission min-w-0 pb-6 [border-top-width:3px] [border-top-style:solid] border-t-vermilion mt-6 [.lifecycle-complete_&]:border-t-mint" id="latest-submission" tabIndex={-1} aria-label="Bản bàn giao mới nhất"><SectionHeading title={'Bản bàn giao #' + latest.version} aside={submissionLabel(latest.status)} /><EvidenceRecord submission={latest} contract={contract} /><ReviewTiming submission={latest} contract={contract} now={now} /></section>}
    {loading && <p role="status">Đang tải lịch sử bàn giao…</p>}
    {disputed && <p role="status">Tranh chấp đang mở. Các thao tác bàn giao và review đã khóa; chờ Admin xử lý.</p>}
    <ContractDispute key={'dispute:' + contract.id + ':' + user.id} contractId={contract.id} user={user} dispute={dispute} ready={verified}
      eligible={verified && workAllowed && !busy && !releaseRelevant && !disputed && (
        contract.status === 'ACTIVE' && ['FUNDED', 'IN_PROGRESS'].includes(contract.milestoneStatus || '') && job.status === 'IN_PROGRESS' && !latest
          && (!escrowRail || !!escrowView?.deliveryDueAt && now > Number(escrowView.deliveryDueAt) * 1000) ||
        contract.status === 'REVISION' && contract.milestoneStatus === 'IN_PROGRESS' && job.status === 'REVISION_REQUESTED' && latest?.status === 'REVISION_REQUESTED' ||
        contract.status === 'UNDER_REVIEW' && contract.milestoneStatus === 'SUBMITTED' && job.status === 'SUBMITTED_FOR_REVIEW' && latest?.status === 'SUBMITTED' && freelancer)}
      blocked={busy || fundingBusy || cancellation.busy || cancellation.uncertain} operationLock={lock} onRefresh={synchronize} onBusy={setDisputeBusy}
      onOpenOnChain={escrowRail ? openEscrowDispute : undefined} />
    {escrowRail && escrowView && <section className="settlement-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Trạng thái tiền công việc">
      <SectionHeading title="Tiền của công việc" />
      <p role="status">{escrowView.status === 'Released' ? 'Đã chuyển tiền cho Freelancer.'
        : escrowView.status === 'Refunded' ? 'Đã hoàn tiền cho Client.'
          : ['Funded', 'Submitted', 'Revision'].includes(escrowView.status) ? 'Tiền đang được giữ an toàn.' : 'Đang chờ xác nhận thanh toán.'}</p>
      <FactGrid facts={[{ label: 'Hạn bàn giao', value: escrowView.deliveryDueAt ? localInstant(new Date(Number(escrowView.deliveryDueAt) * 1000).toISOString()) : 'Đang cập nhật' },
        { label: 'Hạn duyệt', value: escrowView.reviewDueAt ? localInstant(new Date(Number(escrowView.reviewDueAt) * 1000).toISOString()) : 'Đang chờ bàn giao' }]} />
      {freelancer && escrowView.status === 'Submitted' && !!escrowView.reviewDueAt
        && now >= Number(escrowView.reviewDueAt) * 1000 && <button className={buttonClass} disabled={busy} onClick={() => void claimEscrow()}>Nhận tiền sau hạn duyệt</button>}
    </section>}
    {avalancheUiEnabled() && (client || freelancer) && <AvalancheEscrowPanel contractId={contract.id} user={user} isClient={client} isFreelancer={freelancer} submissions={list} dispute={dispute} onChanged={synchronize} termsFingerprint={contract.termsFingerprint ?? job.localPaymentTerms?.fingerprint ?? null} />}
    {escrowRail && escrowView && <MutualRefundPanel contractId={contract.id} escrow={escrowView}
      client={client} freelancer={freelancer} onRefresh={synchronize} onBusy={setFundingBusy} />}
    {escrowRail && escrowView?.status === 'Funded' && contract.status === 'ACTIVE' && !latest && <section className="review-action min-w-0 pb-6" aria-label="Gia hạn bàn giao">
      <SectionHeading title="Hạn bàn giao" />
      {escrowView.requestedDeliveryDueAt && !escrowView.extensionUsed && <p>Freelancer đã xin hạn mới: {localInstant(new Date(Number(escrowView.requestedDeliveryDueAt) * 1000).toISOString())}</p>}
      {freelancer && !escrowView.extensionUsed && !escrowView.requestedDeliveryDueAt && contract.deliveryDueAt
        && now < new Date(contract.deliveryDueAt).getTime() && <ActionGroup><label>Xin gia hạn một lần<input type="datetime-local" value={extensionDue} onChange={event => setExtensionDue(event.target.value)} disabled={busy} /></label><button className={buttonClass} disabled={busy || !extensionDue} onClick={() => void requestExtension()}>Gửi yêu cầu</button></ActionGroup>}
      {client && !!escrowView.requestedDeliveryDueAt && !escrowView.extensionUsed && contract.deliveryDueAt
        && now < new Date(contract.deliveryDueAt).getTime() && <button className={buttonClass} disabled={busy} onClick={() => void approveExtension()}>Chấp thuận gia hạn</button>}
      {now > Number(escrowView.deliveryDueAt) * 1000 && <p role="status">Đã quá hạn bàn giao. Hệ thống không nhận bản bàn giao đầu tiên mới; cần xử lý tranh chấp.</p>}
    </section>}
    {!escrowRail && !avalancheRail && releaseRelevant && <section className="settlement-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Quyết toán hợp đồng">
      <SectionHeading title="Giải ngân hợp đồng" aside={settlement?.simulation ? 'Mô phỏng' : undefined} />
      {settlementLoading && <p role="status">Đang đọc trạng thái giải ngân…</p>}
      {!settlement && !settlementLoading && !settlementError && <p className="financial-status-pending w-[fit-content] max-w-full mt-0 mx-0 mb-4 [border-left-width:4px] [border-left-style:solid] border-l-ink py-2 px-3 text-[18px] leading-[1.4] font-[750] [&:where(.financial-status-done)]:bg-mint [&:where(.financial-status-pending)]:bg-pale-acid [&:where(.financial-status-active)]:bg-pale-acid [&:where(.financial-status-error)]:bg-pale-vermilion" role="status">Chưa có bản ghi giải ngân để xác nhận. Đang đối soát với Marketplace.</p>}
      {settlement && <>
        <p className={'w-[fit-content] max-w-full mt-0 mx-0 mb-4 [border-left-width:4px] [border-left-style:solid] border-l-ink py-2 px-3 text-[18px] leading-[1.4] font-[750] [&:where(.financial-status-done)]:bg-mint [&:where(.financial-status-pending)]:bg-pale-acid [&:where(.financial-status-active)]:bg-pale-acid [&:where(.financial-status-error)]:bg-pale-vermilion financial-status-' + financialMoneyTone(settlement.moneyStatus)} role="status">{settlementMoneyLabel(settlement.moneyStatus)}</p>
        {releaseConfirmed && <p>{settlement.simulation ? financialCopy.releaseSimulation : 'Marketplace đã xác nhận giải ngân. Chi trả ngân hàng cần bằng chứng riêng.'}</p>}
        {!releaseConfirmed && <p>{financialCopy.fundingVsRelease}</p>}
        <FactGrid facts={[{ label: 'Giá trị giải ngân', value: String(settlement.amount) + ' ' + settlement.currency },
          ...(contract.paymentRail === 'PARTNER_ESCROW_MOCK' ? [
            { label: 'Phí FreelaX khi giải ngân (3%)', value: settlement.platformFeeUsd == null ? 'Chưa ghi nhận' : String(settlement.platformFeeUsd) + ' USD' },
            { label: 'Freelancer nhận', value: settlement.freelancerUsd == null ? 'Chưa ghi nhận' : String(settlement.freelancerUsd) + ' USD' },
            { label: 'Tỷ giá USD/VND khóa', value: settlement.lockedUsdVndRate == null ? 'Chưa khóa' : String(settlement.lockedUsdVndRate) },
            { label: 'Đối tác mock chi VND', value: settlement.partnerPayoutVnd == null ? 'Chưa xác nhận' : String(settlement.partnerPayoutVnd) + ' VND' },
          ] : []),
          { label: 'Bằng chứng trên chuỗi', value: settlementStageLabel(settlement.onChainStatus) },
          { label: 'Off-ramp', value: settlementStageLabel(settlement.offRampStatus) },
          { label: 'Tạo / Khôi phục chứng từ', value: settlementStageLabel(settlement.taxStatus) }]} />
        <p className={metadataClass}>{financialCopy.taxVsCertificate}</p>
        {settlement.moneyStatus === 'FAILED' && <p role="alert">Giải ngân chưa thành công. Máy chủ xử lý trạng thái này; không có thao tác giải ngân thủ công trong UI.</p>}
        <EvidenceDisclosure summary="Tham chiếu giải ngân / Lỗi từng chặng"><dl className={contractCancellationShared2Class}>
          {([['releaseReference', 'Tham chiếu giải ngân'], ['onChainReference', 'Tham chiếu trên chuỗi'], ['offRampReference', 'Tham chiếu chi trả VND'], ['taxReference', 'Tham chiếu chứng từ'], ['lastError', 'Lỗi giải ngân'], ['onChainError', 'Lỗi trên chuỗi'], ['offRampError', 'Lỗi VND'], ['taxError', 'Lỗi thuế']] as const).map(([field, label]) => settlement[field] && <div key={field}><dt>{label}</dt><dd><code>{settlement[field]}</code></dd></div>)}
          <div><dt>Cập nhật từ Marketplace</dt><dd>{settlement.updatedAt}</dd></div>
        </dl></EvidenceDisclosure>
      </>}
      {settlementError && <p className={authSharedClass} role="alert">{settlementError}</p>}
      <button className={adminDisputesSharedClass} disabled={settlementLoading || busy || cancellation.busy} onClick={() => setSettlementAttempt(value => value + 1)}>Đối chiếu giải ngân</button>
    </section>}
    {!escrowRail && <ContractCancellation key={contract.id + ':' + user.id} job={job} user={user} submissionCount={verified ? list.length : null}
      workflowBusy={busy || fundingBusy || disputeBusy} operationLock={lock} onJobUpdated={onJobUpdated} onStateChange={setCancellation} />
    }
    {canSubmit && <section className="work-composer min-w-0 pb-6 [&_form]:grid [&_form]:min-w-0 [&_form]:gap-6 [&_form]:max-w-215 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-[14px] [&_label]:font-[700] [&_label_span]:text-soft-ink [&_label_span]:text-meta [&_label_span]:font-[500] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:p-3 [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:[font-style:inherit] [&_textarea]:[font-variant:inherit] [&_textarea]:[font-weight:inherit] [&_textarea]:[font-stretch:inherit] [&_textarea]:text-[length:inherit] [&_textarea]:leading-[inherit] [&_textarea]:[font-family:inherit] [&_textarea]:resize-y [&_textarea]:min-h-[125px] [&_input]:w-full [&_input]:min-w-0 [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:p-3 [&_input]:bg-cream [&_input]:text-ink [&_input]:[font-style:inherit] [&_input]:[font-variant:inherit] [&_input]:[font-weight:inherit] [&_input]:[font-stretch:inherit] [&_input]:text-[length:inherit] [&_input]:leading-[inherit] [&_input]:[font-family:inherit] [&_input]:resize-y [&_fieldset]:min-w-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_fieldset]:[border-top-width:1px] [&_fieldset]:[border-top-style:solid] [&_fieldset]:border-t-line [&_fieldset]:m-0 [&_fieldset]:pt-4 [&_fieldset]:px-0 [&_fieldset]:pb-0 [&_legend]:pt-0 [&_legend]:pr-2 [&_legend]:pb-0 [&_legend]:pl-0 [&_legend]:font-[700]" id="work-primary-action" tabIndex={-1}><SectionHeading title={job.status === 'REVISION_REQUESTED' ? 'Gửi bản sửa' : 'Gửi bàn giao'} />
      {pending && <p role="status">Giữ nguyên nội dung lần gửi trước để đối chiếu. Không tạo phiên bản mới khi kết quả chưa rõ.</p>}
      <form onSubmit={submit}><label>Tóm tắt bàn giao<textarea required maxLength={10000} value={pending?.payload.summary ?? summary} disabled={busy || !!pending} onChange={e => setSummary(e.target.value)} /></label>
        {!pending && <>{evidenceInputs('Sản phẩm bàn giao', contract.deliverables, deliverables, setDeliverables)}{evidenceInputs('Bằng chứng nghiệm thu', contract.acceptanceCriteria, acceptance, setAcceptance)}</>}
        <ActionGroup><button className={buttonClass} disabled={busy}>{busy ? 'Đang gửi…' : pending ? 'Đối chiếu và tiếp tục lần gửi trước' : job.status === 'REVISION_REQUESTED' ? 'Gửi bản sửa' : 'Gửi bàn giao'}</button></ActionGroup>
      </form></section>}
    {canReview && <section className="review-action min-w-0 pb-6" id="work-primary-action" tabIndex={-1}><SectionHeading title="Quyết định của bạn" />
      <p className={metadataClass}>Chỉnh sửa đã dùng: {contract.revisionsUsed}/{contract.maxRevisions}</p>
      {reviewAttempt && <p role="status">Đang đối soát quyết định ký quỹ đã gửi. Giữ nguyên nội dung trước khi ký lại.</p>}
      {avalancheRail && <p className={metadataClass} data-testid="avalanche-approval-hint">Ký quỹ Avalanche: bạn duyệt bằng nút “Giải ngân bằng ví” trong khung Ký quỹ Avalanche, sau khi Freelancer đã ghi nhận bàn giao trên chuỗi.</p>}
      {!decision && !reviewAttempt ? <ActionGroup>{!avalancheRail && <button className={buttonClass} disabled={busy} onClick={() => setDecision('APPROVE')}>Duyệt bàn giao</button>}<button className={buttonSecondaryClass} disabled={busy || !revisionAvailable} onClick={() => setDecision('REQUEST_REVISION')}>Yêu cầu chỉnh sửa</button><button className={adminDisputesSharedClass} disabled={busy} onClick={() => setDecision('OPEN_DISPUTE')}>Mở tranh chấp</button></ActionGroup>
        : <form className="decision-form grid min-w-0 gap-6 max-w-215 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-[14px] [&_label]:font-[700] [&_label_span]:text-soft-ink [&_label_span]:text-meta [&_label_span]:font-[500] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:p-3 [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:[font-style:inherit] [&_textarea]:[font-variant:inherit] [&_textarea]:[font-weight:inherit] [&_textarea]:[font-stretch:inherit] [&_textarea]:text-[length:inherit] [&_textarea]:leading-[inherit] [&_textarea]:[font-family:inherit] [&_textarea]:resize-y [&_textarea]:min-h-[125px] [&>p]:max-w-[var(--content-measure)] [&>p]:m-0 [&>p]:text-[15px] [&_input:not([type=checkbox])]:w-full [&_input:not([type=checkbox])]:min-w-0 [&_input:not([type=checkbox])]:p-3 [&_input:not([type=checkbox])]:[border-width:2px] [&_input:not([type=checkbox])]:border-solid [&_input:not([type=checkbox])]:border-ink [&_input:not([type=checkbox])]:bg-cream [&_input:not([type=checkbox])]:text-ink [&_input:not([type=checkbox])]:[font-style:inherit] [&_input:not([type=checkbox])]:[font-variant:inherit] [&_input:not([type=checkbox])]:[font-weight:inherit] [&_input:not([type=checkbox])]:[font-stretch:inherit] [&_input:not([type=checkbox])]:text-[length:inherit] [&_input:not([type=checkbox])]:leading-[inherit] [&_input:not([type=checkbox])]:[font-family:inherit] [&_fieldset]:min-w-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_fieldset]:[border-top-width:1px] [&_fieldset]:[border-top-style:solid] [&_fieldset]:border-t-line [&_fieldset]:m-0 [&_fieldset]:pt-4 [&_fieldset]:px-0 [&_fieldset]:pb-0 [&_legend]:pt-0 [&_legend]:pr-2 [&_legend]:pb-0 [&_legend]:pl-0 [&_legend]:font-[700]" onSubmit={decide} aria-label="Xác nhận quyết định">
          {reviewAttempt ? <p>Tiếp tục đối soát quyết định {reviewAttempt.body.decision} cho bản #{latest.version}.</p> : <>
          {decision === 'APPROVE' && <p>Duyệt bản #{latest.version}? Phần việc được duyệt; tiền chuyển sang chờ xử lý, chưa giải ngân.</p>}
          {decision === 'REQUEST_REVISION' && <><label>Phản hồi chỉnh sửa<textarea required maxLength={10000} disabled={busy} value={feedback} onChange={e => setFeedback(e.target.value)} /></label>
            {([['Tiêu chí liên quan', contract.acceptanceCriteria, criterionIds, setCriterionIds], ['Sản phẩm liên quan', contract.deliverables, deliverableIds, setDeliverableIds]] as const).map(([title, items, ids, setIds]) => <fieldset key={title}><legend>{title}</legend>{items.map(item => <label className={adminDisputesShared3Class} key={item.id}><input type="checkbox" disabled={busy} checked={ids.includes(item.id)} onChange={e => setIds(e.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))} />{item.title || item.description}</label>)}</fieldset>)}</>}
          {decision === 'OPEN_DISPUTE' && <><p>Mở tranh chấp cho bản #{latest.version} và khóa review để chờ Admin.</p><label>Mã lý do<input required maxLength={60} value={reason} disabled={busy} onChange={e => setReason(e.target.value)} /></label><label>Mô tả tranh chấp<textarea required maxLength={2000} value={description} disabled={busy} onChange={e => setDescription(e.target.value)} /></label></>}
          </>}
          <ActionGroup><button className={buttonClass} disabled={busy}>{busy ? 'Đang ghi nhận…' : reviewAttempt ? 'Đối soát và tiếp tục' : decision === 'APPROVE' ? 'Xác nhận duyệt' : decision === 'REQUEST_REVISION' ? 'Gửi yêu cầu chỉnh sửa' : 'Xác nhận mở tranh chấp'}</button>{!reviewAttempt && <button className={buttonSecondaryClass} type="button" disabled={busy} onClick={() => setDecision(null)}>Quay lại</button>}</ActionGroup>
        </form>}
    </section>}
    {notice && <p role="status" className="max-w-215 my-6 mx-0 py-3 px-4 bg-pale-mint text-[14px]">{notice}</p>}{error && <p role="alert" className={authSharedClass}>{error}</p>}
    <button className={adminDisputesSharedClass} disabled={busy || loading} onClick={() => void refresh()}>Đối chiếu workflow</button>
    <nav className="workflow-rail grid grid-cols-7 gap-1 mt-8 pt-4 [border-top-width:1px] [border-top-style:solid] border-t-line [&_span]:min-w-0 [&_span]:py-2 [&_span]:px-1 [&_span]:text-center [&_span]:text-label [&_span]:leading-[1.4] [&_span]:wrap-anywhere upto-780:grid-cols-4 upto-520:grid-cols-3" aria-label="Các bước trình bày workflow"><span className="[.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-mint)_18%,_var(--color-cream))] [.workflow-rail_&]:font-[600]">Assigned</span><span className={contract.status === 'ACTIVE' && !refundPending && !cancelled ? 'current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid' : '[.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-mint)_18%,_var(--color-cream))] [.workflow-rail_&]:font-[600]'} aria-current={contract.status === 'ACTIVE' && !refundPending && !cancelled ? 'step' : undefined}>Working</span><span className={contract.status === 'UNDER_REVIEW' && !releaseRelevant ? 'current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid' : 'future [.workflow-rail_&]:bg-cream [.workflow-rail_&]:text-soft-ink'} aria-current={contract.status === 'UNDER_REVIEW' && !releaseRelevant ? 'step' : undefined}>Review</span><span className={contract.status === 'REVISION' ? 'current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid' : 'future [.workflow-rail_&]:bg-cream [.workflow-rail_&]:text-soft-ink'} aria-current={contract.status === 'REVISION' ? 'step' : undefined}>Revision</span><span className={releaseRelevant ? 'current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid' : 'future [.workflow-rail_&]:bg-cream [.workflow-rail_&]:text-soft-ink'} aria-current={releaseRelevant ? 'step' : undefined}>Approved</span>{disputed && <span className="current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid" aria-current="step">Tranh chấp</span>}{refundPending && <span className="current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid" aria-current="step">Đối soát hoàn tiền</span>}{cancelled && <span className="current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid" aria-current="step">Đã hủy</span>}</nav>
    <section className="min-w-0" aria-label="Lịch sử bàn giao"><SectionHeading title="Lịch sử bàn giao" aside={!loading ? list.length + ' phiên bản' : undefined} />
      {!loading && !list.length && <p>Chưa có bản bàn giao.</p>}
      {list.slice(1).map(item => <details className={ledgerRowClass} key={item.id}><summary><strong>#{item.version}</strong><span>{submissionLabel(item.status)}</span><time>{localInstant(item.submittedAt)}</time></summary><div className={ledgerBodyClass}><EvidenceRecord submission={item} contract={contract} /></div></details>)}
    </section>
    {footer}
    {completed && (client || freelancer) && <ContractReviews key={'reviews:' + contract.id + ':' + user.id} job={job} user={user} settlement={settlement} blocked={(!escrowRail && !cancellation.ready) || cancellation.uncertain || refundPending || cancelled || disputed || (!escrowRail && !!settlementError)} onOpportunityChange={onReviewOpportunityChange} />}
    {list.length > 0 && <EvidenceDisclosure summary="Tham chiếu bàn giao"><dl className={contractCancellationShared2Class}>{list.map(item => <div key={item.id}><dt>Bản #{item.version}</dt><dd><code>{item.id}</code>{item.disputeId && <p>Dispute: <code>{item.disputeId}</code></p>}</dd></div>)}</dl></EvidenceDisclosure>}
  </div>;
}
