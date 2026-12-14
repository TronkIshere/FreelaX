import type { PaymentFlowTimeline } from '@/api/types';

export const payoutStages = [
  ['USD_ORDER', 'Bắt đầu thanh toán'],
  ['USD_RECEIVED', 'Đã nhận tiền'],
  ['CLIENT_USDC', 'Tiền vào ví'],
  ['ESCROW', 'Giữ tiền cho công việc'],
  ['WORK_ACCEPTED', 'Duyệt kết quả'],
  ['USDC_RELEASE', 'Chuyển tiền cho Freelancer'],
  ['WITHDRAWAL', 'Đổi sang tiền Việt'],
  ['VND_PAYOUT', 'Freelancer nhận tiền'],
] as const;
export const refundStages = [
  ['USD_ORDER', 'Bắt đầu thanh toán'],
  ['USD_RECEIVED', 'Đã nhận tiền'],
  ['CLIENT_USDC', 'Tiền vào ví'],
  ['ESCROW', 'Giữ tiền cho công việc'],
  ['USDC_REFUND', 'Hoàn tiền về ví Client'],
  ['WITHDRAWAL', 'Gửi tiền hoàn'],
  ['USD_REFUND', 'Client nhận lại tiền'],
] as const;

export function journeyStatusLabel(status: string): string {
  switch (status) {
    case 'CONFIRMED': return 'Hoàn tất';
    case 'PROCESSING': return 'Đang xử lý';
    case 'UNKNOWN': return 'Đang kiểm tra';
    case 'FAILED': return 'Cần hỗ trợ';
    default: return 'Đang chờ';
  }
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
  return current ? `${journeyStatusLabel(byKind.get(current[0]) || 'NOT_STARTED')}: ${current[1]}` : 'Hoàn tất';
}
