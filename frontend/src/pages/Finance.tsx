import { adminDisputesShared2Class, adminDisputesSharedClass, approvalConfirmClass, authSharedClass, buttonCautionClass, buttonClass, buttonSecondaryClass, contractCancellationShared2Class, financeShared2Class, financeSharedClass, loadingSpinnerClass, metadataClass, paginationClass, technicalEvidenceClass } from '@/components/ui/classNames';
import { contractChainLabel } from '@/lib/avalanchePresentation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { WalletCards, Coins, LockKeyhole, Clock3, RotateCcw, CircleCheck, CalendarDays, ArrowRight, ArrowLeft, ArrowUpRight, Landmark, CircleAlert, Check, BriefcaseBusiness, FileText, Info, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { JobCategoryPlate, JobIdentityCluster } from '@/components/ui/JobRowIdentity';
import { RoughBurst, RoughUnderline, useKineticMotion } from '@/components/ui/kinetic';
import { contractMoneyStages, legacyMoneyStages, resolveMoneySpine, type MoneyStage } from '@/lib/financeSpine';
import { ApiError, api } from '@/api/client';
import { taxPresentation } from '@/lib/taxPresentation';
import { EvidenceDisclosure, FactGrid, PageHeading, SectionHeading, StatePanel } from '@/components/ui/PageBlocks';
import { Pagination } from './Jobs';
import { checkoutLabel, clientPaymentLabel, decimal, exportLabel, maskedBank, offRampLabel,
  paymentTerminal, rateSource, safeExplorerUrl, syncableTaxStatuses, usdc, vnd,
  financePath, contractFinanceLabel, contractFinanceNeedsRefresh, contractFinanceTone, financialCopy,
  settlementMoneyLabel, settlementStageLabel, releaseOwned, avalancheContract, avalancheFunded, avalancheFundedLabel, avalancheReleased, avalancheReleaseLabel } from '@/lib/financeStatus';
import { cancellationLabel, date, fundingLabel, money, refundLabel } from '@/lib/status';
import type { ContractFinance } from '@/lib/financeStatus';
import type { AvalanchePayoutView } from '@/api/avalancheTypes';
import type { EscrowFundingView, FundingResponse, Job, JobPaymentStatus, Page, PaymentFlowTimeline, TaxRecord, User } from '@/api/types';
import { connectSolanaWallet, signEscrowTransaction } from '@/api/escrowWallet';
import { PaymentJourney, paymentJourneySummary } from './PaymentJourney';

// Tone -> full class name, so every class is written out in source.
const financeColorClasses: Record<string, string> = {
  pending: '[--finance-color:var(--color-acid)]', active: '[--finance-color:var(--color-cobalt)] [--finance-text:var(--color-cream)]', done: '[--finance-color:var(--color-mint)]',
  refund: 'finance-color-refund [--finance-color:var(--color-vermilion)]', error: 'finance-color-error [--finance-color:var(--color-vermilion)]', neutral: 'finance-color-neutral [--finance-color:var(--color-cream)]',
};
const stageClasses: Record<string, string> = { done: 'stage-done', active: 'stage-active', pending: '', error: 'stage-error' };
const taxToneClasses: Record<string, string> = {
  accepted: 'tax-tone-accepted [--tax-state:var(--progress-success)] [--tax-surface:var(--color-mint)]', error: 'tax-tone-error [--tax-state:var(--color-vermilion)] [--tax-surface:color-mix(in_srgb,_var(--color-vermilion)_28%,_var(--color-cream))]', attention: 'tax-tone-attention [--tax-state:var(--color-acid)] [--tax-surface:var(--color-acid)]',
  active: 'tax-tone-active [--tax-state:var(--color-cobalt)] [--tax-surface:color-mix(in_srgb,_var(--color-cobalt)_20%,_var(--color-cream))]', closed: 'tax-tone-closed [--tax-state:var(--color-ink)] [--tax-surface:var(--color-cream)]', pending: 'tax-tone-pending [--tax-state:var(--color-ink)] [--tax-surface:var(--color-cream)]',
};

const POLL_MS = 15000;
const message = (cause: unknown) => cause instanceof Error ? cause.message : 'Không thể tải dữ liệu từ Marketplace.';
const missingTax = (cause: unknown) => cause instanceof ApiError && (cause.status === 404 || cause.code === 4010);
const stamp = (value: string | null | undefined) => value ? value.slice(0, 16).replace('T', ' · ') : '—';

function FinanceNav() {
  const { pathname } = useLocation();
  const taxActive = pathname === '/finance/tax-records' || pathname.startsWith('/finance/tax-records/');
  return <nav className="finance-nav flex flex-nowrap items-end gap-3 m-[20px_0_26px] p-0 [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [.finance-list-page_&]:m-[0_0_24px] [.tax-page_&]:mb-7" aria-label="Khu vực tài chính">
    <Link className={taxActive ? '[.finance-nav_&]:relative [.finance-nav_&]:inline-flex [.finance-nav_&]:items-center [.finance-nav_&]:gap-[10px] [.finance-nav_&]:mb-[-2px] [.finance-nav_&]:p-[12px_16px] [.finance-nav_&]:[border-width:2px] [.finance-nav_&]:border-solid [.finance-nav_&]:border-ink [.finance-nav_&]:[border-radius:0] [.finance-nav_&]:bg-cream [.finance-nav_&]:text-ink [.finance-nav_&]:text-[15px] [.finance-nav_&]:font-[750] [.finance-nav_&]:leading-[1.4] [.finance-nav_&]:[text-decoration:none] [.finance-nav_&]:whitespace-nowrap [.finance-nav_&]:[transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [.finance-nav_&:is(:hover,_:focus-visible)]:[transform:translateY(-1px)] [.finance-nav_&:is(:hover,_:focus-visible)]:[box-shadow:3px_4px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:text-ink [.finance-nav_&:focus-visible]:z-2 [.finance-nav_&:focus-visible]:[outline-width:3px] [.finance-nav_&:focus-visible]:[outline-style:solid] [.finance-nav_&:focus-visible]:outline-cobalt [.finance-nav_&:focus-visible]:[outline-offset:4px] motion-reduce:[.finance-nav_&]:[transition:none] motion-reduce:[.finance-nav_&:is(:hover,_:focus-visible)]:[transform:none]' : 'finance-folder-tab--active [.finance-nav_&]:relative [.finance-nav_&]:inline-flex [.finance-nav_&]:items-center [.finance-nav_&]:gap-[10px] [.finance-nav_&]:mb-[-2px] [.finance-nav_&]:p-[12px_16px] [.finance-nav_&]:[border-width:2px] [.finance-nav_&]:border-solid [.finance-nav_&]:border-ink [.finance-nav_&]:[border-radius:0] [.finance-nav_&]:text-ink [.finance-nav_&]:text-[15px] [.finance-nav_&]:font-[750] [.finance-nav_&]:leading-[1.4] [.finance-nav_&]:[text-decoration:none] [.finance-nav_&]:whitespace-nowrap [.finance-nav_&]:[transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [.finance-nav_&]:z-1 [.finance-nav_&]:bg-acid [.finance-nav_&]:[box-shadow:3px_3px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:[transform:translateY(-1px)] [.finance-nav_&:is(:hover,_:focus-visible)]:[box-shadow:3px_4px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:text-ink [.finance-nav_&:focus-visible]:z-2 [.finance-nav_&:focus-visible]:[outline-width:3px] [.finance-nav_&:focus-visible]:[outline-style:solid] [.finance-nav_&:focus-visible]:outline-cobalt [.finance-nav_&:focus-visible]:[outline-offset:4px] motion-reduce:[.finance-nav_&]:[transition:none] motion-reduce:[.finance-nav_&:is(:hover,_:focus-visible)]:[transform:none]'}
      aria-current={!taxActive ? 'page' : undefined} to="/finance">
      <span className="finance-tab-index inline-grid [place-items:center] min-w-[27px] h-[27px] p-[0_4px] [border-width:1px] border-solid border-cobalt text-cobalt text-[12px] font-[850] leading-none [.finance-folder-tab--active_&]:border-ink [.finance-folder-tab--active_&]:bg-ink [.finance-folder-tab--active_&]:text-acid" aria-hidden="true">01</span>
      <BriefcaseBusiness size={20} aria-hidden="true" /><span>Theo công việc</span>
    </Link>
    <Link className={taxActive ? 'finance-folder-tab--active [.finance-nav_&]:relative [.finance-nav_&]:inline-flex [.finance-nav_&]:items-center [.finance-nav_&]:gap-[10px] [.finance-nav_&]:mb-[-2px] [.finance-nav_&]:p-[12px_16px] [.finance-nav_&]:[border-width:2px] [.finance-nav_&]:border-solid [.finance-nav_&]:border-ink [.finance-nav_&]:[border-radius:0] [.finance-nav_&]:text-ink [.finance-nav_&]:text-[15px] [.finance-nav_&]:font-[750] [.finance-nav_&]:leading-[1.4] [.finance-nav_&]:[text-decoration:none] [.finance-nav_&]:whitespace-nowrap [.finance-nav_&]:[transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [.finance-nav_&]:z-1 [.finance-nav_&]:bg-acid [.finance-nav_&]:[box-shadow:3px_3px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:[transform:translateY(-1px)] [.finance-nav_&:is(:hover,_:focus-visible)]:[box-shadow:3px_4px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:text-ink [.finance-nav_&:focus-visible]:z-2 [.finance-nav_&:focus-visible]:[outline-width:3px] [.finance-nav_&:focus-visible]:[outline-style:solid] [.finance-nav_&:focus-visible]:outline-cobalt [.finance-nav_&:focus-visible]:[outline-offset:4px] motion-reduce:[.finance-nav_&]:[transition:none] motion-reduce:[.finance-nav_&:is(:hover,_:focus-visible)]:[transform:none]' : '[.finance-nav_&]:relative [.finance-nav_&]:inline-flex [.finance-nav_&]:items-center [.finance-nav_&]:gap-[10px] [.finance-nav_&]:mb-[-2px] [.finance-nav_&]:p-[12px_16px] [.finance-nav_&]:[border-width:2px] [.finance-nav_&]:border-solid [.finance-nav_&]:border-ink [.finance-nav_&]:[border-radius:0] [.finance-nav_&]:bg-cream [.finance-nav_&]:text-ink [.finance-nav_&]:text-[15px] [.finance-nav_&]:font-[750] [.finance-nav_&]:leading-[1.4] [.finance-nav_&]:[text-decoration:none] [.finance-nav_&]:whitespace-nowrap [.finance-nav_&]:[transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [.finance-nav_&:is(:hover,_:focus-visible)]:[transform:translateY(-1px)] [.finance-nav_&:is(:hover,_:focus-visible)]:[box-shadow:3px_4px_0_var(--color-ink)] [.finance-nav_&:is(:hover,_:focus-visible)]:text-ink [.finance-nav_&:focus-visible]:z-2 [.finance-nav_&:focus-visible]:[outline-width:3px] [.finance-nav_&:focus-visible]:[outline-style:solid] [.finance-nav_&:focus-visible]:outline-cobalt [.finance-nav_&:focus-visible]:[outline-offset:4px] motion-reduce:[.finance-nav_&]:[transition:none] motion-reduce:[.finance-nav_&:is(:hover,_:focus-visible)]:[transform:none]'}
      aria-current={taxActive ? 'page' : undefined} to="/finance/tax-records">
      <span className="finance-tab-index inline-grid [place-items:center] min-w-[27px] h-[27px] p-[0_4px] [border-width:1px] border-solid border-cobalt text-cobalt text-[12px] font-[850] leading-none [.finance-folder-tab--active_&]:border-ink [.finance-folder-tab--active_&]:bg-ink [.finance-folder-tab--active_&]:text-acid" aria-hidden="true">02</span>
      <FileText size={20} aria-hidden="true" /><span>Chứng từ thuế</span>
    </Link>
  </nav>;
}

type PaymentEntry = { data: JobPaymentStatus | null; error: string; contract?: ContractFinance;
  escrow?: EscrowFundingView | null; flow?: PaymentFlowTimeline | null };

// The current API has no batch settlement/refund projection. Reads are bounded to the returned page.
async function readContractFinance(job: Job): Promise<ContractFinance> {
  const [settlement, cancellation] = await Promise.allSettled([
    api.settlement(job.contract!.id), api.cancellation(job.contract!.id),
  ]);
  return { settlement: settlement.status === 'fulfilled' ? settlement.value : null,
    cancellation: cancellation.status === 'fulfilled' ? cancellation.value : null,
    error: [settlement, cancellation].flatMap(item => item.status === 'rejected' ? [message(item.reason)] : []).join(' · ') };
}

function FinanceList({ user }: { user: User }) {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<Job> | null>(null);
  const [payments, setPayments] = useState<Record<string, PaymentEntry>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setPayments({});
    api.myJobs(page, 20).then(async data => {
      if (!active) return;
      setResult(data);
      const financial = data.data.filter(job => job.contract || job.status === 'COMPLETED');
      const entries = await Promise.all(financial.map(async job => {
        if (job.contract) {
          if (job.contract.paymentRail === 'UNIFIED_USDC_PAYOUT') {
            const flow = job.contract.milestoneId
              ? await api.paymentFlow(job.contract.id, job.contract.milestoneId)
                .then(data => ({ data, error: '' }), cause => ({ data: null, error: message(cause) }))
              : { data: null, error: 'Thiếu Milestone ID.' };
            return [job.id, { data: null, error: flow.error, flow: flow.data }] as const;
          }
          if (job.contract.paymentRail === 'SOLANA_ESCROW') {
            const escrow = job.contract.milestoneId
              ? await api.escrowFunding(job.contract.id, job.contract.milestoneId)
                .then(data => ({ data, error: '' }), cause => ({ data: null, error: message(cause) }))
              : { data: null, error: 'Thiếu Milestone ID.' };
            return [job.id, { data: null, error: escrow.error, escrow: escrow.data }] as const;
          }
          const contract = await readContractFinance(job);
          const downstream = job.checkoutOrderId && contract.settlement?.moneyStatus === 'SUCCEEDED'
            ? await api.paymentStatus(job.id).then(data => ({ data, error: '' }), cause => ({ data: null, error: message(cause) }))
            : { data: null, error: '' };
          return [job.id, { ...downstream, contract }] as const;
        }
        try {
          return [job.id, { data: await api.paymentStatus(job.id), error: '' }] as const;
        } catch (cause) {
          return [job.id, { data: null, error: message(cause) }] as const;
        }
      }));
      if (active) {
        setPayments(Object.fromEntries(entries));
        setLoading(false);
      }
    }, cause => { if (active) { setError(message(cause)); setLoading(false); } });
    return () => { active = false; };
  }, [page, attempt]);

  const freelancer = user.userType === 'FREELANCER';
  const financial = result?.data.filter(job => job.contract || job.status === 'COMPLETED') ?? [];
  return <section className={'finance-list-page min-w-0' + (freelancer ? ' finance-list-page--income' : '')}>
    <PageHeading eyebrow={freelancer ? 'Freelancer / Thu nhập' : 'Client / Thanh toán'}
      title={<><span className="relative inline-block">{freelancer ? 'Thu nhập theo ' : 'Thanh toán theo '}
        <RoughBurst seedKey="finance:left" accent="vermilion" size={38} className="finance-rays [.finance-list-page_&]:absolute [.finance-list-page_&]:max-w-[none] -left-5 top-[-13px] [transform:rotate(-25deg)]" /></span>
        <span className="finance-title-emphasis relative inline-block text-vermilion ml-[.15em]">công việc.<RoughUnderline seedKey="finance:underline" size={260} />
          <RoughBurst seedKey="finance:right" accent="ink" size={38} className="finance-rays [.finance-list-page_&]:absolute [.finance-list-page_&]:max-w-[none] -right-8 bottom-1 [transform:rotate(100deg)]" /></span></>}
      description={freelancer ? 'Theo dõi giải ngân, chi trả và chứng từ theo từng công việc.'
        : 'Theo dõi thanh toán, giải ngân và hoàn tiền theo từng công việc.'} />
    <FinanceNav />
    {loading && <StatePanel kind="loading" title="Đang tải hồ sơ tài chính" body="Đang đối chiếu công việc và trạng thái thanh toán." />}
    {!loading && error && <StatePanel kind="error" title="Không thể tải công việc" body={error}
      action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />}
    {!loading && !error && result && <>
      <FinanceSummary count={financial.length} freelancer={freelancer} />
      <header className="finance-ledger-heading flex flex-wrap items-baseline justify-between gap-3 mb-4 [&_h2]:text-[28px] [&_h2]:tracking-[-.025em] [&_h2]:m-0 [&>span]:text-soft-ink [&>span]:text-[15px] [&>span]:font-[500]"><h2>{freelancer ? 'Lịch sử thu nhập' : 'Danh sách thanh toán'}</h2>
        <span>{financial.length} hồ sơ tài chính trên trang này</span></header>
      {financial.length === 0 ? <StatePanel kind="empty" title="Chưa có hồ sơ tài chính trên trang này"
        body="Chuyển trang để xem các công việc khác. Hồ sơ hợp đồng đang xử lý tiền cũng xuất hiện tại đây." /> :
        <div className="finance-ledger">
          <div className="finance-ledger-header grid grid-cols-[minmax(0,_2.4fr)_minmax(125px,_1fr)_minmax(155px,_1.25fr)_145px_130px] items-center gap-4 p-[13px_16px] [border-width:1.5px] border-solid border-ink bg-mist-cobalt text-[14px] font-[750] [.finance-list-page--income_&]:bg-pale-mint upto-1100:hidden" aria-hidden="true"><span>Công việc</span><span>Giá trị</span>
            <span>Trạng thái</span><span>Ngày cập nhật</span><span>Thao tác</span></div>
          <div className="finance-ledger-rows">{financial.map(job => <FinanceLedgerRow key={job.id} job={job} entry={payments[job.id]} />)}</div>
        </div>}
      <div className="flex items-center justify-between flex-wrap gap-4"><Pagination page={result} onPage={setPage} />
        <button className={financeSharedClass} type="button" onClick={() => setAttempt(value => value + 1)}>Làm mới từ Marketplace</button></div>
      <FinanceProcess freelancer={freelancer} />
    </>}
  </section>;
}

