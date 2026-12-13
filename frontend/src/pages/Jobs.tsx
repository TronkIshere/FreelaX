import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Ban, BriefcaseBusiness, CalendarDays, ChevronDown, CircleCheck, Clock3, Hourglass, PencilLine, Plus, RotateCcw, Search, SlidersHorizontal, UserRound, X } from 'lucide-react';
import { api } from '@/api/client';
import { applicationLabel, date, jobLabel, money } from '@/lib/status';
import { ActionGroup, FactGrid, PageHeading, StatePanel } from '@/components/ui/PageBlocks';
import type { DiscoverJob, DiscoveryFilters, Job, Page } from '@/api/types';
import { KineticActionArrow, KineticCard, KineticLedgerRow, RoughBurst, RoughUnderline, TapeSticker } from '@/components/ui/kinetic';
import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { jobCategories, parseJobSkills } from '@/lib/jobDiscovery';
import { JobCategoryPlate, JobIdentityCluster, jobStateTone } from '@/components/ui/JobRowIdentity';
import { buttonClass, buttonSecondaryClass, jobsSharedClass, metadataClass, paginationClass } from '@/components/ui/classNames';

function statusClass(status: string) {
  if (status === 'COMPLETED' || status === 'IN_PROGRESS') return 'mint';
  if (status === 'SUBMITTED_FOR_REVIEW') return 'verm';
  if (status === 'CANCELLED') return 'muted';
  return 'acid';
}

function JobRow({ job, kind }: { job: Job | DiscoverJob; kind: 'client' | 'discover' }) {
  const discovered = kind === 'discover' ? job as DiscoverJob : null;
  const participant = kind === 'client' ? job as Job : null;
  const application = discovered?.applicationStatus
    ? applicationLabel(discovered.applicationStatus)
    : discovered?.hasApplied ? 'Đã ứng tuyển' : 'Chưa ứng tuyển';
  const ownership = discovered
    ? discovered.client?.displayName || 'Client'
    : participant?.freelancerId ? 'Đã giao người thực hiện' : 'Chưa giao người thực hiện';
  const due = participant?.contract?.deliveryDueAt ?? job.deliveryDueAt;
  const maxRevisions = participant?.contract?.maxRevisions ?? job.maxRevisions;
  const revisionsUsed = participant?.contract?.revisionsUsed;
  const terms = [
    ...(due ? [{ label: 'Hạn bàn giao', value: date(due) }] : []),
    ...(typeof maxRevisions === 'number' && Number.isFinite(maxRevisions)
      ? [{ label: 'Chỉnh sửa', value: typeof revisionsUsed === 'number'
        ? revisionsUsed + '/' + maxRevisions + ' lần' : 'Tối đa ' + maxRevisions + ' lần' }] : []),
  ];
  const href = '/work/' + job.id + (!discovered && job.status === 'OPEN' ? '/applications' : '');
  const action = discovered ? (discovered.hasApplied ? 'Xem công việc' : 'Chi tiết & ứng tuyển')
    : job.status === 'OPEN' ? 'Xem ứng tuyển'
    : job.status === 'SUBMITTED_FOR_REVIEW' ? 'Duyệt bàn giao' : 'Xem công việc';
  return <article className="job-row grid grid-cols-[minmax(0,_1.8fr)_minmax(0,_1fr)_minmax(0,_1fr)] gap-8 [align-items:start] py-6 px-0 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line upto-1120:grid-cols-[minmax(0,_1.6fr)_minmax(0,_1fr)_minmax(0,_1fr)] upto-1120:gap-6 upto-760:grid-cols-[1fr] upto-760:gap-4" aria-labelledby={'job-' + job.id}>
    <div className="min-w-0 [&_h3]:mt-0 [&_h3]:mx-0 [&_h3]:mb-2 [&_h3]:text-[22px] [&_h3]:leading-[1.25] [&_h3]:tracking-[-.025em] [&_h3]:wrap-anywhere [&_h3]:text-balance [&_h3_a]:[text-decoration-thickness:1px] [&_h3_a]:[text-underline-offset:4px] [&_p]:[display:-webkit-box] [&_p]:[-webkit-line-clamp:2] [&_p]:[-webkit-box-orient:vertical] [&_p]:overflow-hidden [&_p]:wrap-anywhere [&_p]:max-w-[var(--content-measure)] [&_p]:m-0 [&_p]:text-soft-ink [&_p]:text-[15px] [&_p]:leading-[1.5] [.job-row_&_a]:[text-decoration-thickness:2px] [.job-row_&_a]:[text-underline-offset:4px] [.job-row_&_a:hover]:text-vermilion">
      <h3 id={'job-' + job.id}><Link to={'/work/' + job.id} state={{ job }}>{job.title}</Link></h3>
      <p>{job.description}</p>
    </div>
    <div className="job-row-facts min-w-0">
      <FactGrid label="Ngân sách và trạng thái" facts={[
        { label: 'Ngân sách', value: <span className="amount [.job-row-facts_&]:text-[24px] [.job-row-facts_&]:leading-[1.2] [.job-row-facts_&]:font-[800]">{money(job.budgetUsd)}</span> },
        { label: 'Trạng thái', value: <span className={'[.job-row-facts_&]:block pl-[9px] [border-left-width:5px] [border-left-style:solid] border-l-acid [&.mint]:border-mint [&.verm]:border-vermilion [&.muted]:border-line [.explore-job-row_&]:text-[14px] [.explore-job-row_&]:p-[4px_7px] [.explore-job-row:first-child_&]:bg-acid [.explore-job-row:first-child_&]:text-ink ' + statusClass(job.status)}>{jobLabel(job.status)}</span> },
      ]} />
      {terms.length > 0 && <dl className="job-terms flex flex-wrap gap-y-2 gap-x-4 mt-4 mx-0 mb-0 text-soft-ink text-label leading-[1.5] [&_div]:min-w-0 [&_dt]:font-[500] [&_dd]:m-0 [&_dd]:wrap-anywhere">{terms.map(term => <div key={term.label}>
        <dt>{term.label}</dt><dd>{term.value}</dd></div>)}</dl>}
    </div>
    <div className="job-row-next min-w-0 flex flex-col gap-3 [&_p]:m-0 [.explore-job-row_&]:flex [.explore-job-row_&]:items-start [.explore-job-row_&]:gap-[14px] [.explore-job-row_&]:text-[14px] from-761-upto-1120:[.explore-job-row_&]:flex from-761-upto-1120:[.explore-job-row_&]:flex-row from-761-upto-1120:[.explore-job-row_&]:flex-wrap from-761-upto-1120:[.explore-job-row_&]:items-center from-761-upto-1120:[.explore-job-row_&]:gap-[12px_24px]">
      <p className={metadataClass}>{ownership}{discovered && <><br />Ứng tuyển: {application}</>}</p>
      <ActionGroup><Link className={buttonSecondaryClass} to={href} state={{ job }}>{action} →</Link></ActionGroup>
      <span className={metadataClass}>Đăng {date(job.createdAt)}</span>
    </div>
  </article>;
}

