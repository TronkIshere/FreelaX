import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bell, Check, Coins, FileText, Gavel, RotateCcw, Star } from 'lucide-react';
import { api } from '@/api/client';
import { activityPresentation, isLongActivityMessage, type ActivityFamily } from '@/lib/activityPresentation';
import { PageHeading, StatePanel } from '@/components/ui/PageBlocks';
import { financePath } from '@/lib/financeStatus';
import { RoughBurst, RoughUnderline } from '@/components/ui/kinetic';
import type { Notification as MarketplaceNotification, Page } from '@/api/types';
import { buttonSecondaryClass, paginationClass } from '@/components/ui/classNames';

const familyIcons: Record<ActivityFamily, typeof FileText> = {
  work: FileText, finance: Coins, refund: RotateCcw, review: Star,
  dispute: Gavel, tax: FileText, neutral: Bell,
};
const stamp = (value: string | null) => value ? value.slice(0, 16).replace('T', ' · ') : 'Chưa có thời gian';
const financialEvents = new Set(['RELEASE_CONFIRMED', 'REFUND_PENDING', 'REFUND_CONFIRMED']);
const ratingEvents = new Set(['REVIEW_INVITED', 'REVIEW_PUBLISHED']);

function ActivityMessage({ message }: { message: string }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const long = isLongActivityMessage(message);
  // Only the original server text is clamped. Disclosure has no API/read-state side effects.
  return <div className="[.activity-page_&]:mb-[13px]">
    <p id={contentId} className={'activity-message-text [.activity-page_.activity-row-content_&]:m-0 [.activity-page_.activity-row-content_&]:text-[16px] [.activity-page_.activity-row-content_&]:leading-[1.55] [.activity-page_.activity-row-content_&]:max-w-[62ch] [.activity-page_.activity-row-content_&]:whitespace-pre-wrap [.activity-page_.activity-row-content_&]:wrap-anywhere [.activity-page_&.is-collapsed]:[display:-webkit-box] [.activity-page_&.is-collapsed]:[-webkit-box-orient:vertical] [.activity-page_&.is-collapsed]:[-webkit-line-clamp:3] [.activity-page_&.is-collapsed]:overflow-hidden [.activity-page_&.is-expanded]:p-[12px_14px] [.activity-page_&.is-expanded]:bg-cream [.activity-page_&.is-expanded]:[border-left-width:2px] [.activity-page_&.is-expanded]:[border-left-style:solid] [.activity-page_&.is-expanded]:border-l-soft-ink' + (long ? expanded ? ' is-expanded' : ' is-collapsed' : '')}>{message}</p>
    {long && <button className="activity-message-toggle [.activity-page_&]:block [.activity-page_&]:mt-2 [.activity-page_&]:p-[3px_0] [.activity-page_&]:bg-[color:transparent] [.activity-page_&]:text-ink [.activity-page_&]:[border-width:0] [.activity-page_&]:border-none [.activity-page_&]:border-[color:currentcolor] [.activity-page_&]:[font-style:inherit] [.activity-page_&]:[font-variant:inherit] [.activity-page_&]:[font-stretch:inherit] [.activity-page_&]:leading-[inherit] [.activity-page_&]:[font-family:inherit] [.activity-page_&]:text-[15px] [.activity-page_&]:font-[750] [.activity-page_&]:underline [.activity-page_&]:[text-decoration-style:solid] [.activity-page_&]:decoration-[color:currentcolor] [.activity-page_&]:[text-decoration-thickness:1.5px] [.activity-page_&]:[text-underline-offset:4px] [.activity-page_&]:cursor-pointer [.activity-page_&:focus-visible]:[outline-width:3px] [.activity-page_&:focus-visible]:[outline-style:solid] [.activity-page_&:focus-visible]:outline-cobalt [.activity-page_&:focus-visible]:[outline-offset:4px]" type="button" aria-expanded={expanded}
      aria-controls={contentId} onClick={() => setExpanded(value => !value)}>{expanded ? 'Thu gọn' : 'Xem thêm nội dung'}</button>}
  </div>;
}

