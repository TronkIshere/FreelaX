import { adminDisputesShared2Class, adminDisputesSharedClass, authSharedClass, buttonSecondaryClass, contractCancellationShared2Class, metadataClass } from '@/components/ui/classNames';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/client';
import { EvidenceDisclosure, PageHeading, SectionHeading } from '@/components/ui/PageBlocks';

const reconClasses: Record<string, string> = { matched: 'bg-[color:var(--recon-matched)]', pending: 'bg-[color:var(--recon-pending)]', alert: 'bg-[color:var(--recon-alert)]' };

type Cases = Awaited<ReturnType<typeof api.unifiedReconciliation>>;
type Case = Cases[number];
type Boundary = Case['usdToClientUsdc'];
type Summary = Awaited<ReturnType<typeof api.unifiedLedgerSummary>>;
type Group = 'attention' | 'running' | 'done' | 'all';

const PAGE = 20;
const boundaryOptions = [
  ['USD_TO_CLIENT_USDC', 'Nộp USD → ví Client'], ['CLIENT_USDC_TO_VAULT', 'Ví Client → vault'],
  ['VAULT_TO_RECIPIENT', 'Vault → người nhận'], ['WITHDRAWAL_TO_FIAT', 'Rút → VND / hoàn USD'],
] as const;
const boundaryLabel = Object.fromEntries(boundaryOptions) as Record<string, string>;
const decisionLabels: Record<string, string> = {
  ACKNOWLEDGED: 'Đã ghi nhận', ESCALATED: 'Chuyển xử lý', CLEARED_BY_EVIDENCE: 'Đã khớp theo bằng chứng mới',
};
const statusLabels: Record<string, string> = { MATCHED: 'Khớp', PENDING: 'Đang chờ', MISMATCH: 'Lệch', UNKNOWN: 'Chưa rõ' };
const groupLabels: Record<Group, string> = { attention: 'Cần xử lý', running: 'Đang chạy', done: 'Đã khớp đủ', all: 'Tất cả' };

const statusLabel = (status: string) => statusLabels[status] ?? status;
const tone = (status: string) => status === 'MATCHED' ? 'matched' : status === 'PENDING' ? 'pending' : 'alert';
const short = (id: string) => id.slice(0, 8);
const amount = (value: unknown) => Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 6 });
const when = (value: string) => new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
const boundaries = (item: Case): [string, Boundary][] => [
  ['USD_TO_CLIENT_USDC', item.usdToClientUsdc], ['CLIENT_USDC_TO_VAULT', item.clientUsdcToVault],
  ['VAULT_TO_RECIPIENT', item.vaultToRecipient], ['WITHDRAWAL_TO_FIAT', item.withdrawalToFiat],
];
function groupOf(item: Case): Exclude<Group, 'all'> {
  const states = boundaries(item).map(([, boundary]) => boundary.status);
  if (states.some(status => status === 'MISMATCH' || status === 'UNKNOWN')) return 'attention';
  return states.every(status => status === 'MATCHED') ? 'done' : 'running';
}

