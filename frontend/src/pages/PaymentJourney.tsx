import { loadingSpinnerClass } from '@/components/ui/classNames';
import type { PaymentFlowTimeline } from '@/api/types';
import { journeyStatusLabel, payoutStages, refundStages } from '@/lib/paymentJourney';

type Step = PaymentFlowTimeline['steps'][number];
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

export function PaymentJourney({ flow }: { flow: PaymentFlowTimeline }) {
  const byKind = new Map<string, Step>(flow.steps.map(step => [step.kind, step]));
  const refund = ['USDC_REFUND', 'USD_REFUND'].some(kind => {
    const status = byKind.get(kind)?.status;
    return status != null && !['NOT_STARTED', 'FAILED'].includes(status);
  });
  const stages = refund ? refundStages : payoutStages;
  const current = stages.findIndex(([kind]) => byKind.get(kind)?.status !== 'CONFIRMED');
  return <ol className="flex gap-8.5 my-6 mx-0 p-[4px_2px_14px] [list-style:none] overflow-x-auto [scroll-snap-type:x_proximity]" aria-label="Tiến trình thanh toán">
    {stages.map(([kind, title], index) => {
      const step = byKind.get(kind);
      const status = step?.status || 'NOT_STARTED';
      const tone = status === 'CONFIRMED' ? 'done' : status === 'FAILED' ? 'error'
        : index === current ? 'current' : 'waiting';
      return <li className={'payment-journey-stage relative grid [align-content:start] gap-1.5 flex-[0_0_166px] min-h-35.5 p-3 [border-width:2px] border-solid border-line bg-white snap-start [&:not(:last-child)::after]:[content:"→"] [&:not(:last-child)::after]:absolute [&:not(:last-child)::after]:top-11.25 [&:not(:last-child)::after]:-right-6.75 [&:not(:last-child)::after]:text-soft-ink [&:not(:last-child)::after]:text-[24px] [&:not(:last-child)::after]:font-extrabold [&:where(.payment-journey-done)]:border-deep-mint [&:where(.payment-journey-done)]:bg-pale-mint [&:where(.payment-journey-done)]:text-forest [&:where(.payment-journey-done):not(:last-child)::after]:text-deep-mint [&:where(.payment-journey-current)]:border-cobalt [&:where(.payment-journey-current)]:bg-ice-cobalt [&:where(.payment-journey-error)]:border-vermilion [&:where(.payment-journey-error)]:bg-pale-vermilion payment-journey-' + tone} key={kind}>
        <span className="grid place-items-center w-6.25 h-6.25 rounded-[50%] bg-line text-white text-label font-extrabold in-[.payment-journey-done]:bg-deep-mint in-[.payment-journey-current]:bg-cobalt in-[.payment-journey-error]:bg-vermilion">{index + 1}</span>
        <strong className={"text-[15px] leading-[1.3]"}>{title}</strong>
        <span className="payment-journey-status [align-self:end] text-label font-[750] inline-flex items-center gap-1.5">{['PROCESSING', 'UNKNOWN'].includes(status)
          && <span className={loadingSpinnerClass} aria-hidden="true" />}{journeyStatusLabel(status)}</span>
        <p className="m-0 text-label leading-[1.4]">{stageExplanation[kind][status === 'CONFIRMED' ? 0 : 1]}</p>
      </li>;
    })}
  </ol>;
}

