import { adminDisputesShared2Class, adminDisputesSharedClass, authSharedClass, buttonClass, buttonSecondaryClass, contractCancellationShared2Class, metadataClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Ban, BriefcaseBusiness, CalendarDays, CircleCheck, CircleX, Clock3, Hourglass, ListFilter, MessageSquare, SlidersHorizontal, Star, UserRound } from 'lucide-react';
import { ApiError, api } from '@/api/client';
import { WorkLifecycle } from './WorkLifecycle';
import { contractAmount, localInstant } from '@/lib/workflowContracts';
import { avalancheContract } from '@/lib/financeStatus';
import { ActionGroup, EvidenceDisclosure, FactGrid, PageHeading, SectionHeading, StatePanel } from '@/components/ui/PageBlocks';
import { Pagination } from './Jobs';
import { jobCategories } from '@/lib/jobDiscovery';
import { applicationLabel, jobLabel, money, shortId } from '@/lib/status';
import { KineticActionArrow, KineticCard, KineticLedgerRow, RoughBurst, RoughUnderline, TapeSticker } from '@/components/ui/kinetic';
import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { JobCategoryPlate, JobIdentityCluster } from '@/components/ui/JobRowIdentity';
import { applicationStateTone, jobStateTone } from '@/components/ui/stateTones';
import type { DiscoverJob, Job, JobApplication, MyApplication, Page, Profile, Requirement, User } from '@/api/types';

type Detail = Job | DiscoverJob;
const isDiscover = (job: Detail): job is DiscoverJob => 'hasApplied' in job;
const message = (error: unknown) => error instanceof Error ? error.message : 'Yêu cầu không thành công. Vui lòng thử lại.';
const timestamp = (value: string | null | undefined) => value ? value.replace('T', ' ').slice(0, 16) : '—';

const contractLabels: Record<string, string> = {
  PENDING_FUNDING: 'Chờ nạp tiền', ACTIVE: 'Đang hiệu lực', UNDER_REVIEW: 'Đang xét bàn giao',
  REVISION: 'Đang chỉnh sửa', COMPLETED: 'Đã hoàn tất', CANCELLED: 'Đã hủy',
  DISPUTED: 'Đang tranh chấp',
};
const milestoneLabels: Record<string, string> = {
  PENDING_FUNDING: 'Chờ nạp tiền', FUNDED: 'Đã nạp tiền', IN_PROGRESS: 'Đang thực hiện',
  SUBMITTED: 'Đã bàn giao', RELEASE_PENDING: 'Chờ xác nhận giải ngân', RELEASED: 'Giải ngân đã xác nhận',
  REFUND_PENDING: 'Chờ hoàn tiền', REFUNDED: 'Đã hoàn tiền', CANCELLED: 'Đã hủy',
  DISPUTED: 'Đang tranh chấp',
};

function ScopeList({ title, items }: { title: string; items: Requirement[] | undefined }) {
  if (!items?.length) return null;
  return <section className="job-scope min-w-0 [&_li::marker]:text-soft-ink [&_li::marker]:text-meta [&_li_strong]:block [&_li_strong]:mb-1 [&_li_p]:max-w-(--content-measure) [&_li_p]:mt-0 [&_li_p]:mx-0 [&_li_p]:mb-1">
    <SectionHeading title={title} level={3} />
    <ol className={"m-0 pl-6"}>{[...items].sort((a, b) => a.order - b.order).map(item => <li className={"pt-0 pr-0 pb-4 pl-1 wrap-anywhere"} key={item.id}>
      {item.title && <strong>{item.title}</strong>}
      <p>{item.description}</p>
      {typeof item.required === 'boolean' && <span className={metadataClass}>{item.required ? 'Bắt buộc' : 'Tùy chọn'}</span>}
    </li>)}</ol>
  </section>;
}

