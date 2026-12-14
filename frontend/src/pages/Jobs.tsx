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
import { JobCategoryPlate, JobIdentityCluster } from '@/components/ui/JobRowIdentity';
import { jobStateTone } from '@/components/ui/stateTones';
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
  return <article className="job-row grid grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-8 [align-items:start] py-6 px-0 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line upto-1120:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] upto-1120:gap-6 upto-760:grid-cols-[1fr] upto-760:gap-4" aria-labelledby={'job-' + job.id}>
    <div className="min-w-0 [&_h3_a]:decoration-1 [&_h3_a]:underline-offset-4 [.job-row_&_a]:decoration-2 [.job-row_&_a]:underline-offset-4 [.job-row_&_a:hover]:text-vermilion">
      <h3 className={"mt-0 mx-0 mb-2 text-[22px] leading-tight tracking-tight wrap-anywhere text-balance"} id={'job-' + job.id}><Link to={'/work/' + job.id} state={{ job }}>{job.title}</Link></h3>
      <p className={"[display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden wrap-anywhere max-w-(--content-measure) m-0 text-soft-ink text-[15px] leading-normal"}>{job.description}</p>
    </div>
    <div className="job-row-facts min-w-0">
      <FactGrid label="Ngân sách và trạng thái" facts={[
        { label: 'Ngân sách', value: <span className="amount [.job-row-facts_&]:text-[24px] [.job-row-facts_&]:leading-[1.2] [.job-row-facts_&]:font-[800]">{money(job.budgetUsd)}</span> },
        { label: 'Trạng thái', value: <span className={'[.job-row-facts_&]:block pl-2.25 [border-left-width:5px] [border-left-style:solid] border-l-acid [&.mint]:border-mint [&.verm]:border-vermilion [&.muted]:border-line [.explore-job-row_&]:text-[14px] [.explore-job-row_&]:p-[4px_7px] [.explore-job-row:first-child_&]:bg-acid [.explore-job-row:first-child_&]:text-ink ' + statusClass(job.status)}>{jobLabel(job.status)}</span> },
      ]} />
      {terms.length > 0 && <dl className="job-terms flex flex-wrap gap-y-2 gap-x-4 mt-4 mx-0 mb-0 text-soft-ink text-label leading-normal">{terms.map(term => <div className={"min-w-0"} key={term.label}>
        <dt className={"font-medium"}>{term.label}</dt><dd className={"m-0 wrap-anywhere"}>{term.value}</dd></div>)}</dl>}
    </div>
    <div className="job-row-next min-w-0 flex flex-col gap-3 [&_p]:m-0">
      <p className={metadataClass}>{ownership}{discovered && <><br />Ứng tuyển: {application}</>}</p>
      <ActionGroup><Link className={buttonSecondaryClass} to={href} state={{ job }}>{action} →</Link></ActionGroup>
      <span className={metadataClass}>Đăng {date(job.createdAt)}</span>
    </div>
  </article>;
}