function ExploreJobRow({ job, primary }: { job: DiscoverJob; primary: boolean }) {
  const application = job.applicationStatus ? applicationLabel(job.applicationStatus)
    : job.hasApplied ? 'Đã ứng tuyển' : 'Chưa ứng tuyển';
  return <KineticLedgerRow className={'job-row explore-job-row grid grid-cols-[minmax(0,_1.8fr)_minmax(0,_1fr)_minmax(0,_1fr)] gap-8 [&]:[align-items:start] py-6 px-0 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line upto-1120:grid-cols-[minmax(0,_1.6fr)_minmax(0,_1fr)_minmax(0,_1fr)] upto-1120:gap-6 upto-760:grid-cols-[1fr] upto-760:gap-4 [.explore-page_&]:grid-cols-[148px_minmax(0,_1fr)_192px] [.explore-page_&]:gap-[22px] [.explore-page_&]:p-[24px_0] [.explore-page_&]:items-center [.explore-page_&]:[border-bottom-width:2px] [.explore-page_&]:[border-bottom-style:solid] [.explore-page_&]:border-b-ink [&_h3]:text-[22px] [&_h3]:leading-[1.25] [&_h3]:m-[0_0_12px] [&_h3]:font-[800] [&_h3]:tracking-[-.025em] [&_h3_a]:[text-decoration:none] [&_h3_a:hover]:[text-decoration:underline] [&_h3_a:hover]:[text-underline-offset:4px] [.explore-page_&:first-child]:bg-vermilion [.explore-page_&:first-child]:text-cream [.explore-page_&:first-child]:p-[20px_16px] [.explore-page_&:first-child]:[border-width:2px] [.explore-page_&:first-child]:border-solid [.explore-page_&:first-child]:border-ink [.explore-page_&:first-child]:mt-4 [&:first-child_:is(.explore-excerpt,_.explore-client,_.explore-budget>span,_.ku-ledger-metadata)]:text-cream [&:first-child_:is(.explore-excerpt,_.explore-client,_.explore-budget>span,_.ku-ledger-metadata)]:opacity-[.92] from-761-upto-1120:[.explore-page_&]:grid-cols-[112px_minmax(0,_1fr)] from-761-upto-1120:[.explore-page_&]:gap-[18px] from-761-upto-1120:[.explore-page_&]:[align-items:start] from-761-upto-1120:[&_h3]:text-[20px] [.explore-page_&.job-identity-row]:pl-[22px] upto-1100:[.explore-page_&.job-identity-row]:pl-5' + (primary ? '' : ' job-identity-row pl-[22px] bg-cream [box-shadow:none] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-[6px] [&::before]:bg-[color:var(--progress-color,_var(--color-ink))] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:pl-5 upto-1100:[&::before]:w-[5px] ' + jobStateTone(job.status))} aria-labelledby={'job-' + job.id}
    thumbnail={primary ? <JobThumbnail job={job} /> : <JobIdentityCluster job={job} />}
    title={<>{!primary && <JobCategoryPlate job={job} />}<h3 id={'job-' + job.id}><Link to={'/work/' + job.id} state={{ job }}>{job.title}</Link></h3>
      {job.description && <p className="explore-excerpt [.explore-job-row_&]:[display:-webkit-box] [.explore-job-row_&]:[-webkit-line-clamp:3] [.explore-job-row_&]:[-webkit-box-orient:vertical] [.explore-job-row_&]:overflow-hidden [.explore-job-row_&]:text-[16px] [.explore-job-row_&]:leading-[1.5] [.explore-job-row_&]:font-[400] [.explore-job-row_&]:text-soft-ink [.explore-job-row_&]:m-0">{job.description}</p>}
      {!!job.skills?.length && <div className="explore-job-skills flex flex-wrap gap-[6px] mt-3" aria-label="Kỹ năng công việc">
        {job.skills.map(skill => <span className="skill-tag [.explore-job-skills_&]:[border-width:1px] [.explore-job-skills_&]:border-solid [.explore-job-skills_&]:border-ink [.explore-job-skills_&]:p-[3px_7px] [.explore-job-skills_&]:text-[14px] [.explore-job-skills_&]:leading-[1.4] [.explore-job-skills_&]:font-[550] [.explore-job-skills_&]:text-ink [.explore-job-skills_&]:bg-cream" key={skill}>{skill}</span>)}</div>}</>}
    status={<span className={'job-progress-marker [.job-row-facts_&]:block inline-flex items-center gap-[7px] [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-[color:var(--progress-color,_var(--color-ink))] text-[color:var(--progress-text,_var(--color-cream))] font-[750] [border-radius:0] [&.mint]:border-mint [&.verm]:border-vermilion [&.muted]:border-line [.explore-job-row_&]:text-[14px] [.explore-job-row_&]:p-[4px_7px] [.explore-job-row:first-child_&]:bg-[color:var(--progress-color)] [.explore-job-row:first-child_&]:text-[color:var(--progress-text)] [.job-identity-row_&]:[border-width:1.5px] [.job-identity-row_&]:border-solid [.job-identity-row_&]:border-ink [.job-identity-row_&]:p-[3px_7px] [.job-identity-row_&]:bg-[color:var(--progress-color)] [.job-identity-row_&]:text-[color:var(--progress-text)] [.ku-tape_&]:[border-width:0] [.ku-tape_&]:border-none [.ku-tape_&]:border-[color:currentcolor] [.ku-tape_&]:p-[3px_5px] [.job-editor-preview-paper_&]:[justify-self:start] [.job-editor-preview-paper_&]:text-[14px] upto-1100:[.job-editor-preview-paper>&]:col-[2] ' + jobStateTone(job.status)}>{jobLabel(job.status)}</span>}
    metadata={<><span>{job.createdAt ? <>Đăng {date(job.createdAt)}</> : 'Ngày đăng chưa có'}</span>
      <span className="explore-client text-[14px] leading-[1.5] wrap-anywhere text-soft-ink">{job.client?.displayName || 'Client'} · Ứng tuyển: {application}</span></>}
    action={<span className="job-row-next min-w-0 flex flex-col gap-3 [&_p]:m-0 [.explore-job-row_&]:flex [.explore-job-row_&]:items-start [.explore-job-row_&]:gap-[14px] [.explore-job-row_&]:text-[14px] from-761-upto-1120:[.explore-job-row_&]:flex from-761-upto-1120:[.explore-job-row_&]:flex-row from-761-upto-1120:[.explore-job-row_&]:flex-wrap from-761-upto-1120:[.explore-job-row_&]:items-center from-761-upto-1120:[.explore-job-row_&]:gap-[12px_24px]">
      <span className="explore-budget flex flex-col gap-[3px] [&>span]:text-[14px] [&>span]:text-soft-ink [&_strong]:text-[26px] [&_strong]:leading-[1.1] [&_strong]:tracking-[-.035em]"><span>Ngân sách</span><strong>{money(job.budgetUsd)}</strong></span>
      <Link className="button explore-job-action [.ku-card_&]:bg-ink [.ku-card_&]:text-cream inline-flex items-center justify-center min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_&]:text-[16px] [.explore-page_&]:gap-2 [.explore-page_&]:p-[10px_12px] [.explore-page_&]:min-h-[46px] [.explore-page_&]:justify-between [.explore-page_&]:w-full [.explore-page_&]:text-left [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] from-761-upto-1120:[:is(.explore-job-row)_&]:w-[fit-content] from-761-upto-1120:[.explore-job-row_&]:min-w-45 [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" to={'/work/' + job.id} state={{ job }}>
        {job.hasApplied ? 'Xem công việc' : 'Chi tiết & ứng tuyển'}<KineticActionArrow /></Link>
    </span>} />;
}

