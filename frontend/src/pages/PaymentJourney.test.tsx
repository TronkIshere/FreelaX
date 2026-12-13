import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PaymentJourney } from './PaymentJourney';
import type { PaymentFlowTimeline } from '@/api/types';

it('shows completed payment stages in green and later stages as waiting', () => {
  const flow = { steps: [
    { kind: 'USD_ORDER', status: 'CONFIRMED' },
    { kind: 'USD_RECEIVED', status: 'CONFIRMED' },
    { kind: 'CLIENT_USDC', status: 'PENDING' },
  ] } as PaymentFlowTimeline;
  const html = renderToStaticMarkup(<PaymentJourney flow={flow} />);
  const stages = (tone: string) => [...html.matchAll(/class="([^"]*)"/g)].filter(m => m[1].split(' ').includes(tone));
  expect(stages('payment-journey-done')).toHaveLength(2);
  expect(stages('payment-journey-current')).toHaveLength(1);
  expect(html).toContain('Đã nhận tiền');
  expect(html).toContain('Đang chờ');
  expect(html).toContain('Tiền USD của Client đã được xác nhận.');
  expect(html).toContain('Đang chờ tiền vào ví của Client.');
  expect(html).not.toContain('USD_ORDER');
  expect(html).not.toContain('localnet');
});

it('shows a rotating progress indicator only while a money step is being processed', () => {
  const flow = { steps: [
    { kind: 'USD_ORDER', status: 'CONFIRMED' },
    { kind: 'USD_RECEIVED', status: 'PROCESSING' },
  ] } as PaymentFlowTimeline;
  const html = renderToStaticMarkup(<PaymentJourney flow={flow} />);
  expect(html).toContain('loading-spinner');
  expect(html).toContain('Đang xử lý');
});
