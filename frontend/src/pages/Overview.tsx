import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BriefcaseBusiness, CircleCheck, CircleX, Clock3, FileText } from 'lucide-react';
import { api } from '@/api/client';
import { reviewOpportunity } from './ContractReviews';
import { ActionGroup, PageHeading, StatePanel } from '@/components/ui/PageBlocks';
import { CutPaperShape, KineticActionArrow, KineticCard, KineticLabel, KineticLedgerRow, KineticThumbnail,
  RoughArrow, RoughBurst, RoughUnderline, TapeSticker, kineticVariants, useKineticMotion } from '@/components/ui/kinetic';
import type { KineticSurface } from '@/components/ui/kinetic';
import { applicationLabel, date, jobLabel, money } from '@/lib/status';
import { cancelledContract, contractFinanceLabel, financePath, refundOwned, releaseOwned, settlementNeedsRefresh } from '@/lib/financeStatus';
import type { ContractFinance } from '@/lib/financeStatus';
import type { Job, MyApplication, Page, User } from '@/api/types';
import { adminDisputesShared2Class, buttonClass, buttonSecondaryClass, metadataClass } from '@/components/ui/classNames';

const errorText = (cause: unknown) => cause instanceof Error ? cause.message : 'Không thể tải dữ liệu từ Marketplace.';

// Abstract browser/poster composition, with no illustrative data or product controls.
function ActionPoster() {
  const { enabled, transition } = useKineticMotion();
  return <div className="action-poster relative w-full [aspect-ratio:1_/_1.02] min-h-[245px] pointer-events-none from-761-upto-1120:min-h-[210px]" aria-hidden="true">
    <motion.div className="absolute inset-0 motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!" variants={kineticVariants('thumbnail', enabled)} transition={transition}>
    <CutPaperShape className="inset-[20px_-9px_-4px_24px]" accent="acid" size="lg" rotation={-6} />
    <CutPaperShape className="inset-[35px_3px_5px_-9px]" accent="cream" size="lg" rotation={3} />
    <CutPaperShape className="inset-[20px_-8px_0_13px]" accent="cobalt" size="lg" rotation={6} texture />
    <TapeSticker className="poster-tab absolute top-5 right-[-6px]" rotation={2}><span className="block" /></TapeSticker>
    <svg className="absolute inset-0 left-[-4%] w-[108%] h-full" viewBox="0 0 300 280" focusable="false" aria-hidden="true">
      <g transform="rotate(-9 150 140)">
        <path d="M37 46H273V250H37Z" fill="var(--color-ink)" />
        <path d="M31 40H267V244H31Z" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="3" />
        <path d="M31 40H267V73H31Z" fill="var(--color-ink)" />
        <circle cx="47" cy="56" r="4" fill="var(--color-acid)" /><circle cx="61" cy="56" r="4" fill="var(--color-cream)" /><circle cx="75" cy="56" r="4" fill="var(--color-cobalt)" />
        <path d="M46 89H144V186H46Z" fill="var(--color-acid)" />
        <path d="M46 186 82 125 112 151 144 117V186Z" fill="var(--color-cobalt)" />
        <path d="M160 89H251V127H160Z" fill="var(--color-cobalt)" />
        <path d="M160 145H250M160 160H233M160 175H242M46 208H250M46 222H194" stroke="var(--color-ink)" strokeWidth="6" />
      </g>
      <path d="m225 174 10 78 17-25 25 15 10-17-28-12 29-10Z" fill="var(--color-ink)" stroke="var(--color-cream)" strokeWidth="5" strokeLinejoin="round" />
    </svg>
    <RoughBurst className="absolute top-0 left-[-14px]" seedKey="overview:poster-rays" accent="acid" size={68} />
    <RoughArrow className="absolute -bottom-1 -left-4" seedKey="overview:poster-pointer" accent="cream" size={70} orientation="up-right" />
    </motion.div>
  </div>;
}

function MetricMark({ status }: { status: string }) {
  const icons: Record<string, typeof Clock3> = { OPEN: BriefcaseBusiness, IN_PROGRESS: FileText,
    COMPLETED: CircleCheck, CANCELLED: CircleX };
  const Icon = icons[status] || Clock3;
  return <Icon className="absolute right-[17px] top-4" size={28} strokeWidth={1.8} aria-hidden="true" focusable="false" />;
}