export function Activity() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page<MarketplaceNotification> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const pendingRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActionError('');
    api.notifications(page).then(
      data => { if (active) { setResult(data); setLoading(false); } },
      cause => { if (active) { setError(cause instanceof Error ? cause.message : 'Không thể tải thông báo.'); setLoading(false); } },
    );
    return () => { active = false; };
  }, [page, attempt]);

  async function markRead(item: MarketplaceNotification) {
    if (item.read || pendingRef.current) return;
    pendingRef.current = item.id;
    setPendingId(item.id);
    setActionError('');
    try {
      const updated = await api.markNotificationRead(item.id);
      if (ratingEvents.has(item.type)) window.dispatchEvent(new Event('freelax:rating-update'));
      if (item.jobId && ['WORK_SUBMITTED', 'REVISION_REQUESTED', 'WORK_APPROVED', 'REVIEW_GRACE_STARTED', 'REVIEW_AUTO_APPROVED', 'DISPUTE_OPENED', 'DISPUTE_DECIDED'].includes(item.type)) {
        window.dispatchEvent(new CustomEvent('freelax:review-update', { detail: { jobId: item.jobId } }));
      }
      setResult(current => current ? { ...current, data: current.data.map(entry =>
        entry.id === item.id ? updated : entry) } : current);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Không thể đánh dấu đã đọc.');
    } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  }

  const items = result?.data ?? [];
  const unread = items.filter(item => !item.read).length;
  return <section className="activity-page" aria-label="Thông báo Marketplace">
    <PageHeading eyebrow="Marketplace / Hoạt động" title={<>Thông báo về <span className="text-vermilion relative inline-block">công việc của bạn.
      <RoughUnderline seedKey="activity-title" className="absolute w-[54%] h-4 -bottom-2 left-[23%]" />
      <RoughBurst seedKey="activity-title-rays" size={38} accent="ink" className="absolute right-[-35px] top-[-15px]" /></span></>}
      description="Đây là thông báo do Marketplace gửi cho tài khoản này, không phải nhật ký mọi sự kiện trên hệ thống."
      aside={result ? result.totalElements + ' thông báo trong tài khoản' : undefined} />
    {loading && <StatePanel kind="loading" title="Đang tải thông báo" body="Marketplace đang trả hoạt động của tài khoản." />}
    {!loading && error && <StatePanel kind="error" title="Không thể tải hoạt động" body={error}
      action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />}
    {!loading && !error && result && <>
      <div className="flex justify-between items-center gap-[15px] p-[24px_0_14px] [&_strong]:text-[13px] [.activity-page_&]:items-center [.activity-page_&]:gap-5 [.activity-page_&]:mb-0 [.activity-page_&]:p-[0_0_17px] [.activity-page_&_h2]:m-0 [.activity-page_&_h2]:text-[27px] [.activity-page_&_h2]:font-[850] [.activity-page_&_h2]:tracking-[-.02em] [.activity-page_&_strong]:text-[14px] [.activity-page_&_strong]:font-[650] upto-720:[.activity-page_&]:flex-wrap"><h2>Thông báo Marketplace</h2>
        <strong>{unread} chưa đọc trên trang này</strong></div>
      {items.length === 0 ? <StatePanel kind="empty" title="Chưa có thông báo"
        body="Khi công việc, bàn giao hoặc thanh toán có cập nhật, thông báo từ Marketplace sẽ xuất hiện tại đây." /> :
        <div className="activity-list [border-top-width:2px] [border-top-style:solid] border-t-ink [.activity-page_&]:[border-top-width:3px] [.activity-page_&]:[border-top-style:solid] [.activity-page_&]:border-t-ink">{items.map(item => {
          const presentation = activityPresentation(item.type);
          const Icon = familyIcons[presentation.family];
          return <article key={item.id}
          className={'activity-row grid grid-cols-[8px_minmax(0,_1fr)_auto] gap-[18px] [border-bottom-width:1px] [border-bottom-style:solid] border-b-line p-[19px_5px] [&.unread]:bg-[color:color-mix(in_srgb,_var(--color-mint)_25%,_var(--color-cream))] [&_h2]:m-[8px_0_7px] [&_h2]:text-[19px] [&_h2]:leading-[1.2] [&_p]:max-w-[76ch] [&_p]:m-[0_0_9px] [&_p]:wrap-anywhere [&_p]:whitespace-pre-wrap [&_p]:text-[14px] upto-520:grid-cols-[6px_minmax(0,_1fr)] upto-520:gap-[10px] [.activity-page_&]:[--event-rail:var(--color-ink)] [.activity-page_&]:[--event-surface:var(--color-cream)] [.activity-page_&]:[--event-type-ink:var(--color-ink)] [.activity-page_&]:relative [.activity-page_&]:grid-cols-[76px_minmax(0,_1fr)_164px] [.activity-page_&]:gap-[25px] [.activity-page_&]:p-[26px_18px_25px_26px] [.activity-page_&]:[border-bottom-width:2px] [.activity-page_&]:[border-bottom-style:solid] [.activity-page_&]:border-b-ink [.activity-page_&]:bg-cream [.activity-page_&::before]:[content:""] [.activity-page_&::before]:absolute [.activity-page_&::before]:left-0 [.activity-page_&::before]:top-[14px] [.activity-page_&::before]:bottom-[14px] [.activity-page_&::before]:w-[7px] [.activity-page_&::before]:bg-[color:var(--event-rail)] [.activity-page_&:where(.activity-tone-success)]:[--event-rail:var(--color-success)] [.activity-page_&:where(.activity-tone-success)]:[--event-surface:var(--color-mint)] [.activity-page_&:where(.activity-tone-active)]:[--event-rail:var(--color-cobalt)] [.activity-page_&:where(.activity-tone-active)]:[--event-surface:var(--color-cobalt)] [.activity-page_&:where(.activity-tone-active)]:[--event-type-ink:var(--color-cream)] [.activity-page_&:where(.activity-tone-attention)]:[--event-rail:var(--color-acid)] [.activity-page_&:where(.activity-tone-attention)]:[--event-surface:var(--color-acid)] [.activity-page_&:where(.activity-tone-error)]:[--event-rail:var(--color-vermilion)] [.activity-page_&:where(.activity-tone-error)]:[--event-surface:var(--color-vermilion)] [.activity-page_&:where(.activity-tone-error)]:[--event-type-ink:var(--color-cream)] [.activity-page_&:where(.activity-tone-closed)]:[--event-surface:var(--color-ink)] [.activity-page_&:where(.activity-tone-closed)]:[--event-type-ink:var(--color-cream)] upto-1100:[.activity-page_&]:grid-cols-[62px_minmax(0,_1fr)_148px] upto-1100:[.activity-page_&]:gap-5 upto-1100:[.activity-page_&]:p-[24px_12px_24px_23px] upto-720:[.activity-page_&]:grid-cols-[62px_minmax(0,_1fr)] activity-tone-' + presentation.tone + (item.read ? '' : ' unread')}>
          <div className="bg-[color:transparent] [.activity-row.unread_&]:bg-vermilion [.activity-page_&]:bg-[color:transparent] [.activity-page_&]:flex [.activity-page_&]:items-start [.activity-page_&]:pt-[9px] [.activity-page_.activity-row.unread_&]:bg-[color:transparent] [.activity-page_.activity-row.unread_&]:flex [.activity-page_.activity-row.unread_&]:items-start [.activity-page_.activity-row.unread_&]:pt-[9px]" aria-hidden="true"><div className="relative w-[70px] h-19 grid [place-items:center] bg-cream [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] [transform:rotate(-2deg)] [&::before]:[content:''] [&::before]:absolute [&::before]:z-[-1] [&::before]:inset-[-5px_6px_5px_-6px] [&::before]:bg-cream [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:[transform:rotate(6deg)] [&_svg]:mt-[-6px] upto-1100:w-14 upto-1100:h-16 upto-1100:[&_svg]:w-[30px] upto-1100:[&_svg]:h-[30px]">
            <span className="absolute w-[30px] h-[11px] left-[13px] top-[-6px] bg-[color:var(--event-rail)] [border-width:1px] border-solid border-ink [transform:rotate(4deg)] upto-1100:left-[10px] upto-1100:w-[26px]" /><Icon size={34} strokeWidth={1.8} />
            <span className="absolute bottom-[9px] left-[17px] w-[34px] h-[2px] bg-ink [&::after]:[content:''] [&::after]:absolute [&::after]:top-[5px] [&::after]:left-0 [&::after]:w-[23px] [&::after]:h-[2px] [&::after]:bg-ink upto-1100:left-[11px] upto-1100:w-[30px] upto-1100:bottom-2" />
          </div></div>
          <div className="activity-row-content [&>a]:text-[13px] [&>a]:font-[900] [&>a]:[text-underline-offset:4px] [.activity-page_&]:min-w-0 [.activity-page_&_h3]:m-[0_0_9px] [.activity-page_&_h3]:text-[24px] [.activity-page_&_h3]:font-[850] [.activity-page_&_h3]:leading-[1.25] [.activity-page_&_h3]:tracking-[-.02em] [.activity-page_&_h3]:wrap-anywhere [.activity-page_&>a]:inline-flex [.activity-page_&>a]:items-center [.activity-page_&>a]:gap-[7px] [.activity-page_&>a]:text-[15px] [.activity-page_&>a]:font-[750] [.activity-page_&>a]:[text-decoration-thickness:1.5px] [.activity-page_&>a]:[text-underline-offset:4px] [.activity-page_&>a_svg]:[transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [.activity-page_&>a:hover_svg]:[transform:translate(3px,_-2px)] [.activity-page_&>a:focus-visible_svg]:[transform:translate(3px,_-2px)] upto-1100:[.activity-page_&_h3]:text-[22px] motion-reduce:[.activity-page_&>a_svg]:[transition:none] motion-reduce:[.activity-page_&>a:hover_svg]:[transform:none] motion-reduce:[:is(.activity-page)_&>a:focus-visible_svg]:[transform:none]"><div className="activity-row-meta flex flex-wrap gap-[8px_20px] items-baseline text-[12px] [&_span]:font-[900] [&_time]:text-soft-ink [.activity-page_&]:items-center [.activity-page_&]:gap-[9px_15px] [.activity-page_&]:mb-3 [.activity-page_&]:text-[14px] [.activity-page_&_time]:text-[14px] [.activity-page_&_time]:leading-[1.4]">
            <span className="activity-event-type [.activity-page_.activity-row-meta_&]:inline-block [.activity-page_.activity-row-meta_&]:p-[6px_10px] [.activity-page_.activity-row-meta_&]:[border-width:2px] [.activity-page_.activity-row-meta_&]:border-solid [.activity-page_.activity-row-meta_&]:border-ink [.activity-page_.activity-row-meta_&]:bg-[color:var(--event-surface)] [.activity-page_.activity-row-meta_&]:text-[color:var(--event-type-ink)] [.activity-page_.activity-row-meta_&]:text-[15px] [.activity-page_.activity-row-meta_&]:font-[800] [.activity-page_.activity-row-meta_&]:leading-[1.35]">{presentation.label}</span><time dateTime={item.createdAt ?? undefined}>{stamp(item.createdAt)}</time></div>
            <h3>{item.title}</h3><ActivityMessage key={item.message} message={item.message} />
            {/* amount has no currency/unit in Notification; preserve the server message without guessing. */}
            {item.jobId && <Link to={financialEvents.has(item.type) ? financePath(item.jobId) : '/work/' + encodeURIComponent(item.jobId) + (ratingEvents.has(item.type) ? '#contract-reviews' : '')}>
              {financialEvents.has(item.type) ? 'Xem bằng chứng tài chính' : ratingEvents.has(item.type) ? 'Xem đánh giá hợp đồng' : 'Xem công việc'} <ArrowUpRight size={21} aria-hidden="true" /></Link>}
          </div>
          <div className="min-w-[110px] text-right text-[12px] font-[850] upto-520:col-[2] upto-520:text-left [.activity-page_&]:min-w-0 [.activity-page_&]:flex [.activity-page_&]:flex-col [.activity-page_&]:items-end [.activity-page_&]:gap-4 [.activity-page_&]:pt-[3px] [.activity-page_&]:text-[14px] upto-720:[.activity-page_&]:col-[2] upto-720:[.activity-page_&]:flex-row upto-720:[.activity-page_&]:items-center upto-720:[.activity-page_&]:flex-wrap"><span className={'activity-read-state [.activity-page_&]:inline-flex [.activity-page_&]:items-center [.activity-page_&]:gap-[5px] [.activity-page_&]:bg-acid [.activity-page_&]:text-ink [.activity-page_&]:[border-width:2px] [.activity-page_&]:border-solid [.activity-page_&]:border-ink [.activity-page_&]:p-[6px_10px] [.activity-page_&]:text-[14px] [.activity-page_&]:font-[850] [.activity-page_&.is-read]:border-[color:transparent] [.activity-page_&.is-read]:bg-[color:transparent] [.activity-page_&.is-read]:text-soft-ink [.activity-page_&.is-read]:font-[500]' + (item.read ? ' is-read' : '')}>
            {item.read && <Check size={15} aria-hidden="true" />}{item.read ? 'Đã đọc' : 'Chưa đọc'}</span>
            {!item.read && <button className="activity-mark-read [.activity-page_&]:w-full [.activity-page_&]:min-h-[42px] [.activity-page_&]:p-[9px_10px] [.activity-page_&]:bg-ink [.activity-page_&]:[border-width:2px] [.activity-page_&]:border-solid [.activity-page_&]:border-ink [.activity-page_&]:text-cream [.activity-page_&]:[font-style:inherit] [.activity-page_&]:[font-variant:inherit] [.activity-page_&]:[font-stretch:inherit] [.activity-page_&]:leading-[inherit] [.activity-page_&]:[font-family:inherit] [.activity-page_&]:text-[14px] [.activity-page_&]:font-[800] [.activity-page_&]:cursor-pointer [.activity-page_&]:[box-shadow:2px_2px_0_var(--color-ink)] [.activity-page_&:disabled]:[cursor:wait] [.activity-page_&:disabled]:bg-soft-ink [.activity-page_&:disabled]:opacity-[1] [.activity-page_&:disabled]:[box-shadow:none] [.activity-page_&:focus-visible]:[outline-width:3px] [.activity-page_&:focus-visible]:[outline-style:solid] [.activity-page_&:focus-visible]:outline-cobalt [.activity-page_&:focus-visible]:[outline-offset:4px] [transition:transform_160ms_ease-out,_box-shadow_160ms_ease-out] [&:hover:not(:disabled)]:[transform:translate(-1px,_-1px)] [&:hover:not(:disabled)]:[box-shadow:3px_3px_0_var(--color-ink)] [&:focus-visible]:[transform:translate(-1px,_-1px)] [:is(&:focus-visible)]:[box-shadow:3px_3px_0_var(--color-ink)] upto-720:w-auto motion-reduce:[transition:none] motion-reduce:[&:hover:not(:disabled)]:[transform:none] motion-reduce:[&:focus-visible]:[transform:none]" type="button" disabled={!!pendingId}
              onClick={() => void markRead(item)}>{pendingId === item.id ? 'Đang lưu…' : 'Đánh dấu đã đọc'}</button>}</div>
        </article>; })}</div>}
      {actionError && <p className="[border-left-width:5px] [border-left-style:solid] border-l-vermilion m-0! p-[8px_11px] bg-pale-vermilion text-ink text-[13px] font-[800] mt-[15px]! [.job-detail_.action-band_&]:basis-full" role="alert">{actionError}</p>}
      <nav className={paginationClass} aria-label="Phân trang thông báo">
        <span>Trang {result.totalPages ? page + 1 : 0}/{result.totalPages}</span>
        <div><button className={buttonSecondaryClass} type="button" disabled={page === 0}
          onClick={() => setPage(value => value - 1)}>Trang trước</button>
          <button className={buttonSecondaryClass} type="button"
            disabled={page >= result.totalPages - 1} onClick={() => setPage(value => value + 1)}>Trang sau</button></div>
      </nav>
    </>}
  </section>;
}