export function Pagination({ page, onPage }: { page: Page<unknown>; onPage: (value: number) => void }) {
  const current = page.totalPages === 0 ? 0 : page.currentPage + 1;
  return <nav className={paginationClass} aria-label="Phân trang công việc">
    <span>{page.totalElements} công việc · Trang {current}/{page.totalPages}</span>
    <div>
      <button className={buttonSecondaryClass} type="button" disabled={page.currentPage <= 0}
        onClick={() => onPage(page.currentPage - 1)}>Trang trước</button>
      <button className={buttonSecondaryClass} type="button"
        disabled={page.totalPages === 0 || page.currentPage >= page.totalPages - 1}
        onClick={() => onPage(page.currentPage + 1)}>Trang sau</button>
    </div>
  </nav>;
}

function JobResults<T extends Job | DiscoverJob>({ result, loading, error, retry, kind, requestedPage, onPage, clearFilters }: {
  result: Page<T> | null; loading: boolean; error: string; retry: () => void;
  kind: 'client' | 'discover'; requestedPage: number; onPage: (value: number) => void;
  clearFilters?: () => void;
}) {
  if (loading) return <StatePanel kind="loading" title="Đang tải công việc" body="Danh sách đang được lấy từ Marketplace." />;
  if (error) return <StatePanel kind="error" title="Không thể tải công việc" body={error}
    action={{ label: 'Thử lại', onClick: retry }} />;
  if (!result || result.data.length === 0) {
    if (result && result.totalElements > 0 && requestedPage > 0) {
      return <StatePanel kind="empty" title="Trang này không còn công việc" body="Danh sách có thể đã thay đổi."
        action={{ label: 'Về trang đầu', onClick: () => onPage(0) }} />;
    }
    return <StatePanel kind="empty" title={kind === 'client' ? 'Bạn chưa có công việc nào' : 'Không tìm thấy công việc phù hợp.'}
      body={kind === 'client'
        ? 'Khi bạn tham gia một công việc, hồ sơ sẽ xuất hiện ở đây.'
        : 'Thử thay đổi từ khóa hoặc bộ lọc để xem thêm công việc đang mở.'}
      action={kind === 'discover' && clearFilters ? { label: 'Xóa bộ lọc', onClick: clearFilters } : undefined} />;
  }
  return <>
    {kind === 'discover' ? <ul className="explore-ledger m-0 p-0">
      {result.data.map((job, index) => <ExploreJobRow key={job.id} job={job as DiscoverJob} primary={index === 0} />)}
    </ul> : <div className="job-table [border-top-width:2px] [border-top-style:solid] border-t-ink">
      {result.data.map(job => <JobRow key={job.id} job={job} kind={kind} />)}
    </div>}
    <Pagination page={result} onPage={onPage} />
  </>;
}