function ExpiredFundingCancel({ contractId, onSaved }: { contractId: string; onSaved: () => void }) {
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !confirm || note.trim().length < 10) { setError('Cần xác nhận và ghi chú ít nhất 10 ký tự.'); return; }
    setBusy(true); setError('');
    try { await api.cancelExpiredUnifiedFunding(contractId, note.trim()); onSaved(); }
    catch { setError('Server từ chối: chỉ hủy được khi đã quá hạn ký quỹ ít nhất 15 phút, USDC đã ở ví Client và chưa có ký quỹ trên chuỗi.'); }
    finally { setBusy(false); }
  }
  return <form className="recon-form [&_h4]:mt-0 [&_h4]:mx-0 [&_h4]:mb-2 [&_h4]:text-[16px] grid gap-3 [align-content:start] p-4 [border-width:1px] border-dashed border-ink" onSubmit={submit} aria-label={'Hủy hợp đồng quá hạn ký quỹ ' + contractId}>
    <h4>Hủy hợp đồng quá hạn ký quỹ</h4>
    <p className={metadataClass}>Dùng khi USD đã nhận, USDC đã ở ví Client nhưng vault chưa được ký quỹ. Client sẽ gửi USDC về treasury và nhận lại USD.</p>
    <label className="[&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[42px] [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_select]:font-[400] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-[8px_10px] [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:font-[400] [&_textarea]:min-h-18 [&_textarea]:resize-y grid gap-1 text-meta font-[650] col-[1_/_-1]">Ghi chú<textarea value={note} maxLength={450} onChange={event => setNote(event.target.value)} /></label>
    <label className="flex gap-2 items-start text-meta"><input type="checkbox" checked={confirm} onChange={event => setConfirm(event.target.checked)} /> Tôi đã kiểm tra hạn ký quỹ và bằng chứng on-ramp.</label>
    {error && <p role="alert" className={authSharedClass}>{error}</p>}
    <button className={buttonSecondaryClass} type="submit" disabled={busy}>Hủy hợp đồng quá hạn</button>
  </form>;
}