function statusSurface(status: string): KineticSurface {
  if (['COMPLETED', 'ACCEPTED'].includes(status)) return 'mint';
  if (['CANCELLED', 'REJECTED'].includes(status)) return 'vermilion';
  return 'acid';
}

function metricSurface(status: string): KineticSurface {
  return status === 'OPEN' || status === 'CANCELLED' ? 'vermilion'
    : status === 'IN_PROGRESS' ? 'cobalt' : status === 'COMPLETED' ? 'mint' : 'acid';
}

function attentionItems(client: boolean, jobs: Job[], financial: Record<string, ContractFinance>) {
  const priorities = client
    ? ['SUBMITTED_FOR_REVIEW', 'OPEN', 'AWAITING_PAYMENT']
    : ['REVISION_REQUESTED', 'IN_PROGRESS'];
  const labels: Record<string, string> = client
    ? { SUBMITTED_FOR_REVIEW: 'Duyệt bản bàn giao', OPEN: 'Xem ứng tuyển', AWAITING_PAYMENT: 'Xem trạng thái' }
    : { REVISION_REQUESTED: 'Gửi bản sửa', IN_PROGRESS: 'Bàn giao công việc' };
  // Prioritize only states in the returned page; no applicant counts or funding actions are inferred.
  const financialItems = jobs.flatMap(job => {
    if (!job.contract) return [];
    const evidence = financial[job.id];
    if (evidence?.cancellation?.refundStatus === 'SUCCEEDED' || cancelledContract(job) || evidence?.cancellation?.cancellationStatus === 'CANCELLED') return [];
    if (refundOwned(job) || evidence?.cancellation?.cancellationStatus === 'REFUND_PENDING') return [{ job, label: 'Theo dõi hoàn tiền', href: financePath(job.id) }];
    if (evidence?.error || releaseOwned(job) || evidence?.settlement) {
      if (!evidence?.error && evidence?.settlement && !settlementNeedsRefresh(evidence.settlement)) return [];
      return [{ job, label: 'Đối chiếu tài chính', href: financePath(job.id) }];
    }
    return [];
  });
  const continuing = jobs.filter(job => !job.contract || (financial[job.id] && !financial[job.id].error &&
    !releaseOwned(job) && !refundOwned(job) && !cancelledContract(job) && !financial[job.id].settlement &&
    !['REFUND_PENDING', 'CANCELLED'].includes(financial[job.id].cancellation?.cancellationStatus || '') &&
    financial[job.id].cancellation?.refundStatus !== 'SUCCEEDED' &&
    (client ? job.status === 'AWAITING_PAYMENT' && job.contract.status === 'PENDING_FUNDING' ||
      job.status === 'SUBMITTED_FOR_REVIEW' && job.contract.status === 'UNDER_REVIEW' && job.contract.milestoneStatus === 'SUBMITTED'
      : ['ACTIVE', 'REVISION'].includes(job.contract.status) && ['FUNDED', 'IN_PROGRESS'].includes(job.contract.milestoneStatus || ''))));
  return [...priorities.flatMap(status => continuing.filter(job => job.status === status).map(job => ({
    job, label: labels[status], href: '/work/' + job.id + (client && status === 'OPEN' ? '/applications' : ''),
  }))), ...financialItems];
}