function ExploreJobRow({ job, primary }: { job: DiscoverJob; primary: boolean }) {
  const application = job.applicationStatus ? applicationLabel(job.applicationStatus)
    : job.hasApplied ? 'Đã ứng tuyển' : 'Chưa ứng tuyển';
  return <KineticLedgerRow className={'job-row explore-job-row grid grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-8 [&]:[align-items:start] py-6 px-0 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line upto-1120:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] upto-1120:gap-6 upto-760:grid-cols-[1fr] upto-760:gap-4 [.explore-page_&]:grid-cols-[148px_minmax(0,_1fr)_192px] [.explore-page_&]:gap-[22px] [.explore-page_&]:p-[24px_0] [.explore-page_&]:items-center in-[.explore-page]:[border-bottom-width:2px] in-[.explore-page]:[border-bottom-style:solid] in-[.explore-page]:border-b-ink [&_h3]:text-[22px] [&_h3]:leading-tight [&_h3]:m-[0_0_12px] [&_h3]:font-extrabold [&_h3]:tracking-tight [&_h3_a]:[text-decoration:none] [&_h3_a:hover]:[text-decoration:underline] [&_h3_a:hover]:underline-offset-4 [.explore-page_&:first-child]:bg-vermilion [.explore-page_&:first-child]:text-cream [.explore-page_&:first-child]:p-[20px_16px] [.explore-page_&:first-child]:[border-width:2px] [.explore-page_&:first-child]:border-solid [.explore-page_&:first-child]:border-ink [.explore-page_&:first-child]:mt-4 [&:first-child_:is(.explore-excerpt,.explore-client,.explore-budget>span,.ku-ledger-metadata)]:text-cream [&:first-child_:is(.explore-excerpt,.explore-client,.explore-budget>span,.ku-ledger-metadata)]:opacity-[.92] from-761-upto-1120:[.explore-page_&]:grid-cols-[112px_minmax(0,_1fr)] from-761-upto-1120:[.explore-page_&]:gap-[18px] from-761-upto-1120:[.explore-page_&]:[align-items:start] from-761-upto-1120:[&_h3]:text-subsection [.explore-page_&.job-identity-row]:pl-5.5 upto-1100:[.explore-page_&.job-identity-row]:pl-5' + (primary ? '' : ' job-identity-row pl-5.5 bg-cream [box-shadow:none] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-1.5 [&::before]:bg-(--progress-color,var(--color-ink)) [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:pl-5 upto-1100:[&::before]:w-1.25 ' + jobStateTone(job.status))} aria-labelledby={'job-' + job.id}
    thumbnail={primary ? <JobThumbnail job={job} /> : <JobIdentityCluster job={job} />}
    title={<>{!primary && <JobCategoryPlate job={job} />}<h3 id={'job-' + job.id}><Link to={'/work/' + job.id} state={{ job }}>{job.title}</Link></h3>
      {job.description && <p className="explore-excerpt in-[.explore-job-row]:[display:-webkit-box] in-[.explore-job-row]:[-webkit-line-clamp:3] in-[.explore-job-row]:[-webkit-box-orient:vertical] in-[.explore-job-row]:overflow-hidden in-[.explore-job-row]:text-body in-[.explore-job-row]:leading-normal in-[.explore-job-row]:font-normal in-[.explore-job-row]:text-soft-ink in-[.explore-job-row]:m-0">{job.description}</p>}
      {!!job.skills?.length && <div className="explore-job-skills flex flex-wrap gap-1.5 mt-3" aria-label="Kỹ năng công việc">
        {job.skills.map(skill => <span className="skill-tag [border-width:1px] border-solid border-ink p-[3px_7px] text-meta leading-[1.4] font-[550] text-ink bg-cream" key={skill}>{skill}</span>)}</div>}</>}
    status={<span className={'job-progress-marker inline-flex items-center gap-1.75 [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-(--progress-color,var(--color-ink)) text-(--progress-text,var(--color-cream)) font-[750] rounded-none in-[.explore-job-row]:text-meta in-[.explore-job-row]:p-[4px_7px] [.explore-job-row:first-child_&]:bg-(--progress-color) [.explore-job-row:first-child_&]:text-(--progress-text) in-[.job-identity-row]:[border-width:1.5px] in-[.job-identity-row]:border-solid in-[.job-identity-row]:border-ink in-[.job-identity-row]:p-[3px_7px] in-[.job-identity-row]:bg-(--progress-color) in-[.job-identity-row]:text-(--progress-text) ' + jobStateTone(job.status)}>{jobLabel(job.status)}</span>}
    metadata={<><span>{job.createdAt ? <>Đăng {date(job.createdAt)}</> : 'Ngày đăng chưa có'}</span>
      <span className="explore-client text-meta leading-normal wrap-anywhere text-soft-ink">{job.client?.displayName || 'Client'} · Ứng tuyển: {application}</span></>}
    action={<span className="job-row-next min-w-0 flex flex-col gap-3 in-[.explore-job-row]:flex in-[.explore-job-row]:items-start in-[.explore-job-row]:gap-3.5 in-[.explore-job-row]:text-meta from-761-upto-1120:in-[.explore-job-row]:flex from-761-upto-1120:in-[.explore-job-row]:flex-row from-761-upto-1120:in-[.explore-job-row]:flex-wrap from-761-upto-1120:in-[.explore-job-row]:items-center from-761-upto-1120:in-[.explore-job-row]:gap-[12px_24px]">
      <span className="explore-budget flex flex-col gap-0.75"><span className={"text-meta text-soft-ink"}>Ngân sách</span><strong className={"text-[26px] leading-[1.1] tracking-[-.035em]"}>{money(job.budgetUsd)}</strong></span>
      <Link className="button explore-job-action inline-flex items-center max-w-full [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] leading-[1.35] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 upto-1120:[align-self:end] motion-reduce:[transition:none] text-body gap-2 p-[10px_12px] min-h-11.5 justify-between w-full text-left from-761-upto-1120:[:is(.explore-job-row)_&]:w-fit from-761-upto-1120:in-[.explore-job-row]:min-w-45" to={'/work/' + job.id} state={{ job }}>
        {job.hasApplied ? 'Xem công việc' : 'Chi tiết & ứng tuyển'}<KineticActionArrow /></Link>
    </span>} />;
}

