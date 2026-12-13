import { loadingSpinnerClass } from '@/components/ui/classNames';
import type { PaymentFlowTimeline } from '@/api/types';

type Step = PaymentFlowTimeline['steps'][number];
const payoutStages = [
  ['USD_ORDER', 'Bắt đầu thanh toán'],
  ['USD_RECEIVED', 'Đã nhận tiền'],
  ['CLIENT_USDC', 'Tiền vào ví'],
  ['ESCROW', 'Giữ tiền cho công việc'],
  ['WORK_ACCEPTED', 'Duyệt kết quả'],
  ['USDC_RELEASE', 'Chuyển tiền cho Freelancer'],
  ['WITHDRAWAL', 'Đổi sang tiền Việt'],
  ['VND_PAYOUT', 'Freelancer nhận tiền'],
] as const;
const refundStages = [
  ['USD_ORDER', 'Bắt đầu thanh toán'],
  ['USD_RECEIVED', 'Đã nhận tiền'],
  ['CLIENT_USDC', 'Tiền vào ví'],
  ['ESCROW', 'Giữ tiền cho công việc'],
  ['USDC_REFUND', 'Hoàn tiền về ví Client'],
  ['WITHDRAWAL', 'Gửi tiền hoàn'],
  ['USD_REFUND', 'Client nhận lại tiền'],
] as const;
const stageExplanation: Record<string, [string, string]> = {
  USD_ORDER: ['Client đã mở yêu cầu thanh toán.', 'Client sẽ bắt đầu thanh toán cho công việc.'],
  USD_RECEIVED: ['Tiền USD của Client đã được xác nhận.', 'Đang chờ xác nhận tiền Client gửi.'],
  CLIENT_USDC: ['Tiền đã được đổi và đưa vào ví của Client.', 'Đang chờ tiền vào ví của Client.'],
  ESCROW: ['Tiền đã được giữ cho công việc; Freelancer có thể bắt đầu.', 'Đang chờ giữ tiền cho công việc.'],
  WORK_ACCEPTED: ['Kết quả công việc đã được duyệt.', 'Đang chờ duyệt kết quả công việc.'],
  USDC_RELEASE: ['Tiền đã được chuyển sang ví Freelancer.', 'Đang chờ chuyển tiền sang ví Freelancer.'],
  WITHDRAWAL: ['Người nhận đã xác nhận đổi tiền.', 'Đang chờ người nhận xác nhận đổi tiền.'],
  VND_PAYOUT: ['Tiền VND sau phí và thuế đã được chi cho Freelancer.', 'Đang chờ chuyển VND cho Freelancer.'],
  USDC_REFUND: ['Tiền đã được hoàn về ví Client.', 'Đang chờ hoàn tiền về ví Client.'],
  USD_REFUND: ['Khoản hoàn USD đã được xác nhận.', 'Đang chờ khoản hoàn USD được xác nhận.'],
};

function label(status: string): string {
  switch (status) {
    case 'CONFIRMED': return 'Hoàn tất';
    case 'PROCESSING': return 'Đang xử lý';
    case 'UNKNOWN': return 'Đang kiểm tra';
    case 'FAILED': return 'Cần hỗ trợ';
    default: return 'Đang chờ';
  }
}

export function PaymentJourney({ flow }: { flow: PaymentFlowTimeline }) {
  const byKind = new Map<string, Step>(flow.steps.map(step => [step.kind, step]));
  const refund = ['USDC_REFUND', 'USD_REFUND'].some(kind => {
    const status = byKind.get(kind)?.status;
    return status != null && !['NOT_STARTED', 'FAILED'].includes(status);
  });
  const stages = refund ? refundStages : payoutStages;
  const current = stages.findIndex(([kind]) => byKind.get(kind)?.status !== 'CONFIRMED');
  return <ol className="flex gap-[34px] my-6 mx-0 p-[4px_2px_14px] [list-style:none] overflow-x-auto [scroll-snap-type:x_proximity]" aria-label="Tiến trình thanh toán">
    {stages.map(([kind, title], index) => {
      const step = byKind.get(kind);
      const status = step?.status || 'NOT_STARTED';
      const tone = status === 'CONFIRMED' ? 'done' : status === 'FAILED' ? 'error'
        : index === current ? 'current' : 'waiting';
      return <li className={'payment-journey-stage relative grid [align-content:start] gap-[6px] [flex:0_0_166px] min-h-[142px] p-3 [border-width:2px] border-solid border-line bg-white [scroll-snap-align:start] [&:not(:last-child)::after]:[content:"→"] [&:not(:last-child)::after]:absolute [&:not(:last-child)::after]:top-[45px] [&:not(:last-child)::after]:right-[-27px] [&:not(:last-child)::after]:text-soft-ink [&:not(:last-child)::after]:text-[24px] [&:not(:last-child)::after]:font-[800] [&_strong]:text-[15px] [&_strong]:leading-[1.3] [&:where(.payment-journey-done)]:border-deep-mint [&:where(.payment-journey-done)]:bg-pale-mint [&:where(.payment-journey-done)]:text-forest [&:where(.payment-journey-done):not(:last-child)::after]:text-deep-mint [&:where(.payment-journey-current)]:border-cobalt [&:where(.payment-journey-current)]:bg-ice-cobalt [&:where(.payment-journey-error)]:border-vermilion [&:where(.payment-journey-error)]:bg-pale-vermilion payment-journey-' + tone} key={kind}>
        <span className="grid [place-items:center] w-[25px] h-[25px] [border-radius:50%] bg-line text-white text-[13px] font-[800] [.payment-journey-done_&]:bg-deep-mint [.payment-journey-current_&]:bg-cobalt [.payment-journey-error_&]:bg-vermilion">{index + 1}</span>
        <strong>{title}</strong>
        <span className="payment-journey-status [align-self:end] text-[13px] font-[750] inline-flex items-center gap-[6px]">{['PROCESSING', 'UNKNOWN'].includes(status)
          && <span className={loadingSpinnerClass} aria-hidden="true" />}{label(status)}</span>
        <p className="m-0 text-[13px] leading-[1.4]">{stageExplanation[kind][status === 'CONFIRMED' ? 0 : 1]}</p>
      </li>;
    })}
  </ol>;
}

export function paymentJourneySummary(flow: PaymentFlowTimeline | undefined): string {
  if (!flow) return 'Đang cập nhật';
  const byKind = new Map(flow.steps.map(step => [step.kind, step.status]));
  if (byKind.get('VND_PAYOUT') === 'CONFIRMED') return 'Đã thanh toán';
  if (byKind.get('USD_REFUND') === 'CONFIRMED') return 'Đã hoàn tiền';
  const refund = ['USDC_REFUND', 'USD_REFUND'].some(kind =>
    byKind.has(kind) && !['NOT_STARTED', 'FAILED'].includes(byKind.get(kind) || ''));
  const stages = refund ? refundStages : payoutStages;
  const current = stages.find(([kind]) => byKind.get(kind) !== 'CONFIRMED');
  return current ? `${label(byKind.get(current[0]) || 'NOT_STARTED')}: ${current[1]}` : 'Hoàn tất';
}