export function Overview({ user }: { user: User }) {
  const [jobs, setJobs] = useState<Page<Job> | null>(null);
  const [applications, setApplications] = useState<Page<MyApplication> | null>(null);
  const [applicationsError, setApplicationsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [financial, setFinancial] = useState<Record<string, ContractFinance>>({});
  const [reviewJobs, setReviewJobs] = useState<string[]>([]);
  const client = user.userType === 'CLIENT';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setApplicationsError('');
    const work = api.myJobs(0, 8);
    const applied = client ? Promise.resolve(null) : api.myApplications(0, 'ALL', 4);
    Promise.allSettled([work, applied]).then(async ([jobResult, applicationResult]) => {
      const records = jobResult.status === 'fulfilled' ? await Promise.all(jobResult.value.data.filter(job => job.contract).map(async job => {
        const [settlement, cancellation] = await Promise.allSettled([api.settlement(job.contract!.id), api.cancellation(job.contract!.id)]);
        return [job.id, { settlement: settlement.status === 'fulfilled' ? settlement.value : null,
          cancellation: cancellation.status === 'fulfilled' ? cancellation.value : null,
          error: [settlement, cancellation].flatMap(result => result.status === 'rejected' ? [errorText(result.reason)] : []).join(' · ') }] as const;
      })) : [];
      if (!active) return;
      const financialRecords = Object.fromEntries(records);
      setFinancial(financialRecords);
      const invitations = jobResult.status === 'fulfilled' ? await Promise.all(jobResult.value.data.filter(job => job.status === 'COMPLETED' && job.contract).map(async job => {
        const evidence = financialRecords[job.id];
        if (!evidence || evidence.error || evidence.settlement?.moneyStatus !== 'SUCCEEDED' || ['REFUND_PENDING', 'CANCELLED'].includes(evidence.cancellation?.cancellationStatus || '') || evidence.cancellation?.refundStatus === 'SUCCEEDED') return null;
        try { const rows = await api.contractReviews(job.contract!.id); return reviewOpportunity(job, user, evidence.settlement, rows) ? job.id : null; } catch { return null; }
      })) : [];
      if (!active) return;
      setReviewJobs(invitations.filter((id): id is string => !!id));
      if (jobResult.status === 'fulfilled') setJobs(jobResult.value);
      else setError(errorText(jobResult.reason));
      if (applicationResult.status === 'fulfilled') setApplications(applicationResult.value);
      else setApplicationsError(errorText(applicationResult.reason));
      setLoading(false);
    });
    return () => { active = false; };
  }, [client, user.id, attempt]);

  useEffect(() => {
    const refresh = () => { if (document.visibilityState !== 'hidden') setAttempt(value => value + 1); };
    window.addEventListener('focus', refresh);
    window.addEventListener('freelax:review-update', refresh);
    window.addEventListener('freelax:rating-update', refresh);
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('freelax:review-update', refresh); window.removeEventListener('freelax:rating-update', refresh); };
  }, []);

  const attention = [...attentionItems(client, jobs?.data.filter(job => client ? job.clientUserId === user.id : job.freelancerId === user.id) ?? [], financial), ...(jobs?.data.filter(job => reviewJobs.includes(job.id)).map(job => ({ job, label: 'Đánh giá đối tác', href: '/work/' + encodeURIComponent(job.id) + '#contract-reviews' })) || [])];
  const attentionIds = new Set(attention.map(item => item.job.id));
  const recent = jobs?.data.filter(job => !attentionIds.has(job.id)).slice(0, 4) ?? [];
  const pendingApplications = applications?.data.some(item => item.status === 'PENDING');
  const statusCounts = ['OPEN', 'AWAITING_PAYMENT', 'IN_PROGRESS', 'SUBMITTED_FOR_REVIEW', 'REVISION_REQUESTED', 'COMPLETED', 'CANCELLED']
    .map(status => ({ status, count: jobs?.data.filter(job => job.status === status).length || 0 })).filter(item => item.count > 0);
  return <div className="overview-page">
    <div className="p-[24px_0_28px] from-761-upto-1120:p-[20px_0_24px]">
      <PageHeading eyebrow="Tổng quan" title={<>Công việc <span className="text-vermilion [.overview-page_&]:relative [.overview-page_&]:inline-block">của bạn.
        <RoughUnderline className="absolute left-[3px] -bottom-3 w-[72%] h-5" seedKey="overview:title" size={230} /></span></>}
        descriptionClassName="[.overview-page_.page-head_&]:max-w-[65ch] [.overview-page_.page-head_&]:text-[18px] [.overview-page_.page-head_&]:leading-[1.5] [.overview-page_.page-head_&]:font-[500]"
        description={client ? 'Bàn giao cần duyệt và hồ sơ đang tuyển.' : 'Việc cần bàn giao, chỉnh sửa và phản hồi ứng tuyển.'} />
    </div>
    {loading && <StatePanel kind="loading" title="Đang mở hồ sơ công việc"
      body="Marketplace đang trả trạng thái công việc và ứng tuyển của bạn." />}
    {!loading && error && <StatePanel kind="error" title="Không thể tải tổng quan" body={error}
      action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />}
    {!loading && !error && jobs && <><div className={'grid grid-cols-[minmax(0,_1.65fr)_minmax(0,_1fr)] gap-7 [align-items:start] from-761-upto-1120:grid-cols-[minmax(0,_1.45fr)_minmax(0,_1fr)] from-761-upto-1120:gap-5 upto-760:grid-cols-[minmax(0,_1fr)]' + (attention.length ? '' : ' overview-composition-clear')}>
      <div className="min-w-0">
      <KineticCard as="section" className="overview-attention p-[26px_28px_28px] from-761-upto-1120:p-5 upto-520:pr-4 upto-520:pl-4" variant={attention.length ? 'vermilion' : 'cream'} aria-labelledby="overview-attention-title">
        <header className="overview-attention-heading flex flex-wrap justify-between items-center gap-3 pb-[18px] [&_h2]:m-0 [&_h2]:text-[14px] [&_h2]:leading-[1.3]">
          <h2 id="overview-attention-title"><TapeSticker>{attention.length ? 'CẦN XỬ LÝ' : jobs.totalElements ? 'Bước tiếp theo' : 'Bắt đầu'}</TapeSticker></h2>
          {jobs.totalElements > jobs.data.length && <span className="text-[13px] text-[color:inherit] opacity-[.9]">Trong {jobs.data.length} công việc gần nhất</span>}
        </header>
        {attention.length ? <div className="overview-attention-rows">{attention.map(({ job, label, href }, index) =>
          <article className="overview-attention-row block p-[22px_0_0] mt-[22px] [border-top-width:1px] [border-top-style:solid] border-t-[color:currentColor] [&:first-child]:grid [&:first-child]:grid-cols-[minmax(0,_1.4fr)_minmax(0,_1fr)] [&:first-child]:gap-[14px] [&:first-child]:items-center [&:first-child]:[border-width:0] [&:first-child]:border-none [&:first-child]:border-[color:currentcolor] [&:first-child]:p-0 [&:first-child]:m-0 [&_h3]:m-[0_0_14px] [&_h3]:text-[22px] [&_h3]:font-[700] [&_h3]:leading-[1.15] [&_h3]:tracking-[-.02em] [&_h3]:wrap-anywhere [&_h3]:text-balance [&_h3]:text-[color:inherit] [&:first-child_h3]:text-[36px] [&:first-child_h3]:font-[800] [&_h3_a]:no-underline [&_h3_a]:[text-decoration-style:solid] [&_h3_a]:decoration-[color:currentcolor] [&_h3_a]:[text-decoration-thickness:auto] [&_h3_a:hover]:underline [&_h3_a:hover]:[text-decoration-style:solid] [&_h3_a:hover]:decoration-[color:currentcolor] [&_h3_a:hover]:[text-decoration-thickness:1px] [&_h3_a:hover]:[text-underline-offset:5px] from-761-upto-1120:[&:first-child]:grid-cols-[minmax(0,_1.4fr)_minmax(0,_1fr)] from-761-upto-1120:[&:first-child]:gap-[10px] from-761-upto-1120:[&:first-child_h3]:text-[30px] upto-760:[&:first-child_h3]:text-[28px] upto-520:grid-cols-[1fr] upto-520:gap-3" key={job.id + ':' + href}>
            <div className="min-w-0 relative">
            <div><h3><Link to={'/work/' + job.id}>{job.title}</Link></h3>
              <div className="overview-job-facts flex flex-wrap items-center gap-[8px_14px]">
                <KineticLabel variant="cream">{href.startsWith('/finance') ? contractFinanceLabel(job, financial[job.id]) : jobLabel(job.status)}</KineticLabel>
                <span className="relative text-[color:inherit] text-[24px] font-[700] [font-variant-numeric:tabular-nums] [.overview-attention-row:first-child_&]:text-[38px] [.overview-attention-row:first-child_&]:leading-[1.1] from-761-upto-1120:[.overview-attention-row:first-child_&]:text-[32px]">{money(job.budgetUsd)}{index === 0 && <RoughUnderline
                  className="absolute bottom-[-13px] left-[3px] w-[82%] h-[18px]" seedKey="overview:primary-value" accent="cream" size={115} />}</span>
              </div></div>
            <ActionGroup><Link className={index ? buttonSecondaryClass : buttonClass} to={href}>{label} <KineticActionArrow /></Link></ActionGroup>
            </div>
            {index === 0 && <ActionPoster />}
        </article>)}</div> : <div className="overview-clear grid grid-cols-[minmax(0,_1fr)_100px] gap-5 items-center [&_h3]:m-[0_0_14px] [&_h3]:text-[32px] [&_h3]:font-[800] [&_h3]:tracking-[-.025em] [&_h3]:leading-[1.12] [&_h3]:text-balance [&_h3]:wrap-anywhere [&_h3]:text-[color:inherit] [&_p]:m-0 [&_p]:max-w-[36ch] [&_p]:text-[18px] [&_p]:leading-[1.5] [&_p]:text-[color:inherit] from-761-upto-1120:[&_h3]:text-[30px] upto-760:[&_h3]:text-[28px]">
          <div className="min-w-0 relative">
          <h3>{client
            ? jobs.totalElements ? 'Xem lại tiến độ công việc của bạn.' : 'Bắt đầu công việc đầu tiên.'
            : pendingApplications ? 'Theo dõi những cơ hội bạn đã ứng tuyển.'
              : jobs.totalElements ? 'Tìm công việc tiếp theo phù hợp với bạn.' : 'Tìm công việc đầu tiên phù hợp với bạn.'}</h3>
          <p>{jobs.totalElements ? 'Chưa có bước cần xử lý trong các hồ sơ gần nhất.'
            : client ? 'Bạn chưa có công việc trong tài khoản.' : 'Hiện chưa có công việc được giao.'}</p>
          <ActionGroup><Link className={buttonClass} to={!client && pendingApplications ? '/work/applications' : '/work'}>
            {client ? 'Xem công việc' : pendingApplications ? 'Theo dõi ứng tuyển' : 'Khám phá công việc'} <KineticActionArrow /></Link></ActionGroup>
          </div>
          <div className="relative flex flex-col items-center gap-2" aria-hidden="true"><CutPaperShape accent="mint" variant="fold" size="sm" rotation={-3} />
            <RoughArrow seedKey="overview:next-action" accent="ink" size={80} /></div>
        </div>}
      </KineticCard>
      {statusCounts.length > 0 && <section className="overview-metrics mt-5" aria-label="Trạng thái hồ sơ gần nhất">
        <p className="m-[0_0_8px] text-ink text-[16px] leading-[1.4] font-[600]">Trạng thái trong {jobs.data.length} hồ sơ gần nhất</p>
        <dl className="grid grid-cols-[repeat(auto-fit,_minmax(150px,_1fr))] gap-[14px] m-0 from-761-upto-1120:gap-[10px] from-761-upto-1120:grid-cols-[repeat(auto-fit,_minmax(130px,_1fr))]">{statusCounts.map(({ status, count }) =>
          <KineticCard as="div" depth="compact" className="overview-metric flex flex-col-reverse min-h-29 p-[14px_18px] [&_dt]:text-[17px] [&_dt]:font-[750] [&_dt]:leading-[1.2] [&_dd]:m-[0_0_4px] [&_dd]:text-[52px] [&_dd]:leading-none [&_dd]:font-[850] [&:nth-child(even)_dd]:[transform:translateX(2px)] from-761-upto-1120:p-[12px_14px]" variant={metricSurface(status)} key={status}>
            <dt>{jobLabel(status)}</dt><dd>{count}</dd><MetricMark status={status} />
            <RoughUnderline className="absolute right-[10px] bottom-[10px]" seedKey={'overview:metric:' + status} size={42}
              accent={['OPEN', 'CANCELLED', 'IN_PROGRESS'].includes(status) ? 'cream' : 'ink'} />
          </KineticCard>)}</dl>
      </section>}
      </div>
      <div className={client ? 'min-w-0 upto-760:grid-cols-[1fr] upto-760:gap-0' : 'min-w-0 upto-760:grid-cols-[1fr] upto-760:gap-0'}>
        <section className="overview-recent min-w-0" aria-labelledby="overview-recent-title">
          <header className="overview-ledger-heading flex flex-wrap items-center justify-between gap-[10px] pb-[14px] [&_h2]:relative [&_h2]:isolate [&_h2]:m-0 [&_h2]:leading-[1.3] [&>a]:text-[16px] [&>a]:font-[700] [&>a]:[text-underline-offset:4px] [&>a]:whitespace-nowrap"><h2 id="overview-recent-title">
            <CutPaperShape variant="strip" size="sm" accent="cobalt" rotation={3} className="[.overview-ledger-heading_&]:absolute [.overview-ledger-heading_&]:-top-1 [.overview-ledger-heading_&]:right-[-5px] [.overview-ledger-heading_&]:w-[42px] [.overview-ledger-heading_&]:h-[10px]" />
            <TapeSticker rotation={-1}>Công việc gần đây</TapeSticker></h2>
            <Link to="/work">Xem tất cả <KineticActionArrow /></Link></header>
          {recent.length === 0 ? <p className="m-0 max-w-[40ch] p-[14px_0] text-ink text-[16px] leading-[1.6]">{attention.length
            ? 'Các hồ sơ gần nhất đang ở mục Cần xử lý.'
            : client ? 'Hồ sơ và tiến độ sẽ xuất hiện tại đây khi bạn có công việc.'
              : 'Khi được giao việc, bạn có thể theo dõi hồ sơ và tiến độ tại đây.'}</p> :
            <ul className="overview-rows m-0 p-0 [border-top-width:2px] [border-top-style:solid] border-t-ink">{recent.map(job => <KineticLedgerRow className="overview-row [&]:gap-3 [&]:p-[14px_0] from-761-upto-1120:[&.ku-ledger-row--illustrated]:grid-cols-[48px_minmax(0,_1fr)_28px] from-761-upto-1120:[&.ku-ledger-row--illustrated]:gap-[10px]" key={job.id}
              thumbnail={<KineticThumbnail identity={job.id} texture />}
              title={<Link to={'/work/' + job.id}>{job.title}</Link>}
              status={<KineticLabel variant={statusSurface(job.status)}>{jobLabel(job.status)}</KineticLabel>}
              value={money(job.budgetUsd)} metadata={date(job.createdAt)}
              attention={['IN_PROGRESS', 'REVISION_REQUESTED', 'SUBMITTED_FOR_REVIEW'].includes(job.status)}
              action={<Link className="overview-row-arrow flex items-center justify-center min-w-[30px] min-h-11 text-ink [text-decoration:none]" to={'/work/' + job.id} aria-label={'Mở ' + job.title}><KineticActionArrow /></Link>} />)}</ul>}
          <p className="overview-total flex flex-wrap items-baseline gap-[10px] m-[14px_0_0] text-ink [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:font-[800] [&_strong]:[font-variant-numeric:tabular-nums]"><strong>{jobs.totalElements}</strong> <span className="text-[16px] leading-[1.4] font-[500]">công việc trong tài khoản</span></p>
        </section>
      </div>
    </div>
        {!client && <details className="overview-applications mt-6 [border-top-width:1px] [border-top-style:solid] border-t-ink pt-3 [&>summary]:cursor-pointer [&>summary]:text-[17px] [&>summary]:font-[700]" open={applicationsError ? true : undefined}>
          <summary>Ứng tuyển gần đây <span className={metadataClass}>{applications ? applications.totalElements + ' hồ sơ' : ''}</span></summary>
          <div className="max-w-200 pt-[18px] [&>a]:text-[14px]">
          <Link className={adminDisputesShared2Class} to="/work/applications">Xem tất cả ứng tuyển →</Link>
          {applicationsError && <StatePanel kind="error" title="Chưa đọc được ứng tuyển" body={applicationsError}
            action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />}
          {!applicationsError && applications && (applications.data.length === 0
            ? <p className="m-0 max-w-[40ch] p-[14px_0] text-ink text-[16px] leading-[1.6]">Sau khi ứng tuyển, bạn có thể theo dõi phản hồi tại đây.</p>
            : <div className="mt-3 [border-top-width:1px] [border-top-style:solid] border-t-ink [&_article]:flex [&_article]:flex-wrap [&_article]:justify-between [&_article]:items-baseline [&_article]:gap-[8px_16px] [&_article]:[border-bottom-width:1px] [&_article]:[border-bottom-style:solid] [&_article]:border-b-line [&_article]:p-[12px_0] [&_a]:[flex:1_1_18ch] [&_a]:min-w-0 [&_a]:text-[15px] [&_a]:font-[600] [&_a]:wrap-anywhere [&_a]:[text-underline-offset:4px] [&_strong]:text-[13px] upto-520:[&_article]:flex-col upto-520:[&_article]:gap-[3px]">{applications.data.slice(0, 3).map(item =>
              <article key={item.id}><Link to={'/work/' + item.job.id}>{item.job.title}</Link>
                <strong className="inline-block max-w-full text-[13px] font-[650] leading-[1.5] wrap-anywhere [&[data-state='ACCEPTED']]:bg-mint [&[data-state='ACCEPTED']]:text-ink [&[data-state='ACCEPTED']]:p-[3px_8px] [&[data-state='CANCELLED']]:bg-vermilion [&[data-state='CANCELLED']]:text-cream [&[data-state='CANCELLED']]:p-[3px_8px] [&[data-state='REJECTED']]:bg-vermilion [&[data-state='REJECTED']]:text-cream [&[data-state='REJECTED']]:p-[3px_8px]" data-state={item.status}>{applicationLabel(item.status)}</strong></article>)}</div>)}
          </div>
        </details>}
    </>}
  </div>;
}
