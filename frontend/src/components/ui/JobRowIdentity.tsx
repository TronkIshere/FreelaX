import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { jobFamily, type JobFamily, type JobThumbnailSource } from '@/components/ui/job-thumbnails/jobFamily';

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
  return <span className={'job-category-plate inline-block max-w-full text-label leading-[1.4] font-extrabold p-[3px_7px] m-[0_0_10px] [border-width:2px] border-solid border-ink bg-(--identity-color) text-(--identity-text) [box-shadow:2px_2px_0_var(--identity-detail)] transform-[rotate(-1deg)] wrap-anywhere motion-reduce:transform-none in-[.job-editor-preview-identity]:m-0 in-[.candidates-job-copy]:mb-2.5 in-[.candidates-job-copy]:text-[15px] in-[.candidates-job-copy]:p-[4px_10px] in-[.candidates-job-copy]:[box-shadow:3px_3px_0_var(--color-ink)] in-[.finance-ledger-job]:p-[1px_0] in-[.finance-ledger-job]:[border-width:0] in-[.finance-ledger-job]:border-none in-[.finance-ledger-job]:border-current in-[.finance-ledger-job]:bg-transparent in-[.finance-ledger-job]:text-soft-ink in-[.finance-ledger-job]:[box-shadow:none] in-[.finance-ledger-job]:text-[12px] [.finance-ledger-job_&]:[transform:none] [.finance-detail-page_.finance-statement-job_&]:text-meta [.finance-detail-page_.finance-case-summary_&]:p-0 [.finance-detail-page_.finance-case-summary_&]:[border-width:0] [.finance-detail-page_.finance-case-summary_&]:border-none [.finance-detail-page_.finance-case-summary_&]:border-current [.finance-detail-page_.finance-case-summary_&]:m-0 [.finance-detail-page_.finance-case-summary_&]:text-label [.finance-detail-page_.finance-case-summary_&]:bg-transparent [.finance-detail-page_.finance-case-summary_&]:text-ink [.finance-detail-page_.finance-case-summary_&]:transform-none [.finance-detail-page_.finance-case-summary_&]:[box-shadow:none] ' + tone} data-category={job.category ?? ''} data-family={family}>{label}</span>;
}

export function JobIdentityCluster({ job }: { job: JobThumbnailSource }) {
  return <span className={'job-identity-cluster relative block w-full isolate [&::before]:[content:""] [&::before]:absolute [&::before]:inset-[4px_-3px_6px] [&::before]:bg-(--identity-color) [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:[clip-path:polygon(3%_0,100%_4%,97%_100%,0_93%)] [&::before]:transform-[rotate(-3deg)] [&::before]:z-[-1] [&::after]:[content:""] [&::after]:absolute [&::after]:w-[34%] [&::after]:h-1.75 [:is(&)::after]:-top-0.5 [:is(&)::after]:right-[4%] [:is(&)::after]:bg-(--identity-detail) [:is(&)::after]:transform-[rotate(5deg)] [:is(&)::after]:z-1 motion-reduce:[:is(&)::before]:transform-none motion-reduce:[:is(&)::after]:transform-none in-[.finance-ledger-job]:w-15.5 ' + families[jobFamily(job)].tone}>
    <JobThumbnail job={job} />
  </span>;
}