// No monetary aggregates are exposed by the current API. The three process tiles
// are a reading key, not invented totals or interactive filters.
function FinanceSummary({ count, freelancer }: { count: number; freelancer: boolean }) {
  const steps = [
    { key: 'funding', label: 'Client thanh toán', title: 'Giữ tiền', note: 'Tiền được giữ trước khi công việc bắt đầu', Icon: LockKeyhole, tone: 'active' },
    { key: 'release', label: 'Trả tiền Freelancer', title: 'Chi trả',
      note: 'Sau khi kết quả được duyệt', Icon: CircleCheck, tone: 'done' },
    { key: 'refund', label: 'Hoàn tiền Client', title: 'Hoàn tiền', note: 'Khi công việc đủ điều kiện hủy', Icon: RotateCcw, tone: 'refund' },
  ];
  if (!freelancer) [steps[1], steps[2]] = [steps[2], steps[1]];
  const TotalIcon = freelancer ? Coins : WalletCards;
  return <section className="finance-summary grid grid-cols-4 gap-4 m-[8px_6px_36px_0] upto-1100:grid-cols-[minmax(0,_1fr)] upto-1100:gap-3 upto-1100:mb-[30px]" aria-label="Hồ sơ và các chặng tài chính">
    <article className="finance-summary-card relative flex items-center gap-[14px] min-w-0 min-h-37 p-[20px_16px] [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] bg-[color:var(--finance-color)] text-[color:var(--finance-text,_var(--color-ink))] [--finance-color:var(--color-acid)] [&.finance-color-refund]:text-cream [&.finance-color-refund_h2]:text-ink [&.finance-color-refund_h2]:bg-acid [&.finance-color-refund_h2]:p-[2px_5px] [&::after]:[content:''] [&::after]:absolute [&::after]:bottom-[-5px] [&::after]:left-[-5px] [&::after]:w-[22px] [&::after]:h-[9px] [&::after]:[border-width:1px] [&::after]:border-solid [&::after]:border-ink [&::after]:bg-cream [&::after]:[transform:rotate(40deg)] [&_h2]:text-[14px] [&_h2]:font-[700] [&_h2]:leading-[1.35] [&_h2]:m-[0_0_5px] [&_p]:text-[13px] [&_p]:leading-[1.4] [&_p]:m-[6px_0_0] upto-1100:min-h-25 upto-1100:p-[14px_24px] upto-1100:gap-6 upto-1100:[&>div]:grid upto-1100:[&>div]:grid-cols-[minmax(170px,_1fr)_minmax(140px,_1fr)_minmax(170px,_1fr)] upto-1100:[&>div]:items-center upto-1100:[&>div]:gap-5 upto-1100:[&>div]:w-full upto-1100:[&_h2]:m-0 upto-1100:[&_p]:m-0 motion-reduce:[&::after]:[transform:none]">
      <TotalIcon aria-hidden="true" className="w-[54px] h-[62px] shrink-0" strokeWidth={1.8} />
      <div><h2>Hồ sơ trên trang</h2><strong className="finance-summary-count block text-[36px] leading-[1.1] font-[900] upto-1100:text-[32px]">{count}</strong><p>hồ sơ tài chính</p></div>
    </article>
    {steps.map(({ key, label, title, note, Icon, tone }) => <article key={key} className={'finance-summary-card relative flex items-center gap-[14px] min-w-0 min-h-37 p-[20px_16px] [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] bg-[color:var(--finance-color)] text-[color:var(--finance-text,_var(--color-ink))] [&.finance-color-refund]:text-cream [&.finance-color-refund_h2]:text-ink [&.finance-color-refund_h2]:bg-acid [&.finance-color-refund_h2]:p-[2px_5px] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[-5px] [&::after]:left-[-5px] [&::after]:w-[22px] [&::after]:h-[9px] [&::after]:[border-width:1px] [&::after]:border-solid [&::after]:border-ink [&::after]:bg-cream [&::after]:[transform:rotate(40deg)] [&_h2]:text-[14px] [&_h2]:font-[700] [&_h2]:leading-[1.35] [&_h2]:m-[0_0_5px] [&_p]:text-[13px] [&_p]:leading-[1.4] [&_p]:m-[6px_0_0] upto-1100:min-h-25 upto-1100:p-[14px_24px] upto-1100:gap-6 upto-1100:[&>div]:grid upto-1100:[&>div]:grid-cols-[minmax(170px,_1fr)_minmax(140px,_1fr)_minmax(170px,_1fr)] upto-1100:[&>div]:items-center upto-1100:[&>div]:gap-5 upto-1100:[&>div]:w-full upto-1100:[&_h2]:m-0 upto-1100:[&_p]:m-0 motion-reduce:[&::after]:[transform:none] ' + financeColorClasses[tone]}>
      <Icon aria-hidden="true" className="w-[54px] h-[62px] shrink-0" strokeWidth={1.8} />
      <div><h2>{label}</h2><strong className="block text-[25px] leading-[1.2] tracking-[-.03em] font-[850]">{title}</strong><p>{note}</p></div>
    </article>)}
  </section>;
}

function financeRowTone(job: Job, entry?: PaymentEntry) {
  if (job.contract?.paymentRail === 'UNIFIED_USDC_PAYOUT') {
    const step = (kind: string) => entry?.flow?.steps.find(s => s.kind === kind)?.status;
    return step('USD_REFUND') === 'CONFIRMED' ? 'refund'
      : step('VND_PAYOUT') === 'CONFIRMED' ? 'done' : 'active';
  }
  if (job.contract?.paymentRail === 'SOLANA_ESCROW') {
    return entry?.escrow?.status === 'Released' ? 'done' : entry?.escrow?.status === 'Refunded' ? 'refund' : 'active';
  }
  if (entry?.contract?.cancellation?.refundStatus === 'SUCCEEDED') return 'refund';
  // Cancellation without a successful refund must not look like received money.
  if (job.contract?.status === 'CANCELLED' || entry?.contract?.cancellation?.cancellationStatus === 'CANCELLED') return 'neutral';
  if (job.contract) return contractFinanceTone(job, entry?.contract);
  if (entry?.error) return 'error';
  if (entry?.data?.checkoutOrderStatus === 'CAPTURED') return 'done';
  return entry?.data?.checkoutOrderStatus === 'FAILED' ? 'error' : 'pending';
}

