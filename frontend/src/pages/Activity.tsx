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
  return <div className="mb-3.25">
    <p id={contentId} className={'activity-message-text [.activity-page_.activity-row-content_&]:m-0 [.activity-page_.activity-row-content_&]:text-body [.activity-page_.activity-row-content_&]:leading-[1.55] [.activity-page_.activity-row-content_&]:max-w-[62ch] [.activity-page_.activity-row-content_&]:whitespace-pre-wrap [.activity-page_.activity-row-content_&]:wrap-anywhere [.activity-page_&.is-collapsed]:[display:-webkit-box] [.activity-page_&.is-collapsed]:[-webkit-box-orient:vertical] [.activity-page_&.is-collapsed]:[-webkit-line-clamp:3] [.activity-page_&.is-collapsed]:overflow-hidden [.activity-page_&.is-expanded]:p-[12px_14px] [.activity-page_&.is-expanded]:bg-cream [.activity-page_&.is-expanded]:[border-left-width:2px] [.activity-page_&.is-expanded]:[border-left-style:solid] [.activity-page_&.is-expanded]:border-l-soft-ink' + (long ? expanded ? ' is-expanded' : ' is-collapsed' : '')}>{message}</p>
    {long && <button className="activity-message-toggle block mt-2 p-[3px_0] bg-transparent text-ink [border-width:0] border-none border-current [font-style:inherit] [font-variant:inherit] font-stretch-[inherit] leading-[inherit] font-[inherit] text-[15px] font-[750] underline decoration-solid decoration-current decoration-[1.5px] underline-offset-4 cursor-pointer [.activity-page_&:focus-visible]:[outline-width:3px] [.activity-page_&:focus-visible]:[outline-style:solid] [.activity-page_&:focus-visible]:outline-cobalt [.activity-page_&:focus-visible]:outline-offset-4" type="button" aria-expanded={expanded}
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
      <div className="flex justify-between items-center gap-5 mb-0 p-[0_0_17px] [.activity-page_&_h2]:m-0 [.activity-page_&_h2]:text-[27px] [.activity-page_&_h2]:font-[850] [.activity-page_&_h2]:tracking-[-.02em] [.activity-page_&_strong]:text-meta [.activity-page_&_strong]:font-[650] upto-720:flex-wrap"><h2>Thông báo Marketplace</h2>
        <strong className={"text-label"}>{unread} chưa đọc trên trang này</strong></div>
      {items.length === 0 ? <StatePanel kind="empty" title="Chưa có thông báo"
        body="Khi công việc, bàn giao hoặc thanh toán có cập nhật, thông báo từ Marketplace sẽ xuất hiện tại đây." /> :
        <div className="activity-list [border-top-width:3px] [border-top-style:solid] border-t-ink">{items.map(item => {
          const presentation = activityPresentation(item.type);
          const Icon = familyIcons[presentation.family];
          return <article key={item.id}
          className={'activity-row grid [&_h2]:m-[8px_0_7px] [&_h2]:text-[19px] [&_h2]:leading-[1.2] [&_p]:max-w-[76ch] [&_p]:m-[0_0_9px] [&_p]:wrap-anywhere [&_p]:whitespace-pre-wrap [&_p]:text-meta [--event-rail:var(--color-ink)] [--event-surface:var(--color-cream)] [--event-type-ink:var(--color-ink)] relative grid-cols-[76px_minmax(0,1fr)_164px] gap-6.25 p-[26px_18px_25px_26px] [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink bg-cream [.activity-page_&::before]:[content:""] [.activity-page_&::before]:absolute [.activity-page_&::before]:left-0 [.activity-page_&::before]:top-3.5 [.activity-page_&::before]:bottom-3.5 [.activity-page_&::before]:w-1.75 [.activity-page_&::before]:bg-(--event-rail) [.activity-page_&:where(.activity-tone-success)]:[--event-rail:var(--color-success)] [.activity-page_&:where(.activity-tone-success)]:[--event-surface:var(--color-mint)] [.activity-page_&:where(.activity-tone-active)]:[--event-rail:var(--color-cobalt)] [.activity-page_&:where(.activity-tone-active)]:[--event-surface:var(--color-cobalt)] [.activity-page_&:where(.activity-tone-active)]:[--event-type-ink:var(--color-cream)] [.activity-page_&:where(.activity-tone-attention)]:[--event-rail:var(--color-acid)] [.activity-page_&:where(.activity-tone-attention)]:[--event-surface:var(--color-acid)] [.activity-page_&:where(.activity-tone-error)]:[--event-rail:var(--color-vermilion)] [.activity-page_&:where(.activity-tone-error)]:[--event-surface:var(--color-vermilion)] [.activity-page_&:where(.activity-tone-error)]:[--event-type-ink:var(--color-cream)] [.activity-page_&:where(.activity-tone-closed)]:[--event-surface:var(--color-ink)] [.activity-page_&:where(.activity-tone-closed)]:[--event-type-ink:var(--color-cream)] upto-1100:grid-cols-[62px_minmax(0,1fr)_148px] upto-1100:gap-5 upto-1100:p-[24px_12px_24px_23px] upto-720:grid-cols-[62px_minmax(0,1fr)] activity-tone-' + presentation.tone + (item.read ? '' : ' unread')}>
          <div className="[.activity-row.unread_&]:bg-vermilion bg-transparent flex items-start pt-2.25 [.activity-page_.activity-row.unread_&]:bg-transparent [.activity-page_.activity-row.unread_&]:flex [.activity-page_.activity-row.unread_&]:items-start [.activity-page_.activity-row.unread_&]:pt-2.25" aria-hidden="true"><div className="relative w-17.5 h-19 grid place-items-center bg-cream [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] transform-[rotate(-2deg)] [&::before]:[content:''] [&::before]:absolute [&::before]:z-[-1] [&::before]:inset-[-5px_6px_5px_-6px] [&::before]:bg-cream [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:transform-[rotate(6deg)] [&_svg]:-mt-1.5 upto-1100:w-14 upto-1100:h-16 upto-1100:[&_svg]:w-7.5 upto-1100:[&_svg]:h-7.5">
            <span className="absolute w-7.5 h-2.75 left-3.25 -top-1.5 bg-(--event-rail) [border-width:1px] border-solid border-ink transform-[rotate(4deg)] upto-1100:left-2.5 upto-1100:w-6.5" /><Icon size={34} strokeWidth={1.8} />
            <span className="absolute bottom-2.25 left-4.25 w-8.5 h-0.5 bg-ink [&::after]:[content:''] [&::after]:absolute [&::after]:top-1.25 [&::after]:left-0 [&::after]:w-5.75 [&::after]:h-0.5 [&::after]:bg-ink upto-1100:left-2.75 upto-1100:w-7.5 upto-1100:bottom-2" />
          </div></div>
          <div className="activity-row-content min-w-0 [.activity-page_&_h3]:m-[0_0_9px] [.activity-page_&_h3]:text-[24px] [.activity-page_&_h3]:font-[850] [.activity-page_&_h3]:leading-tight [.activity-page_&_h3]:tracking-[-.02em] [.activity-page_&_h3]:wrap-anywhere [.activity-page_&>a]:inline-flex [.activity-page_&>a]:items-center [.activity-page_&>a]:gap-1.75 [.activity-page_&>a]:text-[15px] [.activity-page_&>a]:font-[750] [.activity-page_&>a]:decoration-[1.5px] [.activity-page_&>a]:underline-offset-4 [.activity-page_&>a_svg]:[transition:transform_160ms_ease-out,box-shadow_160ms_ease-out] [.activity-page_&>a:hover_svg]:transform-[translate(3px,-2px)] [.activity-page_&>a:focus-visible_svg]:transform-[translate(3px,-2px)] upto-1100:[.activity-page_&_h3]:text-[22px] motion-reduce:[.activity-page_&>a_svg]:[transition:none] motion-reduce:[.activity-page_&>a:hover_svg]:transform-none motion-reduce:[:is(.activity-page)_&>a:focus-visible_svg]:transform-none"><div className="activity-row-meta flex flex-wrap items-center gap-[9px_15px] mb-3 text-meta [.activity-page_&_time]:text-meta [.activity-page_&_time]:leading-[1.4]">
            <span className="activity-event-type [.activity-page_.activity-row-meta_&]:inline-block [.activity-page_.activity-row-meta_&]:p-[6px_10px] [.activity-page_.activity-row-meta_&]:[border-width:2px] [.activity-page_.activity-row-meta_&]:border-solid [.activity-page_.activity-row-meta_&]:border-ink [.activity-page_.activity-row-meta_&]:bg-(--event-surface) [.activity-page_.activity-row-meta_&]:text-(--event-type-ink) [.activity-page_.activity-row-meta_&]:text-[15px] [.activity-page_.activity-row-meta_&]:font-extrabold [.activity-page_.activity-row-meta_&]:leading-[1.35]">{presentation.label}</span><time className={"text-soft-ink"} dateTime={item.createdAt ?? undefined}>{stamp(item.createdAt)}</time></div>
            <h3>{item.title}</h3><ActivityMessage key={item.message} message={item.message} />
            {/* amount has no currency/unit in Notification; preserve the server message without guessing. */}
            {item.jobId && <Link className={"text-label font-black underline-offset-4"} to={financialEvents.has(item.type) ? financePath(item.jobId) : '/work/' + encodeURIComponent(item.jobId) + (ratingEvents.has(item.type) ? '#contract-reviews' : '')}>
              {financialEvents.has(item.type) ? 'Xem bằng chứng tài chính' : ratingEvents.has(item.type) ? 'Xem đánh giá hợp đồng' : 'Xem công việc'} <ArrowUpRight size={21} aria-hidden="true" /></Link>}
          </div>
          <div className="text-right font-[850] upto-520:text-left min-w-0 flex flex-col items-end gap-4 pt-0.75 text-meta upto-720:col-2 upto-720:flex-row upto-720:items-center upto-720:flex-wrap"><span className={'activity-read-state inline-flex items-center gap-1.25 bg-acid text-ink [border-width:2px] border-solid border-ink p-[6px_10px] text-meta font-[850] [.activity-page_&.is-read]:border-transparent [.activity-page_&.is-read]:bg-transparent [.activity-page_&.is-read]:text-soft-ink [.activity-page_&.is-read]:font-medium' + (item.read ? ' is-read' : '')}>
            {item.read && <Check size={15} aria-hidden="true" />}{item.read ? 'Đã đọc' : 'Chưa đọc'}</span>
            {!item.read && <button className="activity-mark-read w-full min-h-10.5 p-[9px_10px] bg-ink [border-width:2px] border-solid border-ink text-cream [font-style:inherit] [font-variant:inherit] font-stretch-[inherit] leading-[inherit] font-[inherit] text-meta font-extrabold cursor-pointer [box-shadow:2px_2px_0_var(--color-ink)] [.activity-page_&:disabled]:cursor-wait [.activity-page_&:disabled]:bg-soft-ink [.activity-page_&:disabled]:opacity-[1] [.activity-page_&:disabled]:[box-shadow:none] [.activity-page_&:focus-visible]:[outline-width:3px] [.activity-page_&:focus-visible]:[outline-style:solid] [.activity-page_&:focus-visible]:outline-cobalt [.activity-page_&:focus-visible]:outline-offset-4 [transition:transform_160ms_ease-out,box-shadow_160ms_ease-out] [&:hover:not(:disabled)]:transform-[translate(-1px,-1px)] [&:hover:not(:disabled)]:[box-shadow:3px_3px_0_var(--color-ink)] focus-visible:transform-[translate(-1px,-1px)] focus-visible:[box-shadow:3px_3px_0_var(--color-ink)] motion-reduce:[transition:none] motion-reduce:[&:hover:not(:disabled)]:transform-none motion-reduce:focus-visible:transform-none" type="button" disabled={!!pendingId}
              onClick={() => void markRead(item)}>{pendingId === item.id ? 'Đang lưu…' : 'Đánh dấu đã đọc'}</button>}</div>
        </article>; })}</div>}
      {actionError && <p className="[border-left-width:5px] [border-left-style:solid] border-l-vermilion m-0! p-[8px_11px] bg-pale-vermilion text-ink text-label font-extrabold mt-3.75!" role="alert">{actionError}</p>}
      <nav className={paginationClass} aria-label="Phân trang thông báo">
        <span>Trang {result.totalPages ? page + 1 : 0}/{result.totalPages}</span>
        <div className={"flex gap-2"}><button className={buttonSecondaryClass} type="button" disabled={page === 0}
          onClick={() => setPage(value => value - 1)}>Trang trước</button>
          <button className={buttonSecondaryClass} type="button"
            disabled={page >= result.totalPages - 1} onClick={() => setPage(value => value + 1)}>Trang sau</button></div>
      </nav>
    </>}
  </section>;
}
