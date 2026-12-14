import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileText, Plus, X } from 'lucide-react';
import { api } from '@/api/client';
import { ActionGroup, PageHeading, StatePanel } from '@/components/ui/PageBlocks';
import { jobCategories, parseJobSkills } from '@/lib/jobDiscovery';
import { date, jobLabel, money } from '@/lib/status';
import { KineticActionArrow, KineticCard, RoughBurst, RoughUnderline, TapeSticker } from '@/components/ui/kinetic';
import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { JobCategoryPlate } from '@/components/ui/JobRowIdentity';
import { jobStateTone } from '@/components/ui/stateTones';
import type { Job, JobCategory, User } from '@/api/types';
import { adminDisputesShared2Class } from '@/components/ui/classNames';

function EditorSectionHeading({ number, title, id }: { number: string; title: string; id: string }) {
  return <header className="job-editor-section-heading flex items-center gap-4 pt-5.5 [border-top-width:2px] [border-top-style:solid] border-t-ink">
    <span className="job-editor-section-number inline-grid place-items-center w-11.5 h-10.5 shrink-0 bg-acid [border-width:2px] border-solid border-ink [box-shadow:3px_3px_0_var(--color-ink)] text-[22px] leading-none font-[850] transform-[rotate(-1deg)] in-[.job-editor-section--conditions]:bg-cobalt in-[.job-editor-section--conditions]:text-cream in-[.job-editor-section--deliverables]:bg-vermilion in-[.job-editor-section--deliverables]:text-cream in-[.job-editor-section--acceptance]:bg-mint motion-reduce:transform-none" aria-hidden="true">{number}</span><h2 className={"text-[26px] leading-[1.3] font-extrabold tracking-[-.02em] m-0 upto-1100:text-[24px]"} id={id}>{title}</h2>
  </header>;
}