// Client list presentation only. All actions open existing screens; no work/money mutations.
const clientJobStates = {
  OPEN: { surface: 'vermilion', icon: BriefcaseBusiness, action: 'Xem ứng viên', copy: 'Mở danh sách ứng viên để xem và chọn người thực hiện.' },
  AWAITING_PAYMENT: { surface: 'cream', icon: Hourglass, action: 'Xem funding', copy: 'Công việc đang chờ nạp tiền trước khi Freelancer bắt đầu.' },
  IN_PROGRESS: { surface: 'cobalt', icon: PencilLine, action: 'Theo dõi công việc', copy: 'Đang chờ Freelancer bàn giao.' },
  SUBMITTED_FOR_REVIEW: { surface: 'acid', icon: Clock3, action: 'Duyệt bàn giao', copy: 'Cần bạn xem và phản hồi bàn giao.' },
  REVISION_REQUESTED: { surface: 'vermilion', icon: RotateCcw, action: 'Xem tiến độ chỉnh sửa', copy: 'Đang chờ Freelancer gửi bản sửa.' },
  COMPLETED: { surface: 'mint', icon: CircleCheck, action: 'Xem hồ sơ', copy: 'Phần công việc đã hoàn tất. Trạng thái thanh toán được ghi nhận riêng.' },
  CANCELLED: { surface: 'cream', icon: Ban, action: 'Xem hồ sơ', copy: 'Công việc đã được hủy. Xem hồ sơ để theo dõi trạng thái liên quan.' },
} as const;

