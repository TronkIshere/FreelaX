import { authSharedClass, buttonSecondaryClass, metadataClass } from '@/components/ui/classNames';
import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { PageHeading, SectionHeading } from '@/components/ui/PageBlocks';

type View = Awaited<ReturnType<typeof api.partnerReconciliation>>;

export function PartnerReconciliation() {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    api.partnerReconciliation().then(result => { if (active) { setView(result); setError(''); } })
      .catch(() => { if (active) setError('Không tải được báo cáo đối soát.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tick]);
  const usd = (value: unknown) => Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' USD';
  return <section className="finance-detail-page min-w-0 [--recon-matched:var(--color-pale-mint)] [--recon-pending:var(--color-pale-acid)] [--recon-alert:var(--color-pale-vermilion)]" aria-label="Đối soát ký quỹ đối tác">
    <PageHeading eyebrow="Quản trị / Ký quỹ đối tác" title="Đối soát ký quỹ đối tác"
      description="So số dư ký quỹ đối tác mô phỏng với nghĩa vụ trên sổ Marketplace. Không phải số dư ngân hàng thật." />
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-6">
      <span className={metadataClass} role="status">{loading ? 'Đang đối soát…' : view ? 'Sao kê lúc ' + new Date(view.statementAt).toLocaleString('vi-VN') : ''}</span>
      <button className={buttonSecondaryClass} type="button" disabled={loading} onClick={() => { setLoading(true); setTick(value => value + 1); }}>Làm mới đối soát</button>
    </div>
    {error && <p role="alert" className={authSharedClass}>{error}</p>}
    {view && <>
      <p><span className={'recon-badge inline-flex items-center p-[2px_8px] [border-width:1.5px] border-solid border-ink text-label font-[700] whitespace-nowrap ' + (view.matched ? 'bg-[color:var(--recon-matched)]' : 'bg-[color:var(--recon-alert)]')}>{view.matched ? 'Khớp' : 'Cảnh báo lệch số dư'}</span></p>
      <div className="recon-kpis-static grid grid-cols-4 gap-3 mb-8 upto-760:grid-cols-2">
        <div className="recon-kpi recon-kpi-all grid gap-2 justify-items-start p-4 [border-width:2px] border-solid border-ink bg-cream text-ink text-left cursor-pointer [&_span]:text-meta [&_span]:font-[650] [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:tracking-[-.03em] [&:where(.recon-kpi-attention)]:[border-left-width:10px] [&:where(.recon-kpi-attention)]:[border-left-style:solid] [&:where(.recon-kpi-attention)]:border-l-vermilion [&:where(.recon-kpi-running)]:[border-left-width:10px] [&:where(.recon-kpi-running)]:[border-left-style:solid] [&:where(.recon-kpi-running)]:border-l-acid [&:where(.recon-kpi-done)]:[border-left-width:10px] [&:where(.recon-kpi-done)]:[border-left-style:solid] [&:where(.recon-kpi-done)]:border-l-[color:var(--progress-success)] [&:where(.recon-kpi-all)]:[border-left-width:10px] [&:where(.recon-kpi-all)]:[border-left-style:solid] [&:where(.recon-kpi-all)]:border-l-ink [&:hover]:bg-pale-mint [:is(&.is-active)]:bg-ink [&.is-active]:text-cream [.recon-kpis-static_&]:cursor-default [.recon-kpis-static_&:hover]:bg-cream [.recon-kpis-static_&_strong]:text-[28px] [.recon-kpis-static_&_strong]:wrap-anywhere"><span>Số dư ký quỹ đối tác</span><strong>{usd(view.partnerBalanceUsd)}</strong></div>
        <div className="recon-kpi recon-kpi-all grid gap-2 justify-items-start p-4 [border-width:2px] border-solid border-ink bg-cream text-ink text-left cursor-pointer [&_span]:text-meta [&_span]:font-[650] [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:tracking-[-.03em] [&:where(.recon-kpi-attention)]:[border-left-width:10px] [&:where(.recon-kpi-attention)]:[border-left-style:solid] [&:where(.recon-kpi-attention)]:border-l-vermilion [&:where(.recon-kpi-running)]:[border-left-width:10px] [&:where(.recon-kpi-running)]:[border-left-style:solid] [&:where(.recon-kpi-running)]:border-l-acid [&:where(.recon-kpi-done)]:[border-left-width:10px] [&:where(.recon-kpi-done)]:[border-left-style:solid] [&:where(.recon-kpi-done)]:border-l-[color:var(--progress-success)] [&:where(.recon-kpi-all)]:[border-left-width:10px] [&:where(.recon-kpi-all)]:[border-left-style:solid] [&:where(.recon-kpi-all)]:border-l-ink [&:hover]:bg-pale-mint [:is(&.is-active)]:bg-ink [&.is-active]:text-cream [.recon-kpis-static_&]:cursor-default [.recon-kpis-static_&:hover]:bg-cream [.recon-kpis-static_&_strong]:text-[28px] [.recon-kpis-static_&_strong]:wrap-anywhere"><span>Nghĩa vụ trên sổ Marketplace</span><strong>{usd(view.ledgerLiabilityUsd)}</strong></div>
        <div className={'recon-kpi grid gap-2 justify-items-start p-4 [border-width:2px] border-solid border-ink bg-cream text-ink text-left cursor-pointer [&_span]:text-meta [&_span]:font-[650] [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:tracking-[-.03em] [&:where(.recon-kpi-attention)]:[border-left-width:10px] [&:where(.recon-kpi-attention)]:[border-left-style:solid] [&:where(.recon-kpi-attention)]:border-l-vermilion [&:where(.recon-kpi-running)]:[border-left-width:10px] [&:where(.recon-kpi-running)]:[border-left-style:solid] [&:where(.recon-kpi-running)]:border-l-acid [&:where(.recon-kpi-done)]:[border-left-width:10px] [&:where(.recon-kpi-done)]:[border-left-style:solid] [&:where(.recon-kpi-done)]:border-l-[color:var(--progress-success)] [&:where(.recon-kpi-all)]:[border-left-width:10px] [&:where(.recon-kpi-all)]:[border-left-style:solid] [&:where(.recon-kpi-all)]:border-l-ink [&:hover]:bg-pale-mint [:is(&.is-active)]:bg-ink [&.is-active]:text-cream [.recon-kpis-static_&]:cursor-default [.recon-kpis-static_&:hover]:bg-cream [.recon-kpis-static_&_strong]:text-[28px] [.recon-kpis-static_&_strong]:wrap-anywhere ' + (Number(view.differenceUsd) === 0 ? 'recon-kpi-done' : 'recon-kpi-attention')}><span>Chênh lệch</span><strong>{usd(view.differenceUsd)}</strong></div>
        <div className={'recon-kpi grid gap-2 justify-items-start p-4 [border-width:2px] border-solid border-ink bg-cream text-ink text-left cursor-pointer [&_span]:text-meta [&_span]:font-[650] [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:tracking-[-.03em] [&:where(.recon-kpi-attention)]:[border-left-width:10px] [&:where(.recon-kpi-attention)]:[border-left-style:solid] [&:where(.recon-kpi-attention)]:border-l-vermilion [&:where(.recon-kpi-running)]:[border-left-width:10px] [&:where(.recon-kpi-running)]:[border-left-style:solid] [&:where(.recon-kpi-running)]:border-l-acid [&:where(.recon-kpi-done)]:[border-left-width:10px] [&:where(.recon-kpi-done)]:[border-left-style:solid] [&:where(.recon-kpi-done)]:border-l-[color:var(--progress-success)] [&:where(.recon-kpi-all)]:[border-left-width:10px] [&:where(.recon-kpi-all)]:[border-left-style:solid] [&:where(.recon-kpi-all)]:border-l-ink [&:hover]:bg-pale-mint [:is(&.is-active)]:bg-ink [&.is-active]:text-cream [.recon-kpis-static_&]:cursor-default [.recon-kpis-static_&:hover]:bg-cream [.recon-kpis-static_&_strong]:text-[28px] [.recon-kpis-static_&_strong]:wrap-anywhere ' + (view.pendingFunding ? 'recon-kpi-running' : 'recon-kpi-done')}><span>Lệnh đang chờ xác nhận</span><strong>{view.pendingFunding}</strong></div>
      </div>
      {view.differences.length > 0 && <section className="recon-section mb-12">
        <SectionHeading title="Khoản cần điều tra" aside={`${view.differences.length} khoản`} />
        <table className="w-full mt-4 border-collapse text-meta [&_th]:py-2 [&_th]:px-3 [&_th]:[border-bottom-width:1px] [&_th]:[border-bottom-style:solid] [&_th]:border-b-line [&_th]:text-left [&_th]:align-top [&_th]:wrap-anywhere [&_th]:text-soft-ink [&_th]:font-[650] [&_td]:py-2 [&_td]:px-3 [&_td]:[border-bottom-width:1px] [&_td]:[border-bottom-style:solid] [&_td]:border-b-line [&_td]:text-left [&_td]:align-top [&_td]:wrap-anywhere [&_code]:text-[12px] [&_code]:whitespace-normal upto-760:[&_thead]:hidden upto-760:[&_tr]:grid upto-760:[&_tr]:py-2 upto-760:[&_tr]:px-0 upto-760:[&_tr]:[border-bottom-width:1px] upto-760:[&_tr]:[border-bottom-style:solid] upto-760:[&_tr]:border-b-line upto-760:[&_td]:p-[2px_0] upto-760:[&_td]:[border-width:0] upto-760:[&_td]:border-none upto-760:[&_td]:border-[color:currentcolor]"><thead><tr><th>Milestone</th><th>Lý do</th><th>Chênh lệch</th></tr></thead><tbody>
          {view.differences.map(row => <tr key={row.milestoneId}><td><code>{row.milestoneId}</code></td><td>{row.reason}</td><td>{usd(row.amountUsd)}</td></tr>)}
        </tbody></table>
      </section>}
    </>}
  </section>;
}
