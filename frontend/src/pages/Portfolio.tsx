import { adminDisputesShared2Class, adminDisputesSharedClass, buttonClass, buttonSecondaryClass, contractCancellationSharedClass, metadataClass, profileFieldGroupClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api/client';
import { ActionGroup, SectionHeading } from '@/components/ui/PageBlocks';
import { DisputeError } from './ContractDispute';
import { profileUrl, skillList, validatePortfolio } from '@/lib/profileContracts';
import type { PortfolioInput, PortfolioItem } from '@/api/types';
import { FileText, FolderOpen, Plus } from 'lucide-react';

const blank: PortfolioInput = { title: '', description: '', projectUrl: null, thumbnailUrl: null, skills: [], completedAt: null, sortOrder: 0 };
export function Portfolio({ userId, editable = false }: { userId: string; editable?: boolean }) {
  const [items, setItems] = useState<PortfolioItem[] | null>(null); const [error, setError] = useState<unknown>(null);
  const [draft, setDraft] = useState<PortfolioInput | null>(null); const [item, setItem] = useState<PortfolioItem | undefined>();
  const [skillsText, setSkillsText] = useState('');
  const [deleting, setDeleting] = useState<PortfolioItem | null>(null); const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false); const [reconciled, setReconciled] = useState(false); const [notice, setNotice] = useState('');
  const lock = useRef(false); const generation = useRef(0);
  const load = useCallback(async () => {
    const current = ++generation.current;
    try { const rows = await api.portfolio(userId); if (current === generation.current) { setItems(rows); setReconciled(true); return rows; } }
    catch (e) { if (current === generation.current) setError(e); } return null;
  }, [userId]);
  useEffect(() => { setItems(null); void load(); const requests = generation; return () => { requests.current++; }; }, [load]);
  async function save() {
    if (!draft || lock.current || uncertain) return;
    const payload = { ...draft, skills: skillList(skillsText), title: draft.title.trim(), description: draft.description.trim(), projectUrl: draft.projectUrl?.trim() || null, thumbnailUrl: draft.thumbnailUrl?.trim() || null };
    const invalid = validatePortfolio(payload); if (invalid) { setError(invalid); return; }
    lock.current = true; setBusy(true); setError(null); setNotice('');
    try { await api.savePortfolio(payload, item); setDraft(null); setItem(undefined); setNotice('Đã lưu portfolio.'); await load(); }
    catch (e) { setError(e); setUncertain(true); setReconciled(false); await load(); }
    finally { lock.current = false; setBusy(false); }
  }
  async function remove() {
    if (!deleting || lock.current || uncertain) return;
    lock.current = true; setBusy(true); setError(null); setNotice('');
    try { await api.deletePortfolio(deleting.id); setDeleting(null); setNotice('Đã xóa portfolio.'); await load(); }
    catch (e) { setError(e); setUncertain(true); setReconciled(false); const rows = await load(); if (rows && !rows.some(r => r.id === deleting.id)) { setDeleting(null); setUncertain(false); setNotice('Danh sách máy chủ không còn mục này.'); } }
    finally { lock.current = false; setBusy(false); }
  }
  const change = (key: keyof PortfolioInput, value: unknown) => setDraft(d => d ? { ...d, [key]: value } : d);
  return <section className="portfolio-section my-10 min-w-0 [border-top-width:3px] [border-top-style:solid] border-t-ink pt-5 mt-7.5"><div className="portfolio-section-heading flex items-start gap-3.5 [.profile-document_&>svg]:shrink-0 [.profile-document_&>svg]:mt-0.75 [.profile-document_&_h2]:text-[28px] [.profile-document_&_h2]:font-[850]"><FolderOpen size={28} aria-hidden="true" /><SectionHeading title="Portfolio" description="Công trình do chủ hồ sơ giới thiệu." aside={items ? `${items.length} công trình` : undefined} /></div>
    <DisputeError error={error} />{notice && <p role="status">{notice}</p>}
    {items === null ? <p role="status">Đang đọc portfolio…</p> : !items.length ? <p className="m-[0_0_22px] text-body">Chưa có công trình được giới thiệu.</p> : items.map((row, index) => <article className="portfolio-record wrap-anywhere grid grid-cols-[84px_minmax(0,1fr)] gap-6 p-[22px_0] [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink [.profile-document_&_h3]:text-[24px] [.profile-document_&_h3]:font-[850] [.profile-document_&_h3]:leading-tight [.profile-document_&_h3]:m-[0_0_12px] upto-1100:grid-cols-[66px_minmax(0,1fr)] upto-1100:gap-5" key={row.id}>
      <div className="portfolio-plate relative w-18 h-20 m-[6px_0_0_4px] bg-mint [border-width:2px] border-solid border-ink [box-shadow:4px_4px_0_var(--color-ink)] transform-[rotate(-2deg)] grid place-items-center [.profile-document_&_span]:absolute [.profile-document_&_span]:top-1.25 [.profile-document_&_span]:left-1.5 [.profile-document_&_span]:text-[12px] [.profile-document_&_span]:font-extrabold [.profile-document_&_i]:absolute [.profile-document_&_i]:-top-1.5 [.profile-document_&_i]:right-2 [.profile-document_&_i]:w-6.25 [.profile-document_&_i]:h-2.25 [.profile-document_&_i]:bg-cream [.profile-document_&_i]:[border-width:1px] [.profile-document_&_i]:border-solid [.profile-document_&_i]:border-ink [.profile-document_&_i]:transform-[rotate(5deg)] upto-1100:w-14.5 upto-1100:h-16 motion-reduce:transform-none motion-reduce:[.profile-document_&_i]:transform-none" aria-hidden="true"><span>{String(index + 1).padStart(2, '0')}</span><FileText size={30} /><i /></div>
      <div className="min-w-0"><h3>{row.title}</h3><p className={contractCancellationSharedClass}>{row.description}</p>
      {!!row.skills.length && <p className="profile-tokens flex flex-wrap gap-2 m-0">{row.skills.map((skill, i) => <span className={"max-w-full p-[5px_9px] [border-width:1.5px] border-solid border-ink bg-cream text-[15px] font-[650] leading-[1.4] wrap-anywhere"} key={i}>{skill}{i < row.skills.length - 1 && <span className="absolute w-px h-px p-0 -m-px [clip-path:inset(50%)] overflow-hidden whitespace-nowrap">, </span>}</span>)}</p>}{row.completedAt && <p className={metadataClass}>Hoàn thành: {row.completedAt}</p>}
      {(['projectUrl', 'thumbnailUrl'] as const).map(field => { const url = profileUrl(row[field]); return url ? <p key={field}><a className={adminDisputesShared2Class} href={url.href} target="_blank" rel="noopener noreferrer">{field === 'projectUrl' ? 'Xem công trình' : 'Xem ảnh giới thiệu'} · {url.hostname} ↗</a></p> : null; })}
      {editable && <ActionGroup><button className={buttonSecondaryClass} disabled={busy || uncertain} onClick={() => { setItem(row); setDraft({ ...row }); setSkillsText(row.skills.join(', ')); setDeleting(null); }}>Sửa {row.title}</button><button className="[border-width:0] border-none border-current [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink p-[5px_0] bg-transparent text-ink text-left font-[650] [&:hover:not(:disabled)]:border-b-vermilion [.profile-document_.portfolio-section>&]:mr-4.5 [.profile-document_.portfolio-section>&]:text-[15px] text-[15px] decoration-vermilion decoration-2" disabled={busy || uncertain} onClick={() => { setDeleting(row); setDraft(null); }}>Xóa {row.title}</button></ActionGroup>}</div>
    </article>)}
    <button className={adminDisputesSharedClass} disabled={busy} onClick={() => void load()}>Đọc lại portfolio</button>
    {editable && <button className="button button-secondary portfolio-add inline-flex items-center justify-center min-h-11.5 max-w-full border-solid border-ink [text-decoration:none] text-center leading-[1.35] text-[15px] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [border-width:1px] p-[12px_21px] bg-transparent text-ink font-semibold [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 [&:hover:not(:disabled)]:bg-pale-mint [&:hover:not(:disabled)]:text-ink motion-reduce:[transition:none] gap-1.75" disabled={busy || uncertain || !items || items.length >= 12} onClick={() => { setDraft({ ...blank }); setSkillsText(''); setItem(undefined); setDeleting(null); setError(null); }}><Plus size={18} aria-hidden="true" />Thêm công trình</button>}
    {editable && draft && <form className="profile-editor portfolio-editor py-6 [&_fieldset]:min-w-0 [&_fieldset]:m-[0_0_1.25rem] [&_fieldset]:p-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-current max-w-none m-[26px_0] pt-5 [border-top-width:3px] [border-top-style:solid] border-t-ink [.profile-document_&_label]:text-[15px] [.profile-document_&_label]:font-[650] [.profile-document_&_label]:min-w-0 [.profile-document_&_input]:bg-cream [.profile-document_&_input]:[border-width:2px] [.profile-document_&_input]:border-solid [.profile-document_&_input]:border-ink [.profile-document_&_input]:p-[10px_12px] [.profile-document_&_input]:text-body [.profile-document_&_input]:font-normal [.profile-document_&_textarea]:bg-cream [.profile-document_&_textarea]:[border-width:2px] [.profile-document_&_textarea]:border-solid [.profile-document_&_textarea]:border-ink [.profile-document_&_textarea]:p-[10px_12px] [.profile-document_&_textarea]:text-body [.profile-document_&_textarea]:font-normal [.profile-document_&_textarea]:min-h-36" onSubmit={e => { e.preventDefault(); void save(); }}><SectionHeading title={item ? 'Sửa công trình' : 'Thêm công trình'} level={3} />
      <fieldset disabled={busy || uncertain}><fieldset className={profileFieldGroupClass}><legend>Nội dung công trình</legend><label className={"grid gap-2 my-4"}>Tiêu đề công trình<input className={"w-full min-w-0"} value={draft.title} maxLength={160} onChange={e => change('title', e.target.value)} /></label>
        <label className={"grid gap-2 my-4"}>Mô tả công trình<textarea className={"w-full min-w-0 min-h-28"} value={draft.description} maxLength={2000} onChange={e => change('description', e.target.value)} /></label>
        </fieldset><fieldset className={profileFieldGroupClass}><legend>Liên kết đã khai báo</legend><div className="grid grid-cols-2 gap-[0_24px]">
        <label className={"grid gap-2 my-4"}>URL công trình HTTPS<input className={"w-full min-w-0"} value={draft.projectUrl || ''} maxLength={2048} onChange={e => change('projectUrl', e.target.value || null)} /></label>
        <label className={"grid gap-2 my-4"}>URL ảnh giới thiệu HTTPS<input className={"w-full min-w-0"} value={draft.thumbnailUrl || ''} maxLength={2048} onChange={e => change('thumbnailUrl', e.target.value || null)} /></label>
        </div></fieldset><fieldset className={profileFieldGroupClass}><legend>Thông tin công trình</legend><div className="grid grid-cols-2 gap-[0_24px]">
        <label className={"grid gap-2 my-4"}>Kỹ năng công trình<input className={"w-full min-w-0"} value={skillsText} onChange={e => setSkillsText(e.target.value)} /></label>
        <label className={"grid gap-2 my-4"}>Ngày hoàn thành<input className={"w-full min-w-0"} type="date" value={draft.completedAt || ''} onChange={e => change('completedAt', e.target.value || null)} /></label>
        <label className={"grid gap-2 my-4"}>Thứ tự hiển thị<input className={"w-full min-w-0"} type="number" min="0" max="1000" step="1" value={draft.sortOrder} onChange={e => change('sortOrder', Number(e.target.value))} /></label></div></fieldset></fieldset>
      <ActionGroup><button className={buttonClass} disabled={busy || uncertain}>Lưu công trình</button><button type="button" className={buttonSecondaryClass} disabled={busy} onClick={() => { setDraft(null); setUncertain(false); }}>Đóng bản nháp</button></ActionGroup>
    </form>}
    {editable && deleting && <section className="feedback-document portfolio-delete-confirmation mt-0 mx-0 mb-6 bg-cream [border-width:2px] border-solid border-ink [border-top-width:7px] [border-top-style:solid] border-t-vermilion p-5.5" aria-label="Xác nhận xóa portfolio"><h3>Xóa {deleting.title}?</h3><p className={"max-w-(--content-measure) mt-0 mx-0 mb-3 whitespace-pre-wrap wrap-anywhere text-[17px] leading-[1.6]"}>Mục giới thiệu sẽ bị xóa khỏi hồ sơ.</p><ActionGroup><button className={buttonClass} disabled={busy || uncertain} onClick={() => void remove()}>Xác nhận xóa công trình</button><button className={buttonSecondaryClass} disabled={busy} onClick={() => setDeleting(null)}>Giữ công trình</button></ActionGroup></section>}
    {editable && uncertain && <section className="feedback-document profile-reconciliation p-[20px_24px] bg-pale-acid [border-width:2px] border-solid border-ink m-[20px_0] [.profile-document_&_p]:max-w-[68ch] [.profile-document_&_p]:text-body [.profile-document_&_p]:leading-normal"><p className={"max-w-(--content-measure) mt-0 mx-0 mb-3 whitespace-pre-wrap wrap-anywhere text-[17px] leading-[1.6]"}>Kết quả chưa được xác nhận. Đối chiếu danh sách trước khi thao tác lại; tạo lại có thể gây trùng công trình.</p><button className={buttonSecondaryClass} disabled={busy} onClick={() => void load()}>Đối chiếu danh sách máy chủ</button>{reconciled && <button className={buttonSecondaryClass} onClick={() => { const current = items?.find(r => r.id === item?.id); if (item && !current) { setError('Mục đã bị xóa trên máy chủ.'); return; } if (current) setItem(current); setUncertain(false); }}>Đã đối chiếu, cho phép thử lại bản nháp</button>}</section>}
  </section>;
}
