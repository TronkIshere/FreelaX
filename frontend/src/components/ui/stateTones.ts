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
