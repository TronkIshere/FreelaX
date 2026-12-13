import { adminDisputesShared2Class, adminDisputesSharedClass, approvalConfirmClass, authSharedClass, buttonClass, buttonSecondaryClass, contractCancellationShared2Class, contractCancellationSharedClass, contractDisputeSharedClass, feedbackDocumentClass, ledgerBodyClass, ledgerRowClass, metadataClass, workLifecycleSharedClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Ban, CalendarDays, CircleCheck, Clock3, Hourglass, PencilLine, RotateCcw, Scale } from 'lucide-react';
import { ContractLifecycle } from './ContractLifecycle';
import { ApiError, api } from '@/api/client';
import { ActionGroup, EvidenceDisclosure, PageHeading, SectionHeading, StatePanel } from '@/components/ui/PageBlocks';
import { Pagination } from './Jobs';
import { date, jobLabel, money, submissionLabel } from '@/lib/status';
import { KineticActionArrow, KineticCard, KineticLedgerRow, RoughBurst, RoughUnderline, TapeSticker } from '@/components/ui/kinetic';
import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { JobCategoryPlate, JobIdentityCluster, jobStateTone } from '@/components/ui/JobRowIdentity';
import type { Job, JobSubmission, Page, User } from '@/api/types';

const MAX_TEXT = 10000;
const MAX_URL = 2048;
const railSteps = ['Assigned', 'Working', 'Submitted', 'Review', 'Revision', 'Resubmitted', 'Approved'];

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Yêu cầu không thành công. Vui lòng thử lại.';
}

function timestamp(value: string | null | undefined) {
  return value ? value.replace('T', ' ').slice(0, 16) : '—';
}

export function safeDeliverableUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function DeliverableLink({ value }: { value: string | null }) {
  if (!value) return null;
  const url = safeDeliverableUrl(value);
  if (!url) return <p className="mt-4 mx-0 mb-0 text-[14px]">Liên kết bàn giao không có định dạng HTTP/HTTPS an toàn.</p>;
  return <div className={contractDisputeSharedClass}>
    <span className="block mb-2 text-soft-ink text-label leading-[1.4] font-[650] tracking-[.02em] [.tax-list-row_&]:text-soft-ink [.tax-page_&]:text-[14px] [.tax-page_&]:leading-[1.4]">Liên kết bàn giao · {url.hostname}</span>
    <span className="wrap-anywhere">{value}</span>
    <a href={url.href} target="_blank" rel="noopener noreferrer">Mở liên kết bàn giao ↗</a>
  </div>;
}

function currentRailIndex(job: Job, latest: JobSubmission | undefined) {
  if (job.status === 'IN_PROGRESS') return 1;
  if (job.status === 'REVISION_REQUESTED') return 4;
  if (job.status === 'COMPLETED') return 6;
  if (job.status === 'SUBMITTED_FOR_REVIEW') return latest && latest.version > 1 ? 5 : 3;
  return 0;
}

function ownership(job: Job, user: User) {
  if (job.status === 'COMPLETED') return 'Quy trình công việc đã hoàn thành';
  if (job.status === 'IN_PROGRESS') return user.userType === 'FREELANCER'
    ? 'Đến lượt bạn bàn giao công việc' : 'Đang chờ Freelancer bàn giao';
  if (job.status === 'SUBMITTED_FOR_REVIEW') return user.userType === 'CLIENT'
    ? 'Cần bạn duyệt bàn giao' : 'Đang chờ Client phản hồi';
  if (job.status === 'REVISION_REQUESTED') return user.userType === 'FREELANCER'
    ? 'Bạn cần chỉnh sửa theo phản hồi' : 'Đang chờ Freelancer gửi bản sửa';
  return jobLabel(job.status);
}

function LatestSubmission({ submission }: { submission: JobSubmission }) {
  return <section className="latest-submission min-w-0 pb-6 [border-top-width:3px] [border-top-style:solid] border-t-vermilion mt-6 [.lifecycle-complete_&]:border-t-mint" id="latest-submission" tabIndex={-1} aria-label="Bản bàn giao mới nhất">
    <SectionHeading title={'Bản bàn giao #' + submission.version} aside={submissionLabel(submission.status)} />
    {submission.reviewerFeedback && <section className={feedbackDocumentClass} aria-label={'Phản hồi Client cho bản #' + submission.version}>
      <SectionHeading title="Phản hồi Client" level={3} />
      <p>{submission.reviewerFeedback}</p>
      <span className={metadataClass}>Đã phản hồi {timestamp(submission.reviewedAt)}</span>
    </section>}
    <p className={contractCancellationSharedClass}>{submission.summary}</p>
    <DeliverableLink value={submission.deliverableUrl} />
    <div className="flex flex-wrap gap-y-2 gap-x-6 mt-4 text-soft-ink text-meta">
      <span>Gửi {timestamp(submission.createdAt)}</span>
      {submission.reviewedAt && <span>Đã xem xét {timestamp(submission.reviewedAt)}</span>}
      <span>Cập nhật {timestamp(submission.updatedAt)}</span>
    </div>
  </section>;
}

