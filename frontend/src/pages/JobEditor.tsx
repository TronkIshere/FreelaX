import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileText, Plus, X } from 'lucide-react';
import { api } from '@/api/client';
import { ActionGroup, PageHeading, StatePanel } from '@/components/ui/PageBlocks';
import { jobCategories, parseJobSkills } from '@/lib/jobDiscovery';
import { date, jobLabel, money } from '@/lib/status';
import { KineticActionArrow, KineticCard, RoughBurst, RoughUnderline, TapeSticker } from '@/components/ui/kinetic';
import { JobThumbnail } from '@/components/ui/job-thumbnails/JobThumbnail';
import { JobCategoryPlate, jobStateTone } from '@/components/ui/JobRowIdentity';
import type { Job, JobCategory, User } from '@/api/types';
import { adminDisputesShared2Class } from '@/components/ui/classNames';

function EditorSectionHeading({ number, title, id }: { number: string; title: string; id: string }) {
  return <header className="job-editor-section-heading flex items-center gap-4 pt-[22px] [border-top-width:2px] [border-top-style:solid] border-t-ink [&_h2]:text-[26px] [&_h2]:leading-[1.3] [&_h2]:font-[800] [&_h2]:tracking-[-.02em] [&_h2]:m-0 upto-1100:[&_h2]:text-[24px]">
    <span className="job-editor-section-number inline-grid [place-items:center] w-[46px] h-[42px] shrink-0 bg-acid [border-width:2px] border-solid border-ink [box-shadow:3px_3px_0_var(--color-ink)] text-[22px] leading-none font-[850] [transform:rotate(-1deg)] [.job-editor-section--conditions_&]:bg-cobalt [.job-editor-section--conditions_&]:text-cream [.job-editor-section--deliverables_&]:bg-vermilion [.job-editor-section--deliverables_&]:text-cream [.job-editor-section--acceptance_&]:bg-mint motion-reduce:[transform:none]" aria-hidden="true">{number}</span><h2 id={id}>{title}</h2>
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
  const preview = <aside className="job-editor-preview min-w-0 col-[2] row-[1] sticky top-6 p-[0_6px_6px_0] [.job-editor--create_&]:row-[1_/_span_2] upto-1100:static upto-1100:col-[1] upto-1100:row-[2] upto-1100:[.job-editor--create_&]:static upto-1100:[.job-editor--create_&]:col-[1] upto-1100:[.job-editor--create_&]:row-[2]" aria-label={jobId ? 'Đang chỉnh sửa' : 'Bản xem trước'}>
    <KineticCard className="job-editor-preview-paper [.job-editor_&]:p-6 [.job-editor_&]:grid [.job-editor_&]:gap-5 [&_h2]:text-[24px] [&_h2]:leading-[1.3] [&_h2]:font-[800] [&_h2]:tracking-[-.02em] [&_h2]:wrap-anywhere [&_h2]:m-0 [&_dl]:grid [&_dl]:gap-4 [&_dl]:pt-5 [&_dl]:m-0 [&_dl]:[border-top-width:1.5px] [&_dl]:[border-top-style:solid] [&_dl]:border-t-ink [&_dl>div]:grid [&_dl>div]:gap-1 [&_dt]:text-[14px] [&_dt]:leading-[1.4] [&_dt]:font-[500] [&_dd]:text-[18px] [&_dd]:leading-[1.4] [&_dd]:font-[700] [&_dd]:m-0 [&_dd]:wrap-anywhere upto-1100:[.job-editor_&]:grid-cols-[140px_minmax(0,_1fr)_minmax(180px,_.8fr)] upto-1100:[.job-editor_&]:gap-[12px_24px] upto-1100:[.job-editor_&]:p-5 upto-1100:[&_h2]:col-[2] upto-1100:[&_dl]:col-[3] upto-1100:[&_dl]:row-[2_/_5] upto-1100:[&_dl]:[align-self:start] upto-1100:[&_dl]:[border-top-width:0] upto-1100:[&_dl]:[border-top-style:none] upto-1100:[&_dl]:border-t-[color:currentcolor] upto-1100:[&_dl]:[border-left-width:1.5px] upto-1100:[&_dl]:[border-left-style:solid] upto-1100:[&_dl]:border-l-ink upto-1100:[&_dl]:p-[0_0_0_20px]" as="div" variant="cream">
      <TapeSticker variant="acid">{jobId ? 'Đang chỉnh sửa' : 'Bản xem trước'}</TapeSticker>
      {jobId && job ? <>
        <div className="job-editor-preview-identity flex flex-wrap items-center gap-4 min-w-0 upto-1100:col-[1] upto-1100:row-[2_/_6] upto-1100:[align-content:start] upto-1100:gap-3"><JobThumbnail job={job} /><JobCategoryPlate job={job} /></div>
        <h2>{job.title}</h2>
        <span className={'job-progress-marker inline-flex items-center gap-[7px] [border-width:1.5px] border-solid border-ink p-[3px_7px] bg-[color:var(--progress-color,_var(--color-ink))] text-[color:var(--progress-text,_var(--color-cream))] font-[750] [border-radius:0] [.job-identity-row_&]:[border-width:1.5px] [.job-identity-row_&]:border-solid [.job-identity-row_&]:border-ink [.job-identity-row_&]:p-[3px_7px] [.job-identity-row_&]:bg-[color:var(--progress-color)] [.job-identity-row_&]:text-[color:var(--progress-text)] [.ku-tape_&]:[border-width:0] [.ku-tape_&]:border-none [.ku-tape_&]:border-[color:currentcolor] [.ku-tape_&]:p-[3px_5px] [.explore-job-row:first-child_&]:bg-[color:var(--progress-color)] [.explore-job-row:first-child_&]:text-[color:var(--progress-text)] [.job-editor-preview-paper_&]:[justify-self:start] [.job-editor-preview-paper_&]:text-[14px] upto-1100:[.job-editor-preview-paper>&]:col-[2] ' + jobStateTone(job.status)}>{jobLabel(job.status)}</span>
        {!!job.skills?.length && <ul className="job-editor-preview-skills flex flex-wrap gap-2 [list-style:none] p-0 m-0 [&_li]:inline-flex [&_li]:items-center [&_li]:gap-2 [&_li]:p-[4px_8px] [&_li]:[border-width:1.5px] [&_li]:border-solid [&_li]:border-ink [&_li]:bg-cream [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[600] [&_li]:wrap-anywhere [&_li]:max-w-full upto-1100:col-[2]">{job.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
        <dl><div><dt>Ngân sách</dt><dd>{money(job.budgetUsd)}</dd></div>
          {job.deliveryDueAt && <div><dt>Hạn bàn giao</dt><dd>{date(job.deliveryDueAt)}</dd></div>}</dl>
      </> : <>
        <div className="job-editor-preview-identity flex flex-wrap items-center gap-4 min-w-0 upto-1100:col-[1] upto-1100:row-[2_/_6] upto-1100:[align-content:start] upto-1100:gap-3">{category ? <><JobThumbnail job={previewIdentity} /><JobCategoryPlate job={previewIdentity} /></>
          : <><FileText size={72} strokeWidth={1.3} aria-hidden="true" /><span className="job-editor-preview-neutral text-[14px] font-[700] p-[4px_8px] [border-width:1.5px] border-solid border-ink">Chưa chọn danh mục</span></>}</div>
        <h2 className={title.trim() ? undefined : 'job-editor-preview-placeholder font-[500]! text-soft-ink!'}>{title.trim() || 'Tiêu đề công việc'}</h2>
        {!!draftSkills.length && <ul className="job-editor-preview-skills flex flex-wrap gap-2 [list-style:none] p-0 m-0 [&_li]:inline-flex [&_li]:items-center [&_li]:gap-2 [&_li]:p-[4px_8px] [&_li]:[border-width:1.5px] [&_li]:border-solid [&_li]:border-ink [&_li]:bg-cream [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[600] [&_li]:wrap-anywhere [&_li]:max-w-full upto-1100:col-[2]">{draftSkills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
        <dl><div><dt>Ngân sách dự kiến</dt><dd>{budget && Number.isFinite(Number(budget)) && Number(budget) > 0 ? money(Number(budget)) : '—'}</dd></div>
          <div><dt>Hạn bàn giao</dt><dd>{due ? due.replace('T', ' · ') : '—'}</dd></div></dl>
        <dl className="job-editor-draft-summary [.job-editor-preview-paper_&_dt]:font-[650] [.job-editor-preview-paper_&_dd]:text-[16px] [.job-editor-preview-paper_&_dd]:font-[600] upto-1100:[.job-editor-preview-paper_&]:col-[2_/_-1] upto-1100:[.job-editor-preview-paper_&]:row-[5] upto-1100:[.job-editor-preview-paper_&]:grid-cols-2 upto-1100:[.job-editor-preview-paper_&]:[border-left-width:0] upto-1100:[.job-editor-preview-paper_&]:[border-left-style:none] upto-1100:[.job-editor-preview-paper_&]:border-l-[color:currentcolor] upto-1100:[.job-editor-preview-paper_&]:[border-top-width:1.5px] upto-1100:[.job-editor-preview-paper_&]:[border-top-style:solid] upto-1100:[.job-editor-preview-paper_&]:border-t-ink upto-1100:[.job-editor-preview-paper_&]:p-[16px_0_0]">
          <div><dt>Sản phẩm bàn giao</dt><dd>{draftDeliverables.length ? `${draftDeliverables.length} mục đã mô tả` : 'Chưa có nội dung'}</dd>
            {firstDraftDeliverableTitle && <dd className="job-editor-summary-title [.job-editor-preview-paper_.job-editor-draft-summary_&]:text-[14px] [.job-editor-preview-paper_.job-editor-draft-summary_&]:font-[450] [.job-editor-preview-paper_.job-editor-draft-summary_&]:text-soft-ink">{firstDraftDeliverableTitle}</dd>}</div>
          <div><dt>Điều kiện nghiệm thu</dt><dd>{draftCriteria.length ? `${draftCriteria.length} điều kiện đã mô tả` : 'Chưa có nội dung'}</dd></div>
        </dl>
        <p className="job-editor-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 upto-1100:[.job-editor-preview-paper>&]:col-[2_/_-1]">Bản nháp chưa lưu. Hình minh họa và tóm tắt cập nhật theo nội dung bạn đang nhập. Biến thể hình có thể đổi sau khi công việc có mã riêng.</p>
      </>}
    </KineticCard>
  </aside>;
  return <section className={'job-editor [&_form]:mt-[10px] [&_form]:max-w-[none] [&_fieldset]:grid [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_fieldset]:min-w-0 [&_fieldset]:p-0 [&_fieldset]:gap-9 [&_fieldset]:m-0 [&_label]:grid [&_label]:gap-2 [&_label]:text-[16px] [&_label]:leading-[1.4] [&_label]:font-[650] [&_:is(input,_select,_textarea)]:w-full [&_:is(input,_select,_textarea)]:min-w-0 [&_:is(input,_select,_textarea)]:[border-width:2px] [&_:is(input,_select,_textarea)]:border-solid [&_:is(input,_select,_textarea)]:border-ink [&_:is(input,_select,_textarea)]:bg-cream [&_:is(input,_select,_textarea)]:text-ink [&_:is(input,_select,_textarea)]:text-[16px] [&_:is(input,_select,_textarea)]:leading-[1.5] [&_:is(input,_select,_textarea)]:p-[12px_14px] [&_textarea]:resize-y [&_#job-skills-help]:text-[14px] [&_#job-skills-help]:leading-[1.5] [&_#job-skills-help]:font-[450] [&_#job-skills-help]:text-soft-ink [&_#job-skills-help]:m-0 min-w-0 [&_:is(input,_select,_textarea):focus-visible]:[outline-width:3px] [&_:is(input,_select,_textarea):focus-visible]:[outline-style:solid] [&_:is(input,_select,_textarea):focus-visible]:outline-cobalt [&_:is(input,_select,_textarea):focus-visible]:[outline-offset:3px] job-editor--' + (jobId ? 'edit' : 'create')}>
    <PageHeading eyebrow="Công việc" title={<>
      <span className="job-editor-title-start relative inline-block">{jobId ? 'Chỉnh sửa' : 'Đăng một công việc'}
        <RoughBurst className="job-editor-rays job-editor-rays--left [.job-editor_&]:absolute [.job-editor_&]:max-w-[none] -left-5 top-[10px] [transform:rotate(-45deg)]" accent="vermilion" size={38} seedKey="job-editor-title-left" /></span>{' '}
      <span className="job-editor-title-emphasis relative inline-block text-vermilion">{jobId ? 'thông tin công việc.' : 'rõ ràng.'}
        <RoughUnderline seedKey="job-editor-title-underline" />
        <RoughBurst className="job-editor-rays job-editor-rays--right [.job-editor_&]:absolute [.job-editor_&]:max-w-[none] right-[-34px] top-[-14px] [transform:rotate(75deg)]" accent="ink" size={42} seedKey="job-editor-title-right" /></span>
    </>} descriptionClassName="job-editor-supporting-copy [.job-editor_&]:text-[18px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[500] [.job-editor_&]:max-w-[75ch] upto-1100:[.job-editor_&]:text-[17px]"
      description={jobId ? 'Cập nhật nội dung, danh mục và kỹ năng khi công việc vẫn đang tuyển.'
        : 'Thiết lập phạm vi, bàn giao và điều kiện nghiệm thu trước khi mở tuyển.'} />
    <form onSubmit={submit} aria-label={jobId ? 'Sửa công việc' : 'Đăng công việc'}>
      <div className="job-editor-layout grid grid-cols-[minmax(0,_2fr)_minmax(280px,_1fr)] [align-items:start] gap-[36px_40px] upto-1100:grid-cols-[minmax(0,_1fr)] upto-1100:gap-8">
      <fieldset className="job-editor-identity col-[1] row-[1]" disabled={pending} aria-label={jobId ? 'Thông tin có thể chỉnh sửa' : 'Nội dung bản công việc'}>
        <section className="job-editor-section job-editor-section--content grid gap-5 min-w-0" aria-labelledby="editor-content-title">
        <EditorSectionHeading number="01" title="Nội dung công việc" id="editor-content-title" />
        <label className="job-editor-title-field [.job-editor_&_input]:text-[18px] [.job-editor_&_input]:font-[550] [.job-editor_&_input]:min-h-14">Tiêu đề<input required maxLength={255} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>Mô tả<textarea className="job-editor-writing [.job-editor_&]:min-h-[155px]" value={description} onChange={event => setDescription(event.target.value)} rows={5} /></label>
        <label>Danh mục<select required value={category} onChange={event => setCategory(event.target.value as JobCategory | '')}>
          <option value="">Chọn danh mục</option>{Object.entries(jobCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div className="job-editor-skills grid gap-[10px]">
        <label>Kỹ năng<input value={skills} onChange={event => setSkills(event.target.value)} aria-describedby="job-skills-help"
          onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} /></label>
        {!!draftSkills.length && <ul className="job-editor-skill-tokens flex flex-wrap gap-2 [list-style:none] p-0 m-0 [&_li]:inline-flex [&_li]:items-center [&_li]:gap-2 [&_li]:p-[4px_8px] [&_li]:[border-width:1.5px] [&_li]:border-solid [&_li]:border-ink [&_li]:bg-cream [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li]:font-[600] [&_li]:wrap-anywhere [&_li]:max-w-full [&_button]:inline-grid [&_button]:[place-items:center] [&_button]:p-[3px] [&_button]:[border-width:0] [&_button]:border-none [&_button]:border-[color:currentcolor] [&_button]:text-ink [&_button]:bg-[color:transparent] [&_button]:shrink-0" aria-label="Kỹ năng đã nhập">
          {draftSkills.map((skill, index) => <li key={skill}>{skill}<button type="button" aria-label={'Bỏ kỹ năng ' + skill}
            onClick={() => setSkills(draftSkills.filter((_, i) => i !== index).join(', '))}><X size={16} aria-hidden="true" /></button></li>)}
        </ul>}
        <p id="job-skills-help">Tối đa 10 kỹ năng, mỗi kỹ năng 2–40 ký tự. Phân cách bằng dấu phẩy.</p>
        </div>
        </section>
      </fieldset>
      {preview}
      {!jobId && <fieldset className="job-editor-obligations col-[1] row-[2] upto-1100:row-[3]" disabled={pending} aria-label="Điều kiện và bàn giao">
          <section className="job-editor-section job-editor-section--conditions grid gap-5 min-w-0" aria-labelledby="editor-conditions-title">
          <EditorSectionHeading number="02" title="Điều kiện thực hiện" id="editor-conditions-title" />
          <div className="job-editor-fields grid grid-cols-2 gap-[20px_24px] [align-items:start]">
            <label>Ngân sách (USD)<input type="number" min="0.01" step="0.01" required value={budget} onChange={event => setBudget(event.target.value)} /></label>
            <label>Hạn bàn giao<input type="datetime-local" required value={due} onChange={event => setDue(event.target.value)} aria-describedby="job-due-help" />
              <span className="job-editor-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 upto-1100:[.job-editor-preview-paper>&]:col-[2_/_-1]" id="job-due-help">Ít nhất 24 giờ từ hiện tại.</span></label>
            <label>Thời hạn review (giờ)<input type="number" min="24" max="168" required value={reviewWindow} onChange={event => setReviewWindow(event.target.value)} aria-describedby="job-review-help" />
              <span className="job-editor-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 upto-1100:[.job-editor-preview-paper>&]:col-[2_/_-1]" id="job-review-help">24–168 giờ. Job theo luồng thanh toán thống nhất luôn dùng 72 giờ.</span></label>
            <label>Số lần chỉnh sửa tối đa<input type="number" min="0" max="2" required value={maxRevisions} onChange={event => setMaxRevisions(event.target.value)} aria-describedby="job-revisions-help" />
              <span className="job-editor-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 upto-1100:[.job-editor-preview-paper>&]:col-[2_/_-1]" id="job-revisions-help">0–2 lần.</span></label>
          </div>
          </section>
          <section className="job-editor-section job-editor-section--deliverables grid gap-5 min-w-0" aria-labelledby="editor-deliverables-title">
          <EditorSectionHeading number="03" title="Sản phẩm bàn giao" id="editor-deliverables-title" />
          <p className="job-editor-section-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 max-w-[65ch]">1–10 sản phẩm. Ghi rõ nội dung cần bàn giao.</p>
            {deliverables.map((item, index) => <div className="job-editor-requirement grid gap-3 [border-top-width:1px] [border-top-style:solid] border-t-line p-[16px_0] [.job-editor_&]:grid-cols-[38px_minmax(0,_1fr)] [.job-editor_&]:gap-4 [.job-editor_&]:p-[20px_0_0] [.job-editor_&]:[border-top-width:1.5px] [.job-editor_&]:[border-top-style:solid] [.job-editor_&]:border-t-ink" key={index}>
              <span className="job-editor-item-number inline-grid [place-items:center] bg-acid text-ink [border-width:1.5px] border-solid border-ink w-[38px] h-[34px] text-[16px] font-[800] [transform:rotate(-1deg)] [.job-editor-section--acceptance_&]:bg-cobalt [.job-editor-section--acceptance_&]:text-cream motion-reduce:[transform:none]" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div className="job-editor-item-fields grid gap-4 min-w-0">
              <label>Tên sản phẩm {index + 1}<input required maxLength={200} value={item.title}
                onChange={event => setDeliverables(values => values.map((value, i) => i === index ? { ...value, title: event.target.value } : value))} /></label>
              <label>Mô tả sản phẩm {index + 1}<textarea required maxLength={2000} rows={3} value={item.description}
                onChange={event => setDeliverables(values => values.map((value, i) => i === index ? { ...value, description: event.target.value } : value))} /></label>
              {deliverables.length > 1 && <button className="job-editor-remove [border-width:0] border-none border-[color:currentcolor] [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink p-[5px_0] bg-[color:transparent] text-ink text-left text-[14px] font-[650] [&:hover:not(:disabled)]:border-b-vermilion [.cancellation-document>&]:mt-3 [.cancellation-document>&]:mr-4 [.cancellation-document>&]:mb-0 [.cancellation-document>&]:ml-0 [.job-editor_&]:[justify-self:start] [.job-editor_&]:text-ink [.job-editor_&]:p-0 [.job-editor_&]:text-[15px] [.job-editor_&]:underline [.job-editor_&]:[text-decoration-style:solid] [.job-editor_&]:[text-decoration-thickness:auto] [.job-editor_&]:decoration-vermilion [.job-editor_&]:[text-underline-offset:4px] [.candidate-reference_&]:text-[14px] [.profile-document_.profile-language_&]:text-[14px] [.profile-document_.portfolio-section>&]:mr-[18px] [.profile-document_.portfolio-section>&]:text-[15px] upto-1100:[.profile-document_.profile-language_&]:col-[1_/_-1] upto-1100:[.profile-document_.profile-language_&]:[justify-self:start]" type="button" onClick={() => setDeliverables(values => values.filter((_, i) => i !== index))}>Bỏ sản phẩm {index + 1}</button>}
              </div>
            </div>)}
            <button className="button button-secondary job-editor-add [.ku-card_&]:bg-cream [.ku-card_&]:text-ink inline-flex items-center justify-center min-h-[46px] max-w-full border-solid border-ink [text-decoration:none] text-center leading-[1.35] text-[15px] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [border-width:1px] p-[12px_21px] bg-[color:transparent] text-ink font-[600] [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [&:hover:not(:disabled)]:bg-pale-mint [&:hover:not(:disabled)]:text-ink [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:gap-[10px] [.overview-attention_&]:min-h-11 [.overview-attention_&]:p-[10px_18px] [.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.job-editor_&]:[justify-self:start] [.job-editor_&]:inline-flex [.job-editor_&]:items-center [.job-editor_&]:gap-2 [.job-editor_&]:text-[16px] [.job-editor_&]:font-[650] [.job-editor_&]:p-[10px_14px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-[color:transparent] [.candidate-confirmation_&]:text-cream [.candidate-confirmation_&]:border-cream [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" type="button" disabled={deliverables.length >= 10}
              onClick={() => setDeliverables(values => [...values, { title: '', description: '', required: true }])}><Plus size={18} aria-hidden="true" />Thêm sản phẩm</button>
          </section>
          <section className="job-editor-section job-editor-section--acceptance grid gap-5 min-w-0" aria-labelledby="editor-acceptance-title">
          <EditorSectionHeading number="04" title="Điều kiện nghiệm thu" id="editor-acceptance-title" />
          <p className="job-editor-section-help [.job-editor_&]:text-[14px] [.job-editor_&]:leading-[1.5] [.job-editor_&]:font-[450] [.job-editor_&]:text-soft-ink [.job-editor_&]:m-0 max-w-[65ch]">1–20 điều kiện. Xác định cách nghiệm thu phần việc.</p>
            {criteria.map((item, index) => <div className="job-editor-requirement grid gap-3 [border-top-width:1px] [border-top-style:solid] border-t-line p-[16px_0] [.job-editor_&]:grid-cols-[38px_minmax(0,_1fr)] [.job-editor_&]:gap-4 [.job-editor_&]:p-[20px_0_0] [.job-editor_&]:[border-top-width:1.5px] [.job-editor_&]:[border-top-style:solid] [.job-editor_&]:border-t-ink" key={index}>
              <span className="job-editor-item-number inline-grid [place-items:center] bg-acid text-ink [border-width:1.5px] border-solid border-ink w-[38px] h-[34px] text-[16px] font-[800] [transform:rotate(-1deg)] [.job-editor-section--acceptance_&]:bg-cobalt [.job-editor-section--acceptance_&]:text-cream motion-reduce:[transform:none]" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div className="job-editor-item-fields grid gap-4 min-w-0">
              <label>Điều kiện {index + 1}<textarea required maxLength={1000} rows={3} value={item.description}
                onChange={event => setCriteria(values => values.map((value, i) => i === index ? { ...value, description: event.target.value } : value))} /></label>
              {criteria.length > 1 && <button className="job-editor-remove [border-width:0] border-none border-[color:currentcolor] [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink p-[5px_0] bg-[color:transparent] text-ink text-left text-[14px] font-[650] [&:hover:not(:disabled)]:border-b-vermilion [.cancellation-document>&]:mt-3 [.cancellation-document>&]:mr-4 [.cancellation-document>&]:mb-0 [.cancellation-document>&]:ml-0 [.job-editor_&]:[justify-self:start] [.job-editor_&]:text-ink [.job-editor_&]:p-0 [.job-editor_&]:text-[15px] [.job-editor_&]:underline [.job-editor_&]:[text-decoration-style:solid] [.job-editor_&]:[text-decoration-thickness:auto] [.job-editor_&]:decoration-vermilion [.job-editor_&]:[text-underline-offset:4px] [.candidate-reference_&]:text-[14px] [.profile-document_.profile-language_&]:text-[14px] [.profile-document_.portfolio-section>&]:mr-[18px] [.profile-document_.portfolio-section>&]:text-[15px] upto-1100:[.profile-document_.profile-language_&]:col-[1_/_-1] upto-1100:[.profile-document_.profile-language_&]:[justify-self:start]" type="button" onClick={() => setCriteria(values => values.filter((_, i) => i !== index))}>Bỏ điều kiện {index + 1}</button>}
              </div>
            </div>)}
            <button className="button button-secondary job-editor-add [.ku-card_&]:bg-cream [.ku-card_&]:text-ink inline-flex items-center justify-center min-h-[46px] max-w-full border-solid border-ink [text-decoration:none] text-center leading-[1.35] text-[15px] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [border-width:1px] p-[12px_21px] bg-[color:transparent] text-ink font-[600] [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [&:hover:not(:disabled)]:bg-pale-mint [&:hover:not(:disabled)]:text-ink [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:gap-[10px] [.overview-attention_&]:min-h-11 [.overview-attention_&]:p-[10px_18px] [.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.job-editor_&]:[justify-self:start] [.job-editor_&]:inline-flex [.job-editor_&]:items-center [.job-editor_&]:gap-2 [.job-editor_&]:text-[16px] [.job-editor_&]:font-[650] [.job-editor_&]:p-[10px_14px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-[color:transparent] [.candidate-confirmation_&]:text-cream [.candidate-confirmation_&]:border-cream [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" type="button" disabled={criteria.length >= 20}
              onClick={() => setCriteria(values => [...values, { description: '', required: true }])}><Plus size={18} aria-hidden="true" />Thêm điều kiện</button>
          </section>
      </fieldset>}
      </div>
      {error && <p role="alert" className="job-editor-error [border-left-width:5px] [border-left-style:solid] border-l-vermilion m-0! p-[8px_11px] bg-pale-vermilion text-ink text-[13px] font-[800] [.job-detail_.action-band_&]:basis-full [.job-editor_&]:m-[28px_0_0] [.job-editor_&]:p-[16px_20px] [.job-editor_&]:[border-width:2px] [.job-editor_&]:border-solid [.job-editor_&]:border-ink [.job-editor_&]:bg-cream [.job-editor_&]:[box-shadow:-5px_0_0_var(--color-vermilion)] [.job-editor_&]:text-[16px] [.job-editor_&]:leading-[1.5]">{error}</p>}
      <div className="job-editor-closing mt-9 p-6 bg-ink text-cream [border-width:2px] border-solid border-ink [&_:is(button,_a):focus-visible]:outline-acid">
      <ActionGroup><button className="button job-editor-submit [.ku-card_&]:bg-ink [.ku-card_&]:text-cream inline-flex items-center justify-center min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.job-editor_&]:inline-flex [.job-editor_&]:items-center [.job-editor_&]:gap-3 [.job-editor_&]:bg-acid [.job-editor_&]:text-ink [.job-editor_&]:[border-width:2px] [.job-editor_&]:border-solid [.job-editor_&]:border-cream [.job-editor_&]:text-[16px] [.job-editor_&]:font-[750] [.job-editor_&]:p-[12px_18px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" disabled={pending} type="submit">{pending ? 'Đang lưu…' : jobId ? 'Lưu thay đổi' : 'Đăng công việc'} <KineticActionArrow /></button>
        <Link className={adminDisputesShared2Class} to={jobId ? '/work/' + jobId : '/work'}>Quay lại</Link></ActionGroup>
      </div>
    </form>
  </section>;
}