function ReviewForm({ paymentFlowId, onSaved }: { paymentFlowId: string; onSaved: () => void }) {
  const [boundary, setBoundary] = useState<string>(boundaryOptions[0][0]);
  const [decision, setDecision] = useState('ACKNOWLEDGED');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || note.trim().length < 10) { setError('Ghi chú cần ít nhất 10 ký tự.'); return; }
    setBusy(true); setError('');
    try { await api.reviewUnifiedReconciliation(paymentFlowId, boundary, decision, note.trim()); setNote(''); onSaved(); }
    catch { setError('Chưa lưu được quyết định. Với "Đã khớp", bằng chứng hiện tại phải là Khớp.'); }
    finally { setBusy(false); }
  }
  return <form className="recon-form [&_h4]:mt-0 [&_h4]:mx-0 [&_h4]:mb-2 [&_h4]:text-[16px] grid gap-3 [align-content:start] p-4 [border-width:1px] border-dashed border-ink" onSubmit={submit} aria-label={'Ghi quyết định đối soát ' + paymentFlowId}>
    <h4>Ghi quyết định</h4>
    <div className="grid grid-cols-2 gap-3 upto-760:grid-cols-[1fr]">
      <label className="[&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[42px] [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_select]:font-[400] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-[8px_10px] [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:font-[400] [&_textarea]:min-h-18 [&_textarea]:resize-y grid gap-1 text-meta font-[650]">Chặng<select value={boundary} onChange={event => setBoundary(event.target.value)}>
        {boundaryOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="[&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[42px] [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_select]:font-[400] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-[8px_10px] [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:font-[400] [&_textarea]:min-h-18 [&_textarea]:resize-y grid gap-1 text-meta font-[650]">Quyết định<select value={decision} onChange={event => setDecision(event.target.value)}>
        {Object.entries(decisionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="[&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[42px] [&_select]:p-[8px_10px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:bg-cream [&_select]:text-ink [&_select]:font-[400] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-[8px_10px] [&_textarea]:[border-width:2px] [&_textarea]:border-solid [&_textarea]:border-ink [&_textarea]:bg-cream [&_textarea]:text-ink [&_textarea]:font-[400] [&_textarea]:min-h-18 [&_textarea]:resize-y grid gap-1 text-meta font-[650] col-[1_/_-1]">Ghi chú<textarea value={note} maxLength={450} onChange={event => setNote(event.target.value)} /></label>
    </div>
    {error && <p role="alert" className={authSharedClass}>{error}</p>}
    <p className={metadataClass}>Chỉ lưu vào audit; không chuyển tiền và không ghi đè bằng chứng của đối tác hay Solana.</p>
    <button className={buttonSecondaryClass} type="submit" disabled={busy}>Lưu quyết định</button>
  </form>;
}

function MoneySummary({ summary }: { summary: Summary }) {
  return <section className="recon-section mb-12" aria-label="Tổng hợp theo đồng tiền">
    <SectionHeading title="Tiền đang ở đâu" aside={`${summary.flows} flow · Mô phỏng`} />
    <p className={metadataClass}>Mỗi loại tiền tính riêng, không quy đổi cộng chung. Chỉ tính bước đã có bằng chứng xác nhận.</p>
    <div className="grid grid-cols-3 gap-4 upto-760:grid-cols-[1fr]">
      {summary.currencies.map(currency => <article className="min-w-0 py-4 px-6 [border-width:1px] border-solid border-ink [border-top-width:3px] [border-top-style:solid] border-t-ink bg-cream [&_header]:flex [&_header]:flex-wrap [&_header]:items-center [&_header]:justify-between [&_header]:gap-2 [&_header]:mb-3 [&_h3]:m-0 [&_h3]:text-subsection [&_dl]:m-0 [&_dl>div]:grid [&_dl>div]:grid-cols-[minmax(0,_1fr)_auto] [&_dl>div]:gap-3 [&_dl>div]:py-3 [&_dl>div]:px-0 [&_dl>div]:[border-top-width:1px] [&_dl>div]:[border-top-style:solid] [&_dl>div]:border-t-line [&_dt]:text-soft-ink [&_dt]:text-meta [&_dt]:leading-[1.4] [&_dd]:grid [&_dd]:justify-items-end [&_dd]:m-0 [&_dd]:text-right [&_dd_span]:text-soft-ink [&_dd_span]:text-label" key={currency.currency}>
        <header><h3>{currency.currency}</h3>
          {currency.unknownSteps > 0 && <span className="recon-badge inline-flex items-center p-[2px_8px] [border-width:1.5px] border-solid border-ink text-label font-[700] whitespace-nowrap bg-[color:var(--recon-alert)]">{currency.unknownSteps} bước chưa rõ</span>}</header>
        {currency.buckets.length ? <dl>{currency.buckets.map(bucket => <div key={bucket.code}>
          <dt>{bucket.label}</dt><dd><strong>{amount(bucket.amount)} {currency.currency}</strong><span>{bucket.flows} flow</span></dd>
        </div>)}</dl> : <p className={metadataClass}>Chưa có khoản nào.</p>}
      </article>)}
    </div>
  </section>;
}

function FlowRow({ item, onSaved }: { item: Case; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const group = groupOf(item);
  const detailId = 'recon-detail-' + item.paymentFlowId;
  const lastSeen = boundaries(item).map(([, boundary]) => boundary.observedAt).sort().at(-1);
  return <li className={'recon-row [border-width:1px] border-solid border-ink [border-left-width:8px] [border-left-style:solid] border-l-[color:var(--progress-success)] bg-cream [&:where(.recon-row-attention)]:border-l-vermilion [&:where(.recon-row-running)]:border-l-acid recon-row-' + group}>
    <article aria-label={'Đối soát flow ' + item.paymentFlowId}>
      <div className="grid grid-cols-[minmax(130px,_170px)_minmax(80px,_110px)_minmax(0,_1fr)_auto] items-center gap-4 p-4 upto-1120:grid-cols-[minmax(0,_1fr)_auto]">
        <div className="recon-row-id grid gap-[2px] min-w-0">
          <Link className={adminDisputesShared2Class} to={'/work/' + encodeURIComponent(item.jobId)}>Job {short(item.jobId)}</Link>
          <span className={metadataClass}>Flow {short(item.paymentFlowId)}{lastSeen ? ' · ' + when(lastSeen) : ''}</span>
        </div>
        <strong className="text-[18px]">{amount(item.grossUsd)} USD</strong>
        <ol className="grid grid-cols-4 gap-2 m-0 p-0 [list-style:none] upto-1120:col-[1_/_-1] upto-1120:row-[2] upto-760:grid-cols-2" aria-label="Bốn chặng tiền">
          {boundaries(item).map(([key, boundary]) => <li key={key} className={'grid gap-[2px] min-w-0 p-[6px_8px] [border-width:1px] border-solid border-ink [&_span]:text-soft-ink [&_span]:text-[12px] [&_span]:leading-[1.3] [&_strong]:text-meta ' + reconClasses[tone(boundary.status)]}
            title={boundary.code}><span>{boundaryLabel[key]}</span><strong>{statusLabel(boundary.status)}</strong></li>)}
        </ol>
        <div className="recon-row-actions flex items-center gap-3 [justify-self:end] upto-1120:col-[1_/_-1] upto-1120:[justify-self:start]">
          <span className={'recon-badge inline-flex items-center p-[2px_8px] [border-width:1.5px] border-solid border-ink text-label font-[700] whitespace-nowrap ' + (group === 'attention' ? 'bg-[color:var(--recon-alert)]' : group === 'done' ? 'bg-[color:var(--recon-matched)]' : 'bg-[color:var(--recon-pending)]')}>{groupLabels[group]}</span>
          <button className={adminDisputesSharedClass} type="button" aria-expanded={open} aria-controls={detailId}
            onClick={() => setOpen(value => !value)}>{open ? 'Thu gọn' : 'Chi tiết'}</button>
        </div>
      </div>
      {open && <div className="grid gap-4 pt-0 px-4 pb-6 [border-top-width:1px] [border-top-style:solid] border-t-line" id={detailId}>
        <table className="w-full mt-4 border-collapse text-meta [&_th]:py-2 [&_th]:px-3 [&_th]:[border-bottom-width:1px] [&_th]:[border-bottom-style:solid] [&_th]:border-b-line [&_th]:text-left [&_th]:align-top [&_th]:wrap-anywhere [&_th]:text-soft-ink [&_th]:font-[650] [&_td]:py-2 [&_td]:px-3 [&_td]:[border-bottom-width:1px] [&_td]:[border-bottom-style:solid] [&_td]:border-b-line [&_td]:text-left [&_td]:align-top [&_td]:wrap-anywhere [&_code]:text-[12px] [&_code]:whitespace-normal upto-760:[&_thead]:hidden upto-760:[&_tr]:grid upto-760:[&_tr]:py-2 upto-760:[&_tr]:px-0 upto-760:[&_tr]:[border-bottom-width:1px] upto-760:[&_tr]:[border-bottom-style:solid] upto-760:[&_tr]:border-b-line upto-760:[&_td]:p-[2px_0] upto-760:[&_td]:[border-width:0] upto-760:[&_td]:border-none upto-760:[&_td]:border-[color:currentcolor]">
          <thead><tr><th>Chặng</th><th>Trạng thái</th><th>Mã đối soát</th><th>Nguồn bằng chứng</th><th>Thời điểm</th></tr></thead>
          <tbody>{boundaries(item).map(([key, boundary]) => <tr key={key}>
            <td>{boundaryLabel[key]}</td>
            <td><span className={'recon-badge inline-flex items-center p-[2px_8px] [border-width:1.5px] border-solid border-ink text-label font-[700] whitespace-nowrap ' + reconClasses[tone(boundary.status)]}>{statusLabel(boundary.status)}</span>
              {boundary.blocksNextAction && <span className={metadataClass}> · chặn bước tiếp</span>}</td>
            <td><code>{boundary.code}</code></td><td><code>{boundary.evidenceSource}</code></td><td>{when(boundary.observedAt)}</td>
          </tr>)}</tbody>
        </table>
        <EvidenceDisclosure summary="Mã tham chiếu">
          <dl className={contractCancellationShared2Class}>
            <div><dt>Flow</dt><dd><code>{item.paymentFlowId}</code></dd></div>
            <div><dt>Job</dt><dd><code>{item.jobId}</code></dd></div>
            <div><dt>Hợp đồng</dt><dd><code>{item.contractId}</code></dd></div>
            <div><dt>Milestone</dt><dd><code>{item.milestoneId}</code></dd></div>
            <div><dt>Số tiền</dt><dd>{amount(item.grossUsd)} USD · {amount(item.escrowUsdc)} USDC</dd></div>
          </dl>
        </EvidenceDisclosure>
        {!!item.reviews?.length && <section className="[&_h4]:mt-0 [&_h4]:mx-0 [&_h4]:mb-2 [&_h4]:text-[16px] [&_ul]:grid [&_ul]:gap-2 [&_ul]:m-0 [&_ul]:p-0 [&_ul]:[list-style:none] [&_li]:py-2 [&_li]:px-3 [&_li]:[border-left-width:3px] [&_li]:[border-left-style:solid] [&_li]:border-l-ink [&_li]:bg-pale-mint [&_li_p]:m-[4px_0_0] [&_li_p]:wrap-anywhere" aria-label="Lịch sử quyết định Admin">
          <h4>Lịch sử quyết định</h4>
          <ul>{item.reviews.map(review => <li key={review.reviewedAt + review.boundary}>
            <strong>{decisionLabels[review.decision] ?? review.decision}</strong> · {boundaryLabel[review.boundary] ?? review.boundary}
            <span className={metadataClass}> · {when(review.reviewedAt)}</span><p>{review.note}</p>
          </li>)}</ul>
        </section>}
        <div className="grid grid-cols-[repeat(auto-fit,_minmax(320px,_1fr))] gap-4 upto-760:grid-cols-[1fr]">
          {item.usdToClientUsdc.status === 'MATCHED' && item.clientUsdcToVault.code === 'VAULT_PENDING'
            && <ExpiredFundingCancel contractId={item.contractId} onSaved={onSaved} />}
          <ReviewForm paymentFlowId={item.paymentFlowId} onSaved={onSaved} />
        </div>
      </div>}
    </article>
  </li>;
}

export function UnifiedReconciliation() {
  const [cases, setCases] = useState<Cases>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [group, setGroup] = useState<Group | null>(null);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    void api.unifiedLedgerSummary().then(value => { if (active) setSummary(value); }).catch(() => { if (active) setSummary(null); });
    void api.unifiedReconciliation().then(value => {
      if (active) { setCases(value); setError(''); setLoadedAt(new Date()); }
    }).catch(() => {
      if (active) setError('Chưa đọc được bốn chặng đối soát. Không xử lý lệnh tiền khi chưa có bằng chứng.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tick]);

  const counts = useMemo(() => {
    const value = { attention: 0, running: 0, done: 0, all: cases.length };
    for (const item of cases) value[groupOf(item)] += 1;
    return value;
  }, [cases]);
  const selected: Group = group ?? (counts.attention ? 'attention' : 'all');
  const needle = query.trim().toLowerCase();
  const visible = cases.filter(item => (selected === 'all' || groupOf(item) === selected)
    && (!needle || [item.paymentFlowId, item.jobId, item.contractId, item.milestoneId].some(id => id.toLowerCase().includes(needle))));
  const refresh = () => setTick(value => value + 1);
  const choose = (next: Group) => { setGroup(next); setLimit(PAGE); };

  return <div className="finance-detail-page min-w-0 [--recon-matched:var(--color-pale-mint)] [--recon-pending:var(--color-pale-acid)] [--recon-alert:var(--color-pale-vermilion)]">
    <PageHeading eyebrow="Quản trị / Thanh toán" title="Đối soát luồng USDC"
      description="Theo dõi tiền của từng công việc qua bốn chặng. Chặng chưa khớp sẽ chặn bước tiền tiếp theo." />
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-6">
      <span className={metadataClass} role="status">{loading ? 'Đang đối chiếu đối tác và Solana…'
        : loadedAt ? 'Cập nhật lúc ' + loadedAt.toLocaleTimeString('vi-VN') : ''}</span>
      <button className={buttonSecondaryClass} disabled={loading} onClick={refresh}>Đọc lại bằng chứng</button>
    </div>
    {error && <p role="alert" className={authSharedClass}>{error}</p>}

    <div className="grid grid-cols-4 gap-3 mb-8 upto-760:grid-cols-2" role="group" aria-label="Lọc theo tình trạng">
      {(['attention', 'running', 'done', 'all'] as Group[]).map(key => <button key={key} type="button"
        className={'recon-kpi grid gap-2 justify-items-start p-4 [border-width:2px] border-solid border-ink bg-cream text-ink text-left cursor-pointer [&_span]:text-meta [&_span]:font-[650] [&_strong]:text-[36px] [&_strong]:leading-none [&_strong]:tracking-[-.03em] [&:where(.recon-kpi-attention)]:[border-left-width:10px] [&:where(.recon-kpi-attention)]:[border-left-style:solid] [&:where(.recon-kpi-attention)]:border-l-vermilion [&:where(.recon-kpi-running)]:[border-left-width:10px] [&:where(.recon-kpi-running)]:[border-left-style:solid] [&:where(.recon-kpi-running)]:border-l-acid [&:where(.recon-kpi-done)]:[border-left-width:10px] [&:where(.recon-kpi-done)]:[border-left-style:solid] [&:where(.recon-kpi-done)]:border-l-[color:var(--progress-success)] [&:where(.recon-kpi-all)]:[border-left-width:10px] [&:where(.recon-kpi-all)]:[border-left-style:solid] [&:where(.recon-kpi-all)]:border-l-ink [&:hover]:bg-pale-mint [:is(&.is-active)]:bg-ink [&.is-active]:text-cream [.recon-kpis-static_&]:cursor-default [.recon-kpis-static_&:hover]:bg-cream [.recon-kpis-static_&_strong]:text-[28px] [.recon-kpis-static_&_strong]:wrap-anywhere recon-kpi-' + key + (selected === key ? ' is-active' : '')} aria-pressed={selected === key}
        onClick={() => choose(key)}><span>{groupLabels[key]}</span><strong>{counts[key]}</strong></button>)}
    </div>

    {summary && <MoneySummary summary={summary} />}

    <section className="recon-section mb-12" aria-label="Danh sách flow">
      <SectionHeading title={groupLabels[selected]} aside={`${visible.length} flow`} />
      <label className="grid gap-2 max-w-110 mb-4 text-meta font-[650] [&_input]:w-full [&_input]:min-w-0 [&_input]:min-h-[42px] [&_input]:p-[8px_10px] [&_input]:[border-width:2px] [&_input]:border-solid [&_input]:border-ink [&_input]:bg-cream [&_input]:text-ink [&_input]:font-[400]">Tìm theo mã Job, flow, contract
        <input type="search" value={query} placeholder="Ví dụ: df84c4dd" onChange={event => { setQuery(event.target.value); setLimit(PAGE); }} /></label>
      {!loading && !error && visible.length === 0 && <p className={metadataClass}>Không có flow nào trong nhóm này.</p>}
      <ul className="grid gap-3 mt-0 mx-0 mb-6 p-0 [list-style:none]">
        {visible.slice(0, limit).map(item => <FlowRow key={item.paymentFlowId} item={item} onSaved={refresh} />)}
      </ul>
      {visible.length > limit && <button className={buttonSecondaryClass} type="button"
        onClick={() => setLimit(value => value + PAGE)}>Xem thêm {Math.min(PAGE, visible.length - limit)} flow</button>}
    </section>
  </div>;
}