function HistoryLedger({ submissions, loading, error, retry }: {
  submissions: JobSubmission[]; loading: boolean; error: string; retry: () => void;
}) {
  const older = submissions.slice(1);
  return <section className="min-w-0" aria-label="Lịch sử bàn giao">
    <SectionHeading title="Lịch sử bàn giao" aside={submissions.length + ' phiên bản'} />
    {loading ? <p role="status">Đang tải lịch sử bàn giao…</p>
      : error ? <div className={workLifecycleSharedClass} role="alert"><p>{error}</p>
        <button className={adminDisputesSharedClass} type="button" onClick={retry}>Tải lại lịch sử</button></div>
      : submissions.length === 0 ? <p className="m-0 text-soft-ink text-meta">Chưa có bản bàn giao nào được ghi nhận.</p>
      : older.length === 0 ? <p className="m-0 text-soft-ink text-meta">Bản mới nhất được trình bày ở trên. Chưa có phiên bản cũ.</p>
      : <div className="ledger-rows">{older.map((submission) =>
        <details className={ledgerRowClass} key={submission.id}>
          <summary><strong>#{submission.version}</strong><span>{submissionLabel(submission.status)}</span>
            <time>{timestamp(submission.createdAt)}</time></summary>
          <div className={ledgerBodyClass}><p>{submission.summary}</p>
          {submission.reviewerFeedback && <p className="bg-pale-acid p-3">Phản hồi: {submission.reviewerFeedback}</p>}
          {submission.deliverableUrl && <div className="ledger-link"><DeliverableLink value={submission.deliverableUrl} /></div>}
          <div className="flex flex-wrap gap-y-2 gap-x-4 text-soft-ink">{submission.reviewedAt && <span>Đã xem xét {timestamp(submission.reviewedAt)}</span>}
            {submission.updatedAt && <span>Cập nhật {timestamp(submission.updatedAt)}</span>}</div></div>
        </details>)}</div>}
  </section>;
}

export function WorkLifecycle(props: { job: Job; user: User; onJobUpdated: (job: Job) => void; children?: ReactNode; footer?: ReactNode }) {
  return props.job.contract ? <ContractLifecycle {...props} /> : <LegacyWorkLifecycle {...props} />;
}