function ClientJobRecord({ job, primary }: { job: Job; primary: boolean }) {
  const state = clientJobStates[job.status as keyof typeof clientJobStates]
    ?? { surface: 'cream' as const, icon: Hourglass, action: 'Xem trạng thái', copy: 'Mở hồ sơ để xem trạng thái công việc.' };
  const contract = job.contract;
  const disputed = contract?.status === 'DISPUTED' || contract?.milestoneStatus === 'DISPUTED';
  const processing = contract?.milestoneStatus === 'RELEASE_PENDING' ? 'Đã duyệt · đang xử lý tiền'
    : contract?.milestoneStatus === 'REFUND_PENDING' ? 'Đang đối soát hoàn tiền' : null;
  const actionText = disputed ? 'Xem tranh chấp' : processing ? 'Xem trạng thái'
    : job.status === 'AWAITING_PAYMENT' && !contract?.milestoneId ? 'Xem trạng thái' : state.action;
  const href = '/work/' + job.id + (job.status === 'OPEN' && !disputed && !processing ? '/applications' : '');
  const due = contract?.deliveryDueAt ?? job.deliveryDueAt;
  const revisionTerms = contract && Number.isInteger(contract.revisionsUsed) && contract.revisionsUsed >= 0
    && Number.isInteger(contract.maxRevisions) && contract.maxRevisions >= 0;
  const Icon = state.icon;
  const titleId = 'client-job-' + job.id;
  const status = <span className={'client-job-status job-progress-marker text-[15px] leading-[1.4] inline-flex items-center gap-[7px] [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-[color:var(--progress-color,_var(--color-ink))] text-[color:var(--progress-text,_var(--color-cream))] font-[750] [border-radius:0] [&_svg]:shrink-0 [.client-job-primary-record_&]:text-[16px] [.job-identity-row_&]:[border-width:1.5px] [.job-identity-row_&]:border-solid [.job-identity-row_&]:border-ink [.job-identity-row_&]:p-[3px_7px] [.job-identity-row_&]:bg-[color:var(--progress-color)] [.job-identity-row_&]:text-[color:var(--progress-text)] [.ku-tape_&]:[border-width:0] [.ku-tape_&]:border-none [.ku-tape_&]:border-[color:currentcolor] [.ku-tape_&]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-[color:var(--progress-color)] [.explore-job-row:first-child_&]:text-[color:var(--progress-text)] [.job-editor-preview-paper_&]:[justify-self:start] [.job-editor-preview-paper_&]:text-[14px] upto-1100:[.job-editor-preview-paper>&]:col-[2] ' + jobStateTone(job.status)}><Icon size={20} aria-hidden="true" />{jobLabel(job.status)}</span>;
  const facts = <div className="client-job-facts [&_svg]:shrink-0 flex flex-wrap gap-[8px_18px] mt-4 text-[15px] leading-[1.5] [&>span]:inline-flex [&>span]:flex-wrap [&>span]:items-center [&>span]:gap-[6px] [&_time]:font-[650] [&_strong]:font-[650] [.client-job-ledger-row_&]:mt-[2px]">
    <span><UserRound size={18} aria-hidden="true" />{job.freelancerId ? 'Đã giao Freelancer' : 'Chưa giao Freelancer'}</span>
    {due && <span><CalendarDays size={18} aria-hidden="true" />Hạn bàn giao <time dateTime={due}>{date(due)}</time></span>}
    {revisionTerms && <span><RotateCcw size={18} aria-hidden="true" />Chỉnh sửa <strong>{contract.revisionsUsed}/{contract.maxRevisions} lần</strong></span>}
  </div>;
  const content = <>{!primary && <JobCategoryPlate job={job} />}<h3 id={titleId}>{job.title}</h3>
    {job.description && <p className="text-[16px] leading-[1.5] font-[450] m-0 [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden [.client-job-ledger-row_&]:[-webkit-line-clamp:1] [.client-job-ledger-row_&]:text-soft-ink">{job.description}</p>}
    {!!job.skills?.length && <ul className="client-job-skills flex flex-wrap gap-[6px] [list-style:none] p-0 m-[12px_0_0] [&_li]:bg-cream [&_li]:text-ink [&_li]:[border-width:1px] [&_li]:border-solid [&_li]:border-ink [&_li]:p-[3px_7px] [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[550] [&_li]:wrap-anywhere" aria-label="Kỹ năng công việc">
      {job.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
  </>;
  const context = <p className="client-job-context text-[15px] leading-[1.5] m-[14px_0_0] font-[500] [.client-job-ledger-row_&]:mt-2">{disputed ? 'Hợp đồng đang tranh chấp.' : processing || state.copy}</p>;
  const action = <div className="client-job-next grid gap-[18px] min-w-0 [.client-job-primary-record_&]:[border-left-width:1px] [.client-job-primary-record_&]:[border-left-style:solid] [.client-job-primary-record_&]:border-l-[color:currentColor] [.client-job-primary-record_&]:pl-6 upto-1100:[.client-job-primary-record_&]:pl-[18px]">
    <span className="client-job-budget grid gap-1 text-[15px] leading-[1.4] font-[500] [&_strong]:text-[26px] [&_strong]:leading-[1.2] [&_strong]:font-[800] [&_strong]:[font-variant-numeric:tabular-nums] [.client-job-ledger-row_&_strong]:text-[20px]">Ngân sách <strong>{money(job.budgetUsd)}</strong></span>
    <Link className={primary ? buttonClass : 'inline-flex items-center justify-between gap-3 text-[16px] leading-[1.4] font-[700] [text-underline-offset:4px]'} to={href} state={{ job }}
      aria-label={actionText + ': ' + job.title}>{actionText}<KineticActionArrow /></Link>
  </div>;
  if (primary) return <li className="m-[0_0_18px] p-[0_6px_6px_0]">
    <KineticCard variant={disputed ? 'vermilion' : processing ? 'cream' : state.surface}
      aria-labelledby={titleId} className="client-job-primary-record grid grid-cols-[152px_minmax(0,_1fr)_250px] gap-7 p-7 items-center [&_h3]:text-[30px] [&_h3]:mt-4 upto-1100:grid-cols-[112px_minmax(0,_1fr)_215px] upto-1100:gap-5 upto-1100:p-[22px] upto-1100:[&_h3]:text-[26px]">
      <div className="min-w-0"><JobThumbnail job={job} /></div>
      <div className="min-w-0"><TapeSticker variant={state.surface === 'vermilion' ? 'acid' : 'cream'} rotation={1}>{status}</TapeSticker>
        {content}{facts}{context}</div>{action}
    </KineticCard>
  </li>;
  return <KineticLedgerRow className={'client-job-ledger-row job-identity-row grid-cols-[90px_minmax(0,_1fr)_240px] gap-6 p-[22px_0] pl-[22px] bg-cream [box-shadow:none] upto-1100:grid-cols-[74px_minmax(0,_1fr)_210px] upto-1100:gap-5 upto-1100:pl-5 upto-1100:[&_h3]:text-[19px] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-[6px] [&::before]:bg-[color:var(--progress-color,_var(--color-ink))] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:[&::before]:w-[5px] ' + jobStateTone(job.status)} aria-labelledby={titleId}
    thumbnail={<JobIdentityCluster job={job} />} title={content} status={status}
    metadata={<>{facts}{context}</>} action={action} />;
}

export function ClientJobs() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<Job> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.clientJobs(page).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(cause instanceof Error ? cause.message : 'Không thể tải công việc.'); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, attempt]);

  return <div className="client-work-page min-w-0 [&_h3]:text-[20px] [&_h3]:leading-[1.3] [&_h3]:tracking-[-.02em] [&_h3]:font-[800] [&_h3]:m-[0_0_8px] [&_h3]:wrap-anywhere">
    <PageHeading eyebrow="" descriptionClassName="[.client-work-page_&]:text-[18px] [.client-work-page_&]:leading-[1.5] [.client-work-page_&]:font-[500] [.client-work-page_&]:max-w-[75ch]"
      title={<><span className="relative inline-block">Quản lý công việc
        <RoughBurst seedKey="client-work-heading:left" accent="vermilion" size={34} className="client-work-rays [.client-work-page_&]:absolute [.client-work-page_&]:max-w-[none] -left-5 top-[17px] [transform:rotate(-45deg)]" />
      </span>{' '}<span className="client-work-title-emphasis relative inline-block text-vermilion">của bạn.
        <RoughUnderline seedKey="client-work-heading:underline" size={230} />
        <RoughBurst seedKey="client-work-heading:right" accent="ink" size={44} className="client-work-rays [.client-work-page_&]:absolute [.client-work-page_&]:max-w-[none] right-[-39px] top-[-17px] [transform:rotate(75deg)]" />
      </span></>}
      description="Theo dõi tuyển dụng, bàn giao và trạng thái thực tế của các công việc bạn đã đăng." />
    <section className="client-work-results min-w-0" aria-label="Danh sách công việc" aria-busy={loading}>
      <header className="client-work-results-heading flex items-center justify-between gap-6 mb-[22px] [&>div]:flex [&>div]:flex-wrap [&>div]:items-baseline [&>div]:gap-[8px_20px] [&_h2]:text-[26px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:m-0 [&_p]:text-[16px] [&_p]:leading-[1.4] [&_p]:font-[500] [&_p]:text-soft-ink [&_p]:m-0 [&_p_strong]:text-ink [&_p_strong]:text-[22px] [&_p_strong]:font-[800] upto-1100:gap-4"><div><h2>Công việc đã đăng</h2>
        {!loading && !error && result && <p aria-live="polite"><strong>{result.totalElements}</strong> công việc</p>}</div>
        <Link className="button [.ku-card_&]:bg-ink [.ku-card_&]:text-cream inline-flex items-center justify-center min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-work-page_&]:inline-flex [.client-work-page_&]:items-center [.client-work-page_&]:justify-center [.client-work-page_&]:gap-[10px] [.client-work-page_&]:shrink-0 [.client-work-page_&]:bg-acid [.client-work-page_&]:text-ink [.client-work-page_&]:text-[16px] [.client-work-page_&]:leading-[1.4] [.client-work-page_&]:font-[750] [.client-work-page_&]:p-[12px_18px] [.client-work-page_&]:[border-width:2px] [.client-work-page_&]:border-solid [.client-work-page_&]:border-ink [.client-work-page_&]:[box-shadow:3px_3px_0_var(--color-ink)] [.client-work-page_&]:[text-decoration:none] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" to="/work/new"><Plus size={22} aria-hidden="true" />Đăng công việc<KineticActionArrow /></Link>
      </header>
      {loading ? <StatePanel kind="loading" title="Đang tải công việc" body="Danh sách đang được lấy từ Marketplace." />
        : error ? <StatePanel kind="error" title="Không thể tải công việc" body={error}
          action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />
        : !result || result.data.length === 0 ? result && result.totalElements > 0 && page > 0
          ? <StatePanel kind="empty" title="Trang này không còn công việc" body="Danh sách có thể đã thay đổi."
            action={{ label: 'Về trang đầu', onClick: () => setPage(0) }} />
          : <StatePanel kind="empty" title="Bạn chưa có công việc nào" body="Đăng công việc để bắt đầu tuyển Freelancer và theo dõi bàn giao." />
        : <><ul className="client-work-ledger [list-style:none] m-0 p-0" aria-label="Hồ sơ công việc của Client">
          {result.data.map((job, index) => <ClientJobRecord key={job.id} job={job} primary={index === 0} />)}
        </ul><Pagination page={result} onPage={setPage} /></>}
    </section>
  </div>;
}