function JobDocument({ job }: { job: Detail }) {
  const contract = !isDiscover(job) ? job.contract : null;
  const due = contract?.deliveryDueAt ?? job.deliveryDueAt;
  const reviewWindow = contract?.reviewWindowHours ?? job.reviewWindowHours;
  const maxRevisions = contract?.maxRevisions ?? job.maxRevisions;
  const terms = [
    ...(due ? [{ label: 'Hạn bàn giao', value: localInstant(due) }] : []),
    ...(typeof reviewWindow === 'number' ? [{ label: 'Thời hạn review mỗi lượt', value: contract?.paymentRail === 'PARTNER_ESCROW_MOCK' ? '3 ngày làm việc' : reviewWindow + ' giờ' }] : []),
    ...(typeof maxRevisions === 'number' ? [{ label: 'Số lần chỉnh sửa tối đa', value: maxRevisions }] : []),
    ...(contract && typeof contract.revisionsUsed === 'number' && typeof contract.maxRevisions === 'number'
      ? [{ label: 'Chỉnh sửa đã dùng', value: contract.revisionsUsed + '/' + contract.maxRevisions + ' lần' }] : []),
  ];
  return <section className="min-w-0 pt-0 px-0 pb-6" aria-labelledby="work-document-title">
    <SectionHeading id="work-document-title" title="Nội dung công việc" />
    <p className="max-w-(--content-measure) m-0 whitespace-pre-wrap wrap-anywhere text-body leading-[1.65]">{job.description}</p>
    <p>Điều khoản công việc được chốt khi Freelancer ứng tuyển và Client giao việc.</p>
    {job.localPaymentTerms ? <section className="job-terms-document" aria-label="Điều khoản thanh toán thống nhất">
      <SectionHeading title="Tiền của công việc đi như thế nào?" level={3} />
      <p>Client thanh toán bằng USD. Hệ thống giữ số tiền tương đương trong ví cho đến khi kết quả được duyệt. Sau đó tiền được đổi sang VND để trả cho Freelancer.</p>
      {job.localPaymentTerms.legacyPayout && <p role="alert" className="p-[12px_15px] bg-pale-vermilion text-ink text-meta font-extrabold">Công việc này đã khóa khoản chi theo cách tính cũ. Khoản đã chi chỉ trừ phí dịch vụ; số thuế trên chứng từ cũ chưa được trừ khỏi tiền nhận. Xem chứng từ để đối chiếu.</p>}
      <ol className="job-payment-explainer grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3 p-0 m-[20px_0] [list-style:none] [&_li_strong]:text-body [&_li_span]:text-[18px] [&_li_span]:leading-[1.35]">
        <li className={"grid gap-2 p-4 [border-width:2px] border-solid border-ink bg-pale-mint"}><strong>1. Client thanh toán</strong><span>{money(Number(job.localPaymentTerms.grossUsd))}</span></li>
        <li className={"grid gap-2 p-4 [border-width:2px] border-solid border-ink bg-pale-mint"}><strong>2. Giữ tiền cho công việc</strong><span>{Number(job.localPaymentTerms.escrowUsdc).toFixed(2)} USDC mô phỏng</span></li>
        <li className={"grid gap-2 p-4 [border-width:2px] border-solid border-ink bg-pale-mint"}><strong>3. Freelancer nhận tiền</strong><span>{Number(job.localPaymentTerms.estimatedPayoutVnd).toLocaleString('vi-VN')} VND {job.localPaymentTerms.legacyPayout ? 'theo khoản chi cũ, sau phí dịch vụ' : 'dự kiến, sau phí và thuế'}</span></li>
      </ol>
      <FactGrid facts={[
        { label: 'Tỷ giá dùng để ước tính', value: '1 USD = 1 USDC mô phỏng; 1 USDC = ' + Number(job.localPaymentTerms.usdcVndRate).toLocaleString('vi-VN') + ' VND' },
        { label: 'Giá trị quy đổi', value: (Number(job.localPaymentTerms.escrowUsdc) * Number(job.localPaymentTerms.usdcVndRate)).toLocaleString('vi-VN') + ' VND' },
        { label: 'Phí dịch vụ (3%)', value: (Number(job.localPaymentTerms.platformFeeUsdc) * Number(job.localPaymentTerms.usdcVndRate)).toLocaleString('vi-VN') + ' VND' },
        { label: job.localPaymentTerms.legacyPayout ? 'Chứng từ cũ tính thuế trên' : 'Số tiền dùng để tính thuế sau phí', value: Number(job.localPaymentTerms.estimatedTaxableVnd).toLocaleString('vi-VN') + ' VND' },
        { label: job.localPaymentTerms.legacyPayout ? 'Thuế trên chứng từ cũ (chưa trừ khi chi)' : 'Thuế dự kiến (10%)', value: Number(job.localPaymentTerms.estimatedTaxVnd).toLocaleString('vi-VN') + ' VND' },
        { label: job.localPaymentTerms.legacyPayout ? 'Khoản chi theo cách cũ' : 'Freelancer dự kiến thực nhận', value: Number(job.localPaymentTerms.estimatedPayoutVnd).toLocaleString('vi-VN') + ' VND' },
        { label: 'Nếu hủy trước khi trả tiền', value: 'Client nhận lại đủ ' + money(Number(job.localPaymentTerms.fullRefundUsd)) },
        { label: 'Hạn thanh toán', value: job.localPaymentTerms.fundingHours + ' giờ từ khi giao việc' },
        { label: 'Thời hạn duyệt', value: job.localPaymentTerms.reviewWindowHours + ' giờ sau bàn giao hợp lệ' },
        { label: 'Số lần sửa tối đa', value: String(job.localPaymentTerms.maxRevisions) },
        { label: 'Gia hạn bàn giao', value: 'Một lần, tối đa 7 ngày sau hạn gốc, trước lần bàn giao đầu tiên' },
      ]} />
      <p className={metadataClass}>Số VND cuối cùng dùng tỷ giá được xác nhận lúc rút tiền. Đây là giao dịch mô phỏng.</p>
    </section> : 'contract' in job && avalancheContract(job) ? null : <p>Với ký quỹ đối tác mock, Freelancer chịu phí FreelaX 3% chỉ khi được giải ngân; nếu hoàn trước giải ngân Client nhận đủ USD.</p>}
    {job.category && <p>Danh mục: {jobCategories[job.category] ?? 'Khác'}</p>}
    {!!job.skills?.length && <p>Kỹ năng: {job.skills.join(', ')}</p>}
    <ActionGroup label="Hồ sơ các bên"><Link className={adminDisputesShared2Class} to={'/profiles/' + encodeURIComponent(isDiscover(job) ? job.client.id : job.clientUserId)}>Hồ sơ Client</Link>{!isDiscover(job) && job.freelancerId && <Link className={adminDisputesShared2Class} to={'/profiles/' + encodeURIComponent(job.freelancerId)}>Hồ sơ Freelancer</Link>}</ActionGroup>
    <div className="job-scope-grid grid grid-cols-2 gap-8 upto-1024:grid-cols-[1fr] upto-1024:gap-0">
      <ScopeList title="Sản phẩm bàn giao" items={contract?.deliverables ?? job.deliverables} />
      <ScopeList title="Điều kiện nghiệm thu" items={contract?.acceptanceCriteria ?? job.acceptanceCriteria} />
    </div>
    {terms.length > 0 && <section className="job-terms-document" aria-label="Điều khoản công việc">
      <SectionHeading title="Điều khoản" level={3} /><FactGrid facts={terms} />
    </section>}
    {contract && <section className="contract-context" aria-label="Hợp đồng và milestone">
      <SectionHeading title="Hợp đồng / Milestone" level={3} />
      <FactGrid facts={[
        { label: 'Hợp đồng', value: contractLabels[contract.status] ?? 'Trạng thái khác' },
        ...(contract.milestoneStatus ? [{ label: 'Milestone', value: milestoneLabels[contract.milestoneStatus] ?? 'Trạng thái khác' }] : []),
        ...(contract.amount != null && contract.currency
          ? [{ label: 'Giá trị hợp đồng', value: contractAmount(contract.amount) + ' ' + contract.currency }] : []),
      ]} />
    </section>}
  </section>;
}

function JobRecordFooter({ job }: { job: Detail }) {
  const participant = !isDiscover(job) ? job : null;
  return <footer className="job-record-footer mt-8">
    <p className={metadataClass}>Tạo {timestamp(job.createdAt)}{participant?.updatedAt && <> · Cập nhật {timestamp(participant.updatedAt)}</>}</p>
    <EvidenceDisclosure summary="Mã tham chiếu công việc">
      <dl className={contractCancellationShared2Class}>
        <div><dt>Công việc</dt><dd><CopyId value={job.id} label="công việc" /></dd></div>
        <div><dt>Client</dt><dd><CopyId value={isDiscover(job) ? job.client.id : job.clientUserId} label="Client" /></dd></div>
        {participant?.freelancerId && <div><dt>Freelancer</dt><dd><CopyId value={participant.freelancerId} label="Freelancer" /></dd></div>}
        {participant?.contract && <div><dt>Hợp đồng</dt><dd><CopyId value={participant.contract.id} label="hợp đồng" /></dd></div>}
        {participant?.contract?.milestoneId && <div><dt>Milestone</dt><dd><CopyId value={participant.contract.milestoneId} label="milestone" /></dd></div>}
      </dl>
    </EvidenceDisclosure>
  </footer>;
}