export function Pagination({ page, onPage }: { page: Page<unknown>; onPage: (value: number) => void }) {
  const current = page.totalPages === 0 ? 0 : page.currentPage + 1;
  return <nav className={paginationClass} aria-label="Phân trang công việc">
    <span>{page.totalElements} công việc · Trang {current}/{page.totalPages}</span>
    <div className={"flex gap-2"}>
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
  const status = <span className={'client-job-status job-progress-marker text-[15px] leading-[1.4] inline-flex items-center gap-1.75 [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-(--progress-color,var(--color-ink)) text-(--progress-text,var(--color-cream)) font-[750] rounded-none [&_svg]:shrink-0 in-[.client-job-primary-record]:text-body in-[.job-identity-row]:[border-width:1.5px] in-[.job-identity-row]:border-solid in-[.job-identity-row]:border-ink in-[.job-identity-row]:p-[3px_7px] in-[.job-identity-row]:bg-(--progress-color) in-[.job-identity-row]:text-(--progress-text) in-[.ku-tape]:[border-width:0] in-[.ku-tape]:border-none in-[.ku-tape]:border-current in-[.ku-tape]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-(--progress-color) [.explore-job-row:first-child_&]:text-(--progress-text) in-[.job-editor-preview-paper]:[justify-self:start] in-[.job-editor-preview-paper]:text-meta upto-1100:[.job-editor-preview-paper>&]:col-2 ' + jobStateTone(job.status)}><Icon size={20} aria-hidden="true" />{jobLabel(job.status)}</span>;
  const facts = <div className="client-job-facts [&_svg]:shrink-0 flex flex-wrap gap-[8px_18px] mt-4 text-[15px] leading-normal in-[.client-job-ledger-row]:mt-0.5">
    <span className={"inline-flex flex-wrap items-center gap-1.5"}><UserRound size={18} aria-hidden="true" />{job.freelancerId ? 'Đã giao Freelancer' : 'Chưa giao Freelancer'}</span>
    {due && <span className={"inline-flex flex-wrap items-center gap-1.5"}><CalendarDays size={18} aria-hidden="true" />Hạn bàn giao <time className={"font-[650]"} dateTime={due}>{date(due)}</time></span>}
    {revisionTerms && <span className={"inline-flex flex-wrap items-center gap-1.5"}><RotateCcw size={18} aria-hidden="true" />Chỉnh sửa <strong className={"font-[650]"}>{contract.revisionsUsed}/{contract.maxRevisions} lần</strong></span>}
  </div>;
  const content = <>{!primary && <JobCategoryPlate job={job} />}<h3 id={titleId}>{job.title}</h3>
    {job.description && <p className="text-body leading-normal font-[450] m-0 [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden in-[.client-job-ledger-row]:[-webkit-line-clamp:1] in-[.client-job-ledger-row]:text-soft-ink">{job.description}</p>}
    {!!job.skills?.length && <ul className="client-job-skills flex flex-wrap gap-1.5 [list-style:none] p-0 m-[12px_0_0]" aria-label="Kỹ năng công việc">
      {job.skills.map(skill => <li className={"bg-cream text-ink [border-width:1px] border-solid border-ink p-[3px_7px] text-meta leading-[1.4] font-[550] wrap-anywhere"} key={skill}>{skill}</li>)}</ul>}
  </>;
  const context = <p className="client-job-context text-[15px] leading-normal m-[14px_0_0] font-medium in-[.client-job-ledger-row]:mt-2">{disputed ? 'Hợp đồng đang tranh chấp.' : processing || state.copy}</p>;
  const action = <div className="client-job-next grid gap-4.5 min-w-0 in-[.client-job-primary-record]:[border-left-width:1px] in-[.client-job-primary-record]:[border-left-style:solid] in-[.client-job-primary-record]:border-l-[currentColor] in-[.client-job-primary-record]:pl-6 upto-1100:in-[.client-job-primary-record]:pl-4.5">
    <span className="client-job-budget grid gap-1 text-[15px] leading-[1.4] font-medium [.client-job-ledger-row_&_strong]:text-subsection">Ngân sách <strong className={"text-[26px] leading-[1.2] font-extrabold [font-variant-numeric:tabular-nums]"}>{money(job.budgetUsd)}</strong></span>
    <Link className={primary ? buttonClass : 'inline-flex items-center justify-between gap-3 text-body leading-[1.4] font-[700] underline-offset-4'} to={href} state={{ job }}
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
  return <KineticLedgerRow className={'client-job-ledger-row job-identity-row grid-cols-[90px_minmax(0,1fr)_240px] gap-6 p-[22px_0] pl-5.5 bg-cream [box-shadow:none] upto-1100:grid-cols-[74px_minmax(0,1fr)_210px] upto-1100:gap-5 upto-1100:pl-5 upto-1100:[&_h3]:text-[19px] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-1.5 [&::before]:bg-(--progress-color,var(--color-ink)) [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:[&::before]:w-1.25 ' + jobStateTone(job.status)} aria-labelledby={titleId}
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

  return <div className="client-work-page min-w-0 [&_h3]:text-subsection [&_h3]:leading-[1.3] [&_h3]:tracking-[-.02em] [&_h3]:font-extrabold [&_h3]:m-[0_0_8px] [&_h3]:wrap-anywhere">
    <PageHeading eyebrow="" descriptionClassName="[.client-work-page_&]:text-[18px] [.client-work-page_&]:leading-[1.5] in-[.client-work-page]:font-medium [.client-work-page_&]:max-w-[75ch]"
      title={<><span className="relative inline-block">Quản lý công việc
        <RoughBurst seedKey="client-work-heading:left" accent="vermilion" size={34} className="client-work-rays in-[.client-work-page]:absolute in-[.client-work-page]:max-w-none -left-5 top-[17px] transform-[rotate(-45deg)]" />
      </span>{' '}<span className="client-work-title-emphasis relative inline-block text-vermilion">của bạn.
        <RoughUnderline seedKey="client-work-heading:underline" size={230} />
        <RoughBurst seedKey="client-work-heading:right" accent="ink" size={44} className="client-work-rays in-[.client-work-page]:absolute in-[.client-work-page]:max-w-none right-[-39px] top-[-17px] transform-[rotate(75deg)]" />
      </span></>}
      description="Theo dõi tuyển dụng, bàn giao và trạng thái thực tế của các công việc bạn đã đăng." />
    <section className="client-work-results min-w-0" aria-label="Danh sách công việc" aria-busy={loading}>
      <header className="client-work-results-heading flex items-center justify-between gap-6 mb-5.5 [&>div]:flex [&>div]:flex-wrap [&>div]:items-baseline [&>div]:gap-[8px_20px] [&_h2]:text-[26px] [&_h2]:leading-[1.3] [&_h2]:tracking-tight [&_h2]:m-0 [&_p]:text-body [&_p]:leading-[1.4] [&_p]:font-medium [&_p]:text-soft-ink [&_p]:m-0 [&_p_strong]:text-ink [&_p_strong]:text-[22px] [&_p_strong]:font-extrabold upto-1100:gap-4"><div><h2>Công việc đã đăng</h2>
        {!loading && !error && result && <p aria-live="polite"><strong>{result.totalElements}</strong> công việc</p>}</div>
        <Link className="button min-h-11.5 max-w-full text-center wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 motion-reduce:[transition:none] inline-flex items-center justify-center gap-2.5 shrink-0 bg-acid text-ink text-body leading-[1.4] font-[750] p-[12px_18px] [border-width:2px] border-solid border-ink [box-shadow:3px_3px_0_var(--color-ink)] [text-decoration:none]" to="/work/new"><Plus size={22} aria-hidden="true" />Đăng công việc<KineticActionArrow /></Link>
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
      <RoughBurst seedKey="explore-title-left" size={54} accent="vermilion" className="explore-title-rays in-[.explore-page]:absolute in-[.explore-page]:max-w-none -left-6 top-[-13px] transform-[rotate(-27deg)] [&_path]:stroke-[2.4px] from-761-upto-1120:-left-4" />
      Tìm công việc</span>{' '}<span className="explore-title-emphasis relative inline-block text-vermilion">phù hợp.
      <RoughUnderline seedKey="explore-title" size={220} accent="ink" />
      <RoughBurst seedKey="explore-title-right" size={60} accent="ink" className="explore-title-rays in-[.explore-page]:absolute in-[.explore-page]:max-w-none -right-9 top-[-10px] transform-[rotate(65deg)] [&_path]:stroke-[2.4px] [&_path:nth-child(2)]:stroke-acid" /></span></>}
      description="Công việc đang tuyển, theo ngân sách và điều kiện của bạn." descriptionClassName="[.explore-page_.page-head_&]:text-[18px] [.explore-page_.page-head_&]:leading-normal [.explore-page_.page-head_&]:font-medium" />
    <form className="filter-panel grid [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_label]:text-meta [&_label]:font-semibold [&_:is(input,select)]:min-w-0 [&_input]:w-full [&_input]:min-h-10.5 [&_input]:p-[8px_10px] [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:bg-cream [&_input]:text-ink [&_select]:w-full [&_select]:min-h-10.5 [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_input::placeholder]:text-soft-ink upto-760:[&_label:first-of-type]:col-span-full upto-520:[&_label:first-of-type]:col-auto grid-cols-[280px_minmax(0,1fr)] [grid-template-areas:'search_search'_'filters_results'] [align-items:start] gap-[20px_32px] m-0 p-0 [border-width:0] border-none border-current from-761-upto-1120:grid-cols-[244px_minmax(0,1fr)] from-761-upto-1120:gap-6" onSubmit={submit} aria-label="Lọc công việc">
      <div className="explore-search [grid-area:search] flex [align-items:end] gap-4 pb-4 [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [.explore-page_&>label]:flex-1 [.explore-page_&>label]:text-[15px]">
        <label><span className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">Từ khóa</span><span className="flex items-center gap-3.5 [border-width:2px] border-solid border-ink p-[0_18px] bg-cream [.explore-page_&_input]:[border-width:0] [.explore-page_&_input]:border-none [.explore-page_&_input]:border-current [.explore-page_&_input]:min-h-15 [.explore-page_&_input]:text-[18px] [.explore-page_&_input]:p-[12px_0] focus-within:[box-shadow:4px_4px_0_var(--color-acid)] [.explore-page_&_input:focus-visible]:outline-offset-0"><Search size={24} aria-hidden="true" />
          <input type="search" placeholder="Tên hoặc mô tả công việc" value={draft.keyword}
            onChange={event => setDraft(value => ({ ...value, keyword: event.target.value }))} /></span></label>
        <button className="button explore-search-button inline-flex items-center justify-center max-w-full [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 upto-1120:[align-self:end] motion-reduce:[transition:none] min-h-16 gap-3 text-[17px] p-[14px_24px]" type="submit">Tìm công việc <KineticActionArrow /></button>
      </div>
      <aside className="explore-filters [grid-area:filters] grid gap-3.5 [border-width:2px] border-solid border-ink p-4.5 bg-cream [box-shadow:4px_4px_0_var(--color-ink)] [.explore-page_&_label]:text-body [.explore-page_&_label]:font-[650] [.explore-page_&_label]:gap-2 [.explore-page_&_fieldset_label]:text-[15px] [.explore-page_&_:is(input,select)]:text-body [.explore-page_&_:is(input,select)]:min-h-11.5 [.explore-page_&_:is(input,select)]:[border-width:2px] [.explore-page_&_:is(input,select)]:border-solid [.explore-page_&_:is(input,select)]:border-ink [.explore-page_&_:is(input,select)]:bg-cream [.explore-page_&_:is(input,select)]:text-ink [.explore-page_&_:is(input,select)]:p-[9px_10px] [.explore-page_&_:is(input,select)]:w-full [.explore-page_&_:is(input,select)]:min-w-0 from-761-upto-1120:p-4" aria-labelledby="explore-filter-title">
        <h2 className={"m-[-7px_0_0] text-[21px]"} id="explore-filter-title"><TapeSticker rotation={-1}><SlidersHorizontal size={20} aria-hidden="true" /> Bộ lọc</TapeSticker></h2>
        <label>Danh mục<span className={jobsSharedClass}><select value={draft.category ?? ''}
          onChange={event => setDraft(value => ({ ...value, category: event.target.value as DiscoveryFilters['category'] }))}>
          <option value="">Tất cả danh mục</option>
          {Object.entries(jobCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select><ChevronDown size={18} aria-hidden="true" /></span></label>
        <div className="grid gap-2 min-w-0">
          <label htmlFor="explore-skill-entry">Kỹ năng</label>
          <div className="explore-skill-entry [border-width:2px] border-solid border-ink p-2 min-w-0 bg-cream focus-within:[outline-width:3px] [&:focus-within]:[outline-style:solid] focus-within:outline-cobalt focus-within:outline-offset-[3px] [.explore-page_&_input]:[border-width:0] [.explore-page_&_input]:border-none [.explore-page_&_input]:border-current [.explore-page_&_input]:p-[4px_2px] [.explore-page_&_input]:min-h-8 [.explore-page_&_input]:[outline-width:medium] [.explore-page_&_input]:[outline-style:none] [.explore-page_&_input]:outline-current">
            {skillTokens.length > 0 && <ul className="explore-skill-tokens flex flex-wrap gap-1.5 [list-style:none] p-0 m-[0_0_6px] [&_li>span]:min-w-0 [&_li>span]:wrap-anywhere [&_button:hover]:bg-acid" aria-label="Kỹ năng đã chọn">
              {skillTokens.map(skill => <li className={"flex items-center max-w-full [border-width:1px] border-solid border-ink p-[2px_3px_2px_7px] bg-pale-acid text-meta leading-[1.4] font-semibold"} key={skill}><span>{skill}</span>
                <button className={"shrink-0 inline-flex items-center justify-center p-1 ml-1 [border-width:0] border-none border-current text-ink bg-transparent"} type="button" aria-label={'Xóa kỹ năng ' + skill} onClick={() => {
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
          <p id="explore-skills-help" className="m-0 text-meta leading-[1.45] text-soft-ink">Enter hoặc dấu phẩy để thêm. Khớp ít nhất một kỹ năng.</p>
        </div>
        <fieldset className={"grid grid-cols-2 gap-3 min-w-0 p-0 m-0 [border-width:0] border-none border-current from-761-upto-1120:grid-cols-[1fr]"}><legend className={"p-0 mb-2.5 text-body font-[750]"}>Ngân sách (USD)</legend>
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
        <button className="explore-clear inline-flex items-center gap-2 [justify-self:start] p-0 [border-width:0] border-none border-current text-[15px] font-[650] text-ink bg-transparent [text-decoration:underline] underline-offset-4" type="button" onClick={clearFilters}><RotateCcw size={16} aria-hidden="true" /> Xóa bộ lọc</button>
      </div>
      {filterError && <p className="col-span-full text-deep-vermilion font-[850] m-0 text-[15px] leading-normal" role="alert">{filterError}</p>}
      </aside>
    <section className="[grid-area:results] min-w-0 m-0" aria-label="Kết quả khám phá">
      <header className="explore-results-heading [.explore-page_&_select]:text-body [.explore-page_&_select]:min-h-11.5 [.explore-page_&_select]:[border-width:2px] [.explore-page_&_select]:border-solid [.explore-page_&_select]:border-ink [.explore-page_&_select]:bg-cream [.explore-page_&_select]:text-ink [.explore-page_&_select]:p-[9px_10px] [.explore-page_&_select]:w-full [.explore-page_&_select]:min-w-0 flex justify-between items-center gap-5 pb-5 [border-bottom-width:3px] [border-bottom-style:solid] border-b-ink [.explore-page_&_label]:text-meta [.explore-page_&_label]:min-w-52.5 from-761-upto-1120:gap-3 from-761-upto-1120:[.explore-page_&_label]:min-w-45">
        <div><h2 className={"text-[27px] leading-[1.15] tracking-[-.035em] m-[0_0_8px] from-761-upto-1120:text-[24px]"}>Công việc đang mở</h2>
          <p className={"text-[15px] leading-[1.4] m-0 text-soft-ink"} aria-live="polite">{loading ? 'Đang tìm công việc…' : error ? 'Chưa tải được kết quả' : result ? `${result.totalElements} công việc phù hợp` : 'Chưa có kết quả'}</p></div>
        <label>Sắp xếp<span className={jobsSharedClass}><select className={"text-[15px]"} value={draft.sort}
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