function LegacyWorkLifecycle({ job, user, onJobUpdated, children, footer }: {
  job: Job; user: User; onJobUpdated: (job: Job) => void; children?: ReactNode; footer?: ReactNode;
}) {
  const client = user.userType === 'CLIENT' && job.clientUserId === user.id;
  const freelancer = user.userType === 'FREELANCER' && job.freelancerId === user.id;
  const [submissions, setSubmissions] = useState<JobSubmission[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [success, setSuccess] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [feedback, setFeedback] = useState('');
  const [decision, setDecision] = useState<'revision' | 'approve' | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!client && !freelancer) {
      setHistoryLoading(false);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    api.submissions(job.id).then(
      list => { if (active) { setSubmissions([...list].sort((a, b) => b.version - a.version)); setHistoryLoading(false); } },
      cause => { if (active) { setHistoryError(message(cause)); setHistoryLoading(false); } },
    );
    return () => { active = false; };
  }, [job.id, attempt, client, freelancer]);

  const synchronize = useCallback(async () => {
    const [nextJob, list] = await Promise.all([api.job(job.id), api.submissions(job.id)]);
    setSubmissions([...list].sort((a, b) => b.version - a.version));
    setHistoryError('');
    onJobUpdated(nextJob);
    return nextJob;
  }, [job.id, onJobUpdated]);

  async function retrySync() {
    try {
      await synchronize();
      setConfirmed(false);
      setSyncError('');
      setMutationError('');
    } catch (cause) {
      setSyncError(message(cause));
    }
  }

  async function mutate(action: () => Promise<unknown>, expectedStatus: string, successText: string) {
    if (busyRef.current || confirmed) return;
    busyRef.current = true;
    setBusy(true);
    setMutationError('');
    setSyncError('');
    setSuccess('');
    let accepted = false;
    try {
      await action();
      accepted = true;
      setConfirmed(true);
      const fresh = await synchronize();
      if (fresh.status === expectedStatus) {
        setConfirmed(false);
        setDecision(null);
        setSummary('');
        setDeliverableUrl('');
        setFeedback('');
        setSuccess(successText);
      } else {
        setSyncError('Thao tác đã được ghi nhận. Tải lại trạng thái từ Marketplace trước khi tiếp tục.');
      }
    } catch (cause) {
      if (accepted) {
        setSyncError('Thao tác đã được ghi nhận nhưng chưa tải lại được trạng thái: ' + message(cause));
        setSuccess(successText);
      } else {
        try {
          const fresh = await synchronize();
          if (fresh.status === expectedStatus) {
            setConfirmed(false);
            setDecision(null);
            setSuccess(successText);
          } else {
            setMutationError(message(cause));
          }
        } catch {
          setMutationError(message(cause));
          if (cause instanceof ApiError && cause.status === 0) {
            setConfirmed(true);
            setSyncError('Chưa xác nhận được kết quả. Tải lại từ Marketplace trước khi thử tiếp.');
          }
        }
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!freelancer || (job.status !== 'IN_PROGRESS' && job.status !== 'REVISION_REQUESTED')) return;
    const text = summary.trim();
    const url = deliverableUrl.trim();
    if (!text || text.length > MAX_TEXT) {
      setMutationError('Tóm tắt bàn giao là bắt buộc và không quá 10.000 ký tự.');
      return;
    }
    if (url.length > MAX_URL || (url && !safeDeliverableUrl(url))) {
      setMutationError('Liên kết bàn giao phải là URL HTTP/HTTPS hợp lệ, tối đa 2.048 ký tự.');
      return;
    }
    void mutate(() => api.submitWork(job.id, text, url || null), 'SUBMITTED_FOR_REVIEW',
      'Đã gửi bàn giao. Trạng thái mới được lấy từ Marketplace.');
  }

  function requestRevision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || job.status !== 'SUBMITTED_FOR_REVIEW') return;
    const text = feedback.trim();
    if (!text || text.length > MAX_TEXT) {
      setMutationError('Phản hồi chỉnh sửa là bắt buộc và không quá 10.000 ký tự.');
      return;
    }
    void mutate(() => api.requestRevision(job.id, text), 'REVISION_REQUESTED',
      'Đã gửi yêu cầu chỉnh sửa. Phản hồi được lưu trên bản bàn giao.');
  }

  const latest = submissions[0];
  const active = currentRailIndex(job, latest);
  const tone = job.status === 'REVISION_REQUESTED' ? 'revision'
    : job.status === 'COMPLETED' ? 'complete'
      : job.status === 'SUBMITTED_FOR_REVIEW' ? 'review' : 'working';
  const canSubmit = freelancer && !historyLoading && !historyError &&
    (job.status === 'IN_PROGRESS' ||
      (job.status === 'REVISION_REQUESTED' && latest?.status === 'REVISION_REQUESTED'));
  const canReview = client && job.status === 'SUBMITTED_FOR_REVIEW' &&
    !historyLoading && !historyError && latest?.status === 'SUBMITTED';

  if (!client && !freelancer) return null;
  return <div className={'lifecycle min-w-0 mt-4 [&_:is(#latest-submission,_#work-primary-action)]:[scroll-margin-top:--spacing(6)] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-width:3px] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-style:solid] [&_:is(#latest-submission,_#work-primary-action):focus-visible]:outline-cobalt [&_:is(#latest-submission,_#work-primary-action):focus-visible]:[outline-offset:3px] lifecycle-' + tone}>
    <section className="ownership-band flex justify-between flex-wrap items-center gap-y-3 gap-x-6 p-4 bg-pale-mint [.lifecycle-review_&]:bg-pale-vermilion [.lifecycle-revision_&]:[border-top-width:4px] [.lifecycle-revision_&]:[border-top-style:solid] [.lifecycle-revision_&]:border-t-acid [.lifecycle-revision_&]:pt-3 [.lifecycle-revision_&]:bg-cream [.lifecycle-complete_&]:bg-pale-mint [&>div]:min-w-0 [&_h2]:m-0 [&_h2]:text-subsection [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:wrap-anywhere [&_p]:max-w-[var(--content-measure)] [&_p]:mt-2 [&_p]:mx-0 [&_p]:mb-0 [&_p]:text-[14px] upto-780:items-start upto-780:flex-col upto-780:gap-[9px] [.lifecycle-money-pending_&]:bg-cream [.lifecycle-money-pending_&]:[border-top-width:4px] [.lifecycle-money-pending_&]:[border-top-style:solid] [.lifecycle-money-pending_&]:border-t-acid [.lifecycle-money-active_&]:bg-cream [.lifecycle-money-active_&]:[border-top-width:4px] [.lifecycle-money-active_&]:[border-top-style:solid] [.lifecycle-money-active_&]:border-t-acid [.lifecycle-money-error_&]:bg-cream [.lifecycle-money-error_&]:[border-top-width:4px] [.lifecycle-money-error_&]:[border-top-style:solid] [.lifecycle-money-error_&]:border-t-vermilion" aria-label="Lượt thực hiện">
      <div><h2>{ownership(job, user)}</h2>
        {job.status === 'COMPLETED' && <p>Xử lý tài chính có thể tiếp tục sau khi phần việc hoàn tất.</p>}</div>
      <ActionGroup>
        {job.status === 'REVISION_REQUESTED' && latest?.reviewerFeedback && <a className={adminDisputesShared2Class} href="#latest-submission">Xem phản hồi ↓</a>}
        {canSubmit && <a className={adminDisputesShared2Class} href="#work-primary-action">{job.status === 'REVISION_REQUESTED' ? 'Soạn bản sửa' : 'Soạn bàn giao'} ↓</a>}
        {canReview && <a className={adminDisputesShared2Class} href="#latest-submission">Xem bản bàn giao ↓</a>}
        {job.status === 'COMPLETED' && <Link className={buttonClass} to={'/finance?jobId=' + encodeURIComponent(job.id)}>Xem bằng chứng thanh toán →</Link>}
      </ActionGroup>
    </section>

    {children}
    {latest && <LatestSubmission submission={latest} />}

    {canSubmit && <section className="work-composer min-w-0 pb-6 [&_form]:grid [&_form]:min-w-0 [&_form]:gap-6 [&_form]:max-w-215 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-[14px] [&_label]:font-[700] [&_label_span]:text-soft-ink [&_label_span]:text-meta [&_label_span]:font-[500] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:p-3 [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:[font-style:inherit] [&_textarea]:[font-variant:inherit] [&_textarea]:[font-weight:inherit] [&_textarea]:[font-stretch:inherit] [&_textarea]:text-[length:inherit] [&_textarea]:leading-[inherit] [&_textarea]:[font-family:inherit] [&_textarea]:resize-y [&_textarea]:min-h-[125px] [&_input]:w-full [&_input]:min-w-0 [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:p-3 [&_input]:bg-cream [&_input]:text-ink [&_input]:[font-style:inherit] [&_input]:[font-variant:inherit] [&_input]:[font-weight:inherit] [&_input]:[font-stretch:inherit] [&_input]:text-[length:inherit] [&_input]:leading-[inherit] [&_input]:[font-family:inherit] [&_input]:resize-y [&_fieldset]:min-w-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_fieldset]:[border-top-width:1px] [&_fieldset]:[border-top-style:solid] [&_fieldset]:border-t-line [&_fieldset]:m-0 [&_fieldset]:pt-4 [&_fieldset]:px-0 [&_fieldset]:pb-0 [&_legend]:pt-0 [&_legend]:pr-2 [&_legend]:pb-0 [&_legend]:pl-0 [&_legend]:font-[700]" id="work-primary-action" tabIndex={-1} aria-label="Soạn bàn giao">
      <SectionHeading title={job.status === 'REVISION_REQUESTED' ? 'Gửi bản sửa' : 'Gửi bàn giao'} />
      <form onSubmit={submit}>
        <label>Tóm tắt bàn giao <span>· bắt buộc, tối đa 10.000 ký tự</span>
          <textarea value={summary} onChange={event => setSummary(event.target.value)}
            maxLength={MAX_TEXT} required rows={6} disabled={busy || confirmed} /></label>
        <label>Liên kết bàn giao <span>· tùy chọn, HTTP/HTTPS</span>
          <input type="url" value={deliverableUrl} onChange={event => setDeliverableUrl(event.target.value)}
            maxLength={MAX_URL} disabled={busy || confirmed} placeholder="https://..." /></label>
        <ActionGroup>
          <button className={buttonClass} type="submit" disabled={busy || confirmed}>
            {busy ? 'Đang gửi…' : job.status === 'REVISION_REQUESTED' ? 'Gửi bản sửa' : 'Gửi bàn giao'}</button></ActionGroup>
      </form>
    </section>}

    {canReview && <section className="review-action min-w-0 pb-6" id="work-primary-action" tabIndex={-1} aria-label="Quyết định duyệt bàn giao">
      <SectionHeading title="Quyết định của bạn" />
      {!decision && <ActionGroup>
        <button className={buttonClass} type="button" onClick={() => setDecision('approve')} disabled={busy || confirmed}>Duyệt bàn giao</button>
        <button className={buttonSecondaryClass} type="button" onClick={() => setDecision('revision')}
          disabled={busy || confirmed}>Yêu cầu chỉnh sửa</button>
      </ActionGroup>}
      {decision === 'revision' && <form className="decision-form grid min-w-0 gap-6 max-w-215 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-[14px] [&_label]:font-[700] [&_label_span]:text-soft-ink [&_label_span]:text-meta [&_label_span]:font-[500] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:p-3 [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:[font-style:inherit] [&_textarea]:[font-variant:inherit] [&_textarea]:[font-weight:inherit] [&_textarea]:[font-stretch:inherit] [&_textarea]:text-[length:inherit] [&_textarea]:leading-[inherit] [&_textarea]:[font-family:inherit] [&_textarea]:resize-y [&_textarea]:min-h-[125px] [&>p]:max-w-[var(--content-measure)] [&>p]:m-0 [&>p]:text-[15px] [&_input:not([type=checkbox])]:w-full [&_input:not([type=checkbox])]:min-w-0 [&_input:not([type=checkbox])]:p-3 [&_input:not([type=checkbox])]:[border-width:2px] [&_input:not([type=checkbox])]:border-solid [&_input:not([type=checkbox])]:border-ink [&_input:not([type=checkbox])]:bg-cream [&_input:not([type=checkbox])]:text-ink [&_input:not([type=checkbox])]:[font-style:inherit] [&_input:not([type=checkbox])]:[font-variant:inherit] [&_input:not([type=checkbox])]:[font-weight:inherit] [&_input:not([type=checkbox])]:[font-stretch:inherit] [&_input:not([type=checkbox])]:text-[length:inherit] [&_input:not([type=checkbox])]:leading-[inherit] [&_input:not([type=checkbox])]:[font-family:inherit] [&_fieldset]:min-w-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_fieldset]:[border-top-width:1px] [&_fieldset]:[border-top-style:solid] [&_fieldset]:border-t-line [&_fieldset]:m-0 [&_fieldset]:pt-4 [&_fieldset]:px-0 [&_fieldset]:pb-0 [&_legend]:pt-0 [&_legend]:pr-2 [&_legend]:pb-0 [&_legend]:pl-0 [&_legend]:font-[700]" onSubmit={requestRevision}>
        <p>Phản hồi này sẽ gắn với bản bàn giao #{latest.version}; Freelancer sẽ gửi một phiên bản mới.</p>
        <label>Phản hồi chỉnh sửa <span>· bắt buộc, tối đa 10.000 ký tự</span>
          <textarea value={feedback} onChange={event => setFeedback(event.target.value)}
            maxLength={MAX_TEXT} required rows={5} disabled={busy || confirmed} /></label>
        <ActionGroup><button className={buttonClass} type="submit" disabled={busy || confirmed}>
          {busy ? 'Đang gửi…' : 'Gửi yêu cầu chỉnh sửa'}</button>
          <button className={buttonSecondaryClass} type="button" onClick={() => setDecision(null)}
            disabled={busy || confirmed}>Quay lại</button></ActionGroup>
      </form>}
      {decision === 'approve' && <div className={approvalConfirmClass} role="group" aria-label="Xác nhận duyệt bàn giao">
        <strong>Duyệt bản bàn giao #{latest.version}?</strong>
        <p>Duyệt sẽ hoàn tất phần việc và kích hoạt xử lý thanh toán/chi trả của backend. Tiền về ngân hàng có thể tiếp tục xử lý sau khi công việc chuyển sang Hoàn thành.</p>
        <ActionGroup><button className={buttonClass} type="button" disabled={busy || confirmed}
          onClick={() => void mutate(() => api.approveWork(job.id), 'COMPLETED',
            'Đã duyệt bàn giao. Công việc hoàn thành theo trạng thái Marketplace.')}>
          {busy ? 'Đang duyệt…' : 'Xác nhận duyệt'}</button>
          <button className={buttonSecondaryClass} type="button" disabled={busy || confirmed}
            onClick={() => setDecision(null)}>Quay lại</button></ActionGroup>
      </div>}
    </section>}

    {success && <p className="max-w-215 my-6 mx-0 py-3 px-4 bg-pale-mint text-[14px]" role="status">{success}</p>}
    {mutationError && <p className={authSharedClass} role="alert">{mutationError}</p>}
    {syncError && <div className={workLifecycleSharedClass} role="alert"><p>{syncError}</p>
      <button className={adminDisputesSharedClass} type="button" onClick={() => void retrySync()}>Tải lại trạng thái</button></div>}
    {!historyLoading && !historyError && job.status === 'SUBMITTED_FOR_REVIEW' && !latest &&
      <p className={workLifecycleSharedClass} role="alert">Marketplace chưa trả bản bàn giao để duyệt. Hãy tải lại lịch sử.</p>}
    <nav className="workflow-rail grid grid-cols-7 gap-1 mt-8 pt-4 [border-top-width:1px] [border-top-style:solid] border-t-line [&_span]:min-w-0 [&_span]:py-2 [&_span]:px-1 [&_span]:text-center [&_span]:text-label [&_span]:leading-[1.4] [&_span]:wrap-anywhere upto-780:grid-cols-4 upto-520:grid-cols-3" aria-label="Tiến trình công việc; các bước trình bày, không phải trạng thái API">
      {railSteps.map((step, index) => <span key={step} className={index === active ? 'current [.workflow-rail_&]:[border-width:2px] [.workflow-rail_&]:border-solid [.workflow-rail_&]:border-ink [.workflow-rail_&]:p-[6px_2px] [.workflow-rail_&]:bg-mint [.workflow-rail_&]:font-[800] [.lifecycle-review_.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-vermilion)_72%,_var(--color-cream))] [.lifecycle-revision_.workflow-rail_&]:bg-acid'
        : index < active ? '[.workflow-rail_&]:bg-[color:color-mix(in_srgb,_var(--color-mint)_18%,_var(--color-cream))] [.workflow-rail_&]:font-[600]' : 'future [.workflow-rail_&]:bg-cream [.workflow-rail_&]:text-soft-ink'} aria-current={index === active ? 'step' : undefined}>{step}</span>)}
    </nav>
    <HistoryLedger submissions={submissions} loading={historyLoading} error={historyError}
      retry={() => setAttempt(value => value + 1)} />
    {footer}
    {submissions.length > 0 && <EvidenceDisclosure summary="Mã tham chiếu bàn giao">
      <dl className={contractCancellationShared2Class}>{submissions.map(item => <div key={item.id}>
        <dt>Bản #{item.version}</dt><dd><code>{item.id}</code></dd></div>)}</dl>
    </EvidenceDisclosure>}
  </div>;
}

// List presentation only: links open the existing workspace and never mutate work or money.
const myWorkStates = {
  AWAITING_PAYMENT: { surface: 'cream', icon: Hourglass, action: 'Xem trạng thái', copy: 'Đang chờ Client hoàn tất nạp tiền trước khi công việc bắt đầu.' },
  IN_PROGRESS: { surface: 'cobalt', icon: PencilLine, action: 'Tiếp tục công việc', copy: 'Bạn có thể tiếp tục chuẩn bị và gửi bàn giao.' },
  SUBMITTED_FOR_REVIEW: { surface: 'acid', icon: Clock3, action: 'Xem bàn giao', copy: 'Bàn giao đang chờ Client phản hồi.' },
  REVISION_REQUESTED: { surface: 'vermilion', icon: RotateCcw, action: 'Xem phản hồi', copy: 'Client đã yêu cầu chỉnh sửa. Mở công việc để xem phản hồi.' },
  COMPLETED: { surface: 'mint', icon: CircleCheck, action: 'Xem hồ sơ', copy: 'Phần công việc đã hoàn tất.' },
  CANCELLED: { surface: 'cream', icon: Ban, action: 'Xem hồ sơ', copy: 'Công việc đã được hủy.' },
} as const;

function myWorkPresentation(job: Job) {
  const state = myWorkStates[job.status as keyof typeof myWorkStates]
    ?? { surface: 'cream' as const, icon: Hourglass, action: 'Xem trạng thái', copy: 'Mở công việc để xem trạng thái từ Marketplace.' };
  const contract = job.contract;
  if (contract?.status === 'DISPUTED' || contract?.milestoneStatus === 'DISPUTED') {
    return { ...state, surface: 'vermilion' as const, icon: Scale, action: 'Xem tranh chấp', context: 'Hợp đồng đang tranh chấp', copy: 'Mở công việc để xem hồ sơ tranh chấp và trạng thái xử lý.' };
  }
  if (contract?.milestoneStatus === 'REFUND_PENDING') {
    return { ...state, surface: 'cream' as const, icon: Hourglass, action: 'Xem trạng thái', context: 'Đang đối soát hoàn tiền', copy: 'Hoàn tiền đang được xử lý, chưa được xác nhận hoàn tất.' };
  }
  if (contract?.milestoneStatus === 'RELEASE_PENDING') {
    return { ...state, surface: 'acid' as const, icon: Hourglass, action: 'Xem trạng thái', context: 'Đã duyệt · đang xử lý tiền', copy: 'Phần bàn giao đã được duyệt; xử lý tiền chưa hoàn tất.' };
  }
  if (contract?.status === 'CANCELLED' || contract?.milestoneStatus === 'REFUNDED') {
    return { ...state, surface: 'cream' as const, icon: Ban, action: 'Xem hồ sơ', context: 'Hợp đồng đã hủy', copy: 'Mở hồ sơ để xem bằng chứng và trạng thái tài chính riêng.' };
  }
  return { ...state, context: null };
}

function MyWorkRecord({ job, primary }: { job: Job; primary: boolean }) {
  const state = myWorkPresentation(job);
  const Icon = state.icon;
  const due = job.contract?.deliveryDueAt ?? job.deliveryDueAt;
  const contract = job.contract;
  const revisionTerms = contract && Number.isInteger(contract.revisionsUsed) && contract.revisionsUsed >= 0
    && Number.isInteger(contract.maxRevisions) && contract.maxRevisions >= 0;
  const titleId = 'my-work-' + job.id;
  const status = <span className={'job-progress-marker text-[15px] leading-[1.4] inline-flex items-center gap-[7px] [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-[color:var(--progress-color,_var(--color-ink))] text-[color:var(--progress-text,_var(--color-cream))] font-[750] [border-radius:0] [&_svg]:shrink-0 [.my-work-primary-record_&]:text-[16px] [.my-work-ledger-row_&]:[border-left-width:5px] [.my-work-ledger-row_&]:[border-left-style:solid] [.my-work-ledger-row_&]:border-l-ink [.my-work-ledger-row_&]:pl-[9px] [.my-work-ledger-row_&:where(.my-work-status--cobalt)]:border-cobalt [.my-work-ledger-row_&:where(.my-work-status--vermilion)]:border-vermilion [.my-work-ledger-row_&:where(.my-work-status--acid)]:border-acid [.my-work-ledger-row_&:where(.my-work-status--mint)]:border-mint [:is(.job-identity-row)_&]:[border-width:1.5px] [:is(.job-identity-row)_&]:border-solid [:is(.job-identity-row)_&]:border-ink [:is(.job-identity-row)_&]:p-[3px_7px] [.job-identity-row_&]:bg-[color:var(--progress-color)] [.job-identity-row_&]:text-[color:var(--progress-text)] [.ku-tape_&]:[border-width:0] [.ku-tape_&]:border-none [.ku-tape_&]:border-[color:currentcolor] [.ku-tape_&]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-[color:var(--progress-color)] [.explore-job-row:first-child_&]:text-[color:var(--progress-text)] [.job-editor-preview-paper_&]:[justify-self:start] [.job-editor-preview-paper_&]:text-[14px] upto-1100:[.job-editor-preview-paper>&]:col-[2] my-work-status--' + state.surface + ' ' + jobStateTone(job.status)}>
    <Icon size={20} aria-hidden="true" /><span>{jobLabel(job.status)}</span></span>;
  const facts = <div className="my-work-facts flex flex-wrap gap-[8px_20px] text-[15px] leading-[1.5] mt-4 [&>span]:inline-flex [&>span]:flex-wrap [&>span]:items-center [&>span]:gap-[6px] [&_svg]:shrink-0 [&_time]:font-[650] [&_strong]:font-[650] [&:empty]:hidden [.my-work-ledger-row_&]:mt-[2px]">
    {due && <span><CalendarDays size={18} aria-hidden="true" />Hạn bàn giao <time dateTime={due}>{date(due)}</time></span>}
    {revisionTerms && <span><RotateCcw size={17} aria-hidden="true" />Chỉnh sửa <strong>{contract.revisionsUsed} / {contract.maxRevisions}</strong></span>}
  </div>;
  const copy = <>{!primary && <JobCategoryPlate job={job} />}<h3 id={titleId}>{job.title}</h3>
    {job.description && <p className="text-[16px] leading-[1.5] m-0 font-[450] [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden [.my-work-ledger-row_&]:[-webkit-line-clamp:1] [.my-work-ledger-row_&]:text-soft-ink">{job.description}</p>}
    {!!job.skills?.length && <ul className="my-work-skills flex flex-wrap [list-style:none] p-0 m-[12px_0_0] gap-[6px] [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[550] [&_li]:p-[3px_7px] [&_li]:bg-cream [&_li]:text-ink [&_li]:[border-width:1px] [&_li]:border-solid [&_li]:border-ink [&_li]:wrap-anywhere" aria-label="Kỹ năng công việc">
      {job.skills.map(skill => <li key={skill}>{skill}</li>)}
    </ul>}
  </>;
  const action = <div className="my-work-next grid gap-[18px] justify-items-stretch min-w-0 [.my-work-primary-record_&]:[border-left-width:1.5px] [.my-work-primary-record_&]:[border-left-style:solid] [.my-work-primary-record_&]:border-l-[color:currentColor] [.my-work-primary-record_&]:pl-6 upto-1100:[.my-work-primary-record_&]:pl-[18px]">
    <span className="my-work-budget grid gap-1 text-[15px] leading-[1.4] font-[500] [&_strong]:text-[26px] [&_strong]:leading-[1.2] [&_strong]:tracking-[-.02em] [&_strong]:font-[800] [&_strong]:[font-variant-numeric:tabular-nums] [.my-work-ledger-row_&_strong]:text-[21px]">Ngân sách <strong>{money(job.budgetUsd)}</strong></span>
    <Link className={primary ? buttonClass : 'inline-flex items-center justify-between gap-[10px] text-[16px] leading-[1.4] font-[700] [text-underline-offset:4px]'} to={'/work/' + job.id}
      aria-label={state.action + ': ' + job.title}>{state.action} <KineticActionArrow /></Link>
  </div>;
  const context = <div className="text-[15px] leading-[1.5] mt-4 [&>strong]:block [&>strong]:mb-1 [&>strong]:font-[750] [&_p]:text-[length:inherit] [&_p]:leading-[inherit] [&_p]:m-0 [.my-work-ledger-row_&]:mt-2">
    {state.context && <strong>{state.context}</strong>}<p>{state.copy}</p>
  </div>;
  if (primary) return <li className="p-[0_6px_6px_0] mb-5">
    <KineticCard variant={state.surface} aria-labelledby={titleId} className="my-work-primary-record grid grid-cols-[150px_minmax(0,_1fr)_240px] gap-7 items-center p-7 [&_h3]:text-[30px] [&_h3]:mt-4 upto-1100:grid-cols-[110px_minmax(0,_1fr)_205px] upto-1100:gap-5 upto-1100:p-[22px] upto-1100:[&_h3]:text-[26px]">
      <div className="min-w-0" aria-hidden="true"><JobThumbnail job={job} /></div>
      <div className="min-w-0"><TapeSticker variant="cream" rotation={-1}>{status}</TapeSticker>
        {copy}{facts}{context}</div>
      {action}
    </KineticCard>
  </li>;
  return <KineticLedgerRow className={'my-work-ledger-row job-identity-row grid-cols-[86px_minmax(0,_1fr)_220px] gap-6 p-[22px_0] pl-[22px] bg-cream [box-shadow:none] upto-1100:grid-cols-[72px_minmax(0,_1fr)_205px] upto-1100:gap-5 upto-1100:pl-5 upto-1100:[&_h3]:text-[19px] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-[6px] [&::before]:bg-[color:var(--progress-color,_var(--color-ink))] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:[&::before]:w-[5px] ' + jobStateTone(job.status)} aria-labelledby={titleId}
    thumbnail={<JobIdentityCluster job={job} />} title={copy} status={status}
    metadata={<>{facts}{context}</>} action={action} />;
}

export function MyWork() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<Job> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.myJobs(page).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(message(cause)); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, attempt]);
  return <div className="my-work-page min-w-0 [&_h3]:text-[21px] [&_h3]:leading-[1.3] [&_h3]:tracking-[-.02em] [&_h3]:m-[0_0_8px] [&_h3]:font-[800] [&_h3]:wrap-anywhere">
    <PageHeading eyebrow="" descriptionClassName="[.my-work-page_&]:text-[18px] [.my-work-page_&]:leading-[1.5] [.my-work-page_&]:font-[500] [.my-work-page_&]:max-w-[75ch]"
      title={<><span className="relative inline-block">Công việc
        <RoughBurst seedKey="my-work-heading:left" accent="vermilion" size={40} className="my-work-rays [.my-work-page_&]:absolute [.my-work-page_&]:max-w-[none] top-[-19px] left-[-18px] [transform:rotate(-8deg)]" />
      </span>{' '}<span className="my-work-title-emphasis relative inline-block text-vermilion">của bạn.
        <RoughUnderline seedKey="my-work-heading:underline" size={240} />
        <RoughBurst seedKey="my-work-heading:right" accent="ink" size={42} className="my-work-rays [.my-work-page_&]:absolute [.my-work-page_&]:max-w-[none] right-[-38px] top-[5px] [transform:rotate(92deg)]" />
      </span></>}
      description="Các công việc đã được giao và bước tiếp theo của bạn từ Marketplace." />
    <section className="my-work-results min-w-0" aria-label="Công việc được giao" aria-busy={loading}>
    <header className="my-work-results-heading flex flex-wrap items-baseline justify-between gap-[10px_24px] mb-5 [&_h2]:text-[26px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:m-0 [&_p]:text-[16px] [&_p]:leading-[1.4] [&_p]:font-[500] [&_p]:text-soft-ink [&_p]:m-0 [&_p_strong]:text-ink [&_p_strong]:text-[24px] [&_p_strong]:mr-[5px]"><h2>Hồ sơ công việc</h2>
      {!loading && !error && result && <p aria-live="polite"><strong>{result.totalElements}</strong> công việc được giao</p>}
    </header>
    {loading ? <StatePanel kind="loading" title="Đang tải công việc" body="Đang lấy công việc đã giao từ Marketplace." />
      : error ? <StatePanel kind="error" title="Không thể tải công việc" body={error}
        action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />
      : !result || result.data.length === 0 ? <div className="my-work-empty">
        <StatePanel kind="empty" title="Chưa có công việc được giao"
          body="Công việc xuất hiện ở đây sau khi Client chọn bạn từ danh sách ứng tuyển." />
        <ActionGroup><Link className={buttonClass} to="/work/applications">Xem ứng tuyển <KineticActionArrow /></Link>
          <Link className={adminDisputesShared2Class} to="/work">Khám phá công việc <KineticActionArrow /></Link></ActionGroup>
      </div>
      : <><ul className="my-work-ledger [list-style:none] p-0 m-0" aria-label="Hồ sơ công việc được giao">
        {result.data.map((item, index) => <MyWorkRecord key={item.id} job={item} primary={index === 0} />)}
      </ul><Pagination page={result} onPage={setPage} /></>}
    </section>
  </div>;
}