export function CopyId({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return <span className="inline-flex flex-wrap items-baseline gap-2.25 in-[.candidate-reference]:inline-flex in-[.candidate-reference]:flex-wrap"><code className={"text-label font-extrabold"} title={value}>{shortId(value)}</code>
    <button className={adminDisputesSharedClass} type="button" onClick={copy} aria-label={'Sao chép ' + label}>
      {copied ? 'Đã sao chép' : 'Sao chép mã đầy đủ'}</button></span>;
}

async function loadDetail(user: User, jobId: string, preferDiscovery: boolean): Promise<Detail> {
  if (user.userType === 'CLIENT') return api.job(jobId);
  if (preferDiscovery) {
    const discovered = await api.findDiscoverJob(jobId);
    if (discovered) return discovered;
    return api.job(jobId);
  }
  try {
    return await api.job(jobId);
  } catch (error) {
    if (!(error instanceof ApiError) || (error.status !== 403 && error.status !== 404)) throw error;
    const discovered = await api.findDiscoverJob(jobId);
    if (discovered) return discovered;
    throw error;
  }
}

export function JobDetail({ user }: { user: User }) {
  const { jobId = '' } = useParams();
  const location = useLocation();
  const hinted = location.state as { job?: Detail } | null;
  const preferDiscovery = !!hinted?.job && isDiscover(hinted.job) && hinted.job.id === jobId;
  const [job, setJob] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [busy, setBusy] = useState(false);
  const [applyBlocked, setApplyBlocked] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busyRef = useRef(false);

  const reload = useCallback(async () => {
    if (!jobId) throw new Error('Thiếu mã công việc.');
    return loadDetail(user, jobId, preferDiscovery);
  }, [jobId, user, preferDiscovery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    reload().then(
      data => { if (active) { setJob(data); setLoading(false); } },
      cause => { if (active) { setError(message(cause)); setLoading(false); } },
    );
    return () => { active = false; };
  }, [reload, attempt]);

  async function apply() {
    if (busyRef.current || !job || !isDiscover(job) || job.status !== 'OPEN' || job.hasApplied || applyBlocked || user.userType !== 'FREELANCER') return;
    busyRef.current = true;
    setBusy(true);
    setMutationError('');
    try {
      const application = job.localPaymentTerms
        ? await api.apply(jobId, job.localPaymentTerms.fingerprint) : await api.apply(jobId);
      setJob(current => current && isDiscover(current) ? {
        ...current, hasApplied: true, applicationId: application.id, applicationStatus: application.status,
      } : current);
      try { setJob(await reload()); } catch { /* Keep confirmed mutation result until retry. */ }
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 4008) {
        try { setJob(await reload()); } catch (refreshError) { setMutationError(message(refreshError)); }
      } else {
        setMutationError(message(cause));
        if (cause instanceof ApiError && cause.code === 4001) {
          setApplyBlocked(true);
          try { setJob(await reload()); } catch { /* Keep the backend error and prevent another Apply. */ }
        }
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  if (loading) return <StatePanel kind="loading" title="Đang tải hồ sơ công việc" body="Đang đối chiếu trạng thái mới nhất với Marketplace." />;
  if (error || !job) return <StatePanel kind="error" title="Không thể mở công việc" body={error || 'Không tìm thấy công việc.'}
    action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />;

  const discovered = isDiscover(job) ? job : null;
  const participant = !discovered ? job as Job : null;
  const owner = user.userType === 'CLIENT' && participant?.clientUserId === user.id;
  const assignedFreelancer = user.userType === 'FREELANCER' && participant?.freelancerId === user.id;
  const workState = (owner || assignedFreelancer) && (!!participant?.contract ||
    ['IN_PROGRESS', 'SUBMITTED_FOR_REVIEW', 'REVISION_REQUESTED', 'COMPLETED'].includes(job.status));
  const applied = !!discovered?.hasApplied;
  const context = discovered ? 'Client · ' + (discovered.client?.displayName || 'Client')
    : owner ? (participant?.freelancerId ? 'Bạn là Client · Đã chọn Freelancer' : 'Bạn là Client · Chưa phân công')
    : assignedFreelancer ? 'Bạn là Freelancer được giao công việc' : 'Hồ sơ công việc';
  const document = <JobDocument job={job} />;
  const footer = <JobRecordFooter job={job} />;
  return <article className="job-detail">
    <div className="flex items-center justify-between gap-5 p-[13px_0] text-label [border-bottom-width:0] [border-bottom-style:none] border-b-current pt-4 px-0 pb-0 font-semibold upto-520:flex-col upto-520:items-start"><Link to="/work">← Danh sách công việc</Link></div>
    <PageHeading eyebrow="Hồ sơ công việc" title={job.title} description={context} />
    <FactGrid label="Thông tin chính" facts={[
      { label: 'Ngân sách', value: money(job.budgetUsd) },
      { label: 'Trạng thái công việc', value: <span className="job-current-state text-[18px] upto-520:text-body">{participant?.contract?.milestoneStatus === 'RELEASE_PENDING' ? 'Đã duyệt · Chờ xử lý tiền' : participant?.contract?.status === 'DISPUTED' ? 'Đang tranh chấp' : jobLabel(job.status)}</span> },
    ]} />
    {workState && participant ? <WorkLifecycle key={participant.id} job={participant} user={user}
      onJobUpdated={setJob} footer={footer}>{document}</WorkLifecycle> : <>
      <section className="action-band flex flex-wrap items-center gap-y-3 gap-x-6 p-4 mt-4 mx-0 mb-0 [border-width:0] border-none border-current bg-pale-acid [.job-detail_&_h2]:flex-[1_1_100%] [.job-detail_&_h2]:m-0 [.job-detail_&_h2]:text-subsection [.job-detail_&_h2]:leading-[1.3] [.job-detail_&_h2]:wrap-anywhere [.job-detail_&_p]:basis-full [.job-detail_&_p]:m-0 [.job-detail_&_p]:max-w-(--content-measure) [.job-detail_&_p]:text-meta" aria-label="Bước tiếp">
        {discovered && user.userType === 'FREELANCER' && <>
          <h2>{applied ? 'Ứng tuyển đã ghi nhận' : job.status === 'OPEN' ? 'Sẵn sàng ứng tuyển?' : 'Ứng tuyển đã đóng'}</h2>
          {!applied && job.status === 'OPEN' && <p>Gửi ứng tuyển nghĩa là đồng ý với sản phẩm bàn giao, tiêu chí nghiệm thu, hạn và số vòng sửa đang hiển thị. Sau ứng tuyển, Client không thể sửa điều khoản này.</p>}
          {!applied && job.status === 'OPEN' && job.localPaymentTerms && <label><input type="checkbox" checked={termsAccepted} onChange={event => setTermsAccepted(event.target.checked)} /> Tôi đã đọc và đồng ý điều khoản thanh toán mô phỏng local ở dưới.</label>}
          {applied && <p>{applicationLabel(discovered.applicationStatus || 'PENDING')}</p>}
          <ActionGroup>
            <button className={buttonClass} type="button" onClick={apply}
              disabled={busy || applied || applyBlocked || job.status !== 'OPEN' || (!!job.localPaymentTerms && !termsAccepted)}>{busy ? 'Đang gửi ứng tuyển…' : applied ? 'Đã ứng tuyển' : 'Ứng tuyển'}</button>
            {applied && <Link className={adminDisputesShared2Class} to="/work/applications">Xem ứng tuyển của tôi →</Link>}
          </ActionGroup>
        </>}
        {owner && <><h2>{job.status === 'OPEN' ? 'Xem người ứng tuyển' : job.status === 'AWAITING_PAYMENT' ? 'Cần bạn nạp tiền cho hợp đồng' : 'Không có bước cần xử lý'}</h2>
          {job.status === 'AWAITING_PAYMENT' && <p>Hợp đồng đã chốt; Freelancer chưa thể bắt đầu công việc.</p>}
          {job.status === 'OPEN' && <ActionGroup><Link className={buttonClass} to={'/work/' + jobId + '/applications'}>Xem ứng viên</Link>
            <Link className={buttonSecondaryClass} to={'/work/' + jobId + '/edit'}>Sửa công việc</Link></ActionGroup>}</>}
        {owner && participant?.contract?.milestoneId && job.status === 'AWAITING_PAYMENT' && <ActionGroup><a className={adminDisputesShared2Class} href="#funding">Kiểm tra ngân hàng / Nạp tiền mô phỏng ↓</a></ActionGroup>}
        {participant && !owner && user.userType === 'FREELANCER' && <>
          <h2>{assignedFreelancer && job.status === 'AWAITING_PAYMENT' ? 'Đang chờ Client hoàn tất nạp tiền' : 'Không có thao tác công việc khả dụng'}</h2>
          {assignedFreelancer && job.status === 'AWAITING_PAYMENT' && <p>Bàn giao sẽ mở khi trạng thái công việc cho phép.</p>}
        </>}
        {mutationError && <p className={authSharedClass} role="alert">{mutationError} <button className={adminDisputesSharedClass} onClick={() => reload().then(data => { setJob(data); setApplyBlocked(false); setMutationError(''); }, cause => setMutationError(message(cause)))}>Tải lại</button></p>}
      </section>
      {document}
      {footer}
    </>}
  </article>;
}
const filterOptions = [
  ['ALL', 'Tất cả'], ['PENDING', 'Đang chờ'], ['ACCEPTED', 'Đã được chọn'],
  ['REJECTED', 'Không được chọn'], ['CANCELLED', 'Đã hủy'],
] as const;

const applicationIcons = { ALL: ListFilter, PENDING: Hourglass, ACCEPTED: CircleCheck,
  REJECTED: CircleX, CANCELLED: Ban };

function ApplicationRecord({ application, primary }: { application: MyApplication; primary: boolean }) {
  const { job } = application;
  // Preserve the existing MyApplications access condition; presentation grants no permissions.
  const canOpen = application.status === 'ACCEPTED' || job.status === 'OPEN';
  const Icon = applicationIcons[application.status];
  const titleId = 'application-' + application.id;
  const status = <span className={'applications-status job-progress-marker text-meta leading-[1.4] whitespace-nowrap inline-flex items-center gap-1.75 [border-width:1.5px] border-solid border-ink p-[3px_7px] [:is(&)]:bg-(--progress-color,var(--color-ink)) [:is(&)]:text-(--progress-text,var(--color-cream)) font-[750] rounded-none [&:where(.applications-status--PENDING)]:bg-acid [&:where(.applications-status--ACCEPTED)]:bg-mint [&:where(.applications-status--REJECTED)]:bg-vermilion [&:where(.applications-status--REJECTED)]:text-cream [&:where(.applications-status--CANCELLED)]:bg-cream in-[.applications-ledger-row]:text-[15px] upto-1100:[.applications-primary-record_.applications-record-action>&]:[justify-self:start] in-[.job-identity-row]:[border-width:1.5px] in-[.job-identity-row]:border-solid in-[.job-identity-row]:border-ink in-[.job-identity-row]:p-[3px_7px] [.job-identity-row_&]:bg-[color:var(--progress-color)] [.job-identity-row_&]:text-[color:var(--progress-text)] in-[.ku-tape]:[border-width:0] in-[.ku-tape]:border-none in-[.ku-tape]:border-current in-[.ku-tape]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-(--progress-color) [.explore-job-row:first-child_&]:text-(--progress-text) in-[.job-editor-preview-paper]:[justify-self:start] in-[.job-editor-preview-paper]:text-meta upto-1100:[.job-editor-preview-paper>&]:col-2 applications-status--' + application.status + ' ' + applicationStateTone(application.status)}>
    <Icon size={20} aria-hidden="true" /><span>{applicationLabel(application.status)}</span></span>;
  const copy = <>
    {!primary && <JobCategoryPlate job={job} />}
    <h3 id={titleId}>{job.title}</h3>
    {job.description && <p className="[display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden m-0 text-body leading-normal font-normal text-soft-ink in-[.applications-primary-record]:text-ink [.applications-primary-record.application-rejected_&]:text-cream in-[.applications-ledger-row]:text-body in-[.applications-ledger-row]:leading-normal">{job.description}</p>}
    {!!job.skills?.length && <ul className="applications-skills flex flex-wrap gap-1.5 [list-style:none] m-[12px_0_0] p-0" aria-label="Kỹ năng công việc">
      {job.skills.map(skill => <li className={"p-[3px_7px] text-meta leading-[1.4] font-[550] text-ink bg-cream [border-width:1px] border-solid border-ink wrap-anywhere"} key={skill}>{skill}</li>)}
    </ul>}
  </>;
  const budget = <span className="applications-budget [.applications-primary-record_&_strong]:text-subsection [.applications-primary-record_&_strong]:text-inherit [.applications-primary-record_.applications-record-action>&]:grid [.applications-primary-record_.applications-record-action>&]:gap-0.5 [.applications-primary-record_.applications-record-action>&]:text-meta [.applications-primary-record_.applications-record-action>&]:leading-[1.4] [.applications-primary-record_.applications-record-action>&]:text-right [.applications-primary-record.application-rejected_.applications-record-action>&]:text-cream [.applications-ledger-row_&_strong]:text-[15px]">Ngân sách <strong className={"text-body font-[750] text-ink"}>{money(job.budgetUsd)}</strong></span>;
  const facts = <div className="applications-facts flex flex-wrap gap-[7px_16px] text-meta leading-normal font-[450] text-soft-ink [&>span]:inline-flex [&>span]:gap-1.5 [&>span]:items-center [&>span]:min-w-0 [&>span]:wrap-anywhere [&_svg]:shrink-0 in-[.applications-primary-record]:mt-4 in-[.applications-primary-record]:text-ink [.applications-primary-record.application-rejected_&]:text-cream in-[.applications-ledger-row]:text-[15px] in-[.applications-ledger-row]:leading-normal">
    {job.clientDisplayName && <span><UserRound size={17} aria-hidden="true" />{job.clientDisplayName}</span>}
    <span><CalendarDays size={17} aria-hidden="true" />Nộp {timestamp(application.createdAt)}</span>
    {application.updatedAt && timestamp(application.updatedAt) !== timestamp(application.createdAt) &&
      <span>Cập nhật {timestamp(application.updatedAt)}</span>}
    <span>Công việc: {jobLabel(job.status)}</span>
    {!primary && budget}
  </div>;
  const action = <div className="applications-record-action grid gap-4.5 justify-items-end in-[.applications-primary-record]:gap-3 in-[.applications-primary-record]:content-center in-[.applications-primary-record]:w-full upto-1100:in-[.applications-primary-record]:col-2 upto-1100:in-[.applications-primary-record]:grid-cols-[minmax(0,1fr)_auto] upto-1100:in-[.applications-primary-record]:items-center upto-1100:in-[.applications-primary-record]:gap-3 upto-1100:in-[.applications-primary-record]:max-w-70 upto-1100:in-[.applications-primary-record]:[justify-self:end]">{status}
    {primary && budget}
    {canOpen && <Link className={primary ? buttonClass : 'inline-flex items-center gap-2.25 text-[15px] font-[650] underline-offset-4 in-[.applications-ledger-row]:text-body'}
      to={'/work/' + job.id} aria-label={'Xem chi tiết: ' + job.title}>
      Xem chi tiết <KineticActionArrow /></Link>}
  </div>;
  if (primary) {
    const surface = { PENDING: 'acid', ACCEPTED: 'mint', REJECTED: 'vermilion', CANCELLED: 'cream' } as const;
    return <li className="applications-primary mb-3.5 p-[0_6px_6px_0]">
      <KineticCard variant={surface[application.status]} aria-labelledby={titleId}
        className={'applications-primary-record grid grid-cols-[132px_minmax(0,_1fr)_175px] gap-5 items-center p-[24px_20px] [&_h3]:text-[26px] upto-1100:grid-cols-[100px_minmax(0,_1fr)] upto-1100:gap-4 upto-1100:p-5 upto-1100:[&_h3]:text-[24px] ' + applicationStateTone(application.status)}>
        <div className="min-w-0" aria-hidden="true"><JobThumbnail job={job} /></div>
        <div className="applications-record-copy min-w-0">{copy}{facts}</div>
        {action}
      </KineticCard>
    </li>;
  }
  return <KineticLedgerRow aria-labelledby={titleId} className={'applications-ledger-row job-identity-row grid-cols-[82px_minmax(0,1fr)_175px] gap-[18px] p-[18px_0] pl-5.5 bg-cream [box-shadow:none] upto-1100:grid-cols-[70px_minmax(0,1fr)_150px] upto-1100:gap-[14px] upto-1100:pl-5 upto-1100:[&_h3]:text-[18px] [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:top-4 [&::before]:bottom-4 [&::before]:w-1.5 [&::before]:bg-(--progress-color,var(--color-ink)) [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:[&::before]:w-1.25 ' + applicationStateTone(application.status)}
    thumbnail={<JobIdentityCluster job={job} />} title={copy} metadata={facts} action={action} />;
}

export function MyApplications() {
  const [status, setStatus] = useState<string>('ALL');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<MyApplication> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    api.myApplications(page, status).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(message(cause)); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, status, attempt]);
  return <div className="applications-page min-w-0 [&_h3]:m-[0_0_9px] [&_h3]:text-subsection [&_h3]:leading-[1.3] [&_h3]:tracking-[-.02em] [&_h3]:font-extrabold [&_h3]:wrap-anywhere">
    <PageHeading eyebrow="" descriptionClassName="[.applications-page_&]:text-[18px] [.applications-page_&]:leading-[1.5] in-[.applications-page]:font-medium [.applications-page_&]:max-w-[75ch]" title={<><span className="relative inline-block">Theo dõi
      <RoughBurst seedKey="applications-heading:left" accent="vermilion" size={45} className="applications-title-rays in-[.applications-page]:absolute in-[.applications-page]:max-w-none top-[-13px] left-[-26px] transform-[rotate(-24deg)]" />
      </span>{' '}<span className="applications-title-emphasis relative inline-block text-vermilion">ứng tuyển của bạn.
        <RoughUnderline seedKey="applications-heading:underline" size={330} />
        <RoughBurst seedKey="applications-heading:right" accent="ink" size={45} className="applications-title-rays in-[.applications-page]:absolute in-[.applications-page]:max-w-none -right-7 top-[-15px] transform-[rotate(65deg)]" />
      </span></>}
      description="Theo dõi quyết định của Client và trạng thái các công việc bạn đã ứng tuyển." />
    <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-7 [align-items:start] upto-1100:grid-cols-[195px_minmax(0,1fr)] upto-1100:gap-5.5">
      <aside className="applications-filter [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] p-[20px_14px_14px] [&_h2]:m-[0_0_22px] [&_h2]:text-[22px] upto-1100:px-2.5" aria-labelledby="applications-filter-title">
        <h2 id="applications-filter-title"><TapeSticker rotation={-1}>
          <SlidersHorizontal size={22} aria-hidden="true" /> Trạng thái</TapeSticker></h2>
        <div className="applications-status-rail grid gap-1 [&_button]:grid [&_button]:grid-cols-[21px_minmax(0,1fr)_20px] [&_button]:items-center [&_button]:gap-2.25 [&_button]:w-full [&_button]:min-h-13.25 [&_button]:p-[10px_8px] [&_button]:[border-width:0] [&_button]:border-none [&_button]:border-current [&_button]:[border-bottom-width:1px] [&_button]:[border-bottom-style:solid] [&_button]:border-b-line [&_button]:bg-transparent [&_button]:text-ink [&_button]:text-left [&_button]:text-[15px] [&_button]:leading-[1.35] [&_button]:font-[650] [&_button.active]:bg-acid [&_button.active]:border-b-ink [&_button:hover]:bg-pale-acid [&_button.active:hover]:bg-acid upto-1100:[&_button]:text-meta upto-1100:[&_button]:gap-1.5" role="group" aria-label="Lọc trạng thái ứng tuyển">
          {filterOptions.map(([value, label]) => {
            const Icon = applicationIcons[value];
            return <button key={value} className={status === value ? 'active' : ''}
              type="button" aria-pressed={status === value}
              onClick={() => { setStatus(value); setPage(0); }}>
              <Icon size={21} aria-hidden="true" /><span>{label}</span><KineticActionArrow active={status === value} />
            </button>;
          })}
        </div>
      </aside>
      <section className="applications-results min-w-0" aria-labelledby="applications-results-title" aria-busy={loading}>
        <header className="applications-results-heading grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[5px_16px] m-[0_0_20px] [&_h2]:text-[27px] [&_h2]:leading-tight [&_h2]:m-0 [&_h2]:tracking-tight [&_p]:col-1 [&_p]:text-[15px] [&_p]:leading-[1.4] [&_p]:m-0 [&_p]:text-soft-ink">
          <h2 id="applications-results-title">Ứng tuyển gần đây</h2>
          {!loading && !error && result && <p aria-live="polite"><strong>{result.totalElements}</strong>{' '}
            {status === 'ALL' ? 'ứng tuyển' : 'ứng tuyển trong bộ lọc này'}</p>}
        </header>
        {loading ? <StatePanel kind="loading" title="Đang tải ứng tuyển" body="Đang lấy lịch sử ứng tuyển của tài khoản." />
      : error ? <StatePanel kind="error" title="Không thể tải ứng tuyển" body={error}
        action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />
      : !result || result.data.length === 0 ? <div className="applications-empty">
        <StatePanel kind="empty" title="Chưa có ứng tuyển trong bộ lọc này"
          body="Ứng tuyển thực tế sẽ xuất hiện ở đây sau khi máy chủ ghi nhận." />
        <Link className={adminDisputesShared2Class} to="/work">Khám phá công việc <KineticActionArrow /></Link>
      </div>
      : <><ul className="applications-ledger [list-style:none] p-0 m-0" aria-label="Danh sách ứng tuyển">
        {result.data.map((application, index) => <ApplicationRecord key={application.id} application={application} primary={index === 0} />)}
      </ul><Pagination page={result} onPage={setPage} /></>}
      </section>
    </div>
  </div>;
}

type ApplicantProfile = { state: 'loading' | 'unavailable' } | { state: 'ready'; profile: Profile };

function CandidateEvidence({ entry, freelancerId }: { entry?: ApplicantProfile; freelancerId: string }) {
  const profile = entry?.state === 'ready' ? entry.profile : null;
  const name = profile?.displayName.trim();
  const initials = name ? name.split(/\s+/).map(word => Array.from(word)[0]).filter(Boolean).slice(-2).join('').toUpperCase() : null;
  const reputation = profile?.reputation;
  return <>
    <div className="[&>div]:min-w-0 [&>div]:col-2 contents [&_h3]:text-[24px] [&_h3]:leading-tight [&_h3]:font-extrabold [&_h3]:tracking-[-.02em] [&_h3]:m-[0_0_6px] [&_h3]:wrap-anywhere upto-1100:[&_h3]:text-[22px]">
      <span className="candidate-identity-tile relative col-1 row-[1/span_2] flex items-center justify-center w-23 h-24 mt-1.5 bg-cobalt text-cream text-action leading-none font-[850] [border-width:2px] border-solid border-ink [box-shadow:5px_5px_0_var(--color-ink)] transform-[rotate(-1deg)] [&::before]:[content:''] [&::before]:absolute [&::before]:w-10 [&::before]:h-2.5 [&::before]:bg-acid [&::before]:-top-1.75 [&::before]:left-4.75 [&::before]:transform-[rotate(3deg)] motion-reduce:transform-none motion-reduce:[&::before]:transform-none" aria-hidden="true">{initials || <UserRound size={38} />}
        <RoughBurst seedKey={'candidate:' + freelancerId} size={32} accent="ink" className="absolute right-[-26px] -top-5 transform-[rotate(95deg)]" /></span>
      <div><h3>{name || 'Hồ sơ Freelancer'}</h3>
        {profile?.headline && <p className="candidate-headline m-0 text-body leading-normal font-medium max-w-[65ch] wrap-anywhere">{profile.headline}</p>}
        {profile && (profile.countryCode || profile.availability) && <p className="candidate-profile-context flex flex-wrap gap-[6px_16px] m-[8px_0_0] text-soft-ink text-[15px] leading-[1.4]">
          {profile.countryCode && <span>{profile.countryCode}</span>}
          {profile.availability && <span>{profile.availability}</span>}
        </p>}
        {!profile && <><p className="m-[0_0_8px] text-[15px] leading-normal text-soft-ink" role="status">{entry?.state === 'unavailable'
          ? 'Không đọc được tóm tắt hồ sơ' : 'Đang đọc hồ sơ công khai…'}</p>
          <div className="candidate-reference text-meta leading-normal wrap-anywhere text-soft-ink"><span>Freelancer ID</span> <CopyId value={freelancerId} label="Freelancer" /></div></>}
      </div>
    </div>
    {!!profile?.skills?.length && <ul className="candidate-skills flex flex-wrap gap-1.5 p-0 [list-style:none] col-2 m-0" aria-label="Kỹ năng từ hồ sơ công khai">
      {profile.skills.map(skill => <li className={"text-meta leading-[1.4] font-[550] [border-width:1px] border-solid border-ink p-[3px_8px] wrap-anywhere"} key={skill}>{skill}</li>)}
    </ul>}
    {reputation && <ul className="candidate-reputation col-2 m-0 flex flex-wrap gap-[10px_0] [list-style:none] p-[12px_0] [border-top-width:1px] [border-top-style:solid] border-t-ink [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink text-soft-ink text-[15px] leading-normal [&_li+li]:[border-left-width:1px] [&_li+li]:[border-left-style:solid] [&_li+li]:border-l-ink [&_li+li]:pl-4.5 [&_svg]:text-ink [&_svg]:shrink-0" aria-label="Uy tín công khai từ Marketplace">
      {reputation.completedContracts != null && <li className={"flex items-center gap-2.5 pr-4.5"}><BriefcaseBusiness size={21} aria-hidden="true" /><span><strong className={"text-ink text-[18px] font-extrabold"}>{reputation.completedContracts}</strong> hợp đồng hoàn thành</span></li>}
      {reputation.averageRating != null ? <li className={"flex items-center gap-2.5 pr-4.5"}><Star size={21} aria-hidden="true" /><span><strong className={"text-ink text-[18px] font-extrabold"}>{String(reputation.averageRating)} / 5</strong> · {reputation.reviewCount} đánh giá</span></li>
        : reputation.reviewCount != null && <li className={"flex items-center gap-2.5 pr-4.5"}><MessageSquare size={21} aria-hidden="true" /><span><strong className={"text-ink text-[18px] font-extrabold"}>{reputation.reviewCount}</strong> đánh giá công bố</span></li>}
      {reputation.onTimeRate != null && <li className={"flex items-center gap-2.5 pr-4.5"}><Clock3 size={21} aria-hidden="true" /><span>Tỷ lệ đúng hạn: <strong className={"text-ink text-[18px] font-extrabold"}>{String(reputation.onTimeRate)}</strong></span></li>}
    </ul>}
  </>;
}

export function ClientApplicants({ user }: { user: User }) {
  const { jobId = '' } = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [profiles, setProfiles] = useState<Record<string, ApplicantProfile>>({});
  const busyRef = useRef(false);
  const refresh = useCallback(async () => {
    if (user.userType !== 'CLIENT') throw new Error('Chỉ Client sở hữu công việc mới được xem ứng viên.');
    const current = await api.job(jobId);
    if (current.clientUserId !== user.id) throw new Error('Bạn không sở hữu công việc này.');
    const list = await api.applicants(jobId);
    setJob(current); setApplications(list);
  }, [jobId, user.id, user.userType]);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setSelected(null); setMutationError('');
    (async () => {
      if (user.userType !== 'CLIENT') throw new Error('Chỉ Client sở hữu công việc mới được xem ứng viên.');
      const current = await api.job(jobId);
      if (current.clientUserId !== user.id) throw new Error('Bạn không sở hữu công việc này.');
      const list = await api.applicants(jobId);
      if (active) { setJob(current); setApplications(list); setLoading(false); }
    })().catch(cause => { if (active) { setError(message(cause)); setLoading(false); } });
    return () => { active = false; };
  }, [jobId, user.id, user.userType, attempt]);

  const owned = !loading && !error && user.userType === 'CLIENT' && job?.id === jobId && job.clientUserId === user.id;
  const profileIds = JSON.stringify(owned ? [...new Set(applications.map(application => application.freelancerId))] : []);
  useEffect(() => {
    let active = true;
    const ids: string[] = JSON.parse(profileIds);
    setProfiles(Object.fromEntries(ids.map(id => [id, { state: 'loading' }])));
    // Application records render immediately. Each independent public read settles separately.
    void Promise.allSettled(ids.map(async id => {
      let entry: ApplicantProfile;
      try {
        const profile = await api.profile(id);
        entry = profile.userId === id && profile.userType === 'FREELANCER'
          ? { state: 'ready', profile } : { state: 'unavailable' };
      } catch { entry = { state: 'unavailable' }; }
      if (active) setProfiles(current => ({ ...current, [id]: entry }));
    }));
    return () => { active = false; };
  }, [profileIds, jobId, user.id, user.userType]);

  async function assign(freelancerId: string) {
    if (busyRef.current || !owned || !job || job.status !== 'OPEN' || user.userType !== 'CLIENT') return;
    const applicant = applications.find(item => item.freelancerId === freelancerId && item.status === 'PENDING');
    if (!applicant) return;
    busyRef.current = true; setBusy(true); setMutationError('');
    try {
      const assigned = job.localPaymentTerms
        ? await api.assign(jobId, freelancerId, job.localPaymentTerms.fingerprint)
        : await api.assign(jobId, freelancerId);
      setJob(assigned);
      setSelected(null);
      await refresh();
    } catch (cause) {
      setMutationError(message(cause));
      try { await refresh(); } catch { /* Retain server error and last visible state. */ }
    } finally {
      busyRef.current = false; setBusy(false);
    }
  }

  return <div className="client-applicants-page min-w-0">
    <PageHeading eyebrow="" descriptionClassName="[.client-applicants-page_&]:text-[18px] [.client-applicants-page_&]:leading-[1.5] in-[.client-applicants-page]:font-medium upto-1100:[.client-applicants-page_&]:text-[17px]"
      title={<><span className="relative inline-block">Chọn người<RoughBurst seedKey="candidates:left" size={40}
        accent="vermilion" className="candidates-rays in-[.client-applicants-page]:absolute in-[.client-applicants-page]:max-w-none left-[-22px] -top-3 transform-[rotate(-30deg)]" /></span>{' '}
        <span className="candidates-title-emphasis relative inline-block text-vermilion">phù hợp.<RoughUnderline seedKey="candidates:underline" size={230} />
          <RoughBurst seedKey="candidates:right" size={45} accent="ink" className="candidates-rays in-[.client-applicants-page]:absolute in-[.client-applicants-page]:max-w-none right-[-35px] bottom-[7px] transform-[rotate(100deg)]" /></span></>}
      description="Đối chiếu hồ sơ công khai và xác nhận Freelancer cho công việc này." />
    <div className="pb-4.5"><Link className={"text-[15px] font-[650] underline-offset-4"} to={'/work/' + encodeURIComponent(jobId)}>← Hồ sơ công việc</Link></div>
    {owned && job && <section className={'candidates-job-context [--context-surface:var(--color-cream)] [--context-text:var(--color-ink)] relative grid grid-cols-[150px_minmax(0,1fr)_340px] gap-8 p-[30px_32px] [border-width:2px] border-solid border-ink bg-(--context-surface) text-(--context-text) [box-shadow:6px_6px_0_var(--color-ink)] items-center [transition:transform_.16s_ease-out,box-shadow_.16s_ease-out] [:hover,_:focus-within]:transform-[translate(-1px,-1px)] [:hover,_:focus-within]:[box-shadow:7px_7px_0_var(--color-ink)] [&.state-open]:[--context-surface:var(--color-acid)] [&.state-awaiting-payment]:[--context-surface:var(--color-acid)] [&.state-review]:[--context-surface:var(--color-acid)] [&.state-in-progress]:[--context-surface:var(--color-cobalt)] [&.state-in-progress]:[--context-text:var(--color-cream)] [&.state-revision]:[--context-surface:var(--color-vermilion)] [&.state-revision]:[--context-text:var(--color-cream)] [&.state-completed]:[--context-surface:var(--color-mint)] [&.state-cancelled]:[--context-surface:var(--color-ink)] [&.state-cancelled]:[--context-text:var(--color-cream)] [&::before]:[content:""] [&::before]:absolute [&::before]:w-10.5 [&::before]:h-3 [&::before]:bg-cream [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:pointer-events-none [&::before]:-left-1.25 [&::before]:bottom-1.75 [&::before]:transform-[rotate(40deg)] [&::after]:[content:""] [&::after]:absolute [&::after]:w-10.5 [&::after]:h-3 [&::after]:bg-cream [&::after]:[border-width:1px] [&::after]:border-solid [&::after]:border-ink [&::after]:pointer-events-none [&::after]:-right-1.25 [&::after]:bottom-1.75 [:is(&)::after]:transform-[rotate(-40deg)] upto-1100:grid-cols-[120px_minmax(0,1fr)_240px] upto-1100:gap-6 upto-1100:p-6.5 motion-reduce:[:hover,_:focus-within]:transform-none motion-reduce:[:hover,_:focus-within]:[box-shadow:6px_6px_0_var(--color-ink)] motion-reduce:[transition:none] ' + jobStateTone(job.status)} aria-label="Công việc đang đối chiếu">
      <div className="p-1"><JobIdentityCluster job={job} /></div>
      <div className="candidates-job-copy min-w-0 [&_h2]:relative [&_h2]:w-fit [&_h2]:max-w-full [&_h2]:text-action [&_h2]:leading-[1.2] [&_h2]:tracking-tight [&_h2]:font-extrabold [&_h2]:m-[2px_0_0] [&_h2]:pr-5.5 [&_h2]:wrap-anywhere upto-1100:[&_h2]:text-[30px]"><JobCategoryPlate job={job} /><h2>{job.title}<RoughBurst seedKey={'candidate-job:' + job.id}
        size={35} accent="ink" className="absolute right-[-9px] -top-3 transform-[rotate(90deg)] text-inherit!" /></h2>
        {!!job.skills?.length && <ul className="candidates-job-skills flex flex-wrap gap-1.5 m-[12px_0_0] p-0 [list-style:none]" aria-label="Kỹ năng công việc">{job.skills.map(skill => <li className={"leading-[1.4] font-[550] [border-width:1px] border-solid border-ink wrap-anywhere bg-cream text-ink text-[15px] p-[4px_10px]"} key={skill}>{skill}</li>)}</ul>}
      </div>
      <div className="min-w-0 grid gap-3.5 pl-8 [border-left-width:1px] [border-left-style:solid] border-l-[currentColor] text-body leading-normal upto-1100:pl-5.5"><strong className="text-[40px] leading-[1.15] font-[850] [font-variant-numeric:tabular-nums] upto-1100:text-[34px]">{money(job.budgetUsd)}</strong>
        <span className={'job-progress-marker inline-flex items-center gap-1.75 bg-(--progress-color,var(--color-ink)) text-(--progress-text,var(--color-cream)) font-[750] rounded-none [justify-self:start] text-body [border-width:1.5px] border-solid border-ink p-[4px_12px] ' + jobStateTone(job.status)}>{jobLabel(job.status)}</span>
        {job.deliveryDueAt && <span className="flex gap-2.5 [align-items:start] [&_svg]:shrink-0 [&_svg]:mt-px [.candidates-job-context.state-revision_&]:font-bold"><CalendarDays size={22} aria-hidden="true" /><span>Hạn bàn giao · {localInstant(job.deliveryDueAt)}</span></span>}
      </div>
    </section>}
    {loading ? <StatePanel kind="loading" title="Đang tải ứng viên" body="Đang lấy hồ sơ ứng tuyển và trạng thái công việc." />
      : error ? <StatePanel kind="error" title="Không thể tải ứng viên" body={error}
        action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />
      : !owned ? null : applications.length === 0 ? <StatePanel kind="empty" title="Chưa có ứng viên"
        body="Ứng tuyển sẽ xuất hiện ở đây khi Freelancer nộp qua Marketplace." />
      : <section className="candidates-results" aria-labelledby="candidates-results-title">
        <header className="candidates-results-heading flex items-baseline flex-wrap justify-between gap-[12px_24px] p-[38px_0_18px] [&_p_strong]:text-ink [&_p_strong]:text-[24px]"><h2 className={"text-[28px] leading-[1.3] tracking-tight m-0"} id="candidates-results-title">Người ứng tuyển</h2>
          <p className={"text-body leading-[1.4] font-medium m-0 text-soft-ink"}><strong>{applications.length}</strong> ứng tuyển</p></header>
        {job?.status !== 'OPEN' && <div className="candidates-read-only flex flex-wrap items-center justify-between gap-4 p-[16px_0] [border-top-width:1px] [border-top-style:solid] border-t-ink [&_p]:m-0 [&_p]:text-body [&_p]:leading-normal"><p>{job && jobLabel(job.status)} · Danh sách chỉ đọc; không còn thao tác phân công.</p>
          <Link className={adminDisputesShared2Class} to={'/work/' + encodeURIComponent(jobId)}>Tiếp tục tới công việc <KineticActionArrow /></Link></div>}
        <ol className="candidates-roster [list-style:none] p-[20px_0_0] m-0 [border-top-width:2px] [border-top-style:solid] border-t-ink grid gap-5.5" aria-label="Danh sách ứng viên">
          {applications.map((application, index) => {
            const canSelect = owned && job?.status === 'OPEN' && application.status === 'PENDING';
            const confirming = canSelect && selected === application.id;
            const Icon = applicationIcons[application.status];
            return <li className={'candidate-row job-identity-row [&::before]:[content:""] [&::before]:absolute [&::before]:left-0 [&::before]:w-1.5 [&::before]:bg-(--progress-color,var(--color-ink)) [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink upto-1100:[&::before]:w-1.25 relative p-[28px_26px_28px_28px] [border-width:2px] border-solid border-ink bg-cream [box-shadow:4px_4px_0_var(--color-ink)] [.client-applicants-page_&::before]:top-0 [.client-applicants-page_&::before]:bottom-0 [.client-applicants-page_&::before]:[border-top-width:0] [.client-applicants-page_&::before]:[border-top-style:none] [.client-applicants-page_&::before]:border-t-current [.client-applicants-page_&::before]:[border-bottom-width:0] [.client-applicants-page_&::before]:[border-bottom-style:none] [.client-applicants-page_&::before]:border-b-current [&_article]:grid [&_article]:grid-cols-[32px_minmax(0,1fr)_278px] [&_article]:gap-6 [&_article]:[align-items:start] [&_article]:min-w-0 upto-1100:[&_article]:grid-cols-[30px_minmax(0,1fr)] upto-1100:[&_article]:gap-4.5 ' + applicationStateTone(application.status) + (confirming ? ' [outline-width:2px] [outline-style:solid] outline-cobalt outline-offset-2' : '')}
              key={application.id}>
              <article aria-label={'Ứng viên ' + (index + 1)}>
                <span className="text-soft-ink text-body font-bold [font-variant-numeric:tabular-nums] pt-1.25" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="min-w-0 grid grid-cols-[94px_minmax(0,1fr)] gap-[16px_24px]"><CandidateEvidence entry={profiles[application.freelancerId]} freelancerId={application.freelancerId} /></div>
                <div className="candidate-actions flex flex-col items-end gap-4.5 min-w-0 pl-6 [border-left-width:1px] [border-left-style:solid] border-l-ink upto-1100:col-2 upto-1100:flex-row upto-1100:flex-wrap upto-1100:items-center upto-1100:justify-start upto-1100:gap-[16px_22px] upto-1100:p-[20px_0_0_118px] upto-1100:[border-left-width:0] upto-1100:[border-left-style:none] upto-1100:border-l-current upto-1100:[border-top-width:1px] upto-1100:[border-top-style:solid] upto-1100:border-t-ink">
                  <span className="candidate-status job-progress-marker inline-flex items-center gap-1.75 font-[750] rounded-none text-[15px] leading-[1.4] [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-(--progress-color) text-(--progress-text) [&_svg]:shrink-0"><Icon size={19} aria-hidden="true" />{applicationLabel(application.status)}</span>
                  <span className="candidate-date [&_svg]:shrink-0 inline-flex items-center gap-1.5 text-[15px] leading-[1.4] text-soft-ink"><CalendarDays size={17} aria-hidden="true" />Nộp {timestamp(application.createdAt)}</span>
                  {canSelect && <button className="button candidate-select inline-flex items-center min-h-11.5 max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] text-body gap-3.5 w-full min-w-0 justify-between py-4.25 [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 motion-reduce:[transition:none] upto-1100:w-auto upto-1100:min-w-54.5" type="button" disabled={busy}
                    aria-expanded={confirming} aria-controls={'candidate-confirm-' + application.id}
                    onClick={() => { setSelected(application.id); setTermsAccepted(false); }}>Chọn Freelancer <KineticActionArrow /></button>}
                  <Link className="inline-flex items-center gap-3 text-body leading-[1.4] font-[650] underline-offset-4" to={'/profiles/' + encodeURIComponent(application.freelancerId)}>Xem hồ sơ <KineticActionArrow /></Link>
                </div>
                {confirming && <div className="candidate-confirmation col-[2/-1] grid grid-cols-[minmax(0,1fr)_220px] gap-5.5 bg-ink text-cream p-6 mt-0.5 [box-shadow:4px_4px_0_var(--color-cobalt)] animate-[candidate-confirm-reveal_.16s_ease-out] [&_h4]:m-[0_0_10px] [&_h4]:text-subsection [&_h4]:leading-[1.35] [&_p]:m-0 [&_p]:max-w-[65ch] [&_p]:text-body [&_p]:leading-[1.55] [&_:is(a,button):focus-visible]:outline-acid upto-1100:col-2 upto-1100:grid-cols-[minmax(0,1fr)] motion-reduce:animate-none" id={'candidate-confirm-' + application.id} role="group" aria-label="Xác nhận chọn Freelancer">
                  <div><h4>Xác nhận lựa chọn</h4>
                    <p>Khi xác nhận, hồ sơ này sẽ được chấp nhận và các hồ sơ đang chờ còn lại sẽ được đóng (không được chọn).
                      Công việc chuyển sang bước nạp tiền. Freelancer chỉ bắt đầu sau khi milestone được nạp tiền.</p></div>
                  {job?.localPaymentTerms && <div><p>Client thanh toán {money(Number(job.localPaymentTerms.grossUsd))}. Freelancer {job.localPaymentTerms.legacyPayout ? 'nhận theo cách tính cũ' : 'dự kiến thực nhận'} {Number(job.localPaymentTerms.estimatedPayoutVnd).toLocaleString('vi-VN')} VND {job.localPaymentTerms.legacyPayout ? 'sau phí dịch vụ' : 'sau phí dịch vụ và thuế'}. Nếu hủy trước khi trả tiền, Client được hoàn đủ {money(Number(job.localPaymentTerms.fullRefundUsd))}.</p>
                    <label><input type="checkbox" checked={termsAccepted} onChange={event => setTermsAccepted(event.target.checked)} /> Tôi đã đọc và đồng ý điều khoản thanh toán mô phỏng local này.</label></div>}
                  <ActionGroup><button className={buttonClass} type="button" disabled={busy || (!!job?.localPaymentTerms && !termsAccepted)} onClick={() => assign(application.freelancerId)}>
                    {busy ? 'Đang phân công…' : 'Xác nhận chọn'}</button>
                    <button className={buttonSecondaryClass} type="button" disabled={busy} onClick={() => setSelected(null)}>Quay lại</button></ActionGroup>
                </div>}
              </article>
            </li>;
          })}
        </ol>
        {mutationError && <p className={authSharedClass} role="alert">{mutationError} <button className={adminDisputesSharedClass}
          onClick={() => setAttempt(value => value + 1)}>Tải lại</button></p>}
      </section>}
  </div>;
}