const defaults: DiscoveryFilters = {
  keyword: '', minBudgetUsd: '', maxBudgetUsd: '', sort: 'NEWEST', application: 'ALL',
};

export function FreelancerDiscovery() {
  const [draft, setDraft] = useState<DiscoveryFilters>(defaults);
  const [filters, setFilters] = useState<DiscoveryFilters>(defaults);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<DiscoverJob> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [skillDraft, setSkillDraft] = useState('');
  const [skillTokens, setSkillTokens] = useState<string[]>([]);

  function collectSkills(text = skillDraft) {
    return parseJobSkills([...skillTokens, ...(text.trim() ? [text] : [])].join(','));
  }

  function addSkills(text: string, remaining = '') {
    try {
      setSkillTokens(collectSkills(text));
      setSkillDraft(remaining);
      setFilterError('');
    } catch (cause) {
      setFilterError(cause instanceof Error ? cause.message : 'Kỹ năng không hợp lệ.');
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.discoverJobs(page, filters).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(cause instanceof Error ? cause.message : 'Không thể tải công việc.'); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, filters, attempt]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let skills: string[];
    try { skills = collectSkills(); }
    catch (cause) { setFilterError(cause instanceof Error ? cause.message : 'Kỹ năng không hợp lệ.'); return; }
    if (draft.minBudgetUsd && draft.maxBudgetUsd &&
        Number(draft.minBudgetUsd) > Number(draft.maxBudgetUsd)) {
      setFilterError('Ngân sách tối thiểu phải nhỏ hơn hoặc bằng ngân sách tối đa.');
      return;
    }
    setFilterError('');
    setSkillTokens(skills);
    setSkillDraft('');
    setPage(0);
    setFilters({ ...draft, ...(skills.length ? { skills } : {}) });
  }

  function clearFilters() {
    setDraft({ ...defaults }); setFilters({ ...defaults }); setPage(0); setFilterError('');
    setSkillDraft(''); setSkillTokens([]);
  }

  return <div className="jobs-page explore-page">
    <PageHeading eyebrow="Khám phá" title={<><span className="relative inline-block">
      <RoughBurst seedKey="explore-title-left" size={54} accent="vermilion" className="explore-title-rays [.explore-page_&]:absolute [.explore-page_&]:max-w-[none] -left-6 top-[-13px] [transform:rotate(-27deg)] [&_path]:[stroke-width:2.4px] from-761-upto-1120:-left-4" />
      Tìm công việc</span>{' '}<span className="explore-title-emphasis relative inline-block text-vermilion">phù hợp.
      <RoughUnderline seedKey="explore-title" size={220} accent="ink" />
      <RoughBurst seedKey="explore-title-right" size={60} accent="ink" className="explore-title-rays [.explore-page_&]:absolute [.explore-page_&]:max-w-[none] -right-9 top-[-10px] [transform:rotate(65deg)] [&_path]:[stroke-width:2.4px] [&_path:nth-child(2)]:[stroke:var(--color-acid)]" /></span></>}
      description="Công việc đang tuyển, theo ngân sách và điều kiện của bạn." descriptionClassName="[.explore-page_.page-head_&]:text-[18px] [.explore-page_.page-head_&]:leading-[1.5] [.explore-page_.page-head_&]:font-[500]" />
    <form className="filter-panel grid grid-cols-[minmax(0,_1.4fr)_repeat(2,_minmax(0,_.65fr))_minmax(0,_1fr)_minmax(0,_.9fr)_auto] gap-3 [align-items:end] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line mt-6 pb-6 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-meta [&_label]:font-[600] [&_:is(input,_select)]:min-w-0 [&_input]:w-full [&_input]:min-h-[42px] [&_input]:p-[8px_10px] [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:bg-cream [&_input]:text-ink [&_select]:w-full [&_select]:min-h-[42px] [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_input::placeholder]:text-soft-ink upto-1120:grid-cols-3 upto-760:grid-cols-2 upto-760:[&_label:first-of-type]:col-[1_/_-1] upto-520:grid-cols-[1fr] upto-520:[&_label:first-of-type]:col-auto [.explore-page_&]:grid-cols-[280px_minmax(0,_1fr)] [.explore-page_&]:[grid-template-areas:'search_search'_'filters_results'] [.explore-page_&]:[align-items:start] [.explore-page_&]:gap-[20px_32px] [.explore-page_&]:m-0 [.explore-page_&]:p-0 [.explore-page_&]:[border-width:0] [.explore-page_&]:border-none [.explore-page_&]:border-[color:currentcolor] from-761-upto-1120:[.explore-page_&]:grid-cols-[244px_minmax(0,_1fr)] from-761-upto-1120:[.explore-page_&]:gap-6" onSubmit={submit} aria-label="Lọc công việc">
      <div className="explore-search [grid-area:search] flex [align-items:end] gap-4 pb-4 [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [.explore-page_&>label]:flex-1 [.explore-page_&>label]:text-[15px]">
        <label><span className="absolute w-[1px] h-[1px] overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">Từ khóa</span><span className="flex items-center gap-[14px] [border-width:2px] border-solid border-ink p-[0_18px] bg-cream [.explore-page_&_input]:[border-width:0] [.explore-page_&_input]:border-none [.explore-page_&_input]:border-[color:currentcolor] [.explore-page_&_input]:min-h-15 [.explore-page_&_input]:text-[18px] [.explore-page_&_input]:p-[12px_0] [&:focus-within]:[box-shadow:4px_4px_0_var(--color-acid)] [.explore-page_&_input:focus-visible]:outline-offset-0"><Search size={24} aria-hidden="true" />
          <input type="search" placeholder="Tên hoặc mô tả công việc" value={draft.keyword}
            onChange={event => setDraft(value => ({ ...value, keyword: event.target.value }))} /></span></label>
        <button className="button explore-search-button [.ku-card_&]:bg-ink [.ku-card_&]:text-cream inline-flex items-center justify-center min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-page_&]:min-h-16 [.explore-page_&]:gap-3 [.explore-page_&]:text-[17px] [.explore-page_&]:p-[14px_24px] [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" type="submit">Tìm công việc <KineticActionArrow /></button>
      </div>
      <aside className="explore-filters [grid-area:filters] grid gap-[14px] [border-width:2px] border-solid border-ink p-[18px] bg-cream [box-shadow:4px_4px_0_var(--color-ink)] [&_h2]:m-[-7px_0_0] [&_h2]:text-[21px] [&_fieldset]:grid [&_fieldset]:grid-cols-2 [&_fieldset]:gap-3 [&_fieldset]:min-w-0 [&_fieldset]:p-0 [&_fieldset]:m-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_legend]:p-0 [&_legend]:mb-[10px] [&_legend]:text-[16px] [&_legend]:font-[750] [.explore-page_&_label]:text-[16px] [.explore-page_&_label]:font-[650] [.explore-page_&_label]:gap-2 [.explore-page_&_fieldset_label]:text-[15px] [.explore-page_&_:is(input,_select)]:text-[16px] [.explore-page_&_:is(input,_select)]:min-h-[46px] [.explore-page_&_:is(input,_select)]:[border-width:2px] [.explore-page_&_:is(input,_select)]:border-solid [.explore-page_&_:is(input,_select)]:border-ink [.explore-page_&_:is(input,_select)]:bg-cream [.explore-page_&_:is(input,_select)]:text-ink [.explore-page_&_:is(input,_select)]:p-[9px_10px] [.explore-page_&_:is(input,_select)]:w-full [.explore-page_&_:is(input,_select)]:min-w-0 from-761-upto-1120:p-4 from-761-upto-1120:[&_fieldset]:grid-cols-[1fr]" aria-labelledby="explore-filter-title">
        <h2 id="explore-filter-title"><TapeSticker rotation={-1}><SlidersHorizontal size={20} aria-hidden="true" /> Bộ lọc</TapeSticker></h2>
        <label>Danh mục<span className={jobsSharedClass}><select value={draft.category ?? ''}
          onChange={event => setDraft(value => ({ ...value, category: event.target.value as DiscoveryFilters['category'] }))}>
          <option value="">Tất cả danh mục</option>
          {Object.entries(jobCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select><ChevronDown size={18} aria-hidden="true" /></span></label>
        <div className="grid gap-2 min-w-0">
          <label htmlFor="explore-skill-entry">Kỹ năng</label>
          <div className="explore-skill-entry [border-width:2px] border-solid border-ink p-2 min-w-0 bg-cream [&:focus-within]:[outline-width:3px] [&:focus-within]:[outline-style:solid] [&:focus-within]:outline-cobalt [&:focus-within]:[outline-offset:3px] [.explore-page_&_input]:[border-width:0] [.explore-page_&_input]:border-none [.explore-page_&_input]:border-[color:currentcolor] [.explore-page_&_input]:p-[4px_2px] [.explore-page_&_input]:min-h-8 [.explore-page_&_input]:[outline-width:medium] [.explore-page_&_input]:[outline-style:none] [.explore-page_&_input]:outline-[color:currentcolor]">
            {skillTokens.length > 0 && <ul className="explore-skill-tokens flex flex-wrap gap-[6px] [list-style:none] p-0 m-[0_0_6px] [&_li]:flex [&_li]:items-center [&_li]:max-w-full [&_li]:[border-width:1px] [&_li]:border-solid [&_li]:border-ink [&_li]:p-[2px_3px_2px_7px] [&_li]:bg-pale-acid [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[600] [&_li>span]:min-w-0 [&_li>span]:wrap-anywhere [&_button]:shrink-0 [&_button]:inline-flex [&_button]:items-center [&_button]:justify-center [&_button]:p-1 [&_button]:ml-1 [&_button]:[border-width:0] [&_button]:border-none [&_button]:border-[color:currentcolor] [&_button]:text-ink [&_button]:bg-[color:transparent] [&_button:hover]:bg-acid" aria-label="Kỹ năng đã chọn">
              {skillTokens.map(skill => <li key={skill}><span>{skill}</span>
                <button type="button" aria-label={'Xóa kỹ năng ' + skill} onClick={() => {
                  setSkillTokens(value => value.filter(item => item !== skill)); setFilterError('');
                }}><X size={14} aria-hidden="true" /></button></li>)}
            </ul>}
            <input id="explore-skill-entry" type="text" value={skillDraft} placeholder="Thêm kỹ năng…"
              aria-describedby="explore-skills-help" onChange={event => {
                const text = event.target.value;
                setSkillDraft(text);
                const delimiter = text.lastIndexOf(',');
                if (delimiter >= 0) addSkills(text.slice(0, delimiter), text.slice(delimiter + 1));
              }} onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault();
                  if (skillDraft.trim()) addSkills(skillDraft);
                } else if (event.key === 'Backspace' && !skillDraft && skillTokens.length) {
                  event.preventDefault(); setSkillTokens(value => value.slice(0, -1)); setFilterError('');
                }
              }} />
          </div>
          <p id="explore-skills-help" className="m-0 text-[14px] leading-[1.45] text-soft-ink">Enter hoặc dấu phẩy để thêm. Khớp ít nhất một kỹ năng.</p>
        </div>
        <fieldset><legend>Ngân sách (USD)</legend>
      <label>Tối thiểu<input aria-label="Ngân sách tối thiểu (USD)" type="number" min="0" step="0.01" inputMode="decimal" value={draft.minBudgetUsd}
        onChange={event => setDraft(value => ({ ...value, minBudgetUsd: event.target.value }))} /></label>
      <label>Tối đa<input aria-label="Ngân sách tối đa (USD)" type="number" min="0" step="0.01" inputMode="decimal" value={draft.maxBudgetUsd}
        onChange={event => setDraft(value => ({ ...value, maxBudgetUsd: event.target.value }))} /></label>
        </fieldset>
      <label>Trạng thái ứng tuyển<span className={jobsSharedClass}><select value={draft.application}
        onChange={event => setDraft(value => ({ ...value, application: event.target.value as DiscoveryFilters['application'] }))}>
        <option value="ALL">Tất cả</option>
        <option value="APPLIED">Đã ứng tuyển</option>
        <option value="NOT_APPLIED">Chưa ứng tuyển</option>
      </select><ChevronDown size={18} aria-hidden="true" /></span></label>
      <div className="explore-filter-actions grid justify-items-start gap-3 pt-1">
        <button className={buttonClass} type="submit">Áp dụng bộ lọc <KineticActionArrow /></button>
        <button className="explore-clear inline-flex items-center gap-2 [justify-self:start] p-0 [border-width:0] border-none border-[color:currentcolor] text-[15px] font-[650] text-ink bg-[color:transparent] [text-decoration:underline] [text-underline-offset:4px]" type="button" onClick={clearFilters}><RotateCcw size={16} aria-hidden="true" /> Xóa bộ lọc</button>
      </div>
      {filterError && <p className="col-[1_/_-1] m-0 text-deep-vermilion text-[13px] font-[850] [.explore-filters_&]:m-0 [.explore-filters_&]:text-[15px] [.explore-filters_&]:leading-[1.5]" role="alert">{filterError}</p>}
      </aside>
    <section className="[.explore-page_&]:[grid-area:results] [.explore-page_&]:min-w-0 [.explore-page_&]:m-0" aria-label="Kết quả khám phá">
      <header className="explore-results-heading [.explore-page_&_select]:text-[16px] [.explore-page_&_select]:min-h-[46px] [.explore-page_&_select]:[border-width:2px] [.explore-page_&_select]:border-solid [.explore-page_&_select]:border-ink [.explore-page_&_select]:bg-cream [.explore-page_&_select]:text-ink [.explore-page_&_select]:p-[9px_10px] [.explore-page_&_select]:w-full [.explore-page_&_select]:min-w-0 flex justify-between items-center gap-5 pb-5 [border-bottom-width:3px] [border-bottom-style:solid] border-b-ink [&_h2]:text-[27px] [&_h2]:leading-[1.15] [&_h2]:tracking-[-.035em] [&_h2]:m-[0_0_8px] [&_p]:text-[15px] [&_p]:leading-[1.4] [&_p]:m-0 [&_p]:text-soft-ink [.explore-page_&_label]:text-[14px] [.explore-page_&_label]:min-w-[210px] [&_select]:text-[15px] from-761-upto-1120:gap-3 from-761-upto-1120:[&_h2]:text-[24px] from-761-upto-1120:[.explore-page_&_label]:min-w-45">
        <div><h2>Công việc đang mở</h2>
          <p aria-live="polite">{loading ? 'Đang tìm công việc…' : error ? 'Chưa tải được kết quả' : result ? `${result.totalElements} công việc phù hợp` : 'Chưa có kết quả'}</p></div>
        <label>Sắp xếp<span className={jobsSharedClass}><select value={draft.sort}
          onChange={event => setDraft(value => ({ ...value, sort: event.target.value as DiscoveryFilters['sort'] }))}>
          <option value="NEWEST">Mới nhất</option>
          <option value="BUDGET_ASC">Ngân sách tăng dần</option>
          <option value="BUDGET_DESC">Ngân sách giảm dần</option>
        </select><ChevronDown size={18} aria-hidden="true" /></span></label>
      </header>
      <JobResults result={result} loading={loading} error={error} retry={() => setAttempt(value => value + 1)}
        kind="discover" requestedPage={page} onPage={setPage} clearFilters={clearFilters} />
    </section>
    </form>
  </div>;
}
