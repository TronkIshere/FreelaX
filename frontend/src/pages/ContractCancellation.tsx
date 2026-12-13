import { adminDisputesSharedClass, approvalConfirmClass, authSharedClass, buttonCautionClass, buttonClass, buttonSecondaryClass, contractCancellationShared2Class, contractCancellationSharedClass, metadataClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { api, ApiError } from '@/api/client';
import { ActionGroup, EvidenceDisclosure, FactGrid, SectionHeading } from '@/components/ui/PageBlocks';
import { cancellationLabel, refundLabel } from '@/lib/status';
import { financialCopy, financialMoneyTone } from '@/lib/financeStatus';
import { attemptScope, clearAttempt, localInstant, readAttempt, saveAttempt } from '@/lib/workflowContracts';
import type { CancellationDecision, CancellationRequest, ContractCancellationRecord, Job, User } from '@/api/types';

type Intent = { kind: 'request'; payload: CancellationRequest }
  | { kind: 'decision'; cancellationId: string; decision: CancellationDecision };
export type CancellationState = {
  record: ContractCancellationRecord | null; ready: boolean; busy: boolean; uncertain: boolean;
};
type Props = {
  job: Job; user: User; submissionCount: number | null; workflowBusy: boolean;
  operationLock: MutableRefObject<boolean>;
  onJobUpdated: (job: Job) => void; onStateChange: (state: CancellationState) => void;
};

function matchesIntent(row: ContractCancellationRecord | null, intent: Intent, userId: string): boolean {
  if (!row) return false;
  if (intent.kind === 'request') return row.requestedBy === userId && row.reasonCode === intent.payload.reasonCode && row.reason === intent.payload.description;
  return row.cancellationId === intent.cancellationId && row.decidedBy === userId &&
    (intent.decision === 'REJECT' ? row.cancellationStatus === 'REJECTED'
      : ['REFUND_PENDING', 'CANCELLED'].includes(row.cancellationStatus));
}

export function ContractCancellation({ job, user, submissionCount, workflowBusy, operationLock, onJobUpdated, onStateChange }: Props) {
  const contract = job.contract!;
  const client = user.userType === 'CLIENT' && job.clientUserId === user.id;
  const participant = client || (user.userType === 'FREELANCER' && job.freelancerId === user.id);
  const scope = 'freelax:cancellation:' + user.id + ':' + contract.id;
  const [row, setRow] = useState<ContractCancellationRecord | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [acceptEligible, setAcceptEligible] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(false);
  const [reasonCode, setReasonCode] = useState('MUTUAL_CANCELLATION');
  const [description, setDescription] = useState('');
  const [confirmation, setConfirmation] = useState<CancellationDecision | null>(null);
  const [pollTick, setPollTick] = useState(0);
  const alive = useRef(true);
  const reading = useRef<Promise<{ row: ContractCancellationRecord | null; eligible: boolean; acceptEligible: boolean }> | null>(null);
  const intent = useRef<Intent | null>(null);
  const snapshot = useRef({ job, submissionCount });
  snapshot.current = { job, submissionCount };
  const updateJob = useRef(onJobUpdated); updateJob.current = onJobUpdated;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { onStateChange({ record: row, ready, busy, uncertain }); }, [row, ready, busy, uncertain, onStateChange]);

  const read = useCallback((refreshJob = true, verifyHistory = false) => {
    if (reading.current) return reading.current;
    const work = (async () => {
      try {
        const [record, current] = await Promise.all([api.cancellation(contract.id),
          refreshJob ? api.job(job.id) : Promise.resolve(snapshot.current.job)]);
        const c = current.contract;
        const candidate = !!c && (c.status === 'PENDING_FUNDING' || c.status === 'ACTIVE') &&
          ['AWAITING_PAYMENT', 'IN_PROGRESS'].includes(current.status) &&
          ['PENDING_FUNDING', 'FUNDED', 'IN_PROGRESS'].includes(c.milestoneStatus || '');
        let canRequest = false;
        let canAccept = false;
        if (candidate && (!record || record.cancellationStatus === 'REQUESTED') && c?.milestoneId) {
          const [funding, settlement, historyCount] = await Promise.all([
            c.paymentRail === 'PARTNER_ESCROW_MOCK' ? api.partnerFunding(c.id, c.milestoneId) : api.funding(c.id, c.milestoneId), api.settlement(c.id),
            verifyHistory ? api.contractSubmissions(c.id).then(list => list.length) : Promise.resolve(snapshot.current.submissionCount),
          ]);
          // A local unresolved funding attempt also forbids cancellation, even if latest GET is null.
          const localFunding = readAttempt<unknown>(attemptScope('fund', user.id, c.id, c.milestoneId));
          const preFunding = client && current.status === 'AWAITING_PAYMENT' && c.status === 'PENDING_FUNDING' &&
            c.milestoneStatus === 'PENDING_FUNDING' && funding === null && localFunding === null;
          const funded = current.status === 'IN_PROGRESS' && c.status === 'ACTIVE' &&
            ['FUNDED', 'IN_PROGRESS'].includes(c.milestoneStatus || '') && funding?.fundingStatus === 'SUCCEEDED';
          canAccept = historyCount === 0 && settlement === null && funded;
          canRequest = record === null && historyCount === 0 && settlement === null && (preFunding || funded);
        }
        if (alive.current) {
          setRow(record); setEligible(canRequest); setAcceptEligible(canAccept); setReady(true); setError('');
          if (refreshJob) updateJob.current(current);
          if (intent.current && matchesIntent(record, intent.current, user.id)) {
            clearAttempt(scope); intent.current = null; setUncertain(false); setForm(false); setConfirmation(null);
            setNotice('Đã đối chiếu kết quả từ Marketplace.');
          } else if (record && intent.current?.kind === 'request') {
            // The backend permits exactly one immutable proposal. A different stored record resolves the conflict.
            clearAttempt(scope); intent.current = null; setUncertain(false); setForm(false);
            setNotice('Marketplace đã ghi nhận một đề nghị khác. Đọc bản ghi này trước khi quyết định.');
          }
        }
        return { row: record, eligible: canRequest, acceptEligible: canAccept };
      } catch (cause) {
        if (alive.current) { setReady(false); setError('Chưa đối chiếu được hủy/hoàn tiền. Chưa gửi thao tác mới.'); }
        throw cause;
      } finally { if (alive.current) setLoading(false); }
    })().finally(() => { reading.current = null; });
    reading.current = work; return work;
  }, [contract.id, job.id, user.id, client, scope]);

  useEffect(() => {
    if (!participant) { setLoading(false); return; }
    try {
      const saved = readAttempt<Intent>(scope);
      if (saved && !((saved.kind === 'request' && typeof saved.payload?.reasonCode === 'string' && typeof saved.payload?.description === 'string') ||
        (saved.kind === 'decision' && typeof saved.cancellationId === 'string' && ['ACCEPT', 'REJECT'].includes(saved.decision)))) throw new Error();
      intent.current = saved; setUncertain(!!saved);
      if (saved?.kind === 'request') { setReasonCode(saved.payload.reasonCode); setDescription(saved.payload.description); }
      void read(!!saved).catch(() => {});
    } catch { setLoading(false); setReady(false); setUncertain(true); setError('Không đọc được lần hủy trước. Chưa gửi thao tác mới.'); }
  }, [participant, scope, read]);

  // Re-evaluate eligibility when verified submission history arrives; no new mutation is inferred.
  useEffect(() => {
    let active = true;
    if (participant && submissionCount !== null && !operationLock.current) {
      void (async () => {
        if (reading.current) await reading.current.catch(() => {});
        if (active && !operationLock.current) await read(false).catch(() => {});
      })();
    }
    return () => { active = false; };
  }, [participant, submissionCount, contract.status, contract.milestoneStatus, read, operationLock]);

  const final = row?.cancellationStatus === 'REJECTED' ||
    (row?.cancellationStatus === 'CANCELLED' && (row.refundStatus === null || row.refundStatus === 'SUCCEEDED'));
  const candidateState = ['PENDING_FUNDING', 'ACTIVE'].includes(contract.status);
  useEffect(() => {
    if (!participant || loading || (final && !uncertain) || (!row && !candidateState && !uncertain && job.status !== 'CANCELLED')) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      if (document.visibilityState !== 'hidden' && !operationLock.current) await read().catch(() => {});
      if (active) setPollTick(value => value + 1);
    }, 30000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [participant, loading, final, uncertain, row, candidateState, job.status, pollTick, read, operationLock]);

  async function reconcile() {
    if (operationLock.current) return;
    setLoading(true); await read().catch(() => {});
  }
  async function mutate(next: Intent) {
    if (operationLock.current || workflowBusy || !participant || !ready) return;
    operationLock.current = true; setBusy(true); setNotice(''); setError('');
    let sent = false;
    try {
      // Re-read current eligibility/allowedActions immediately before sending. Server rechecks atomically.
      if (reading.current) await reading.current;
      const current = await read(true, true);
      if (!alive.current) return;
      if (matchesIntent(current.row, next, user.id)) return;
      if (next.kind === 'request' ? !current.eligible || current.row !== null
        : !current.row || current.row.cancellationId !== next.cancellationId || current.row.requestedBy === user.id ||
          current.row.cancellationStatus !== 'REQUESTED' || !current.row.allowedActions.includes(next.decision) ||
          (next.decision === 'ACCEPT' && !current.acceptEligible)) {
        setError('Trạng thái không còn cho phép thao tác này. Kết quả mới nhất đã được tải.'); return;
      }
      if (intent.current && JSON.stringify(intent.current) !== JSON.stringify(next)) {
        setError('Giữ nguyên ý định trước để đối soát; không gửi quyết định khác.'); return;
      }
      saveAttempt(scope, next); intent.current = next; setUncertain(true); sent = true;
      const returned = next.kind === 'request' ? await api.requestCancellation(contract.id, next.payload)
        : await api.decideCancellation(contract.id, next.cancellationId, next.decision);
      if (!alive.current) return;
      setRow(returned); setEligible(false);
      await read();
    } catch (cause) {
      if (!alive.current) return;
      const ambiguous = sent && (!(cause instanceof ApiError) || cause.status === 0 || cause.status >= 500 || cause.status === 408);
      try { await read(); } catch { /* Persist exact intent; reconciliation is read-only. */ }
      if (!alive.current) return;
      if (!ambiguous && intent.current) { clearAttempt(scope); intent.current = null; setUncertain(false); }
      if (ambiguous && intent.current) setError('Kết quả chưa rõ. Đang đối soát từ Marketplace; không tạo đề nghị hoặc quyết định khác.');
      else if (cause instanceof ApiError && cause.status === 409) setError('Hợp đồng đã thay đổi hoặc thao tác xung đột. Kiểm tra trạng thái mới trước khi tiếp tục.');
      else if (!sent || intent.current) setError('Chưa thực hiện được thao tác. Giữ nội dung và đối chiếu lại.');
    } finally { operationLock.current = false; if (alive.current) setBusy(false); }
  }
  function request(event: React.FormEvent) {
    event.preventDefault();
    const payload = { reasonCode: reasonCode.trim(), description: description.trim() };
    if (!payload.reasonCode || reasonCode.length > 60 || !payload.description || description.length > 2000) {
      setError('Cần mã lý do (tối đa 60 ký tự) và mô tả (tối đa 2.000 ký tự).'); return;
    }
    void mutate({ kind: 'request', payload });
  }
  async function requestLateRefund() {
    if (!client || !eligible || busy || workflowBusy || uncertain || operationLock.current) return;
    operationLock.current = true; setBusy(true); setError('');
    try {
      await read(true, true);
      const fresh = await api.job(job.id);
      if (fresh.contract?.paymentRail !== 'PARTNER_ESCROW_MOCK' || fresh.contract.status !== 'ACTIVE'
          || !fresh.contract.deliveryDueAt || Date.now() <= new Date(fresh.contract.deliveryDueAt).getTime()) return;
      const result = await api.requestLateRefund(contract.id);
      if (alive.current) { setRow(result); setNotice('Đã ghi nhận hoàn đủ USD từ khoản ký quỹ mock.'); }
    } catch { if (alive.current) setError('Chưa xác nhận được yêu cầu hoàn tiền. Hãy đối soát lại trước khi thử tiếp.'); }
    finally { operationLock.current = false; if (alive.current) { setBusy(false); await read().catch(() => {}); } }
  }
  if (!participant) return null;
  if (ready && !row && !candidateState && !uncertain && !error && job.status !== 'CANCELLED') return null;
  const refundConfirmed = row?.cancellationStatus === 'CANCELLED' && row.refundStatus === 'SUCCEEDED';
  const ownRequest = row?.requestedBy === user.id;
  const canDecide = ready && !busy && !workflowBusy && !uncertain && row?.cancellationStatus === 'REQUESTED' && !ownRequest;
  const replay = intent.current;
  const lateEligible = client && eligible && !row && contract.paymentRail === 'PARTNER_ESCROW_MOCK'
    && contract.status === 'ACTIVE' && !!contract.deliveryDueAt
    && Date.now() > new Date(contract.deliveryDueAt).getTime();
  return <section className="cancellation-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Hủy hợp đồng / Hoàn tiền">
    <SectionHeading title={refundConfirmed ? 'Hợp đồng đã hủy / Hoàn tiền đã xác nhận' : 'Hủy hợp đồng / Hoàn tiền'}
      aside={row?.simulation ? 'Mô phỏng' : undefined} />
    {lateEligible && <ActionGroup><button className={buttonCautionClass} type="button" disabled={busy || workflowBusy || uncertain} onClick={() => void requestLateRefund()}>Hủy do giao trễ và hoàn đủ USD</button></ActionGroup>}
    {loading && <p role="status">Đang đối chiếu điều kiện hủy…</p>}
    {row && <>
      <p className={'w-[fit-content] max-w-full mt-0 mx-0 mb-4 [border-left-width:4px] [border-left-style:solid] border-l-ink py-2 px-3 text-[18px] leading-[1.4] font-[750] [&:where(.financial-status-done)]:bg-mint [&:where(.financial-status-pending)]:bg-pale-acid [&:where(.financial-status-active)]:bg-pale-acid [&:where(.financial-status-error)]:bg-pale-vermilion financial-status-' + (row.refundStatus ? financialMoneyTone(row.refundStatus) : row.cancellationStatus === 'CANCELLED' || row.cancellationStatus === 'REJECTED' ? 'done' : 'pending')} role="status">{cancellationLabel(row.cancellationStatus)}</p>
      {row.cancellationStatus === 'REQUESTED' && <p>{ownRequest ? 'Bạn đã gửi đề nghị; chờ đối tác quyết định.' : 'Đối tác đề nghị hủy hợp đồng.'} Công việc vẫn tiếp tục; chưa có hoàn tiền.</p>}
      {row.cancellationStatus === 'REJECTED' && <p>Đề nghị hủy đã bị từ chối. Công việc tiếp tục, không có hoàn tiền.</p>}
      {row.cancellationStatus === 'REFUND_PENDING' && <p>Hai bên đã đồng ý; hợp đồng chưa được xác nhận hủy cuối cùng. {refundLabel(row.refundStatus)}.</p>}
      {refundConfirmed && <p>{row.simulation ? financialCopy.refundSimulation : 'Marketplace đã xác nhận hoàn tiền. Không suy ra chuyển khoản ngân hàng từ bản ghi này.'}</p>}
      {row.cancellationStatus === 'CANCELLED' && row.refundStatus === null && <p>Đã hủy trước nạp tiền. Không có hoàn tiền.</p>}
      <p className={contractCancellationSharedClass}>{row.reason}</p>
      <FactGrid facts={[{ label: 'Giá trị hợp đồng', value: row.amount + ' ' + row.currency },
        { label: 'Gửi đề nghị', value: localInstant(row.requestedAt) },
        ...(row.decidedAt ? [{ label: 'Quyết định', value: localInstant(row.decidedAt) }] : [])]} />
      {canDecide && !confirmation && <ActionGroup>
        {acceptEligible && row.allowedActions.includes('ACCEPT') && <button className={buttonClass} onClick={() => setConfirmation('ACCEPT')}>Đồng ý hủy</button>}
        {row.allowedActions.includes('REJECT') && <button className={buttonSecondaryClass} onClick={() => setConfirmation('REJECT')}>Từ chối hủy</button>}
      </ActionGroup>}
      {confirmation && canDecide && row.allowedActions.includes(confirmation) && (confirmation === 'REJECT' || acceptEligible) && <div className={approvalConfirmClass} role="group" aria-label="Xác nhận quyết định hủy">
        <p>{confirmation === 'ACCEPT' ? 'Đồng ý hủy và để máy chủ đối soát hoàn tiền. Đây chưa phải hoàn tiền đã xác nhận.' : 'Từ chối đề nghị hủy. Hợp đồng tiếp tục; không hoàn tiền.'}</p>
        <ActionGroup><button className={confirmation === 'ACCEPT' ? buttonCautionClass : buttonClass} onClick={() => void mutate({ kind: 'decision', cancellationId: row.cancellationId, decision: confirmation })}>Xác nhận {confirmation === 'ACCEPT' ? 'đồng ý hủy' : 'từ chối hủy'}</button>
          <button className={buttonSecondaryClass} onClick={() => setConfirmation(null)}>Quay lại</button></ActionGroup>
      </div>}
      <EvidenceDisclosure summary="Tham chiếu hủy / Hoàn tiền"><dl className={contractCancellationShared2Class}>
        <div><dt>Đề nghị hủy</dt><dd><code>{row.cancellationId}</code></dd></div>
        <div><dt>Mã lý do</dt><dd>{row.reasonCode}</dd></div>
        {row.refundReference && <div><dt>Hoàn tiền</dt><dd><code>{row.refundReference}</code></dd></div>}
        {row.lastError && <div><dt>Lỗi đối soát</dt><dd>{row.lastError}</dd></div>}
      </dl></EvidenceDisclosure>
    </>}
    {ready && !row && !uncertain && <>
      {eligible && !form && <button className={adminDisputesSharedClass} disabled={busy || workflowBusy} onClick={() => setForm(true)}>{contract.status === 'PENDING_FUNDING' ? 'Hủy trước nạp tiền' : 'Đề nghị hủy hợp đồng'}</button>}
      {form && eligible && <form className="cancellation-form grid min-w-0 gap-4 max-w-215 my-4 mx-0 [&_label]:grid [&_label]:gap-2 [&_label]:text-[14px] [&_label]:font-[700] [&_input]:w-full [&_input]:min-w-0 [&_input]:p-3 [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:bg-cream [&_input]:text-ink [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-3 [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:min-h-[125px] [&_textarea]:resize-y" onSubmit={request}>
        <p>{contract.status === 'PENDING_FUNDING' ? 'Chỉ hủy khi chưa có bất kỳ lần nạp tiền nào. Không có hoàn tiền.' : 'Gửi đề nghị cho đối tác. Công việc vẫn tiếp tục khi đề nghị chờ quyết định; nếu hai bên đồng ý, máy chủ đối soát hoàn tiền.'}</p>
        <label>Mã lý do<input required maxLength={60} value={reasonCode} disabled={busy || workflowBusy} onChange={e => setReasonCode(e.target.value)} /></label>
        <label>Lý do hủy<textarea required maxLength={2000} value={description} disabled={busy || workflowBusy} onChange={e => setDescription(e.target.value)} /></label>
        <ActionGroup><button className={contract.status === 'PENDING_FUNDING' ? 'button button-secondary button-caution [.ku-card_&]:bg-cream [.ku-card_&]:text-ink inline-flex items-center justify-center min-h-[46px] max-w-full [text-decoration:none] text-center leading-[1.35] text-[15px] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] p-[12px_21px] bg-acid text-ink [border-width:2px] border-solid border-ink font-[800] [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [&:hover:not(:disabled)]:bg-acid [&:hover:not(:disabled)]:text-ink [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:gap-[10px] [.overview-attention_&]:min-h-11 [.overview-attention_&]:p-[10px_18px] [.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-[color:transparent] [.candidate-confirmation_&]:text-cream [.candidate-confirmation_&]:border-cream [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]' : buttonSecondaryClass} disabled={busy || workflowBusy}>Xác nhận {contract.status === 'PENDING_FUNDING' ? 'hủy trước nạp tiền' : 'gửi đề nghị'}</button>
          <button className={adminDisputesSharedClass} type="button" disabled={busy || workflowBusy} onClick={() => setForm(false)}>Quay lại</button></ActionGroup>
      </form>}
      {!eligible && <p className={metadataClass}>Chưa đủ điều kiện hủy theo trạng thái, lịch sử nạp tiền hoặc bàn giao hiện có.</p>}
    </>}
    {busy && <p role="status">Đang ghi nhận; chưa gửi thao tác khác.</p>}
    {uncertain && <p role="status">Chưa xác nhận kết quả lần thao tác trước. Đọc lại trạng thái trước khi tiếp tục.</p>}
    {uncertain && ready && replay && !busy && <button className={adminDisputesSharedClass} disabled={workflowBusy}
      onClick={() => void mutate(replay)}>Đối chiếu và tiếp tục ý định trước</button>}
    {notice && <p role="status">{notice}</p>}
    {error && <p className={authSharedClass} role="alert">{error}</p>}
    <button className={adminDisputesSharedClass} disabled={busy || workflowBusy || loading} onClick={() => void reconcile()}>Đối chiếu hủy / Hoàn tiền</button>
  </section>;
}