export function JobEditor({ user }: { user: User }) {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(!!jobId);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<JobCategory | ''>('');
  const [skills, setSkills] = useState('');
  const [budget, setBudget] = useState('');
  const [due, setDue] = useState('');
  const [reviewWindow, setReviewWindow] = useState('72');
  const [maxRevisions, setMaxRevisions] = useState('2');
  const [deliverables, setDeliverables] = useState([{ title: '', description: '', required: true }]);
  const [criteria, setCriteria] = useState([{ description: '', required: true }]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  // Keep the existing comma-string state and parser as the API/validation authority.
  let draftSkills: string[] = [];
  try { draftSkills = parseJobSkills(skills); } catch { /* Invalid input stays in the control until corrected. */ }

  useEffect(() => {
    if (!jobId || user.userType !== 'CLIENT') return;
    let active = true;
    setLoading(true); setLoadError('');
    api.job(jobId).then(value => {
      if (!active) return;
      setJob(value); setTitle(value.title); setDescription(value.description ?? '');
      setCategory(value.category ?? 'OTHER'); setSkills((value.skills ?? []).join(', ')); setLoading(false);
    }, cause => { if (active) { setLoadError(cause instanceof Error ? cause.message : 'Không thể tải công việc.'); setLoading(false); } });
    return () => { active = false; };
  }, [jobId, user.userType, attempt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || user.userType !== 'CLIENT' || (jobId && (!job || job.clientUserId !== user.id || job.status !== 'OPEN'))) return;
    setError('');
    let selectedSkills: string[];
    try { selectedSkills = parseJobSkills(skills); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Kỹ năng không hợp lệ.'); return; }
    if (!category || !Object.hasOwn(jobCategories, category) || !title.trim()) {
      setError('Cần tiêu đề và danh mục công việc.'); return;
    }
    const dueDate = new Date(due);
    if (!jobId && (!Number.isFinite(Number(budget)) || Number(budget) <= 0 || !due || !Number.isFinite(dueDate.getTime())
      || dueDate.getTime() < Date.now() + 24 * 60 * 60 * 1000
      || !Number.isInteger(Number(reviewWindow)) || Number(reviewWindow) < 24 || Number(reviewWindow) > 168
      || !Number.isInteger(Number(maxRevisions)) || Number(maxRevisions) < 0 || Number(maxRevisions) > 2
      || !deliverables.length || deliverables.some(item => !item.title.trim() || !item.description.trim())
      || !criteria.length || criteria.some(item => !item.description.trim()))) {
      setError('Kiểm tra ngân sách, hạn bàn giao (ít nhất 24 giờ tới), sản phẩm và điều kiện nghiệm thu.'); return;
    }
    busy.current = true; setPending(true);
    try {
      const metadata = { title: title.trim(), description: description.trim(), category, skills: selectedSkills };
      const saved = jobId ? await api.updateJob(jobId, metadata) : await api.createJob({ ...metadata,
        budgetUsd: Number(budget), deliveryDueAt: dueDate.toISOString(), reviewWindowHours: Number(reviewWindow),
        maxRevisions: Number(maxRevisions), deliverables: deliverables.map(item => ({ ...item, title: item.title.trim(), description: item.description.trim() })),
        acceptanceCriteria: criteria.map(item => ({ ...item, description: item.description.trim() })),
      });
      navigate('/work/' + saved.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể lưu công việc.'); }
    finally { busy.current = false; setPending(false); }
  }

  if (user.userType !== 'CLIENT') return <StatePanel kind="error" title="Chỉ Client có thể đăng hoặc sửa công việc" body="Vai trò được xác minh từ Marketplace." />;
  if (loading) return <StatePanel kind="loading" title="Đang tải công việc" body="Đang lấy thông tin mới nhất." />;
  if (loadError) return <StatePanel kind="error" title="Không thể tải công việc" body={loadError} action={{ label: 'Thử lại', onClick: () => setAttempt(value => value + 1) }} />;
  if (jobId && (!job || job.clientUserId !== user.id || job.status !== 'OPEN')) return <StatePanel kind="error"
    title="Không thể sửa công việc này" body="Chỉ Client sở hữu công việc đang tuyển có thể sửa thông tin." />;

  const previewIdentity = { category: category || undefined }; // Unsaved preview: explicit category, default variant, no title inference.
  const draftDeliverables = deliverables.filter(item => item.title.trim() || item.description.trim());
  const draftCriteria = criteria.filter(item => item.description.trim());
  const firstDraftDeliverableTitle = draftDeliverables.find(item => item.title.trim())?.title.trim();
  const preview = <aside className="job-editor-preview min-w-0 col-2 row-1 sticky top-6 p-[0_6px_6px_0] [.job-editor--create_&]:row-[1_/_span_2] upto-1100:static upto-1100:col-1 upto-1100:row-2 upto-1100:in-[.job-editor--create]:static upto-1100:in-[.job-editor--create]:col-1 upto-1100:[.job-editor--create_&]:row-[2]" aria-label={jobId ? 'Đang chỉnh sửa' : 'Bản xem trước'}>
    <KineticCard className="job-editor-preview-paper [.job-editor_&]:p-6 [.job-editor_&]:grid [.job-editor_&]:gap-5 [&_h2]:text-[24px] [&_h2]:leading-[1.3] [&_h2]:font-[800] [&_h2]:tracking-[-.02em] [&_h2]:wrap-anywhere [&_h2]:m-0 [&_dl]:grid [&_dl]:gap-4 [&_dl]:pt-5 [&_dl]:m-0 [&_dl]:[border-top-width:1.5px] [&_dl]:[border-top-style:solid] [&_dl]:border-t-ink [&_dl>div]:grid [&_dl>div]:gap-1 [&_dt]:text-[14px] [&_dt]:leading-[1.4] [&_dt]:font-[500] [&_dd]:text-[18px] [&_dd]:leading-[1.4] [&_dd]:font-[700] [&_dd]:m-0 [&_dd]:wrap-anywhere upto-1100:[.job-editor_&]:grid-cols-[140px_minmax(0,_1fr)_minmax(180px,_.8fr)] upto-1100:[.job-editor_&]:gap-[12px_24px] upto-1100:[.job-editor_&]:p-5 upto-1100:[&_h2]:col-[2] upto-1100:[&_dl]:col-[3] upto-1100:[&_dl]:row-[2_/_5] upto-1100:[&_dl]:[align-self:start] upto-1100:[&_dl]:[border-top-width:0] upto-1100:[&_dl]:[border-top-style:none] upto-1100:[&_dl]:border-t-[color:currentcolor] upto-1100:[&_dl]:[border-left-width:1.5px] upto-1100:[&_dl]:[border-left-style:solid] upto-1100:[&_dl]:border-l-ink upto-1100:[&_dl]:p-[0_0_0_20px]" as="div" variant="cream">
      <TapeSticker variant="acid">{jobId ? 'Đang chỉnh sửa' : 'Bản xem trước'}</TapeSticker>
      {jobId && job ? <>
        <div className="job-editor-preview-identity flex flex-wrap items-center gap-4 min-w-0 upto-1100:col-1 upto-1100:row-[2/6] upto-1100:[align-content:start] upto-1100:gap-3"><JobThumbnail job={job} /><JobCategoryPlate job={job} /></div>
        <h2>{job.title}</h2>
        <span className={'job-progress-marker inline-flex items-center gap-1.75 [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-(--progress-color,var(--color-ink)) text-(--progress-text,var(--color-cream)) font-[750] rounded-none in-[.job-identity-row]:[border-width:1.5px] in-[.job-identity-row]:border-solid in-[.job-identity-row]:border-ink in-[.job-identity-row]:p-[3px_7px] in-[.job-identity-row]:bg-(--progress-color) in-[.job-identity-row]:text-(--progress-text) in-[.ku-tape]:[border-width:0] in-[.ku-tape]:border-none in-[.ku-tape]:border-current in-[.ku-tape]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-(--progress-color) [.explore-job-row:first-child_&]:text-(--progress-text) in-[.job-editor-preview-paper]:[justify-self:start] in-[.job-editor-preview-paper]:text-meta upto-1100:[.job-editor-preview-paper>&]:col-2 ' + jobStateTone(job.status)}>{jobLabel(job.status)}</span>
        {!!job.skills?.length && <ul className="job-editor-preview-skills flex flex-wrap gap-2 [list-style:none] p-0 m-0 upto-1100:col-2">{job.skills.map(skill => <li className={"inline-flex items-center gap-2 p-[4px_8px] [border-width:1.5px] border-solid border-ink bg-cream text-meta leading-[1.4] font-semibold wrap-anywhere max-w-full"} key={skill}>{skill}</li>)}</ul>}
        <dl><div><dt>Ngân sách</dt><dd>{money(job.budgetUsd)}</dd></div>
          {job.deliveryDueAt && <div><dt>Hạn bàn giao</dt><dd>{date(job.deliveryDueAt)}</dd></div>}</dl>
      </> : <>
        <div className="job-editor-preview-identity flex flex-wrap items-center gap-4 min-w-0 upto-1100:col-1 upto-1100:row-[2/6] upto-1100:[align-content:start] upto-1100:gap-3">{category ? <><JobThumbnail job={previewIdentity} /><JobCategoryPlate job={previewIdentity} /></>
          : <><FileText size={72} strokeWidth={1.3} aria-hidden="true" /><span className="job-editor-preview-neutral text-meta font-bold p-[4px_8px] [border-width:1.5px] border-solid border-ink">Chưa chọn danh mục</span></>}</div>
        <h2 className={title.trim() ? undefined : 'job-editor-preview-placeholder font-medium! text-soft-ink!'}>{title.trim() || 'Tiêu đề công việc'}</h2>
        {!!draftSkills.length && <ul className="job-editor-preview-skills flex flex-wrap gap-2 [list-style:none] p-0 m-0 upto-1100:col-2">{draftSkills.map(skill => <li className={"inline-flex items-center gap-2 p-[4px_8px] [border-width:1.5px] border-solid border-ink bg-cream text-meta leading-[1.4] font-semibold wrap-anywhere max-w-full"} key={skill}>{skill}</li>)}</ul>}
        <dl><div><dt>Ngân sách dự kiến</dt><dd>{budget && Number.isFinite(Number(budget)) && Number(budget) > 0 ? money(Number(budget)) : '—'}</dd></div>
          <div><dt>Hạn bàn giao</dt><dd>{due ? due.replace('T', ' · ') : '—'}</dd></div></dl>
        <dl className="job-editor-draft-summary [.job-editor-preview-paper_&_dt]:font-[650] [.job-editor-preview-paper_&_dd]:text-body [.job-editor-preview-paper_&_dd]:font-semibold upto-1100:in-[.job-editor-preview-paper]:col-[2/-1] upto-1100:in-[.job-editor-preview-paper]:row-5 upto-1100:in-[.job-editor-preview-paper]:grid-cols-2 upto-1100:in-[.job-editor-preview-paper]:[border-left-width:0] upto-1100:in-[.job-editor-preview-paper]:[border-left-style:none] upto-1100:in-[.job-editor-preview-paper]:border-l-current upto-1100:in-[.job-editor-preview-paper]:[border-top-width:1.5px] upto-1100:in-[.job-editor-preview-paper]:[border-top-style:solid] upto-1100:in-[.job-editor-preview-paper]:border-t-ink upto-1100:in-[.job-editor-preview-paper]:p-[16px_0_0]">
          <div><dt>Sản phẩm bàn giao</dt><dd>{draftDeliverables.length ? `${draftDeliverables.length} mục đã mô tả` : 'Chưa có nội dung'}</dd>
            {firstDraftDeliverableTitle && <dd className="job-editor-summary-title [.job-editor-preview-paper_.job-editor-draft-summary_&]:text-meta [.job-editor-preview-paper_.job-editor-draft-summary_&]:font-[450] [.job-editor-preview-paper_.job-editor-draft-summary_&]:text-soft-ink">{firstDraftDeliverableTitle}</dd>}</div>
          <div><dt>Điều kiện nghiệm thu</dt><dd>{draftCriteria.length ? `${draftCriteria.length} điều kiện đã mô tả` : 'Chưa có nội dung'}</dd></div>
        </dl>
        <p className="job-editor-help text-meta leading-normal font-[450] text-soft-ink m-0 upto-1100:[.job-editor-preview-paper>&]:col-[2/-1]">Bản nháp chưa lưu. Hình minh họa và tóm tắt cập nhật theo nội dung bạn đang nhập. Biến thể hình có thể đổi sau khi công việc có mã riêng.</p>
      </>}
    </KineticCard>
  </aside>;
  return <section className={'job-editor [&_form]:mt-2.5 [&_form]:max-w-none [&_fieldset]:grid [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-current [&_fieldset]:min-w-0 [&_fieldset]:p-0 [&_fieldset]:gap-9 [&_fieldset]:m-0 [&_label]:grid [&_label]:gap-2 [&_label]:text-body [&_label]:leading-[1.4] [&_label]:font-[650] [&_:is(input,select,textarea)]:w-full [&_:is(input,select,textarea)]:min-w-0 [&_:is(input,select,textarea)]:[border-width:2px] [&_:is(input,select,textarea)]:border-solid [&_:is(input,select,textarea)]:border-ink [&_:is(input,select,textarea)]:bg-cream [&_:is(input,select,textarea)]:text-ink [&_:is(input,select,textarea)]:text-body [&_:is(input,select,textarea)]:leading-normal [&_:is(input,select,textarea)]:p-[12px_14px] [&_textarea]:resize-y [&_#job-skills-help]:text-meta [&_#job-skills-help]:leading-normal [&_#job-skills-help]:font-[450] [&_#job-skills-help]:text-soft-ink [&_#job-skills-help]:m-0 min-w-0 [&_:is(input,select,textarea):focus-visible]:[outline-width:3px] [&_:is(input,_select,_textarea):focus-visible]:[outline-style:solid] [&_:is(input,select,textarea):focus-visible]:outline-cobalt [&_:is(input,select,textarea):focus-visible]:outline-offset-[3px] job-editor--' + (jobId ? 'edit' : 'create')}>
    <PageHeading eyebrow="Công việc" title={<>
      <span className="job-editor-title-start relative inline-block">{jobId ? 'Chỉnh sửa' : 'Đăng một công việc'}
        <RoughBurst className="job-editor-rays job-editor-rays--left in-[.job-editor]:absolute in-[.job-editor]:max-w-none -left-5 top-[10px] transform-[rotate(-45deg)]" accent="vermilion" size={38} seedKey="job-editor-title-left" /></span>{' '}
      <span className="job-editor-title-emphasis relative inline-block text-vermilion">{jobId ? 'thông tin công việc.' : 'rõ ràng.'}
        <RoughUnderline seedKey="job-editor-title-underline" />
        <RoughBurst className="job-editor-rays job-editor-rays--right in-[.job-editor]:absolute in-[.job-editor]:max-w-none right-[-34px] top-[-14px] transform-[rotate(75deg)]" accent="ink" size={42} seedKey="job-editor-title-right" /></span>
    </>} descriptionClassName="job-editor-supporting-copy [.job-editor_&]:text-[18px] [.job-editor_&]:leading-[1.5] in-[.job-editor]:font-medium [.job-editor_&]:max-w-[75ch] upto-1100:[.job-editor_&]:text-[17px]"
      description={jobId ? 'Cập nhật nội dung, danh mục và kỹ năng khi công việc vẫn đang tuyển.'
        : 'Thiết lập phạm vi, bàn giao và điều kiện nghiệm thu trước khi mở tuyển.'} />
    <form onSubmit={submit} aria-label={jobId ? 'Sửa công việc' : 'Đăng công việc'}>
      <div className="job-editor-layout grid grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] [align-items:start] gap-[36px_40px] upto-1100:grid-cols-[minmax(0,1fr)] upto-1100:gap-8">
      <fieldset className="job-editor-identity col-1 row-1" disabled={pending} aria-label={jobId ? 'Thông tin có thể chỉnh sửa' : 'Nội dung bản công việc'}>
        <section className="job-editor-section job-editor-section--content grid gap-5 min-w-0" aria-labelledby="editor-content-title">
        <EditorSectionHeading number="01" title="Nội dung công việc" id="editor-content-title" />
        <label className="job-editor-title-field [.job-editor_&_input]:text-[18px] [.job-editor_&_input]:font-[550] [.job-editor_&_input]:min-h-14">Tiêu đề<input required maxLength={255} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>Mô tả<textarea className="job-editor-writing min-h-38.75" value={description} onChange={event => setDescription(event.target.value)} rows={5} /></label>
        <label>Danh mục<select required value={category} onChange={event => setCategory(event.target.value as JobCategory | '')}>
          <option value="">Chọn danh mục</option>{Object.entries(jobCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div className="job-editor-skills grid gap-2.5">
        <label>Kỹ năng<input value={skills} onChange={event => setSkills(event.target.value)} aria-describedby="job-skills-help"
          onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} /></label>
        {!!draftSkills.length && <ul className="job-editor-skill-tokens flex flex-wrap gap-2 [list-style:none] p-0 m-0" aria-label="Kỹ năng đã nhập">
          {draftSkills.map((skill, index) => <li className={"inline-flex items-center gap-2 p-[4px_8px] [border-width:1.5px] border-solid border-ink bg-cream text-meta leading-[1.4] font-semibold wrap-anywhere max-w-full"} key={skill}>{skill}<button className={"inline-grid place-items-center p-0.75 [border-width:0] border-none border-current text-ink bg-transparent shrink-0"} type="button" aria-label={'Bỏ kỹ năng ' + skill}
            onClick={() => setSkills(draftSkills.filter((_, i) => i !== index).join(', '))}><X size={16} aria-hidden="true" /></button></li>)}
        </ul>}
        <p id="job-skills-help">Tối đa 10 kỹ năng, mỗi kỹ năng 2–40 ký tự. Phân cách bằng dấu phẩy.</p>
        </div>
        </section>
      </fieldset>
      {preview}
      {!jobId && <fieldset className="job-editor-obligations col-1 row-2 upto-1100:row-3" disabled={pending} aria-label="Điều kiện và bàn giao">
          <section className="job-editor-section job-editor-section--conditions grid gap-5 min-w-0" aria-labelledby="editor-conditions-title">
          <EditorSectionHeading number="02" title="Điều kiện thực hiện" id="editor-conditions-title" />
          <div className="job-editor-fields grid grid-cols-2 gap-[20px_24px] [align-items:start]">
            <label>Ngân sách (USD)<input type="number" min="0.01" step="0.01" required value={budget} onChange={event => setBudget(event.target.value)} /></label>
            <label>Hạn bàn giao<input type="datetime-local" required value={due} onChange={event => setDue(event.target.value)} aria-describedby="job-due-help" />
              <span className="job-editor-help text-meta leading-normal font-[450] text-soft-ink m-0" id="job-due-help">Ít nhất 24 giờ từ hiện tại.</span></label>
            <label>Thời hạn review (giờ)<input type="number" min="24" max="168" required value={reviewWindow} onChange={event => setReviewWindow(event.target.value)} aria-describedby="job-review-help" />
              <span className="job-editor-help text-meta leading-normal font-[450] text-soft-ink m-0" id="job-review-help">24–168 giờ. Job theo luồng thanh toán thống nhất luôn dùng 72 giờ.</span></label>
            <label>Số lần chỉnh sửa tối đa<input type="number" min="0" max="2" required value={maxRevisions} onChange={event => setMaxRevisions(event.target.value)} aria-describedby="job-revisions-help" />
              <span className="job-editor-help text-meta leading-normal font-[450] text-soft-ink m-0" id="job-revisions-help">0–2 lần.</span></label>
          </div>
          </section>
          <section className="job-editor-section job-editor-section--deliverables grid gap-5 min-w-0" aria-labelledby="editor-deliverables-title">
          <EditorSectionHeading number="03" title="Sản phẩm bàn giao" id="editor-deliverables-title" />
          <p className="job-editor-section-help text-meta leading-normal font-[450] text-soft-ink m-0 max-w-[65ch]">1–10 sản phẩm. Ghi rõ nội dung cần bàn giao.</p>
            {deliverables.map((item, index) => <div className="job-editor-requirement grid grid-cols-[38px_minmax(0,1fr)] gap-4 p-[20px_0_0] [border-top-width:1.5px] [border-top-style:solid] border-t-ink" key={index}>
              <span className="job-editor-item-number inline-grid place-items-center bg-acid text-ink [border-width:1.5px] border-solid border-ink w-9.5 h-8.5 text-body font-extrabold transform-[rotate(-1deg)] motion-reduce:transform-none" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div className="job-editor-item-fields grid gap-4 min-w-0">
              <label>Tên sản phẩm {index + 1}<input required maxLength={200} value={item.title}
                onChange={event => setDeliverables(values => values.map((value, i) => i === index ? { ...value, title: event.target.value } : value))} /></label>
              <label>Mô tả sản phẩm {index + 1}<textarea required maxLength={2000} rows={3} value={item.description}
                onChange={event => setDeliverables(values => values.map((value, i) => i === index ? { ...value, description: event.target.value } : value))} /></label>
              {deliverables.length > 1 && <button className="job-editor-remove [border-width:0] border-none border-current [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink bg-transparent text-left font-[650] [&:hover:not(:disabled)]:border-b-vermilion [justify-self:start] text-ink p-0 text-[15px] underline decoration-solid decoration-auto decoration-vermilion underline-offset-4" type="button" onClick={() => setDeliverables(values => values.filter((_, i) => i !== index))}>Bỏ sản phẩm {index + 1}</button>}
              </div>
            </div>)}
            <button className="button button-secondary job-editor-add justify-center min-h-11.5 max-w-full border-solid border-ink [text-decoration:none] text-center leading-[1.35] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [border-width:1px] bg-transparent text-ink [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 [&:hover:not(:disabled)]:bg-pale-mint [&:hover:not(:disabled)]:text-ink motion-reduce:[transition:none] [justify-self:start] inline-flex items-center gap-2 text-body font-[650] p-[10px_14px]" type="button" disabled={deliverables.length >= 10}
              onClick={() => setDeliverables(values => [...values, { title: '', description: '', required: true }])}><Plus size={18} aria-hidden="true" />Thêm sản phẩm</button>
          </section>
          <section className="job-editor-section job-editor-section--acceptance grid gap-5 min-w-0" aria-labelledby="editor-acceptance-title">
          <EditorSectionHeading number="04" title="Điều kiện nghiệm thu" id="editor-acceptance-title" />
          <p className="job-editor-section-help text-meta leading-normal font-[450] text-soft-ink m-0 max-w-[65ch]">1–20 điều kiện. Xác định cách nghiệm thu phần việc.</p>
            {criteria.map((item, index) => <div className="job-editor-requirement grid grid-cols-[38px_minmax(0,1fr)] gap-4 p-[20px_0_0] [border-top-width:1.5px] [border-top-style:solid] border-t-ink" key={index}>
              <span className="job-editor-item-number inline-grid place-items-center [border-width:1.5px] border-solid border-ink w-9.5 h-8.5 text-body font-extrabold transform-[rotate(-1deg)] bg-cobalt text-cream motion-reduce:transform-none" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div className="job-editor-item-fields grid gap-4 min-w-0">
              <label>Điều kiện {index + 1}<textarea required maxLength={1000} rows={3} value={item.description}
                onChange={event => setCriteria(values => values.map((value, i) => i === index ? { ...value, description: event.target.value } : value))} /></label>
              {criteria.length > 1 && <button className="job-editor-remove [border-width:0] border-none border-current [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink bg-transparent text-left font-[650] [&:hover:not(:disabled)]:border-b-vermilion [justify-self:start] text-ink p-0 text-[15px] underline decoration-solid decoration-auto decoration-vermilion underline-offset-4" type="button" onClick={() => setCriteria(values => values.filter((_, i) => i !== index))}>Bỏ điều kiện {index + 1}</button>}
              </div>
            </div>)}
            <button className="button button-secondary job-editor-add justify-center min-h-11.5 max-w-full border-solid border-ink [text-decoration:none] text-center leading-[1.35] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [border-width:1px] bg-transparent text-ink [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 [&:hover:not(:disabled)]:bg-pale-mint [&:hover:not(:disabled)]:text-ink motion-reduce:[transition:none] [justify-self:start] inline-flex items-center gap-2 text-body font-[650] p-[10px_14px]" type="button" disabled={criteria.length >= 20}
              onClick={() => setCriteria(values => [...values, { description: '', required: true }])}><Plus size={18} aria-hidden="true" />Thêm điều kiện</button>
          </section>
      </fieldset>}
      </div>
      {error && <p role="alert" className="job-editor-error m-0! text-ink font-extrabold p-[16px_20px] [border-width:2px] border-solid border-ink bg-cream [box-shadow:-5px_0_0_var(--color-vermilion)] text-body leading-normal">{error}</p>}
      <div className="job-editor-closing mt-9 p-6 bg-ink text-cream [border-width:2px] border-solid border-ink [&_:is(button,a):focus-visible]:outline-acid">
      <ActionGroup><button className="button job-editor-submit justify-center min-h-11.5 max-w-full [text-decoration:none] text-center leading-[1.35] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 upto-520:[.action-group>&]:flex-[1_1_auto] motion-reduce:[transition:none] inline-flex items-center gap-3 bg-acid text-ink [border-width:2px] border-solid border-cream text-body font-[750] p-[12px_18px]" disabled={pending} type="submit">{pending ? 'Đang lưu…' : jobId ? 'Lưu thay đổi' : 'Đăng công việc'} <KineticActionArrow /></button>
        <Link className={adminDisputesShared2Class} to={jobId ? '/work/' + jobId : '/work'}>Quay lại</Link></ActionGroup>
      </div>
    </form>
  </section>;
}
