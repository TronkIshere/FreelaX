import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { jobFamily, type JobFamily, type JobThumbnailSource } from '@/components/ui/job-thumbnails/jobFamily';

// Presentation only: category identity and workflow state are separate channels.
const jobTones: Record<string, string> = {
  OPEN: 'state-open [--progress-color:var(--color-acid)] [--progress-text:var(--color-ink)]', AWAITING_PAYMENT: 'state-awaiting-payment [--progress-color:var(--color-acid)] [--progress-text:var(--color-ink)]',
  IN_PROGRESS: 'state-in-progress [--progress-color:var(--color-cobalt)] [--progress-text:var(--color-cream)]', SUBMITTED_FOR_REVIEW: 'state-review [--progress-color:var(--color-acid)] [--progress-text:var(--color-ink)]',
  REVISION_REQUESTED: 'state-revision [--progress-color:var(--color-vermilion)] [--progress-text:var(--color-ink)]', COMPLETED: 'state-completed [--progress-color:var(--progress-success)] [--progress-text:var(--color-ink)]', CANCELLED: 'state-cancelled [--progress-color:var(--color-ink)] [--progress-text:var(--color-cream)]',
};
const applicationTones: Record<string, string> = {
  PENDING: 'application-pending [--progress-color:var(--color-acid)] [--progress-text:var(--color-ink)]', ACCEPTED: 'application-accepted [--progress-color:var(--progress-success)] [--progress-text:var(--color-ink)]',
  REJECTED: 'application-rejected [--progress-color:var(--color-vermilion)] [--progress-text:var(--color-ink)]', CANCELLED: 'application-cancelled [--progress-color:var(--color-ink)] [--progress-text:var(--color-cream)]',
};
export const jobStateTone = (status: string) => jobTones[status] ?? 'state-unknown [--progress-color:var(--color-ink)] [--progress-text:var(--color-cream)]';
export const applicationStateTone = (status: string) => applicationTones[status] ?? 'state-unknown [--progress-color:var(--color-ink)] [--progress-text:var(--color-cream)]';

const families: Record<JobFamily, { label: string; tone: string }> = {
  web: { label: 'WEB / FRONTEND', tone: '[--identity-color:var(--color-cobalt)] [--identity-text:var(--color-cream)] [--identity-detail:var(--color-acid)]' },
  backend: { label: 'BACKEND / API', tone: '[--identity-color:var(--color-ink)] [--identity-text:var(--color-cream)] [--identity-detail:var(--color-cobalt)]' },
  seo: { label: 'SEO / NỘI DUNG', tone: '[--identity-color:var(--color-acid)] [--identity-text:var(--color-ink)] [--identity-detail:var(--color-vermilion)]' },
  mobile: { label: 'MOBILE APP', tone: '[--identity-color:var(--color-cobalt)] [--identity-text:var(--color-cream)] [--identity-detail:var(--color-mint)]' },
  uiux: { label: 'UI / UX', tone: '[--identity-color:var(--color-vermilion)] [--identity-text:var(--color-ink)] [--identity-detail:var(--color-acid)]' },
  ecommerce: { label: 'E-COMMERCE', tone: '[--identity-color:var(--color-acid)] [--identity-text:var(--color-ink)] [--identity-detail:var(--color-ink)]' },
  data: { label: 'DATA / ANALYTICS', tone: '[--identity-color:var(--color-cobalt)] [--identity-text:var(--color-cream)] [--identity-detail:var(--color-mint)]' },
  branding: { label: 'BRANDING / GRAPHIC', tone: '[--identity-color:var(--color-vermilion)] [--identity-text:var(--color-ink)] [--identity-detail:var(--color-cobalt)]' },
  development: { label: 'KHÁC', tone: '[--identity-color:var(--color-cream)] [--identity-text:var(--color-ink)] [--identity-detail:var(--color-ink)]' },
};

export function JobCategoryPlate({ job }: { job: JobThumbnailSource }) {
  // The same resolver feeds JobThumbnail; inferred families never change domain data.
  const family = jobFamily(job);
  const { label, tone } = families[family];
  return <span className={'job-category-plate inline-block max-w-full text-[13px] leading-[1.4] font-[800] p-[3px_7px] m-[0_0_10px] [border-width:2px] border-solid border-ink bg-[color:var(--identity-color)] text-[color:var(--identity-text)] [box-shadow:2px_2px_0_var(--identity-detail)] [transform:rotate(-1deg)] wrap-anywhere motion-reduce:[transform:none] [.job-editor-preview-identity_&]:m-0 [.candidates-job-copy_&]:mb-[10px] [.candidates-job-copy_&]:text-[15px] [.candidates-job-copy_&]:p-[4px_10px] [.candidates-job-copy_&]:[box-shadow:3px_3px_0_var(--color-ink)] [.finance-ledger-job_&]:p-[1px_0] [.finance-ledger-job_&]:[border-width:0] [.finance-ledger-job_&]:border-none [.finance-ledger-job_&]:border-[color:currentcolor] [.finance-ledger-job_&]:bg-[color:transparent] [.finance-ledger-job_&]:text-soft-ink [.finance-ledger-job_&]:[box-shadow:none] [.finance-ledger-job_&]:text-[12px] [.finance-ledger-job_&]:[transform:none] [.finance-detail-page_.finance-statement-job_&]:text-[14px] [.finance-detail-page_.finance-case-summary_&]:p-0 [.finance-detail-page_.finance-case-summary_&]:[border-width:0] [.finance-detail-page_.finance-case-summary_&]:border-none [.finance-detail-page_.finance-case-summary_&]:border-[color:currentcolor] [.finance-detail-page_.finance-case-summary_&]:m-0 [.finance-detail-page_.finance-case-summary_&]:text-[13px] [.finance-detail-page_.finance-case-summary_&]:bg-[color:transparent] [.finance-detail-page_.finance-case-summary_&]:text-ink [.finance-detail-page_.finance-case-summary_&]:[transform:none] [.finance-detail-page_.finance-case-summary_&]:[box-shadow:none] ' + tone} data-category={job.category ?? ''} data-family={family}>{label}</span>;
}

export function JobIdentityCluster({ job }: { job: JobThumbnailSource }) {
  return <span className={'job-identity-cluster relative block w-full isolate [&::before]:[content:""] [&::before]:absolute [&::before]:inset-[4px_-3px_6px] [&::before]:bg-[color:var(--identity-color)] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:[clip-path:polygon(3%_0,_100%_4%,_97%_100%,_0_93%)] [&::before]:[transform:rotate(-3deg)] [&::before]:z-[-1] [&::after]:[content:""] [&::after]:absolute [&::after]:w-[34%] [&::after]:h-[7px] [:is(&)::after]:top-[-2px] [:is(&)::after]:right-[4%] [:is(&)::after]:bg-[color:var(--identity-detail)] [:is(&)::after]:[transform:rotate(5deg)] [:is(&)::after]:z-1 motion-reduce:[:is(&)::before]:[transform:none] motion-reduce:[:is(&)::after]:[transform:none] [.finance-ledger-job_&]:w-[62px] ' + families[jobFamily(job)].tone}>
    <JobThumbnail job={job} />
  </span>;
}