function financeUpdatedAt(entry?: PaymentEntry) {
  const data = entry?.data;
  return [entry?.contract?.settlement?.updatedAt, entry?.contract?.cancellation?.updatedAt,
    ...entry?.flow?.steps.map(step => step.confirmedAt) || [],
    data?.clientPaymentSubmittedAt, data?.clientPaymentConfirmedAt, data?.withdrawalSubmittedAt,
    data?.withdrawalConfirmedAt, data?.simulatedPayoutAt, data?.offRampCompletionSubmittedAt, data?.offRampCompletedAt]
    .filter((value): value is string => !!value && Number.isFinite(Date.parse(value)))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

function FinanceLedgerRow({ job, entry }: { job: Job; entry?: PaymentEntry }) {
  const status = entry?.data;
  const tone = financeRowTone(job, entry);
  const Icon = tone === 'refund' ? RotateCcw : tone === 'done' ? CircleCheck : tone === 'active' ? Clock3 : LockKeyhole;
  const updatedAt = financeUpdatedAt(entry);
  return <article className={'finance-ledger-row grid grid-cols-[minmax(0,_2.4fr)_minmax(125px,_1fr)_minmax(155px,_1.25fr)_145px_130px] items-center gap-4 relative p-[24px_16px] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line bg-cream [&::before]:absolute [&::before]:[content:""] [&::before]:top-[14px] [&::before]:bottom-[14px] [&::before]:left-0 [&::before]:w-[6px] [&::before]:bg-[color:var(--finance-color)] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&>*]:min-w-0 upto-1100:grid-cols-[minmax(0,_1.6fr)_minmax(135px,_.7fr)_minmax(175px,_1fr)_140px] upto-1100:gap-[14px_20px] ' + financeColorClasses[tone]} aria-label={job.title}>
    <div className="finance-ledger-job grid grid-cols-[62px_minmax(0,_1fr)] gap-[15px] items-center [&_h3]:text-[17px] [&_h3]:font-[800] [&_h3]:leading-[1.35] [&_h3]:m-[0_0_8px] [&_h3]:wrap-anywhere [&_h3_a]:[text-decoration:none] [&_h3_a:hover]:[text-decoration:underline] [&_h3_a:hover]:[text-underline-offset:4px] upto-1100:col-[1] upto-1100:row-[1_/_3]"><JobIdentityCluster job={job} /><div>
      <h3><Link to={financePath(job.id)}>{job.title}</Link></h3><JobCategoryPlate job={job} />
      <p className="[display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden m-[8px_0_4px] text-[14px] leading-[1.4] text-soft-ink">{job.description}</p>
      <Link className={adminDisputesShared2Class} to={'/work/' + encodeURIComponent(job.id)}>Xem nội dung công việc</Link>
      {!!job.skills?.length && <ul className="finance-job-skills flex flex-wrap gap-[5px] p-0 [list-style:none] m-[8px_0_0] [&_li]:p-[2px_5px] [&_li]:[border-width:1px] [&_li]:border-solid [&_li]:border-line [&_li]:text-[12px] [&_li]:leading-[1.35] [&_li]:wrap-anywhere" aria-label="Kỹ năng công việc">{job.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
    </div></div>
    <div className="flex flex-col gap-[5px] wrap-anywhere [&>strong]:text-[19px] [&>strong]:font-[850] [&>span:not(.finance-mobile-label)]:text-soft-ink [&>span:not(.finance-mobile-label)]:text-[13px] upto-1100:col-[2] upto-1100:row-[1]"><span className="finance-mobile-label hidden upto-1100:block upto-1100:text-[12px] upto-1100:text-soft-ink upto-1100:w-full">Giá trị công việc</span><strong>{money(job.budgetUsd)}</strong>
      {status?.amountUsdcReceived != null && <span>{usdc(status.amountUsdcReceived)}</span>}
      {status?.estimatedAmountVnd != null && <span>{vnd(status.estimatedAmountVnd)} dự kiến</span>}</div>
    <div className="flex flex-col items-start gap-2 upto-1100:col-[3] upto-1100:row-[1_/_3]"><span className="finance-status-badge inline-flex items-center gap-[7px] p-[7px_9px] [border-width:1px] border-solid border-ink bg-[color:var(--finance-color)] text-[color:var(--finance-text,_var(--color-ink))] text-[14px] leading-[1.35] font-[700] wrap-anywhere [&_svg]:shrink-0 [.finance-color-error_&]:text-ink [.finance-color-error_&]:bg-pale-vermilion [.finance-color-refund_&]:text-ink [.finance-color-refund_&]:bg-pale-vermilion"><Icon size={19} aria-hidden="true" />
      {job.contract?.paymentRail === 'UNIFIED_USDC_PAYOUT' ? paymentJourneySummary(entry?.flow ?? undefined) : job.contract?.paymentRail === 'SOLANA_ESCROW' ? 'Đang xử lý thanh toán' : job.contract ? contractFinanceLabel(job, entry?.contract) : status ? checkoutLabel(status.checkoutOrderStatus) : entry?.error || 'Chưa có dữ liệu'}</span>
      <span className="text-[13px] leading-[1.4] text-soft-ink">{job.contract?.paymentRail === 'UNIFIED_USDC_PAYOUT' ? entry?.flow?.steps.find(s => s.kind === 'VND_PAYOUT')?.status === 'CONFIRMED' ? 'Freelancer đã nhận tiền' : 'Đang chờ chuyển tiền' : job.contract?.paymentRail === 'SOLANA_ESCROW' ? 'Tiền đang được giữ an toàn' : job.contract?.paymentRail === 'PARTNER_ESCROW_MOCK' ? entry?.contract?.settlement?.moneyStatus === 'SUCCEEDED' ? 'Đối tác mock đã chi ' + String(entry.contract.settlement.partnerPayoutVnd) + ' VND · phí FreelaX ' + String(entry.contract.settlement.platformFeeUsd) + ' USD' : 'Chưa giải ngân VND' : entry?.contract?.settlement ? 'Chi trả: ' + settlementStageLabel(entry.contract.settlement.offRampStatus)
        : status ? offRampLabel(status.offRampStatus) : 'Chưa có dữ liệu chi trả'}</span>
      {contractChainLabel(job.contract) && <span className="badge finance-chain-label [.avalanche-transactions_&]:inline-block [.avalanche-transactions_&]:p-[0_0.5rem] [.avalanche-transactions_&]:[border-radius:999px] [.avalanche-transactions_&]:[border-width:1px] [.avalanche-transactions_&]:border-solid [.avalanche-transactions_&]:border-[color:currentColor] [.avalanche-transactions_&]:text-[0.8rem] [.avalanche-transactions_&:where(.tone-success)]:text-success-ink [.avalanche-transactions_&:where(.tone-danger)]:text-danger-ink [.avalanche-transactions_&:where(.tone-warning)]:text-warning-ink">{contractChainLabel(job.contract)}</span>}
      {(entry?.flow?.simulation || status?.simulation || entry?.contract?.settlement?.simulation || entry?.contract?.cancellation?.simulation) && <b className={financeShared2Class}>Mô phỏng</b>}
      {(entry?.error || entry?.contract?.error) && <span className="text-[13px] wrap-anywhere" role="alert">{entry.error || entry.contract?.error}</span>}
    </div>
    <div className="finance-ledger-date flex items-center flex-wrap gap-[6px] text-soft-ink text-[13px] leading-[1.5] [&_time]:max-w-[115px] upto-1100:col-[2] upto-1100:row-[2]"><span className="finance-mobile-label hidden upto-1100:block upto-1100:text-[12px] upto-1100:text-soft-ink upto-1100:w-full">Ngày cập nhật</span>
      <CalendarDays size={17} aria-hidden="true" />{updatedAt ? <time dateTime={updatedAt}>{stamp(updatedAt)}</time> : <span>Chưa có cập nhật</span>}</div>
    <Link className="finance-detail-link inline-flex items-center justify-between gap-2 p-[10px_9px] bg-cream text-ink [border-width:1.5px] border-solid border-ink text-[14px] font-[750] [text-decoration:none] [transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [&:hover]:[transform:translate(-1px,_-1px)] [&:hover]:[box-shadow:3px_3px_0_var(--color-ink)] [&:hover]:bg-pale-acid [&_svg]:shrink-0 [&_svg]:[transition:transform_160ms_ease-out] [&:hover_svg]:[transform:translateX(3px)] upto-1100:col-[4] upto-1100:row-[1_/_3] motion-reduce:[transition:none] motion-reduce:[&_svg]:[transition:none] motion-reduce:[&:hover]:[transform:none] motion-reduce:[&:hover_svg]:[transform:none]" to={financePath(job.id)} aria-label={'Xem chi tiết: ' + job.title}>Xem chi tiết <ArrowRight size={22} aria-hidden="true" /></Link>
  </article>;
}

function FinanceProcess({ freelancer }: { freelancer: boolean }) {
  const Icon = freelancer ? Coins : WalletCards;
  return <section className="finance-process m-[22px_0_6px] p-[22px_26px] grid grid-cols-[76px_minmax(0,_1fr)] gap-6 [border-width:1px] border-solid border-cobalt bg-pale-cobalt [.finance-list-page--income_&]:bg-pale-mint [.finance-list-page--income_&]:border-ink [&_h2]:text-[23px] [&_h2]:font-[800] [&_h2]:m-[0_0_8px] [&_h2]:tracking-[-.02em] [&_p]:text-[14px] [&_p]:leading-[1.5] [&_p]:m-0 [&_details]:mt-3 [&_summary]:inline-flex [&_summary]:items-center [&_summary]:gap-[14px] [&_summary]:[border-width:1px] [&_summary]:border-solid [&_summary]:border-ink [&_summary]:p-[7px_12px] [&_summary]:bg-acid [&_summary]:text-[14px] [&_summary]:font-[700] [&_summary]:cursor-pointer [&_details[open]_p]:mt-3 [&_details[open]_p]:max-w-[90ch]" aria-labelledby="finance-process-title">
    <Icon className="h-19 w-19 self-center" aria-hidden="true" strokeWidth={1.8} />
    <div><h2 id="finance-process-title">{freelancer ? 'Quy trình nhận tiền' : 'Quy trình thanh toán'}</h2>
      <p>{freelancer ? 'Xem lúc tiền được giữ, lúc kết quả được duyệt, khoản đã nhận và chứng từ của từng công việc.'
        : 'Xem lúc Client thanh toán, lúc tiền được trả cho Freelancer hoặc hoàn lại cho Client.'}</p>
      <details><summary>Tìm hiểu thêm <ArrowRight size={20} aria-hidden="true" /></summary>
        <p>{financialCopy.fundingVsRelease} {financialCopy.releaseSimulation} {financialCopy.taxVsCertificate}</p></details>
    </div>
  </section>;
}

function MoneySpine({ stages, contract = false }: { stages: MoneyStage[]; contract?: boolean }) {
  const { current } = resolveMoneySpine(stages);
  const { enabled, transition } = useKineticMotion();
  const previous = useRef<string[] | null>(null);
  const snapshot = stages.map(stage => stage.key + ':' + stage.tone + ':' + stage.status);
  const changed = snapshot.map((value, index) => enabled && !!previous.current && previous.current[index] !== value);
  useEffect(() => { previous.current = snapshot; });
  const icons = [WalletCards, Coins, ArrowUpRight, Landmark, FileText];
  return <section className="min-w-0" aria-labelledby="money-spine-title">
    <div className="flex flex-wrap justify-between items-baseline gap-[8px_16px] pb-5 [&_h2]:text-[27px] [&_h2]:leading-[1.25] [&_h2]:tracking-[-.03em] [&_h2]:m-0 [&>span]:text-[13px] [&>span]:text-soft-ink"><h2 id="money-spine-title">5 giai đoạn dòng tiền</h2><span>{contract ? 'Hồ sơ hợp đồng' : 'Hồ sơ thanh toán'} / Marketplace</span></div>
    <ol className={'money-spine [.finance-detail-page_&]:[list-style:none] [.finance-detail-page_&]:p-0 [.finance-detail-page_&]:m-0 [.finance-detail-page_&]:[border-width:0] [.finance-detail-page_&]:border-none [.finance-detail-page_&]:border-[color:currentcolor] ' + (contract ? 'contract-money-spine' : 'finance-stages m-[26px_0] p-0 [list-style:none] [border-top-width:2px] [border-top-style:solid] border-t-ink')} aria-label="Năm chặng tài chính">{stages.map((stage, index) => {
      const isCurrent = current === index;
      const completedPath = stages.slice(0, index + 1).every(item => item.tone === 'done');
      const intoCurrent = completedPath && current === index + 1;
      const Icon = icons[index];
      // Status copy/icons follow source-derived tone, never isCurrent.
      const StateIcon = stage.tone === 'done' ? CircleCheck : stage.tone === 'error' ? CircleAlert : Clock3;
      return <li key={stage.key} className={'money-spine-item grid grid-cols-[42px_minmax(0,_1fr)] gap-[18px] min-w-0 ' + stageClasses[stage.tone] + (isCurrent ? ' money-spine-current' : '')}
        data-stage={stage.key} data-state={stage.tone} aria-current={isCurrent ? 'step' : undefined}>
        <div className="flex flex-col items-center pt-[26px] motion-reduce:[&_*]:animate-[none]! motion-reduce:[&_*]:[transition:none]!" aria-hidden="true">
          <motion.span className="grid [place-items:center] w-[42px] min-h-[42px] [border-width:2px] border-solid border-ink [border-radius:50%] bg-cream text-soft-ink text-[16px] leading-none font-[800] [box-shadow:2px_2px_0_var(--color-ink)] z-1 [.stage-done_&]:bg-[color:var(--progress-success)] [.stage-done_&]:text-ink [.stage-error_&]:bg-vermilion [.stage-error_&]:text-cream [.money-spine-current_&]:[outline-width:3px] [.money-spine-current_&]:[outline-style:solid] [.money-spine-current_&]:outline-acid [.money-spine-current_&]:[outline-offset:4px] [:is(.money-spine-current)_&]:text-ink [:is(.money-spine-current)_&]:bg-acid [.money-spine-current.stage-error_&]:bg-vermilion [.money-spine-current.stage-error_&]:text-cream [.money-spine-current.stage-error_&]:outline-vermilion" initial={false} animate={{ scale: changed[index] && stage.tone === 'done' ? [1, 1.12, 1] : 1 }} transition={transition}>
            {stage.tone === 'done' ? <Check size={24} strokeWidth={3} /> : stage.tone === 'error' ? <CircleAlert size={24} /> : String(index + 1).padStart(2, '0')}
          </motion.span>
          {index < stages.length - 1 && <motion.span className={completedPath ? (intoCurrent ? 'connector-completed connector-current relative flex-1 min-h-9 w-0 m-[9px_0] [transform-origin:top] [border-left-style:solid] border-l-[color:var(--progress-success)] [border-left-width:6px] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[-2px] [&::after]:[border-top-width:7px] [&::after]:[border-top-style:solid] [&::after]:[border-right-width:5px] [&::after]:[border-right-style:solid] [&::after]:border-r-[color:transparent] [&::after]:[border-left-width:5px] [&::after]:[border-left-style:solid] [&::after]:border-l-[color:transparent] [&::after]:border-t-[color:var(--progress-success)] [&::after]:-left-2' : 'connector-completed relative flex-1 min-h-9 w-0 m-[9px_0] [transform-origin:top] [border-left-width:5px] [border-left-style:solid] border-l-[color:var(--progress-success)] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[-2px] [&::after]:[border-top-width:7px] [&::after]:[border-top-style:solid] [&::after]:[border-right-width:5px] [&::after]:[border-right-style:solid] [&::after]:border-r-[color:transparent] [&::after]:[border-left-width:5px] [&::after]:[border-left-style:solid] [&::after]:border-l-[color:transparent] [&::after]:border-t-[color:var(--progress-success)] [&::after]:-left-2') : (intoCurrent ? 'connector-upcoming connector-current relative flex-1 min-h-9 w-0 [border-left-style:dashed] border-l-line m-[9px_0] [transform-origin:top] [border-left-width:6px] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[-2px] [&::after]:left-[-7px] [&::after]:[border-top-width:7px] [&::after]:[border-top-style:solid] [&::after]:border-t-line [&::after]:[border-right-width:5px] [&::after]:[border-right-style:solid] [&::after]:border-r-[color:transparent] [&::after]:[border-left-width:5px] [&::after]:[border-left-style:solid] [&::after]:border-l-[color:transparent]' : 'connector-upcoming relative flex-1 min-h-9 w-0 [border-left-width:4px] [border-left-style:dashed] border-l-line m-[9px_0] [transform-origin:top] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[-2px] [&::after]:left-[-7px] [&::after]:[border-top-width:7px] [&::after]:[border-top-style:solid] [&::after]:border-t-line [&::after]:[border-right-width:5px] [&::after]:[border-right-style:solid] [&::after]:border-r-[color:transparent] [&::after]:[border-left-width:5px] [&::after]:[border-left-style:solid] [&::after]:border-l-[color:transparent]')}
            initial={false} animate={{ scaleY: changed[index] && completedPath ? [.85, 1] : 1 }} transition={{ ...transition, duration: enabled ? .24 : 0 }} />}
        </div>
        <motion.article className={'money-stage-record [.finance-detail-page_&]:relative [.finance-detail-page_&]:grid [.finance-detail-page_&]:grid-cols-[52px_minmax(0,_1fr)] [.finance-detail-page_&]:gap-0 [.finance-detail-page_&]:m-[0_6px_20px_0] [.finance-detail-page_&]:p-0 [.finance-detail-page_&]:[border-width:2px] [.finance-detail-page_&]:border-solid [.finance-detail-page_&]:border-ink [.finance-detail-page_&]:bg-cream [.finance-detail-page_&]:[box-shadow:3px_3px_0_var(--color-ink)] [.money-spine-current_&]:[box-shadow:6px_6px_0_var(--color-ink)] [.money-spine-current_&]:[outline-width:2px] [.money-spine-current_&]:[outline-style:solid] [.money-spine-current_&]:outline-ink [.money-spine-current_&]:[outline-offset:2px] [.money-spine-current_&]:bg-pale-acid [.money-spine-current.stage-error_&]:bg-pale-vermilion motion-reduce:animate-[none]! motion-reduce:[transition:none]!' + (!contract ? ' finance-stage grid grid-cols-[60px_minmax(0,_1fr)] gap-[17px] p-[14px_0] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line [&>div]:grid [&>div]:grid-cols-[minmax(160px,_.65fr)_minmax(0,_1.8fr)] [&>div]:gap-x-[22px] [&>div]:items-baseline [&_h3]:m-[2px_0_4px] [&_h3]:text-[18px] [&_h3]:leading-[1.2] [&_strong]:text-[16px] [&_strong]:leading-[1.35] [&_p]:col-[2] [&_p]:max-w-[72ch] [&_p]:m-[6px_0_0] [&_p]:text-[13px] upto-900:[&>div]:grid-cols-[1fr] upto-900:[&_p]:col-[1] upto-600:grid-cols-[46px_minmax(0,_1fr)] upto-600:gap-[10px]' : '')} initial={false}
          animate={{ y: changed[index] && isCurrent ? [0, -3, 0] : 0 }} transition={transition}>
          <span className="flex justify-center pt-[26px] bg-cream text-[26px] leading-[1.2] font-[850] [.stage-done_&]:bg-mint [.stage-active_&]:bg-cobalt [.stage-active_&]:text-cream [.stage-error_&]:bg-vermilion [.stage-error_&]:text-cream [:is(.money-spine-current)_&]:bg-acid [:is(.money-spine-current)_&]:text-ink [.money-spine-current.stage-error_&]:bg-vermilion [.money-spine-current.stage-error_&]:text-cream" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div className="money-stage-body [.finance-detail-page_.money-stage-record>&]:block [.finance-detail-page_.money-stage-record>&]:min-w-0 [.finance-detail-page_.money-stage-record>&]:p-5"><header className="grid grid-cols-[36px_minmax(0,_1fr)_auto] [align-items:start] gap-[14px] [.finance-detail-page_&_h3]:m-[0_0_7px] [.finance-detail-page_&_h3]:text-[21px] [.finance-detail-page_&_h3]:leading-[1.25] [.finance-detail-page_&_h3]:font-[850] [.finance-detail-page_&_h3]:tracking-[-.02em] [.finance-detail-page_&_p]:m-0 [.finance-detail-page_&_p]:text-[14px] [.finance-detail-page_&_p]:leading-[1.45] [.finance-detail-page_&_p]:text-soft-ink"><Icon className="w-[34px] h-[38px]" aria-hidden="true" strokeWidth={1.8} />
            <div><h3>{stage.title}</h3><p>{stage.note}</p></div>
            <div className="grid justify-items-end gap-[7px] max-w-[150px]"><span className="money-stage-badge inline-flex items-center gap-[7px] [border-width:1.5px] border-solid border-ink p-[5px_8px] text-[14px] leading-[1.4] font-[750] bg-cream whitespace-nowrap [.stage-done_&]:bg-mint [.stage-active_&]:bg-acid [.stage-error_&]:bg-vermilion [.stage-error_&]:text-cream"><StateIcon size={19} aria-hidden="true" />
              {stage.applicable === false ? 'Không áp dụng' : stage.tone === 'done' ? 'Đã xác nhận' : stage.tone === 'error' ? 'Cần kiểm tra' : stage.tone === 'active' ? 'Đang đối soát' : 'Chờ bằng chứng'}</span>
              {isCurrent && <span className="text-[12px] leading-[1.4] font-[750] text-right">Giai đoạn hiện tại {index + 1}/5</span>}</div>
          </header>
          <p className="money-stage-status [.finance-detail-page_&]:m-[13px_0_0] [.finance-detail-page_&]:text-[15px] [.finance-detail-page_&]:leading-[1.45] [.finance-detail-page_&]:font-[650]">{stage.status}</p>
          {stage.timestamp && <time className="flex items-center gap-[6px] mt-[7px] text-soft-ink text-[13px] leading-[1.4]" dateTime={stage.timestamp}><CalendarDays size={15} aria-hidden="true" />{stamp(stage.timestamp)}</time>}
          {!!stage.facts.length && <FactGrid facts={stage.facts} />}
          {stage.error && <p className="[.finance-stage_&]:text-ink [.finance-stage_&]:font-[800] [.finance-detail-page_.money-stage-body_&]:mt-3 [.finance-detail-page_.money-stage-body_&]:text-[14px] [.finance-detail-page_.money-stage-body_&]:font-[650] [.finance-detail-page_.money-stage-body_&]:wrap-anywhere" role="alert">{stage.error}</p>}</div>
        </motion.article>
      </li>;
    })}</ol>
  </section>;
}

function FinanceJobStatement({ job, payment, tax, record, simulated = false }: { job: Job; payment: JobPaymentStatus | null;
  tax: TaxRecord | null; record?: ContractFinance; simulated?: boolean }) {
  const updated = [financeUpdatedAt({ data: payment, error: '', contract: record }), tax?.updatedAt]
    .filter((value): value is string => !!value && Number.isFinite(Date.parse(value)))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  return <section className="finance-job-statement relative grid grid-cols-[124px_minmax(0,_1.4fr)_minmax(230px,_.9fr)_auto] items-center gap-7 m-[0_6px_36px_0] p-[24px_28px] [border-width:2px] border-solid border-ink [box-shadow:6px_6px_0_var(--color-ink)] bg-acid [&::after]:[content:''] [&::after]:absolute [&::after]:-right-1 [&::after]:bottom-2 [&::after]:w-[30px] [&::after]:h-[10px] [&::after]:[border-width:1px] [&::after]:border-solid [&::after]:border-ink [&::after]:bg-cream [&::after]:[transform:rotate(-40deg)] motion-reduce:[&::after]:[transform:none]" aria-label="Hồ sơ tài chính công việc">
    <div className="min-w-0"><JobIdentityCluster job={job} /></div>
    <div className="finance-statement-job min-w-0 [&_h2]:text-[30px] [&_h2]:leading-[1.2] [&_h2]:font-[850] [&_h2]:tracking-[-.025em] [&_h2]:m-[4px_0_16px] [&_h2]:wrap-anywhere"><JobCategoryPlate job={job} /><h2>{job.title}</h2>
      {updated && <span className="flex flex-wrap gap-[5px_8px] text-[14px] leading-[1.4] [&_time]:font-[650]"><CalendarDays size={19} aria-hidden="true" />Cập nhật bản ghi <time dateTime={updated}>{stamp(updated)}</time></span>}</div>
    <div className="finance-statement-value min-w-0 grid gap-[5px] [border-left-width:1px] [border-left-style:solid] border-l-ink pl-7 text-[16px] leading-[1.4] [&>strong]:text-[36px] [&>strong]:leading-[1.2] [&>strong]:tracking-[-.02em] [&>strong]:font-[850] [&>strong]:[font-variant-numeric:tabular-nums]"><span>{job.contract ? 'Giá trị hợp đồng' : 'Giá trị công việc'}</span>
      <strong>{job.contract ? decimal(job.contract.amount) + ' ' + job.contract.currency : money(job.budgetUsd)}</strong>
      {payment?.amountUsdcReceived != null && <span>{usdc(payment.amountUsdcReceived)}</span>}
      {payment?.estimatedAmountVnd != null && <span>{vnd(payment.estimatedAmountVnd)} dự kiến</span>}</div>
    <div className="grid gap-2 justify-items-start">{(simulated || payment?.simulation === true) && <strong className={financeShared2Class}>Mô phỏng</strong>}
      {payment?.network?.toLowerCase() === 'devnet' && <strong className="inline-block p-[4px_9px] [border-width:1px] border-solid border-cobalt text-cobalt text-[12px] font-[900] [.finance-detail-page_&]:[border-width:1.5px] [.finance-detail-page_&]:border-solid [.finance-detail-page_&]:border-ink [.finance-detail-page_&]:text-ink [.finance-detail-page_&]:bg-cream [.finance-detail-page_&]:text-[13px] [.finance-detail-page_&]:leading-[1.4] [.finance-detail-page_&]:p-[4px_8px] [.finance-case-note_&]:m-[12px_5px_0_0]">DEVNET</strong>}
      {!simulated && payment?.simulation !== true && payment?.network && <span>Mạng: {payment.network}</span>}</div>
  </section>;
}

function FinancialCaseSummary({ job, payment, stages, tax, refresh, busy = false, children, stale = false, simulated = false }: {
  job: Job; payment: JobPaymentStatus | null; stages: MoneyStage[]; tax: TaxRecord | null; refresh: () => void; busy?: boolean;
  children?: React.ReactNode; stale?: boolean; simulated?: boolean;
}) {
  const { current, resolved } = resolveMoneySpine(stages);
  const focus = current < 0 ? null : stages[current];
  return <aside className="min-w-0 grid gap-[22px] pt-[1px]" aria-label="Tóm tắt hồ sơ tiền">
    <section className="finance-case-summary [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] bg-cream [&>header]:flex [&>header]:items-center [&>header]:gap-3 [&>header]:p-5 [&>header]:bg-pale-cobalt [&>header]:[border-bottom-width:1px] [&>header]:[border-bottom-style:solid] [&>header]:border-b-ink [:is(&)_h2]:m-0 [:is(&)_h2]:text-[22px] [:is(&)_h2]:leading-[1.3] [:is(&)_h2]:font-[850] [:is(&)_h2]:tracking-[-.025em] [&>header_svg]:shrink-0 [&_header_p]:m-[5px_0_0] [&_header_p]:text-soft-ink [&_header_p]:text-[13px] [&>dl]:m-0 [&>dl]:p-5 [&>dl]:grid [&>dl]:gap-[15px] [&>dl>div]:grid [&>dl>div]:grid-cols-[minmax(0,_.9fr)_minmax(0,_1.3fr)] [&>dl>div]:gap-3 [:is(&)_dt]:text-[13px] [:is(&)_dt]:text-soft-ink [:is(&)_dt]:leading-[1.45] [:is(&)_dd]:m-0 [:is(&)_dd]:text-[15px] [:is(&)_dd]:leading-[1.4] [:is(&)_dd]:font-[750] [:is(&)_dd]:wrap-anywhere"><header><WalletCards size={36} aria-hidden="true" /><div><h2>Tóm tắt hồ sơ tiền</h2><p>Một công việc / một hồ sơ</p></div></header>
      <dl><div><dt>Công việc</dt><dd>{job.title}</dd></div><div><dt>Danh mục</dt><dd><JobCategoryPlate job={job} /></dd></div>
        <div><dt>{job.contract ? 'Giá trị hợp đồng' : 'Giá trị công việc'}</dt><dd>{job.contract ? decimal(job.contract.amount) + ' ' + job.contract.currency : money(job.budgetUsd)}</dd></div>
        {payment?.amountUsdcReceived != null && <div><dt>USDC theo bản ghi</dt><dd>{usdc(payment.amountUsdcReceived)}</dd></div>}
        {payment?.estimatedAmountVnd != null && <div><dt>VND dự kiến</dt><dd>{vnd(payment.estimatedAmountVnd)}</dd></div>}</dl>
      <div className={'finance-case-focus grid gap-2 p-[18px_20px] [border-top-width:2px] [border-top-style:solid] border-t-ink bg-pale-acid [&.stage-done]:bg-pale-mint [&.stage-error]:bg-pale-vermilion [&>span]:text-[14px] [&>span]:leading-[1.4] [&>strong]:text-[21px] [&>strong]:leading-[1.3] ' + stageClasses[focus?.tone || 'done']} aria-live="polite"><span>{stale ? 'Cần đối chiếu lại' : resolved ? 'Các chặng đã xác nhận' : 'Giai đoạn hiện tại'}</span>
        <strong>{focus ? focus.title : resolved ? 'Hồ sơ đã đối chiếu' : 'Hồ sơ không có chặng chi trả tiếp theo'}</strong>
        {focus && <span>{focus.status} · Bước {current + 1}/5</span>}</div>
      {children}
    </section>
    <section className="finance-case-actions [&_h2]:m-0 [&_h2]:leading-[1.3] [&_h2]:font-[850] [&_h2]:tracking-[-.025em] [&_h2]:flex [&_h2]:items-center [&_h2]:gap-[10px] [&_h2]:mb-[5px] [&_h2]:text-[20px] p-5 [border-width:1.5px] border-solid border-ink bg-pale-cobalt grid gap-[14px]"><h2><FileText size={23} aria-hidden="true" />Bằng chứng liên quan</h2>
      <Link className={buttonCautionClass} to={tax ? '/finance/tax-records/' + encodeURIComponent(tax.id) : '/finance/tax-records'}>Xem chứng từ thuế <ArrowUpRight size={22} aria-hidden="true" /></Link>
      <Link className={buttonSecondaryClass} to={'/work/' + encodeURIComponent(job.id)}>Hồ sơ công việc <ArrowRight size={22} aria-hidden="true" /></Link>
      <button className={financeSharedClass} type="button" disabled={busy} onClick={refresh}><RefreshCw size={17} aria-hidden="true" />{busy ? 'Đang đối chiếu…' : stale ? 'Đối chiếu lại' : 'Làm mới từ Marketplace'}</button>
    </section>
    <section className="finance-case-note [&_h2]:m-0 [&_h2]:leading-[1.3] [&_h2]:font-[850] [&_h2]:tracking-[-.025em] [&_h2]:flex [&_h2]:items-center [&_h2]:gap-[10px] [&_h2]:mb-[5px] [&_h2]:text-[20px] p-5 [border-width:1.5px] border-solid border-ink bg-pale-cobalt [&_p]:text-[14px] [&_p]:leading-[1.5] [&_p]:text-soft-ink [&_p]:m-[12px_0_0]"><h2><Info size={23} aria-hidden="true" />Môi trường & bằng chứng</h2>
      {(simulated || payment?.simulation === true) && <strong className={financeShared2Class}>Mô phỏng</strong>}
      {payment?.network?.toLowerCase() === 'devnet' && <strong className="inline-block p-[4px_9px] [border-width:1px] border-solid border-cobalt text-cobalt text-[12px] font-[900] [.finance-detail-page_&]:[border-width:1.5px] [.finance-detail-page_&]:border-solid [.finance-detail-page_&]:border-ink [.finance-detail-page_&]:text-ink [.finance-detail-page_&]:bg-cream [.finance-detail-page_&]:text-[13px] [.finance-detail-page_&]:leading-[1.4] [.finance-detail-page_&]:p-[4px_8px] [.finance-case-note_&]:m-[12px_5px_0_0]">DEVNET</strong>}
      <p>{simulated || payment?.simulation === true ? 'Bản ghi mô phỏng không xác nhận chuyển khoản ngân hàng thật.' : 'Trạng thái hiển thị theo bằng chứng Marketplace đã trả về.'}</p>
      <p>{financialCopy.taxVsCertificate}</p>
    </section>
  </aside>;
}

function TechnicalEvidence({ payment, tax }: { payment: JobPaymentStatus; tax: TaxRecord | null }) {
  const groups: { title: string; entries: [string, string | null | undefined][]; explorer?: string | null }[] = [
    { title: 'Checkout', entries: [['Checkout ID', payment.checkoutOrderId]] },
    { title: 'Mock on-ramp', entries: [['Purchase ID', payment.onRampPurchaseId],
      ['Chữ ký on-ramp', payment.onRampTransactionSignature], ['Receipt PDA', payment.onRampReceiptPda],
      ['Client public key', payment.onRampClientPublicKey]], explorer: payment.explorerUrl },
    { title: 'Tỷ giá và hóa đơn', entries: [['Rate ID', payment.rateId],
      ['Chữ ký tỷ giá', payment.rateTransactionSignature], ['Rate PDA', payment.rateSnapshotPda],
      ['Invoice ID', payment.invoiceId], ['Invoice PDA', payment.invoicePda],
      ['Chữ ký hóa đơn', payment.invoiceTransactionSignature]] },
    { title: 'Thanh toán trên chuỗi', entries: [['Chữ ký thanh toán', payment.paymentTransactionSignature],
      ['Payment mint', payment.paymentMint], ['Freelancer public key', payment.freelancerPublicKey]],
      explorer: payment.paymentExplorerUrl },
    { title: 'Rút trên chuỗi', entries: [['Withdrawal ID', payment.withdrawalId],
      ['Withdrawal PDA', payment.withdrawalPda], ['Chữ ký rút', payment.withdrawalTransactionSignature],
      ['Treasury public key', payment.treasuryPublicKey], ['Treasury USDC ATA', payment.treasuryUsdcAta]],
      explorer: payment.withdrawalExplorerUrl },
    { title: 'Hoàn tất mô phỏng và thuế', entries: [['Off-ramp reference', payment.offRampReference],
      ['Chữ ký hoàn tất', payment.offRampCompletionSignature], ['Tax record ID', tax?.id],
      ['MISA certificate ID', tax?.misaCertificateId]],
      explorer: payment.offRampCompletionExplorerUrl },
  ];
  return <details className={technicalEvidenceClass}>
    <summary>Bằng chứng kỹ thuật · ID, chữ ký và địa chỉ</summary>
    <div className="grid grid-cols-2 gap-[24px_34px] p-[8px_0_24px] [&_section]:min-w-0 [&_section]:[border-top-width:1px] [&_section]:[border-top-style:solid] [&_section]:border-t-line [&_section]:pt-[10px] [&_h3]:m-[0_0_8px] [&_h3]:text-[17px] [&_dl]:m-0 [&_dl>div]:p-[6px_0] [&_dt]:text-soft-ink [&_dt]:text-[12px] [&_dt]:font-[800] [&_dd]:m-[2px_0_0] [&_dd]:wrap-anywhere [&_dd]:text-[12px] [&_a]:inline-block [&_a]:mt-[10px] [&_a]:text-[13px] [&_a]:font-[850] upto-600:grid-cols-[1fr]">{groups.map(group => {
      const entries = group.entries.filter((entry): entry is [string, string] => !!entry[1]);
      const explorer = safeExplorerUrl(group.explorer, payment.network);
      if (entries.length === 0 && !explorer) return null;
      return <section key={group.title}><h3>{group.title}</h3><dl>{entries.map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd><code>{value}</code></dd></div>)}</dl>
        {explorer && <a href={explorer} target="_blank" rel="noopener noreferrer">
          Xem giao dịch này trên Solana Explorer · DEVNET ↗</a>}</section>;
    })}</div>
  </details>;
}

function ContractEvidence({ initialJob }: { initialJob: Job }) {
  const [job, setJob] = useState(initialJob);
  const [record, setRecord] = useState<ContractFinance>({ settlement: null, cancellation: null, error: '' });
  const [funding, setFunding] = useState<FundingResponse | null>(null);
  const [fundingError, setFundingError] = useState('');
  const [tax, setTax] = useState<TaxRecord | null>(null);
  const [taxError, setTaxError] = useState('');
  const [payment, setPayment] = useState<JobPaymentStatus | null>(null);
  const [paymentError, setPaymentError] = useState('');
  const [payout, setPayout] = useState<AvalanchePayoutView | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    setBusy(true);
    async function read() {
      const current = attempt || tick ? await api.job(initialJob.id) : initialJob;
      const contract = current.contract!;
      const financial = await readContractFinance(current);
      const [nextFunding, nextTax] = await Promise.all([
        contract.milestoneId ? api.funding(contract.id, contract.milestoneId)
          .then(data => ({ data, error: '' }), cause => ({ data: null, error: message(cause) }))
          : Promise.resolve({ data: null, error: '' }),
        financial.settlement || releaseOwned(current) ? api.taxRecordForJob(current.id).then(data => ({ data, error: '' }), cause => ({ data: null,
          error: missingTax(cause) ? '' : message(cause) })) : Promise.resolve({ data: null, error: '' }),
      ]);
      // The legacy projection supplies downstream amounts/bank evidence, never release/refund proof.
      const nextPayment = current.checkoutOrderId && (financial.settlement || releaseOwned(current))
        ? await api.paymentStatus(current.id).then(data => ({ data, error: '' }), cause => ({ data: null, error: message(cause) }))
        : { data: null, error: '' };
      // Avalanche rail (2026-11-21): the freelancer's own VND payout request (mock partner), if any; read-only here.
      const nextPayout = avalancheReleased(current)
        ? await api.avalanchePayout(contract.id).catch(() => null) : null;
      if (!active) return;
      setJob(current);
      setPayout(nextPayout);
      setRecord(previous => ({ ...financial,
        settlement: financial.settlement ?? (financial.error ? previous.settlement : null),
        cancellation: financial.cancellation ?? (financial.error ? previous.cancellation : null) }));
      setFunding(previous => nextFunding.error ? previous : nextFunding.data); setFundingError(nextFunding.error);
      setTax(previous => nextTax.error ? previous : nextTax.data); setTaxError(nextTax.error);
      setPayment(previous => nextPayment.error ? previous : nextPayment.data); setPaymentError(nextPayment.error);
    }
    read().catch(cause => { if (active) setRecord(previous => ({ ...previous, error: message(cause) })); })
      .finally(() => { if (active) { setReady(true); setBusy(false); } });
    return () => { active = false; };
  }, [initialJob, attempt, tick]);
  useEffect(() => {
    if (!ready || busy || !contractFinanceNeedsRefresh(job, record, tax, payout)) return;
    const refreshVisible = () => { if (document.visibilityState !== 'hidden') setTick(value => value + 1); };
    const timer = window.setTimeout(refreshVisible, 30000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', refreshVisible); };
  }, [ready, busy, job, record, tax, payout, tick, attempt]);
  const { settlement, cancellation } = record;
  const refreshed = () => setAttempt(value => value + 1);
  const stages = contractMoneyStages(job, record, funding, tax, fundingError, taxError, payout);
  const simulated = !!(settlement?.simulation || cancellation?.simulation || funding?.simulation);
  const technicalFacts = [
    { label: 'Tham chiếu giải ngân', value: settlement?.releaseReference },
    { label: 'Tham chiếu hoàn tiền', value: cancellation?.refundReference },
    { label: 'Tham chiếu trên chuỗi', value: settlement?.onChainReference },
    { label: 'Tham chiếu chi trả VND', value: settlement?.offRampReference },
    { label: 'Tham chiếu chứng từ', value: settlement?.taxReference },
    { label: 'Lỗi giải ngân', value: settlement?.lastError },
    { label: 'Lỗi trên chuỗi', value: settlement?.onChainError },
    { label: 'Lỗi VND', value: settlement?.offRampError },
    { label: 'Lỗi thuế', value: settlement?.taxError },
    { label: 'Lỗi hoàn tiền', value: cancellation?.lastError },
    { label: 'Lỗi bản ghi chi trả', value: paymentError },
  ].filter(fact => fact.value);
  return <>
    {!ready && <StatePanel kind="loading" title="Đang đối chiếu hồ sơ hợp đồng" body="Đọc nạp tiền, giải ngân và đề nghị hủy từ Marketplace." />}
    {ready && <>
      <FinanceJobStatement job={job} payment={paymentError ? null : payment} tax={taxError ? null : tax} record={record} simulated={simulated} />
      <div className="grid grid-cols-[minmax(0,_2.15fr)_minmax(300px,_1fr)] gap-7 [align-items:start]">
      <div className="min-w-0"><MoneySpine stages={stages} contract />
        {record.error && <StatePanel kind="error" title="Chưa thể đối chiếu đầy đủ" body={record.error + ' Bằng chứng đã đọc được giữ lại; đối chiếu lại để cập nhật.'} />}
        {fundingError && <p role="alert">Không thể cập nhật funding: {fundingError}</p>}
        {paymentError && <p className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]" role="alert">Chưa thể cập nhật bằng chứng chi trả: {paymentError}</p>}
        {cancellation && <section className="cancellation-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Đề nghị hủy và hoàn tiền">
          <SectionHeading title={cancellationLabel(cancellation.cancellationStatus)} />
          <p>{cancellation.cancellationStatus === 'REQUESTED' ? 'Đề nghị đang chờ quyết định; công việc tiếp tục, chưa có hủy cuối cùng.' :
            cancellation.cancellationStatus === 'REJECTED' ? 'Đề nghị bị từ chối; công việc tiếp tục, không có hoàn tiền từ đề nghị này.' :
            cancellation.refundStatus === 'SUCCEEDED' ? cancellation.simulation ? financialCopy.refundSimulation : 'Marketplace đã xác nhận hoàn tiền. Không suy ra chuyển khoản ngân hàng từ bản ghi này.' :
            cancellation.cancellationStatus === 'REFUND_PENDING' ? 'Hoàn tiền chưa được xác nhận; chưa phải hủy và hoàn tiền cuối cùng.' : 'Hợp đồng đã hủy; không suy ra hoàn tiền nếu chưa có bản ghi.'}</p>
          <FactGrid facts={[{ label: 'Lý do', value: cancellation.reason || 'Chưa có lý do' },
            { label: 'Hoàn tiền', value: refundLabel(cancellation.refundStatus) },
            { label: 'Giá trị đề nghị', value: decimal(cancellation.amount) + ' ' + cancellation.currency },
            { label: 'Cập nhật đề nghị', value: stamp(cancellation.updatedAt) }]} />
        </section>}
        {settlement && <section className="settlement-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Xử lý sau giải ngân">
          <SectionHeading title="Dữ liệu hỗ trợ sau giải ngân" description="Lỗi ở chặng sau không đảo ngược giải ngân đã xác nhận." />
          <FactGrid facts={[
            ...(payment?.amountUsdcReceived != null && !paymentError ? [{ label: 'USDC theo bản ghi chi trả', value: usdc(payment.amountUsdcReceived) }] : []),
            ...(payment?.estimatedAmountVnd != null && !paymentError ? [{ label: 'VND dự kiến', value: vnd(payment.estimatedAmountVnd) }] : []),
            ...(payment?.payoutBankAccountNumber && !paymentError ? [{ label: 'Ngân hàng', value: (payment.payoutBankCode || '') + ' · ' + maskedBank(payment.payoutBankAccountNumber) }] : []),
          ]} />
        </section>}
        <EvidenceDisclosure summary="Tham chiếu và lỗi kỹ thuật">
          {technicalFacts.length ? <FactGrid facts={technicalFacts.map(fact => ({ label: fact.label, value: <code>{fact.value}</code> }))} />
            : <p className={metadataClass}>Chưa có tham chiếu kỹ thuật.</p>}
        </EvidenceDisclosure>
      </div>
      <FinancialCaseSummary job={job} payment={paymentError ? null : payment} stages={stages} tax={taxError ? null : tax}
        refresh={refreshed} busy={busy} stale={!!record.error} simulated={simulated}>
      <section className={'finance-statement finance-primary mt-[26px] p-[23px_0_28px] [border-top-width:4px] [border-top-style:solid] border-t-ink [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [&_h2]:max-w-[29ch] [&_h2]:m-[18px_0_10px] [&_h2]:text-[34px] [&_h2]:leading-[1.15] [&_h2]:tracking-[-.035em] [&>p]:max-w-[72ch] [&>p]:m-[0_0_22px] [&>p]:text-[16px] [.finance-detail-page_&]:p-[18px_20px] [.finance-detail-page_&]:m-0 [.finance-detail-page_&]:[border-top-width:1px] [.finance-detail-page_&]:[border-top-style:solid] [.finance-detail-page_&]:border-t-ink [.finance-detail-page_&]:[border-bottom-width:0] [.finance-detail-page_&]:[border-bottom-style:none] [.finance-detail-page_&]:border-b-[color:currentcolor] [:is(.finance-detail-page)_&_h2]:text-[19px] [.finance-detail-page_&>p]:text-[13px] [.finance-detail-page_&>p]:leading-[1.5] [.finance-detail-page_&>p]:mb-3 finance-primary-' + contractFinanceTone(job, record)} aria-label="Tiền chính của hợp đồng">
        <SectionHeading title={contractFinanceLabel(job, record)} aside={settlement?.simulation || cancellation?.simulation || funding?.simulation ? 'Mô phỏng' : undefined} />
        <p>{cancellation?.refundStatus === 'SUCCEEDED' && cancellation.simulation ? financialCopy.refundSimulation :
          settlement?.moneyStatus === 'SUCCEEDED' && settlement.simulation ? financialCopy.releaseSimulation :
          'Nạp tiền, giải ngân và hoàn tiền là ba bản ghi riêng. Bản ghi mô phỏng không xác nhận chuyển khoản ngân hàng thật.'}</p>
        <FactGrid facts={[
          { label: 'Giá trị hợp đồng', value: decimal(job.contract!.amount) + ' ' + job.contract!.currency },
          { label: 'Nạp tiền', value: funding ? fundingLabel(funding.fundingStatus) : avalancheFunded(job) ? avalancheFundedLabel : fundingError ? 'Chưa đọc được nạp tiền' : 'Chưa có bản ghi nạp tiền' },
          { label: 'Giải ngân', value: settlement ? settlementMoneyLabel(settlement.moneyStatus) : avalancheContract(job) && releaseOwned(job) ? avalancheReleaseLabel(job) : record.error ? 'Chưa xác minh giải ngân' : 'Chưa có bản ghi giải ngân' },
          { label: 'Hoàn tiền', value: cancellation ? refundLabel(cancellation.refundStatus) : record.error ? 'Chưa xác minh hoàn tiền' : refundLabel(null) },
        ]} />
      </section>
      <section className="finance-tax-callout flex justify-between items-center gap-[25px] mt-[25px] p-[22px_0] [border-top-width:2px] [border-top-style:solid] border-t-ink [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [&_h2]:m-[12px_0_8px] [&_h2]:text-[25px] [&_h2]:tracking-[-.03em] [&_p]:max-w-[70ch] [&_p]:m-0 [&_p]:text-[14px] upto-600:[align-items:start] upto-600:flex-col [.finance-detail-page_&]:block [.finance-detail-page_&]:m-0 [.finance-detail-page_&]:p-[18px_20px] [.finance-detail-page_&]:[border-top-width:1px] [.finance-detail-page_&]:[border-top-style:solid] [.finance-detail-page_&]:border-t-line [.finance-detail-page_&]:[border-bottom-width:0] [.finance-detail-page_&]:[border-bottom-style:none] [.finance-detail-page_&]:border-b-[color:currentcolor] [.finance-detail-page_&_h2]:m-[7px_0] [.finance-detail-page_&_h2]:text-[19px] [.finance-detail-page_&_p]:text-[13px] [.finance-detail-page_&_p]:leading-[1.5]" aria-label="Chứng từ thực tế">
        <div><h2>{tax ? tax.statusLabel || tax.status : taxError ? 'Chưa đọc được chứng từ' : settlement || releaseOwned(job) ? 'Chưa có chứng từ' : 'Chứng từ sau chi trả'}</h2>
          {taxError && <p role="alert">Chưa thể đọc chứng từ: {taxError}</p>}</div>
        <Link className={buttonSecondaryClass} to={tax ? '/finance/tax-records/' + encodeURIComponent(tax.id) : '/finance/tax-records'}>Xem chứng từ</Link>
      </section>
      </FinancialCaseSummary></div>
    </>}
  </>;
}

function EscrowFinanceEvidence({ job }: { job: Job }) {
  const contract = job.contract!;
  const [escrow, setEscrow] = useState<EscrowFundingView | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!contract.milestoneId) return;
    let active = true;
    setLoading(true);
    api.escrowFunding(contract.id, contract.milestoneId)
      .then(value => { if (active) { setEscrow(value); setError(''); } })
      .catch(cause => { if (active) setError(message(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [contract.id, contract.milestoneId, tick]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick(value => value + 1);
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);
  const cluster = import.meta.env.VITE_SOLANA_CLUSTER;
  const explorer = (signature: string | null) => signature && (cluster === 'devnet' || cluster === 'mainnet-beta')
    ? 'https://explorer.solana.com/tx/' + encodeURIComponent(signature) + (cluster === 'devnet' ? '?cluster=devnet' : '') : null;
  const signature = (label: string, value: string | null) => <div><dt>{label}</dt><dd>{value ? <><code>{value}</code>{explorer(value) && <a href={explorer(value)!} target="_blank" rel="noopener noreferrer"> Xem Solana Explorer ↗</a>}</> : 'Chưa có giao dịch'}</dd></div>;
  return <section className="settlement-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Tài chính ký quỹ Solana">
    <SectionHeading title="Escrow Solana" aside={cluster || 'Mạng chưa cấu hình'} />
    <p>Tiền được giữ trong vault Solana. Trạng thái giải ngân hoặc hoàn tiền chỉ được ghi nhận sau khi chain xác nhận.</p>
    {loading && <p role="status">Đang đối soát ký quỹ…</p>}
    {error && <p role="alert">{error}</p>}
    {escrow && <><FactGrid facts={[
      { label: 'Trạng thái chain', value: escrow.status },
      { label: 'Trạng thái quyết toán', value: escrow.settlementStatus },
      { label: 'Escrow PDA', value: escrow.escrowAddress },
      { label: 'Vault ATA', value: escrow.vaultAddress || 'Chưa xác minh' },
      { label: 'Số dư vault (base units)', value: escrow.vaultBalanceBaseUnits || 'Chưa xác minh' },
      { label: 'Token mint', value: escrow.mint || 'Chưa xác minh' },
      { label: 'Số tiền token', value: escrow.amountBaseUnits ? (Number(escrow.amountBaseUnits) / 1_000_000).toFixed(6) : 'Chưa xác minh' },
      { label: 'Hạn nghiệm thu trên chuỗi', value: escrow.reviewDueAt ? new Date(Number(escrow.reviewDueAt) * 1000).toLocaleString('vi-VN') : 'Chưa có' },
    ]} /><dl className={contractCancellationShared2Class}>{signature('Nạp tiền', escrow.fundSignature)}
      {signature('Giải ngân', escrow.releaseSignature)}{signature('Hoàn tiền', escrow.refundSignature)}
      {signature('Quyết định tranh chấp', escrow.resolutionSignature)}</dl></>}
    <button className={adminDisputesSharedClass} disabled={loading} onClick={() => setTick(value => value + 1)}>Đối soát lại</button>
  </section>;
}

function UnifiedFinanceEvidence({ job, user }: { job: Job; user: User }) {
  const contract = job.contract!;
  const [flow, setFlow] = useState<PaymentFlowTimeline | null>(null);
  const [loading, setLoading] = useState(true);
  const [build, setBuild] = useState<Awaited<ReturnType<typeof api.prepareUnifiedWithdrawal>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Kept apart from load errors so a timeline refresh does not hide why an action failed.
  const [actionError, setActionError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!contract.milestoneId) return;
    let active = true;
    setLoading(true);
    void api.paymentFlow(contract.id, contract.milestoneId).then(next => {
      if (active) { setFlow(next); setError(''); }
    }).catch(cause => { if (active) setError(message(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [contract.id, contract.milestoneId, tick]);
  useEffect(() => {
    if (!flow || ['CONFIRMED', 'FAILED'].includes(flow.steps.find(s => s.kind === 'VND_PAYOUT')?.status || '')
      || ['CONFIRMED', 'FAILED'].includes(flow.steps.find(s => s.kind === 'USD_REFUND')?.status || '')) return;
    const timer = window.setTimeout(() => setTick(value => value + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [flow, tick]);
  const status = (kind: string) => flow?.steps.find(step => step.kind === kind);
  const payout = status('USDC_RELEASE')?.status === 'CONFIRMED';
  const refund = status('USDC_REFUND')?.status === 'CONFIRMED';
  const permitted = payout ? user.id === job.freelancerId : refund && user.id === job.clientUserId;
  const withdrawal = status('WITHDRAWAL');
  const quotedGrossVnd = build?.kind === 'PAYOUT' ? Math.round(Number(build.grossUsdc) * Number(build.vndRate)) : null;
  const quotedFeeVnd = build?.kind === 'PAYOUT' ? Math.round(Number(build.feeUsdc) * Number(build.vndRate)) : null;
  const quotedTaxableVnd = quotedGrossVnd != null && quotedFeeVnd != null ? quotedGrossVnd - quotedFeeVnd : null;
  const quotedTaxVnd = quotedTaxableVnd != null && build ? quotedTaxableVnd - Number(build.payoutVnd) : null;
  async function prepare() {
    if (!contract.milestoneId || busy) return;
    setBusy(true); setActionError('');
    try { setBuild(await api.prepareUnifiedWithdrawal(contract.id, contract.milestoneId)); }
    catch (cause) { setActionError(message(cause)); setTick(value => value + 1); }
    finally { setBusy(false); }
  }
  async function sign() {
    if (!contract.milestoneId || !build || busy) return;
    setBusy(true); setActionError('');
    try {
      const connected = await connectSolanaWallet();
      if (connected.address !== build.wallet) throw new Error('Ví đang kết nối không khớp ví đã đăng ký.');
      const signed = await signEscrowTransaction(connected.wallet, build.transactionBase64);
      setFlow(await api.submitUnifiedWithdrawal(contract.id, contract.milestoneId,
        build.buildSessionId, signed));
      setBuild(null); setTick(value => value + 1);
    } catch (cause) { setActionError(message(cause)); setTick(value => value + 1); }
    finally { setBusy(false); }
  }
  return <section className="settlement-document min-w-0 py-6 px-0 [&>p]:max-w-[var(--content-measure)] [&>p]:wrap-anywhere" aria-label="Tiến trình thanh toán">
    <SectionHeading title="Thanh toán của công việc" />
    {error && <p role="alert" className={authSharedClass}>{error}</p>}
    {actionError && <p role="alert" className={authSharedClass}>{actionError}</p>}
    {loading && <p role="status" className="finance-loading-line inline-flex items-center gap-2"><span className={loadingSpinnerClass} aria-hidden="true" />Đang cập nhật tiến trình thanh toán…</p>}
    {flow && <>
      <p>Giá công việc: {flow.grossUsd} USD. Trong bản mô phỏng, 1 USD đổi thành 1 USDC; số VND được tính theo tỷ giá xác nhận khi rút tiền.</p>
      <PaymentJourney flow={flow} />
      {status('VND_PAYOUT')?.status === 'CONFIRMED' && <p>Chứng từ khấu trừ thuế được phát hành qua MISA sau khi đối tác xác nhận chi VND.{' '}
        <Link className={adminDisputesShared2Class} to="/finance/tax-records">Xem chứng từ thuế</Link></p>}
      {withdrawal?.payoutVnd && <p>Freelancer dự kiến thực nhận {vnd(withdrawal.payoutVnd)} sau phí dịch vụ và thuế.</p>}
      {permitted && withdrawal?.status !== 'CONFIRMED' && !withdrawal?.transactionSignature && !build &&
        <button className={buttonClass} disabled={busy} onClick={() => void prepare()}>
          {payout ? 'Xem số tiền sẽ nhận' : 'Xem khoản hoàn tiền'}
        </button>}
      {build && <div className={approvalConfirmClass} role="group" aria-label="Xác nhận nhận tiền">
        <p>{build.kind === 'PAYOUT'
          ? `Bạn sẽ thực nhận ${vnd(build.payoutVnd)} sau phí dịch vụ và thuế.`
          : `Bạn sẽ được hoàn ${flow.grossUsd} USD sau khi khoản hoàn được xác nhận.`}</p>
        {build.kind === 'PAYOUT' && <dl className="tax-facts grid m-0 mt-5 [&>div]:grid [&>div]:grid-cols-[minmax(180px,_.5fr)_minmax(0,_1fr)] [&>div]:gap-5 [&>div]:p-[10px_0] [&>div]:[border-bottom-width:1px] [&>div]:[border-bottom-style:solid] [&>div]:border-b-line [&_dt]:text-soft-ink [&_dt]:text-[13px] [&_dt]:font-[850] [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:text-[14px] [&_dd]:font-[750] upto-600:[&>div]:grid-cols-[1fr] upto-600:[&>div]:gap-[2px] [.tax-page_&]:[border-top-width:2px] [.tax-page_&]:[border-top-style:solid] [.tax-page_&]:border-t-ink [.tax-page_&>div]:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] [.tax-page_&>div]:p-[13px_0] [.tax-page_&>div]:gap-5 [.tax-page_&_dt]:text-[15px] [.tax-page_&_dt]:leading-[1.45] [.tax-page_&_dt]:font-[500] [.tax-page_&_dd]:text-[16px] [.tax-page_&_dd]:leading-[1.45] [.tax-page_&_dd]:font-[650] [.tax-page_&_dd]:wrap-anywhere">
          <div><dt>Tỷ giá đã xác nhận</dt><dd>1 USDC = {vnd(build.vndRate)}</dd></div>
          <div><dt>Giá trị quy đổi</dt><dd>{vnd(quotedGrossVnd)}</dd></div>
          <div><dt>Phí dịch vụ</dt><dd>{vnd(quotedFeeVnd)}</dd></div>
          <div><dt>Số tiền tính thuế sau phí</dt><dd>{vnd(quotedTaxableVnd)}</dd></div>
          <div><dt>Thuế được giữ lại</dt><dd>{vnd(quotedTaxVnd)}</dd></div>
          <div><dt>Tiền thực nhận</dt><dd>{vnd(build.payoutVnd)}</dd></div>
        </dl>}
        <button className={buttonClass} disabled={busy} onClick={() => void sign()}>{build.kind === 'PAYOUT' ? 'Xác nhận nhận tiền' : 'Xác nhận hoàn tiền'}</button>
        <button className={buttonSecondaryClass} disabled={busy} onClick={() => setBuild(null)}>Hủy</button>
      </div>}
      <button className={adminDisputesSharedClass} disabled={busy} onClick={() => setTick(value => value + 1)}>Làm mới trạng thái</button>
    </>}
  </section>;
}

function JobEvidence({ jobId, user }: { jobId: string; user: User }) {
  const [job, setJob] = useState<Job | null>(null);
  const [payment, setPayment] = useState<JobPaymentStatus | null>(null);
  const [tax, setTax] = useState<TaxRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobError, setJobError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [taxError, setTaxError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pollTick, setPollTick] = useState(0);

  useEffect(() => {
    let active = true;
    setJobError('');
    setPaymentError('');
    setTaxError('');
    api.job(jobId).then(async currentJob => {
      if (!active) return;
      setJob(currentJob);
      if (currentJob.contract) {
        setPayment(null); setTax(null); setLoading(false); return;
      }
      const results = await Promise.allSettled([Promise.resolve(currentJob), api.paymentStatus(jobId), api.taxRecordForJob(jobId)]);
      if (!active) return;
      const [jobResult, paymentResult, taxResult] = results;
      if (jobResult.status === 'fulfilled') setJob(jobResult.value);
      else setJobError(message(jobResult.reason));
      if (paymentResult.status === 'fulfilled') setPayment(paymentResult.value);
      else { setPayment(null); setPaymentError(message(paymentResult.reason)); }
      if (taxResult.status === 'fulfilled') setTax(taxResult.value);
      else if (missingTax(taxResult.reason)) setTax(null);
      else { setTax(null); setTaxError(message(taxResult.reason)); }
      setLoading(false);
    }).catch(cause => { if (active) { setJobError(message(cause)); setLoading(false); } });
    return () => { active = false; };
  }, [jobId, attempt]);

  useEffect(() => {
    if (!payment || paymentError || paymentTerminal(payment)) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      if (document.visibilityState === 'hidden') {
        if (active) setPollTick(value => value + 1);
        return;
      }
      const [nextPayment, nextTax] = await Promise.allSettled([api.paymentStatus(jobId), api.taxRecordForJob(jobId)]);
      if (!active) return;
      if (nextPayment.status === 'fulfilled') setPayment(nextPayment.value);
      else { setPayment(null); setPaymentError(message(nextPayment.reason)); }
      if (nextTax.status === 'fulfilled') { setTax(nextTax.value); setTaxError(''); }
      else if (missingTax(nextTax.reason)) { setTax(null); setTaxError(''); }
      else { setTax(null); setTaxError(message(nextTax.reason)); }
      setPollTick(value => value + 1);
    }, POLL_MS);
    return () => { active = false; window.clearTimeout(timer); };
  }, [payment, paymentError, jobId, pollTick]);

  const retry = () => setAttempt(value => value + 1);
  if (loading && !job) return <StatePanel kind="loading" title="Đang tải bằng chứng thanh toán"
    body="Đang đối chiếu trạng thái tài chính của công việc từ Marketplace." />;
  if (!job || jobError) return <StatePanel kind="error" title="Không thể tải công việc" body={jobError}
    action={{ label: 'Thử lại', onClick: retry }} />;
  const participant = user.userType === 'CLIENT' ? job.clientUserId === user.id : job.freelancerId === user.id;
  if (!participant) return <StatePanel kind="error" title="Không có quyền xem"
    body="Bằng chứng tài chính chỉ dành cho người tham gia công việc này." />;
  const stages = payment ? legacyMoneyStages(job, payment, tax) : [];
  if (taxError && stages.length) stages[4] = { ...stages[4], tone: 'error', status: 'Chưa đọc được chứng từ', error: taxError };
  return <article className="finance-detail-page min-w-0">
    <PageHeading eyebrow={user.userType === 'CLIENT' ? 'Client / Thanh toán' : 'Freelancer / Thu nhập'}
      title={<><span className="relative inline-block">Chi tiết <RoughBurst className="finance-detail-rays [.finance-detail-page_&]:absolute [.finance-detail-page_&]:max-w-[none] top-[-13px] -left-5 [transform:rotate(-25deg)]" size={35} accent="vermilion" seedKey="finance-detail:left" /></span>
        <span className="finance-detail-title-emphasis relative inline-block text-vermilion ml-[.15em]">hồ sơ tiền.<RoughUnderline size={230} seedKey="finance-detail:underline" />
          <RoughBurst className="finance-detail-rays [.finance-detail-page_&]:absolute [.finance-detail-page_&]:max-w-[none] bottom-2 -right-9 [transform:rotate(100deg)]" size={35} accent="ink" seedKey="finance-detail:right" /></span></>}
      description={user.userType === 'FREELANCER'
        ? 'Theo dõi giải ngân, chi trả và chứng từ của công việc này.'
        : 'Theo dõi dòng tiền của một công việc, từ thanh toán đến chứng từ thuế.'} />
    <div className="finance-detail-back m-[2px_0_22px] [&_a]:inline-flex [&_a]:items-center [&_a]:gap-3 [&_a]:text-[16px] [&_a]:font-[750] [&_a]:[text-underline-offset:5px]"><Link to="/finance"><ArrowLeft size={22} aria-hidden="true" />
      {user.userType === 'FREELANCER' ? 'Lịch sử thu nhập' : 'Danh sách thanh toán'}</Link></div>
    {job.contract?.paymentRail === 'SOLANA_ESCROW' && <EscrowFinanceEvidence job={job} />}
    {job.contract?.paymentRail === 'UNIFIED_USDC_PAYOUT' && <UnifiedFinanceEvidence job={job} user={user} />}
    {job.contract && job.contract.paymentRail !== 'SOLANA_ESCROW'
      && job.contract.paymentRail !== 'UNIFIED_USDC_PAYOUT' && <ContractEvidence initialJob={job} />}
    {!payment && !job.contract && <StatePanel kind="error" title="Chưa thể đọc trạng thái thanh toán"
      body={paymentError || 'Marketplace chưa trả dữ liệu.'} action={{ label: 'Tải lại', onClick: retry }} />}
    {payment && <>
      <FinanceJobStatement job={job} payment={payment} tax={tax} />
      <div className="grid grid-cols-[minmax(0,_2.15fr)_minmax(300px,_1fr)] gap-7 [align-items:start]"><div className="min-w-0">
      <MoneySpine stages={stages} />
      {taxError && <p className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]" role="alert">Chưa thể đọc chứng từ: {taxError}</p>}
      <TechnicalEvidence payment={payment} tax={tax} />
      <details className="finance-support p-[24px_0_8px] [border-top-width:2px] [border-top-style:solid] border-t-ink [&_h2]:m-[0_0_16px] [&_h2]:text-[26px] [&_h2]:tracking-[-.03em] [&_dl]:grid [&_dl]:m-0 [&_dl>div]:grid [&_dl>div]:grid-cols-[minmax(180px,_.5fr)_minmax(0,_1fr)] [&_dl>div]:gap-5 [&_dl>div]:p-[10px_0] [&_dl>div]:[border-bottom-width:1px] [&_dl>div]:[border-bottom-style:solid] [&_dl>div]:border-b-line [&_dt]:text-soft-ink [&_dt]:text-[13px] [&_dt]:font-[850] [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:text-[14px] [&_dd]:font-[750] upto-600:[&_dl>div]:grid-cols-[1fr] upto-600:[&_dl>div]:gap-[2px] [.finance-detail-page_&]:[border-width:1px] [.finance-detail-page_&]:border-solid [.finance-detail-page_&]:border-line [.finance-detail-page_&]:p-[0_16px] [.finance-detail-page_&]:m-[16px_0_0_60px] [.finance-detail-page_&>summary]:text-[15px] [.finance-detail-page_&>summary]:font-[650] [.finance-detail-page_&>summary]:p-[14px_0] [.finance-detail-page_&>summary]:cursor-pointer" aria-label="Chi tiết chi trả">
        <summary>Dữ liệu chi trả & tỷ giá</summary>
        <dl>
          <div><dt>Checkout Client</dt><dd>{checkoutLabel(payment.checkoutOrderStatus)}</dd></div>
          <div><dt>Thanh toán trên chuỗi</dt><dd>{clientPaymentLabel(payment.clientPaymentStatus)}
            {payment.network?.toLowerCase() === 'devnet' && ' · DEVNET'}</dd></div>
          <div><dt>Chi trả VND</dt><dd>{offRampLabel(payment.offRampStatus)}</dd></div>
          <div><dt>VND trước phí off-ramp</dt><dd>{vnd(payment.amountVndBeforeOffRampFee)}</dd></div>
          <div><dt>Phí off-ramp</dt><dd>{vnd(payment.offRampFeeVnd)}</dd></div>
          <div><dt>Nguồn tỷ giá USDC/VND</dt><dd>{rateSource(payment.usdcToVndRateSource)}
            {payment.usdcToVndRate != null && ' · ' + decimal(payment.usdcToVndRate, 4)}</dd></div>
          <div><dt>Điểm đến ngân hàng</dt><dd>{payment.payoutBankCode || 'Chưa có ngân hàng'} · {maskedBank(payment.payoutBankAccountNumber)}</dd></div>
          <div><dt>Thu nhập chịu thuế</dt><dd>{vnd(payment.taxableAmountVnd)}</dd></div>
          <div><dt>Xuất chứng từ theo job</dt><dd>{exportLabel(payment.taxExportStatus)}</dd></div>
          <div><dt>Ngày mô phỏng chi trả</dt><dd>{stamp(payment.simulatedPayoutAt)}</dd></div>
          <div><dt>Ngày hoàn tất bản ghi</dt><dd>{stamp(payment.offRampCompletedAt)}</dd></div>
        </dl>
      </details>
      </div><FinancialCaseSummary job={job} payment={payment} stages={stages} tax={tax} refresh={retry}>
      <section className="finance-tax-callout flex justify-between items-center gap-[25px] mt-[25px] p-[22px_0] [border-top-width:2px] [border-top-style:solid] border-t-ink [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [&_h2]:m-[12px_0_8px] [&_h2]:text-[25px] [&_h2]:tracking-[-.03em] [&_p]:max-w-[70ch] [&_p]:m-0 [&_p]:text-[14px] upto-600:[align-items:start] upto-600:flex-col [.finance-detail-page_&]:block [.finance-detail-page_&]:m-0 [.finance-detail-page_&]:p-[18px_20px] [.finance-detail-page_&]:[border-top-width:1px] [.finance-detail-page_&]:[border-top-style:solid] [.finance-detail-page_&]:border-t-line [.finance-detail-page_&]:[border-bottom-width:0] [.finance-detail-page_&]:[border-bottom-style:none] [.finance-detail-page_&]:border-b-[color:currentcolor] [.finance-detail-page_&_h2]:m-[7px_0] [.finance-detail-page_&_h2]:text-[19px] [.finance-detail-page_&_p]:text-[13px] [.finance-detail-page_&_p]:leading-[1.5]" aria-label="Chứng từ thuế">
        <div><span className="inline-block p-[4px_8px] bg-mint text-[12px] font-[900] [.tax-page_&]:text-[13px] [.tax-page_&]:leading-[1.4] [.tax-page_&]:font-[700]">Chứng từ thuế</span>
          <h2>{tax ? tax.statusLabel || tax.status : taxError ? 'Chưa đọc được chứng từ' : 'Chưa có chứng từ'}</h2>
          <p>{tax ? 'Trạng thái chứng từ được trả về từ Marketplace/MISA.' : taxError ? 'Marketplace chưa trả được bằng chứng chứng từ.' :
            'Không có bản ghi chứng từ cho công việc này; điều đó không xác nhận miễn thuế.'}</p></div>
      </section>
      </FinancialCaseSummary></div>
    </>}
  </article>;
}

export function FinanceHome({ user }: { user: User }) {
  const [params] = useSearchParams();
  const jobId = params.get('jobId');
  return jobId ? <JobEvidence key={jobId} jobId={jobId} user={user} /> : <FinanceList user={user} />;
}

function TaxStatus({ record }: { record: TaxRecord }) {
  const { tone, label } = taxPresentation(record);
  const Icon = tone === 'accepted' ? CircleCheck : tone === 'error' || tone === 'attention' ? CircleAlert : tone === 'closed' ? FileText : Clock3;
  return <span className={'tax-status inline-flex items-center gap-[9px] min-h-11 p-[9px_12px] [border-width:2px] border-solid border-ink bg-[color:var(--tax-surface)] text-ink text-[16px] font-[800] leading-[1.4] [&_svg]:shrink-0 [.tax-page_.tax-statement_&]:text-[19px] [.tax-page_.tax-statement_&]:min-h-12 upto-1100:p-2 upto-1100:text-[15px] ' + taxToneClasses[tone]}><Icon size={20} aria-hidden="true" />{label}</span>;
}

function TaxHeading({ detail = false }: { detail?: boolean }) {
  return <PageHeading eyebrow="Tài chính / Chứng từ thuế"
    title={<>{detail ? 'Hồ sơ' : 'Chứng từ'} <span className="tax-title-emphasis relative inline-block text-vermilion">{detail ? 'chứng từ.' : 'theo công việc.'}<RoughUnderline /></span></>}
    description={detail ? 'Đối chiếu số liệu thuế, trạng thái chứng từ và bằng chứng từ Marketplace.'
      : 'Theo dõi từng hồ sơ thuế. Kết quả xuất sang MISA và trạng thái cơ quan thuế được ghi nhận riêng.'} />;
}

export function TaxRecordsPage() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<TaxRecord> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.taxRecords(page).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(message(cause)); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, attempt]);
  return <article className="tax-page tax-ledger-page min-w-0">
    <TaxHeading />
    <FinanceNav />
    {loading && <StatePanel kind="loading" title="Đang tải chứng từ" body="Marketplace đang trả danh sách chứng từ của tài khoản." />}
    {!loading && error && <StatePanel kind="error" title="Không thể tải chứng từ" body={error}
      action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />}
    {!loading && !error && result && <>
      {result.data.length === 0 ? <StatePanel kind="empty" title="Chưa có chứng từ trên trang này"
        body="Chưa có bản ghi chứng từ trên trang này. Điều đó không xác nhận công việc được miễn thuế." /> :
        <section aria-label="Sổ chứng từ thuế"><header className="flex items-baseline justify-between gap-5 m-[32px_0_18px] [&_h2]:text-[27px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:m-0 [&>span]:text-[15px] [&>span]:text-soft-ink"><h2>Sổ chứng từ thuế</h2><span>{result.data.length} hồ sơ trên trang này</span></header>
        <div className="grid grid-cols-[minmax(0,_1.9fr)_minmax(0,_1.15fr)_minmax(170px,_.9fr)_140px] gap-[22px] items-center p-[14px_20px] [border-width:2px] border-solid border-ink [border-bottom-width:3px] bg-pale-mint text-[15px] font-[750] upto-1100:grid-cols-[minmax(0,_1.65fr)_minmax(0,_1.1fr)_minmax(145px,_.9fr)_124px] upto-1100:gap-4" aria-hidden="true"><span>Công việc / chứng từ</span><span>Trạng thái chứng từ</span><span>Thu nhập chịu thuế</span><span>Hồ sơ</span></div>
        <div className="mt-[18px] [border-top-width:2px] [border-top-style:solid] border-t-ink [.tax-page_&]:m-0 [.tax-page_&]:[border-width:0] [.tax-page_&]:border-none [.tax-page_&]:border-[color:currentcolor]">{result.data.map(record => <article key={record.id} className={'tax-list-row [&>div]:min-w-0 [&_h2]:m-[9px_0] [&_h2]:text-[22px] [&_h2]:leading-[1.2] [&_h2]:tracking-[-.03em] [&_h2]:wrap-anywhere [&_strong]:block [&_strong]:text-[15px] [&_strong]:leading-[1.35] grid grid-cols-[minmax(250px,_1.6fr)_minmax(180px,_1fr)_minmax(160px,_.8fr)_auto] gap-5 items-center p-[20px_0] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line [&>div:first-child>span:last-child]:text-[13px] upto-900:grid-cols-2 upto-600:grid-cols-[1fr] [.tax-page_&]:grid [.tax-page_&]:grid-cols-[minmax(0,_1.9fr)_minmax(0,_1.15fr)_minmax(170px,_.9fr)_140px] [.tax-page_&]:gap-[22px] [.tax-page_&]:items-center [.tax-page_&]:relative [.tax-page_&]:p-[26px_20px] [.tax-page_&]:[border-bottom-width:1.5px] [.tax-page_&]:[border-bottom-style:solid] [.tax-page_&]:border-b-ink [.tax-page_&::before]:[content:""] [.tax-page_&::before]:absolute [.tax-page_&::before]:left-0 [.tax-page_&::before]:top-5 [.tax-page_&::before]:bottom-5 [.tax-page_&::before]:w-2 [.tax-page_&::before]:bg-[color:var(--tax-state)] [.tax-page_&_h2]:m-[7px_0_9px] [.tax-page_&_h2]:text-[24px] [.tax-page_&_h2]:leading-[1.25] [.tax-page_&_h2]:font-[800] [.tax-page_&_h2]:tracking-[-.025em] [.tax-page_&_h2]:wrap-anywhere [&_h2_a]:[text-decoration:none] [&_h2_a:hover]:[text-decoration:underline] [&_h2_a:hover]:[text-underline-offset:4px] upto-1100:[.tax-page_&]:grid-cols-[minmax(0,_1.65fr)_minmax(0,_1.1fr)_minmax(145px,_.9fr)_124px] upto-1100:[.tax-page_&]:gap-4 upto-1100:[.tax-page_&_h2]:text-[20px] ' + taxToneClasses[taxPresentation(record).tone]}>
          <div className="grid grid-cols-[72px_minmax(0,_1fr)] gap-[18px] items-center min-w-0 upto-1100:grid-cols-[60px_minmax(0,_1fr)] upto-1100:gap-3"><span className="relative isolate grid [place-items:center] w-16 h-19 bg-cream [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] [transform:rotate(-2deg)] [&::before]:[content:''] [&::before]:absolute [&::before]:w-[30px] [&::before]:h-[9px] [&::before]:bg-[color:var(--tax-state)] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:top-[-6px] [&::before]:[transform:rotate(4deg)] [&::after]:[content:''] [&::after]:absolute [&::after]:z-[-1] [:is(&)::after]:inset-[5px_-6px_-5px_6px] [:is(&)::after]:[border-width:1.5px] [&::after]:border-solid [&::after]:border-ink [:is(&)::after]:bg-cream [:is(&)::after]:[transform:rotate(6deg)] upto-1100:w-13 upto-1100:h-16 upto-1100:[&_svg]:w-9 upto-1100:[&_svg]:h-9 motion-reduce:[transform:none] motion-reduce:[:is(&)::before]:[transform:none] motion-reduce:[:is(&)::after]:[transform:none]" aria-hidden="true"><FileText size={42} /></span><div><span className="inline-block p-[4px_8px] bg-mint text-[12px] font-[900] [.tax-page_&]:text-[13px] [.tax-page_&]:leading-[1.4] [.tax-page_&]:font-[700]">Hồ sơ thuế / công việc</span>
            <h2><Link to={'/finance/tax-records/' + record.id}>{record.jobTitle || 'Công việc ' + record.jobId.slice(0, 8)}</Link></h2>
            <span className="block text-[14px] leading-[1.5] text-soft-ink wrap-anywhere">Tạo {date(record.createdAt)}</span>
            {record.certificateNumber && <span className="block text-[14px] leading-[1.5] text-soft-ink wrap-anywhere mt-1">Số chứng từ: {record.certificateNumber}</span>}</div></div>
          <div className="min-w-0"><TaxStatus record={record} /></div>
          <div className="min-w-0 [.tax-page_&_strong]:text-[25px] [.tax-page_&_strong]:leading-[1.3] [.tax-page_&_strong]:font-[850] [.tax-page_&_strong]:[font-variant-numeric:tabular-nums] [.tax-page_&_strong]:wrap-anywhere upto-1100:[.tax-page_&_strong]:text-[22px]"><span className="block mb-2 text-soft-ink text-label leading-[1.4] font-[650] tracking-[.02em] [.tax-list-row_&]:text-soft-ink [.tax-page_&]:text-[14px] [.tax-page_&]:leading-[1.4]">Thu nhập chịu thuế</span><strong>{vnd(record.taxableIncomeVnd)}</strong></div>
          <Link className="inline-flex items-center justify-between gap-2 [border-width:2px] border-solid border-ink [box-shadow:2px_2px_0_var(--color-ink)] bg-cream p-[10px] text-[15px] font-[750] [text-decoration:none] [transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [&_svg]:shrink-0 [&:hover]:[transform:translate(-1px,_-1px)] [&:hover]:[box-shadow:3px_3px_0_var(--color-ink)] motion-reduce:[transform:none] motion-reduce:[transition:none] motion-reduce:[&:hover]:[transform:none] motion-reduce:[&:hover]:[transition:none]" to={'/finance/tax-records/' + record.id}>Xem chi tiết <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </article>)}</div></section>}
      <nav className={paginationClass} aria-label="Phân trang chứng từ"><span>{result.totalElements} chứng từ · Trang {result.totalPages ? page + 1 : 0}/{result.totalPages}</span>
        <div><button className={buttonSecondaryClass} disabled={page <= 0} onClick={() => setPage(page - 1)}>Trang trước</button>
          <button className={buttonSecondaryClass} disabled={page >= result.totalPages - 1} onClick={() => setPage(page + 1)}>Trang sau</button></div></nav>
    </>}
  </article>;
}

export function TaxRecordDetail() {
  const { taxRecordId } = useParams();
  const [record, setRecord] = useState<TaxRecord | null>(null);
  const [payment, setPayment] = useState<JobPaymentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [unifiedPaid, setUnifiedPaid] = useState(false);
  const [unifiedFlow, setUnifiedFlow] = useState<PaymentFlowTimeline | null>(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!taxRecordId) return;
    let active = true;
    setLoading(true);
    setError('');
    setPayment(null);
    setUnifiedFlow(null);
    api.taxRecord(taxRecordId).then(async data => {
      if (!active) return;
      setRecord(data);
      try {
        if (data.rateSource === 'LOCKED_PAYOUT_QUOTE') {
          // Unified rail: the payout is the partner-confirmed VND_PAYOUT step, not the P06 payment status.
          const job = await api.job(data.jobId);
          const flow = job.contract?.milestoneId ? await api.paymentFlow(job.contract.id, job.contract.milestoneId) : null;
          const paid = flow?.steps.find(step => step.kind === 'VND_PAYOUT')?.status === 'CONFIRMED';
          if (active) { setUnifiedPaid(paid); setUnifiedFlow(flow); setPayment(null); setPaymentError(paid ? '' : 'Đối tác chưa xác nhận chi VND.'); }
        } else {
          const result = await api.paymentStatus(data.jobId);
          if (active) { setUnifiedPaid(false); setUnifiedFlow(null); setPayment(result); setPaymentError(''); }
        }
      } catch (cause) {
        if (active) { setPayment(null); setUnifiedPaid(false); setUnifiedFlow(null); setPaymentError(message(cause)); }
      }
      if (active) setLoading(false);
    }, cause => { if (active) { setRecord(null); setError(message(cause)); setLoading(false); } });
    return () => { active = false; };
  }, [taxRecordId, attempt]);

  const act = useCallback(async (operation: 'sync' | 'retry') => {
    if (!record || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const updated = operation === 'sync' ? await api.syncTaxRecord(record.id) : await api.retryTaxExport(record.id);
      setRecord(updated);
      setNotice(operation === 'sync' ? 'Đã đồng bộ trạng thái từ Marketplace.' : 'Đã gửi yêu cầu lập lại chứng từ.');
    } catch (cause) {
      setActionError(message(cause));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [record]);

  const download = useCallback(async (format: 'pdf' | 'xml') => {
    if (!record || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError('');
    try {
      const blob = await api.downloadTaxFile(record.id, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'chung-tu-khau-tru-' + record.id + '.' + format;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (cause) {
      setActionError(message(cause));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [record]);

  if (loading && !record) return <StatePanel kind="loading" title="Đang tải chứng từ" body="Đang đối chiếu bản ghi thuế từ Marketplace." />;
  if (!record) return <StatePanel kind="error" title="Không thể tải chứng từ" body={error || 'Không có bản ghi.'}
    action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />;
  const confirmedPayout = unifiedFlow?.steps.find(step => step.kind === 'VND_PAYOUT' && step.status === 'CONFIRMED');
  const withdrawal = unifiedFlow?.steps.find(step => step.kind === 'WITHDRAWAL');
  const payoutVnd = confirmedPayout?.amount == null ? null : Number(confirmedPayout.amount);
  const feeVnd = withdrawal?.feeUsdc == null || withdrawal.vndRate == null
    ? null : Math.round(Number(withdrawal.feeUsdc) * Number(withdrawal.vndRate));
  const jobVnd = unifiedFlow?.grossUsd == null || withdrawal?.vndRate == null
    ? null : Math.round(Number(unifiedFlow.grossUsd) * Number(withdrawal.vndRate));
  const taxableVnd = record.taxableIncomeVnd == null ? null : Number(record.taxableIncomeVnd);
  const taxVnd = record.taxWithheldVnd == null ? null : Number(record.taxWithheldVnd);
  const amountsKnown = [jobVnd, feeVnd, taxableVnd, taxVnd, payoutVnd]
    .every(value => value != null && Number.isFinite(value));
  const amountsMatch = amountsKnown && jobVnd! - feeVnd! === taxableVnd
    && taxableVnd! - taxVnd! === payoutVnd;
  const oldCertificate = amountsKnown && taxableVnd === jobVnd
    && payoutVnd === jobVnd! - feeVnd! && taxVnd! > 0;
  // Decree 117 records exist only for an Avalanche escrow already released on chain (2026-11-21).
  const decree117 = record.taxScheme === 'VN_DECREE_117_SERVICES';
  const payoutComplete = payment?.offRampStatus === 'COMPLETED' || unifiedPaid || decree117;
  const canSync = payoutComplete && !!record.misaCertificateId && syncableTaxStatuses.has(record.status);
  const canRetry = payoutComplete && record.status === 'EXPORT_FAILED';
  return <article className="tax-page tax-case-page min-w-0">
    <TaxHeading detail />
    <FinanceNav />
    <div className="[&_a:hover]:text-vermilion flex flex-wrap justify-between gap-[15px] p-[16px_0] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line text-[14px] font-[800] [&_a]:[text-underline-offset:4px] [.tax-page_&]:m-[2px_0_22px] [.tax-page_&]:text-[16px]"><Link to="/finance/tax-records">← Danh sách chứng từ</Link>
      <Link to={financePath(record.jobId)}>Bằng chứng thanh toán</Link></div>
    <section className={'tax-statement mt-[26px] p-[23px_0_28px] [border-top-width:4px] [border-top-style:solid] border-t-ink [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [&_h2]:max-w-[29ch] [&_h2]:m-[18px_0_10px] [&_h2]:text-[34px] [&_h2]:leading-[1.15] [&_h2]:tracking-[-.035em] [.tax-page_&]:relative [.tax-page_&]:grid [.tax-page_&]:grid-cols-[minmax(0,_1.25fr)_minmax(0,_1fr)] [.tax-page_&]:gap-[20px_28px] [.tax-page_&]:m-[0_6px_34px_0] [.tax-page_&]:p-[26px_28px] [.tax-page_&]:[border-width:2px] [.tax-page_&]:border-solid [.tax-page_&]:border-ink [.tax-page_&]:[box-shadow:6px_6px_0_var(--color-ink)] [.tax-page_&]:bg-[color:var(--tax-surface)] [.tax-page_&::before]:[content:""] [.tax-page_&::before]:absolute [.tax-page_&::before]:inset-[0_0_auto] [.tax-page_&::before]:h-2 [.tax-page_&::before]:bg-[color:var(--tax-state)] [&::after]:[content:""] [&::after]:absolute [&::after]:bottom-[7px] [&::after]:right-[-5px] [&::after]:w-[30px] [&::after]:h-[10px] [&::after]:bg-cream [&::after]:[border-width:1px] [&::after]:border-solid [&::after]:border-ink [&::after]:[transform:rotate(-35deg)] [.tax-page_&_h2]:text-[30px] [.tax-page_&_h2]:leading-[1.25] [.tax-page_&_h2]:tracking-[-.025em] [.tax-page_&_h2]:m-[8px_0_16px] [.tax-page_&_h2]:max-w-[none] [.tax-page_&_h2]:wrap-anywhere upto-1100:[.tax-page_&]:grid-cols-[minmax(0,_1.15fr)_minmax(0,_1fr)] upto-1100:[.tax-page_&]:gap-5 upto-1100:[.tax-page_&]:p-6 upto-1100:[.tax-page_&_h2]:text-[26px] motion-reduce:[&::after]:[transform:none] ' + taxToneClasses[taxPresentation(record).tone]} aria-label="Tình trạng chứng từ">
      <div className="grid grid-cols-[90px_minmax(0,_1fr)] gap-6 items-center upto-1100:grid-cols-[72px_minmax(0,_1fr)] upto-1100:gap-[18px]"><span className="[&::after]:[content:''] [&::after]:absolute [&::after]:z-[-1] [&::after]:inset-[5px_-6px_-5px_6px] [&::after]:[border-width:1.5px] [&::after]:border-solid [&::after]:border-ink [&::after]:bg-cream [&::after]:[transform:rotate(6deg)] grid [place-items:center] relative isolate w-20 h-24 bg-cream [border-width:2px] border-solid border-ink [box-shadow:5px_5px_0_var(--color-ink)] [transform:rotate(-2deg)] [&::before]:[content:''] [&::before]:absolute [&::before]:w-10 [&::before]:h-[10px] [&::before]:top-[-6px] [&::before]:bg-[color:var(--tax-state)] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:[transform:rotate(4deg)] upto-1100:w-16 upto-1100:h-[78px] upto-1100:[&_svg]:w-[54px] motion-reduce:[transform:none] motion-reduce:[&::before]:[transform:none] motion-reduce:[:is(&)::after]:[transform:none]" aria-hidden="true"><FileText size={68} /></span><div><span className="inline-block p-[4px_8px] bg-mint text-[12px] font-[900] [.tax-page_&]:text-[13px] [.tax-page_&]:leading-[1.4] [.tax-page_&]:font-[700]">Hồ sơ thuế / công việc</span>
      <h2>{record.jobTitle || 'Công việc ' + record.jobId.slice(0, 8)}</h2>
      <TaxStatus record={record} /></div></div>
      {payment?.simulation === true && <p className={financeShared2Class}>Mô phỏng · luồng chi trả; chứng từ phản ánh dữ liệu hệ thống.</p>}
      <div className="tax-amounts grid [border-top-width:1px] [border-top-style:solid] border-t-line grid-cols-2 mt-[22px] [&>div]:grid [&>div]:gap-[6px] [&>div]:min-w-0 [&>div]:p-[15px_15px_0_0] [&_span]:text-soft-ink [&_span]:text-[13px] [&_span]:font-[850] [&_strong]:text-[21px] [&_strong]:leading-[1.2] [&_strong]:wrap-anywhere upto-600:grid-cols-[1fr] [.tax-page_&]:col-[2] [.tax-page_&]:row-[1] [.tax-page_&]:[border-top-width:0] [.tax-page_&]:[border-top-style:none] [.tax-page_&]:border-t-[color:currentcolor] [.tax-page_&]:[border-left-width:1.5px] [.tax-page_&]:[border-left-style:solid] [.tax-page_&]:border-l-ink [.tax-page_&]:pl-[26px] [.tax-page_&]:m-0 [.tax-page_&]:gap-5 [.tax-page_&]:items-center [.tax-page_&>div]:p-0 [.tax-page_&_span]:text-[15px] [.tax-page_&_span]:leading-[1.4] [.tax-page_&_strong]:text-[30px] [.tax-page_&_strong]:font-[850] [.tax-page_&_strong]:[font-variant-numeric:tabular-nums] [.tax-page_&_strong]:leading-[1.3] [.tax-page_&_strong]:mt-2 [.tax-page_&_strong]:wrap-anywhere upto-1100:[.tax-page_&]:pl-5 upto-1100:[.tax-page_&]:gap-4 upto-1100:[.tax-page_&_strong]:text-[25px]"><div><span>Thu nhập chịu thuế</span><strong>{vnd(record.taxableIncomeVnd)}</strong></div>
        <div><span>{decree117 ? 'TNCN đã khấu trừ (2%)' : 'Thuế đã khấu trừ'}</span><strong>{vnd(record.taxWithheldVnd)}</strong></div>
        {decree117 && <div><span>GTGT khấu trừ thay (5%)</span><strong>{vnd(record.vatWithheldVnd)}</strong></div>}</div>
      {decree117 && <p className={financeShared2Class} data-testid="decree-117-note">Mô phỏng · ký quỹ Avalanche: sàn khấu trừ thay theo Nghị định 117/2025 (TNCN 2%, GTGT 5% trên doanh thu quy đổi VND). USDC Freelancer đã nhận trong ví không bị trừ.</p>}
    </section>
    <div className="grid grid-cols-[minmax(0,_1.6fr)_minmax(320px,_1fr)] gap-8 [align-items:start] upto-1100:grid-cols-[minmax(0,_1.4fr)_minmax(300px,_1fr)] upto-1100:gap-6"><section className="[&_h2]:text-[27px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-.025em] [&_h2]:m-0 min-w-0 [&>p]:text-[15px] [&>p]:leading-[1.5] [&>p]:text-soft-ink [&>p]:m-[10px_0_20px] [&>p]:max-w-[65ch]" aria-label="Số liệu hồ sơ thuế"><h2>Tiền công, phí và thuế</h2>
      {amountsMatch && <p>Giá trị công việc được đổi sang VND, trừ phí dịch vụ rồi mới tính thuế. Số thực nhận là phần còn lại sau cả hai khoản trừ.</p>}
      {oldCertificate && <p role="alert" className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]">Chứng từ này được phát hành theo cách tính cũ: thuế tính trên giá trước phí, trong khi khoản chi chỉ trừ phí dịch vụ. Số thuế ghi trên chứng từ chưa khớp với tiền đã chuyển.</p>}
      {amountsKnown && !amountsMatch && !oldCertificate && <p role="alert" className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]">Số trên chứng từ chưa khớp với khoản tiền đã chuyển. Vui lòng đối chiếu trước khi sử dụng.</p>}
      <dl className="tax-facts grid m-0 mt-5 [&>div]:grid [&>div]:grid-cols-[minmax(180px,_.5fr)_minmax(0,_1fr)] [&>div]:gap-5 [&>div]:p-[10px_0] [&>div]:[border-bottom-width:1px] [&>div]:[border-bottom-style:solid] [&>div]:border-b-line [&_dt]:text-soft-ink [&_dt]:text-[13px] [&_dt]:font-[850] [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:text-[14px] [&_dd]:font-[750] upto-600:[&>div]:grid-cols-[1fr] upto-600:[&>div]:gap-[2px] [.tax-page_&]:[border-top-width:2px] [.tax-page_&]:[border-top-style:solid] [.tax-page_&]:border-t-ink [.tax-page_&>div]:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] [.tax-page_&>div]:p-[13px_0] [.tax-page_&>div]:gap-5 [.tax-page_&_dt]:text-[15px] [.tax-page_&_dt]:leading-[1.45] [.tax-page_&_dt]:font-[500] [.tax-page_&_dd]:text-[16px] [.tax-page_&_dd]:leading-[1.45] [.tax-page_&_dd]:font-[650] [.tax-page_&_dd]:wrap-anywhere">
        {amountsKnown && <>
          <div><dt>Giá trị công việc quy đổi</dt><dd>{vnd(jobVnd)}</dd></div>
          <div><dt>Phí dịch vụ</dt><dd>{vnd(feeVnd)}</dd></div>
          <div><dt>Số tiền sau phí để tính thuế</dt><dd>{vnd(jobVnd! - feeVnd!)}</dd></div>
          <div><dt>Thuế trên chứng từ</dt><dd>{vnd(taxVnd)}</dd></div>
          <div><dt>Đã chuyển cho Freelancer</dt><dd>{vnd(payoutVnd)}</dd></div>
        </>}
        <div><dt>{record.rateSource === 'LOCKED_PAYOUT_QUOTE' ? 'Số USDC dùng để tính thuế' : 'Giá trị công việc'}</dt><dd>{record.amountUsd == null ? '—' : record.rateSource === 'LOCKED_PAYOUT_QUOTE' ? usdc(record.amountUsd) : money(Number(record.amountUsd))}</dd></div>
        <div><dt>{record.rateSource === 'LOCKED_PAYOUT_QUOTE' ? 'Tỷ giá USDC sang VND' : 'Tỷ giá USD sang VND'}</dt><dd>{record.usdToVndRate == null ? '—' : decimal(record.usdToVndRate, 4)}
          {' · '}{rateSource(record.rateSource)}</dd></div>
        <div><dt>Quan sát tỷ giá</dt><dd>{stamp(record.rateObservedAt)}</dd></div>
        <div><dt>Ngày phát hành</dt><dd>{stamp(record.issuedAt)}</dd></div>
        <div><dt>Ngày gửi cơ quan thuế</dt><dd>{stamp(record.submittedAt)}</dd></div>
        <div><dt>Đồng bộ gần nhất</dt><dd>{stamp(record.lastSyncedAt)}</dd></div>
      </dl>
    </section>
    <section className={'tax-actions [&_h2]:tracking-[-.03em] [&_h2]:flex [&_h2]:items-center [&_h2]:gap-3 [&_h2]:text-[23px] [&_h2]:leading-[1.3] [&_h2]:m-[0_0_12px] grid grid-cols-[minmax(240px,_.8fr)_minmax(0,_1.3fr)] gap-[30px] p-[24px_0] [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [&_p]:max-w-[55ch] [&_p]:text-[15px] [&_p]:leading-[1.5] [&_p]:m-0 upto-900:grid-cols-[1fr] [.tax-page_&]:grid [.tax-page_&]:grid-cols-[1fr] [.tax-page_&]:gap-[18px] [.tax-page_&]:p-6 [.tax-page_&]:[border-width:2px] [.tax-page_&]:border-solid [.tax-page_&]:border-ink [.tax-page_&]:[box-shadow:4px_4px_0_var(--color-ink)] [.tax-page_&]:bg-cream [.tax-page_&>div:first-child]:m-[-24px_-24px_0] [.tax-page_&>div:first-child]:p-[19px_24px] [.tax-page_&>div:first-child]:[border-bottom-width:2px] [.tax-page_&>div:first-child]:[border-bottom-style:solid] [.tax-page_&>div:first-child]:border-b-ink [.tax-page_&>div:first-child]:[border-top-width:7px] [.tax-page_&>div:first-child]:[border-top-style:solid] [.tax-page_&>div:first-child]:border-t-[color:var(--tax-state)] [.tax-page_&>div:first-child]:bg-[color:var(--tax-surface)] ' + taxToneClasses[taxPresentation(record).tone]} aria-label="Tác vụ chứng từ">
      <div><h2><FileText size={26} aria-hidden="true" />Chứng từ và trạng thái</h2>
        <p>Mã chứng từ không xác nhận cơ quan thuế đã chấp nhận. Trạng thái trên hồ sơ là căn cứ đối chiếu.</p></div>
      {paymentError && <p className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]" role="alert">Chưa xác minh được trạng thái chi trả; thao tác đồng bộ/lập lại tạm khóa: {paymentError}</p>}
      {loading && <p role="status">Đang đối chiếu trạng thái chi trả từ Marketplace.</p>}
      <div className="tax-action-buttons flex flex-wrap [align-items:start] gap-[9px] [.tax-page_&]:flex [.tax-page_&]:flex-wrap [.tax-page_&]:gap-3">
        {canSync && <button className={buttonSecondaryClass} type="button" disabled={busy || loading} onClick={() => void act('sync')}>Đồng bộ trạng thái</button>}
        {canRetry && <button className={buttonSecondaryClass} type="button" disabled={busy || loading} onClick={() => void act('retry')}>Lập lại chứng từ</button>}
        {record.misaCertificateId && <>
          <button className={buttonClass} type="button" disabled={busy} onClick={() => void download('pdf')}>Tải PDF</button>
          <button className={buttonSecondaryClass} type="button" disabled={busy} onClick={() => void download('xml')}>Tải XML</button>
        </>}
        {!canSync && !canRetry && !record.misaCertificateId && <span>Chưa có tệp chứng từ để tải.</span>}
      </div>
      <p className="[.tax-actions_&]:[border-top-width:1px] [.tax-actions_&]:[border-top-style:solid] [.tax-actions_&]:border-t-line [.tax-actions_&]:pt-4 [.tax-actions_&]:text-soft-ink [.tax-actions_&]:text-[14px]">Đồng bộ khi chứng từ có mã MISA và chi trả đã hoàn tất; lập lại chỉ khi xuất chứng từ thất bại.</p>
      {notice && <p className="max-w-215 my-6 mx-0 py-3 px-4 bg-pale-mint text-[14px]" role="status">{notice}</p>}
      {actionError && <p className="p-[12px_15px] bg-pale-vermilion text-ink text-[14px] font-[800]" role="alert">{actionError}</p>}
    </section></div>
    <details className={technicalEvidenceClass}><summary>Chi tiết kỹ thuật chứng từ</summary>
      <dl className="grid m-0 mb-[22px] [&>div]:grid [&>div]:grid-cols-[minmax(180px,_.5fr)_minmax(0,_1fr)] [&>div]:gap-5 [&>div]:p-[10px_0] [&>div]:[border-bottom-width:1px] [&>div]:[border-bottom-style:solid] [&>div]:border-b-line [&_dt]:text-soft-ink [&_dt]:text-[13px] [&_dt]:font-[850] [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:text-[14px] [&_dd]:font-[750] upto-600:[&>div]:grid-cols-[1fr] upto-600:[&>div]:gap-[2px] [.tax-page_&]:grid [.tax-page_&]:grid-cols-2 [.tax-page_&]:gap-[18px_30px] [.tax-page_&]:p-[10px_0_20px] [.tax-page_&_dt]:text-[14px] [.tax-page_&_dt]:font-[600] [.tax-page_&_dd]:text-[14px] [.tax-page_&_dd]:leading-[1.5] [.tax-page_&_dd]:m-[5px_0_0] [.tax-page_&_dd]:wrap-anywhere">
        {([['Tax record ID', record.id], ['Job ID', record.jobId], ['MISA certificate ID', record.misaCertificateId],
          ['MISA payout ID', record.misaPayoutTransactionId], ['Số chứng từ', record.certificateNumber],
          ['Ký hiệu', record.certificateSymbol], ['Mã tra cứu', record.lookupCode],
          ['Transaction reference', record.transactionReference], ['Submission ID', record.submissionId],
          ['Tax authority reference', record.taxAuthorityReference]] as [string, string | null][]).filter(([, value]) => !!value)
          .map(([label, value]) => <div key={label}><dt>{label}</dt><dd><code>{value}</code></dd></div>)}
      </dl>
    </details>
    <button className={financeSharedClass} type="button" disabled={busy || loading} onClick={() => setAttempt(value => value + 1)}><RefreshCw size={18} aria-hidden="true" />Làm mới từ Marketplace</button>
  </article>;
}
