import { adminDisputesShared2Class, adminDisputesSharedClass, buttonClass, buttonSecondaryClass, profileFieldGroupClass } from '@/components/ui/classNames';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/client';
import { ActionGroup, EvidenceDisclosure, FactGrid, SectionHeading, StatePanel } from '@/components/ui/PageBlocks';
import { DisputeError } from './ContractDispute';
import { Portfolio } from './Portfolio';
import { countryCodes, profileUrl, ratingUpdated, skillList, validateProfile, validateSkills } from '@/lib/profileContracts';
import type { Profile, ProfilePatch, User } from '@/api/types';
import { BriefcaseBusiness, Pencil, UserRound } from 'lucide-react';

export function ProfilePlate({ name, role }: { name: string; role: User['userType'] }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : undefined]
    .filter(Boolean).map(word => Array.from(word!)[0]).join('').toLocaleUpperCase('vi');
  const Icon = role === 'CLIENT' ? BriefcaseBusiness : UserRound;
  return <div className={'[--profile-accent:var(--color-mint)] [--profile-plate-ink:var(--color-ink)] relative w-26 h-27 [border-width:2px] border-solid border-ink bg-[color:var(--profile-accent)] text-[color:var(--profile-plate-ink)] [box-shadow:5px_5px_0_var(--color-ink)] [transform:rotate(-2deg)] grid [place-content:center] m-[9px_0] [&:where(.profile-plate-client)]:[--profile-accent:var(--color-cobalt)] [&:where(.profile-plate-client)]:[--profile-plate-ink:var(--color-cream)] [&::before]:[content:""] [&::before]:absolute [&::before]:inset-[5px_-7px_-5px_7px] [&::before]:[border-width:1px] [&::before]:border-solid [&::before]:border-ink [&::before]:bg-cream [&::before]:z-[-1] [&::before]:[transform:rotate(4deg)] [&_strong]:text-[34px] [&_strong]:font-[900] [&_strong]:leading-none [&_strong]:tracking-[-.02em] [&_svg]:absolute [&_svg]:bottom-[9px] [&_svg]:right-[10px] [.profile-document_.profile-record-heading_&]:w-21 [.profile-document_.profile-record-heading_&]:h-22 [.profile-document_.profile-record-heading_&]:[--profile-accent:var(--color-cream)] [.profile-document_.profile-record-heading_&]:[--profile-plate-ink:var(--color-ink)] [.profile-document_.profile-record-heading_&_strong]:text-[30px] upto-1100:[.account-page_&]:w-20 upto-1100:[.account-page_&]:h-22 upto-1100:[.account-page_&_strong]:text-[30px] upto-1100:[.profile-document_.profile-record-heading_&]:w-18 upto-1100:[.profile-document_.profile-record-heading_&]:h-20 motion-reduce:[transform:none] motion-reduce:[&::before]:[transform:none] profile-plate-' + role.toLowerCase()} aria-hidden="true">
    <span className="absolute w-[38px] h-3 top-[-7px] left-[26px] bg-acid [border-width:1px] border-solid border-ink [transform:rotate(5deg)] motion-reduce:[transform:none]" /><strong>{initials}</strong><Icon size={18} /><span className="absolute left-[10px] bottom-[11px] w-[30px] h-[2px] bg-[color:currentColor]" />
  </div>;
}

export function ProfileTokens({ values }: { values: string[] }) {
  return <p className="profile-tokens flex flex-wrap gap-2 m-0 [&>span]:max-w-full [&>span]:p-[5px_9px] [&>span]:[border-width:1.5px] [&>span]:border-solid [&>span]:border-ink [&>span]:bg-cream [&>span]:text-[15px] [&>span]:font-[650] [&>span]:leading-[1.4] [&>span]:wrap-anywhere">{values.map((value, index) => <span key={index}>{value}
    {index < values.length - 1 && <span className="absolute w-[1px] h-[1px] p-0 m-[-1px] [clip-path:inset(50%)] overflow-hidden whitespace-nowrap">, </span>}</span>)}</p>;
}

export function ProfileLink({ value }: { value?: string | null }) {
  const url = profileUrl(value);
  return url ? <a className={adminDisputesShared2Class} href={url.href} target="_blank" rel="noopener noreferrer">{url.hostname} ↗</a> : null;
}
export function ProfileRecord({ profile }: { profile: Profile }) {
  const r = profile.reputation;
  return <div className="marketplace-profile-record">
    <header className="profile-record-heading [.profile-document_&]:grid [.profile-document_&]:grid-cols-[100px_minmax(0,_1fr)_auto] [.profile-document_&]:items-center [.profile-document_&]:gap-6 [.profile-document_&]:p-[20px_26px] [.profile-document_&]:bg-mint [.profile-document_&]:[border-width:2px] [.profile-document_&]:border-solid [.profile-document_&]:border-ink [.profile-document_&]:[box-shadow:4px_4px_0_var(--color-ink)] [.profile-document_&>div]:min-w-0 [.profile-document_&_h2]:m-[7px_0] [.profile-document_&_h2]:text-[32px] [.profile-document_&_h2]:font-[850] [.profile-document_&_h2]:leading-[1.2] [.profile-document_&_h2]:tracking-[-.025em] [.profile-document_&_h2]:wrap-anywhere upto-1100:[.profile-document_&]:grid-cols-[80px_minmax(0,_1fr)_auto] upto-1100:[.profile-document_&]:p-[18px_20px] upto-1100:[.profile-document_&]:gap-5 upto-1100:[.profile-document_&_h2]:text-[29px]"><ProfilePlate name={profile.displayName} role={profile.userType} />
      <div><span className="[.profile-document_&]:inline-block [.profile-document_&]:text-[14px] [.profile-document_&]:font-[750]">Hồ sơ Marketplace</span>
        <h2>{profile.displayName}</h2>{profile.headline && <p className="[.profile-document_&]:m-0 [.profile-document_&]:text-[18px] [.profile-document_&]:font-[650] [.profile-document_&]:leading-[1.5] [.profile-document_&]:wrap-anywhere">{profile.headline}</p>}</div>
      <span className="[.profile-document_&]:p-[7px_12px] [.profile-document_&]:[border-width:2px] [.profile-document_&]:border-solid [.profile-document_&]:border-ink [.profile-document_&]:bg-cream [.profile-document_&]:text-[15px] [.profile-document_&]:font-[800]">{profile.userType === 'CLIENT' ? 'Client' : 'Freelancer'}</span>
    </header>
    <div className="profile-record-body [.profile-document_&]:p-[18px_0_0]">
    {profile.bio && <p className="profile-bio [.profile-document_&]:m-[8px_0_20px] [.profile-document_&]:max-w-[66ch] [.profile-document_&]:text-[17px] [.profile-document_&]:leading-[1.6] [.profile-document_&]:whitespace-pre-wrap [.profile-document_&]:wrap-anywhere">{profile.bio}</p>}
    {profileUrl(profile.avatarUrl) && <p className="[.profile-document_&]:text-[15px]">Ảnh đại diện đã khai báo: <ProfileLink value={profile.avatarUrl} /></p>}
    <FactGrid label="Thông tin hồ sơ" facts={[
      { label: 'Vai trò', value: profile.userType === 'CLIENT' ? 'Client' : 'Freelancer' },
      ...(profile.countryCode ? [{ label: 'Quốc gia', value: profile.countryCode }] : []),
      ...(profile.userType === 'FREELANCER' ? [
        ...(profile.hourlyRateUsd != null ? [{ label: 'Đơn giá tham khảo', value: `${profile.hourlyRateUsd} USD / giờ` }] : []),
        ...(profile.availability ? [{ label: 'Khả năng nhận việc', value: profile.availability }] : []),
      ] : profile.companyName ? [{ label: 'Công ty', value: profile.companyName }] : []),
    ]} />
    {profile.userType === 'CLIENT' && <ProfileLink value={profile.companyWebsite} />}
    {(!!profile.languages?.length || (profile.userType === 'FREELANCER' && !!profile.skills?.length)) && <div className="profile-language-skills [.profile-document_&]:grid [.profile-document_&]:grid-cols-2 [.profile-document_&]:gap-7 [.profile-document_&]:p-[18px_0] [.profile-document_&]:[border-bottom-width:1px] [.profile-document_&]:[border-bottom-style:solid] [.profile-document_&]:border-b-line [.profile-document_&_h3]:text-[19px] [.profile-document_&_h3]:m-[0_0_10px]">
      {!!profile.languages?.length && <section><h3>Ngôn ngữ</h3><ProfileTokens values={profile.languages.map(l => `${l.code} · ${l.proficiency}`)} /></section>}
      {profile.userType === 'FREELANCER' && !!profile.skills?.length && <section><h3>Kỹ năng</h3><ProfileTokens values={profile.skills} /></section>}
    </div>}
    <section className="profile-reputation [.profile-document_&]:pt-[22px]" aria-label="Uy tín từ hợp đồng">
    <SectionHeading title="Uy tín từ hợp đồng" level={3} description="Bằng chứng từ các hợp đồng trên Marketplace." />
    <FactGrid label="Bằng chứng uy tín" facts={[
      { label: 'Hợp đồng hoàn thành', value: r.completedContracts },
      ...(r.fundedContracts != null ? [{ label: 'Hợp đồng đã cấp vốn', value: r.fundedContracts }] : []),
      { label: 'Tranh chấp', value: r.disputeCount }, { label: 'Đánh giá công bố', value: r.reviewCount },
      { label: 'Điểm trung bình', value: r.averageRating == null ? <span className="profile-no-rating [.profile-document_&]:block [.profile-document_&]:text-[16px] [.profile-document_&]:font-[650] [.profile-document_&]:leading-[1.45]">Chưa có đánh giá công bố</span> : `${r.averageRating} / 5` },
      ...(r.onTimeRate != null ? [{ label: 'Tỷ lệ đúng hạn', value: String(r.onTimeRate) }] : []),
      ...(r.paymentReleaseRate != null ? [{ label: 'Tỷ lệ giải ngân', value: String(r.paymentReleaseRate) }] : []),
      ...(r.medianReviewHours != null ? [{ label: 'Thời gian duyệt trung vị', value: `${r.medianReviewHours} giờ` }] : []),
    ]} /></section>
    <EvidenceDisclosure summary="Nguồn hồ sơ và trạng thái xác minh">
      <p>Uy tín do Marketplace tính; cập nhật: {r.calculatedAt || 'Chưa có mốc cập nhật'}</p>
      <p>Email: {profile.verification.email}; danh tính: {profile.verification.identity}; phương thức thanh toán: {profile.verification.paymentMethod}</p>
      <p>Nguồn xác minh: {profile.verification.source}</p>
    </EvidenceDisclosure>
    </div>
  </div>;
}
function draftOf(p: Profile): ProfilePatch {
  return { version: p.version, displayName: p.displayName, avatarUrl: p.avatarUrl || null,
    headline: p.headline || null, bio: p.bio || null, countryCode: p.countryCode || null, languages: p.languages || [],
    ...(p.userType === 'FREELANCER' ? { hourlyRateUsd: p.hourlyRateUsd == null ? null : Number(p.hourlyRateUsd), availability: p.availability || null }
      : { companyName: p.companyName || null, companyWebsite: p.companyWebsite || null }) };
}
export function OwnProfile({ user, onReconcileUser }: { user: User; onReconcileUser?: () => Promise<void> }) {
  const [profile, setProfile] = useState<Profile | null>(null); const [draft, setDraft] = useState<ProfilePatch | null>(null);
  const [editing, setEditing] = useState(false); const [skills, setSkills] = useState('');
  const [error, setError] = useState<unknown>(null); const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false); const [stale, setStale] = useState(false); const [latest, setLatest] = useState<Profile | null>(null);
  const [identityRetry, setIdentityRetry] = useState(false); const lock = useRef(false); const generation = useRef(0);
  async function load() {
    const current = ++generation.current;
    try { const p = await api.ownProfile(); if (p.userId !== user.id || p.userType !== user.userType) throw new Error('Không thể đối chiếu chủ hồ sơ với phiên đã xác minh.'); if (current === generation.current) { setProfile(p); setError(null); } } catch (e) { if (current === generation.current) setError(e); }
  }
  useEffect(() => { setProfile(null); setDraft(null); setEditing(false); void load(); return () => { generation.current++; }; }, [user.id]);
  async function mutate(kind: 'profile' | 'skills') {
    if (lock.current || !profile || !draft || stale) return;
    const input = { ...draft, displayName: draft.displayName.trim(), headline: draft.headline?.trim() || null, bio: draft.bio?.trim() || null, avatarUrl: draft.avatarUrl?.trim() || null, languages: draft.languages.map(l => ({ code: l.code.trim(), proficiency: l.proficiency.trim() })), ...(user.userType === 'CLIENT' ? { companyName: draft.companyName?.trim() || null, companyWebsite: draft.companyWebsite?.trim() || null } : { availability: draft.availability?.trim() || null }) };
    const list = skillList(skills); const invalid = kind === 'profile' ? validateProfile(input) : validateSkills(list);
    if (invalid) { setError(invalid); return; }
    lock.current = true; setBusy(true); setError(null); setNotice('');
    let saved = false;
    try {
      const result = kind === 'profile' ? await api.patchProfile(input) : await api.replaceSkills(profile.version, list);
      saved = true; setProfile(result); setEditing(false); setDraft(draftOf(result)); setSkills(result.skills.join(', '));
      await load(); ratingUpdated([user.id]); setNotice('Đã lưu hồ sơ trên máy chủ.');
      if (kind === 'profile' && result.displayName !== user.displayName && onReconcileUser) {
        try { await onReconcileUser(); setIdentityRetry(false); } catch (e) { setIdentityRetry(true); setError(e); }
      }
    } catch (e) {
      setError(e);
      if (!saved) { setStale(true); setLatest(null); }
    } finally { lock.current = false; setBusy(false); }
  }
  async function reconcileDraft() {
    try { const p = await api.ownProfile(); setLatest(p); setProfile(p); setError(null); } catch (e) { setError(e); }
  }
  if (!profile) return <><StatePanel kind={error ? 'error' : 'loading'} title="Hồ sơ Marketplace" body="Đọc hồ sơ hiện tại từ máy chủ." action={error ? { label: 'Thử tải hồ sơ', onClick: () => void load() } : undefined} /><DisputeError error={error} /></>;
  const change = (key: keyof ProfilePatch, value: unknown) => setDraft(d => d ? { ...d, [key]: value } : d);
  return <section className="profile-document min-w-0 my-8">
    <ProfileRecord profile={profile} />
    <div className="profile-own-actions [.profile-document_&]:p-[2px_0_20px] [.profile-document_&]:[border-bottom-width:2px] [.profile-document_&]:[border-bottom-style:solid] [.profile-document_&]:border-b-ink"><ActionGroup><button className="button [.ku-card_&]:bg-ink [.ku-card_&]:text-cream inline-flex items-center justify-center min-h-[46px] max-w-full p-[11px_20px] [border-width:2px] border-solid border-ink bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,_color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:[text-underline-offset:4px] [.pagination_&]:min-h-9 [.pagination_&]:p-[6px_10px] [.pagination_&]:text-[13px] upto-1120:[.filter-panel_&]:[align-self:end] upto-520:[.action-group>&]:[flex:1_1_auto] motion-reduce:[transition:none] [.auth-form>&]:w-[fit-content] [.auth-form>&]:min-w-[170px] [.auth-form>&]:mt-[15px] [.overview-attention_&]:min-h-15 [.overview-attention_&]:p-[14px_22px] [.overview-attention_&]:text-[20px] [.overview-attention_&]:gap-[10px] from-761-upto-1120:[.overview-attention_&]:text-[16px] from-761-upto-1120:[.overview-attention_&]:p-[12px_14px] upto-520:[.auth-form>&]:w-full [.explore-filter-actions_&]:w-full [.explore-filter-actions_&]:text-[16px] [.explore-filter-actions_&]:gap-[6px] [.explore-filter-actions_&]:p-[11px_10px] [.explore-page_.pagination_&]:text-[14px] [.explore-page_.pagination_&]:min-h-[42px] [.explore-page_.pagination_&]:p-[8px_12px] [.applications-record-action_&]:inline-flex [.applications-record-action_&]:gap-[9px] [.applications-record-action_&]:items-center [.applications-record-action_&]:justify-center [.applications-record-action_&]:text-[16px] [.applications-record-action_&]:p-[12px_14px] [.applications-record-action_&]:[text-decoration:none] [.applications-record-action_&]:w-full upto-1100:[.applications-primary-record_.applications-record-action_&]:col-[1_/_-1] upto-1100:[.applications-primary-record_.applications-record-action_&]:[justify-self:end] upto-1100:[.applications-primary-record_.applications-record-action_&]:w-full [.my-work-next_&]:inline-flex [.my-work-next_&]:items-center [.my-work-next_&]:justify-between [.my-work-next_&]:gap-[10px] [.my-work-next_&]:text-[16px] [.my-work-next_&]:leading-[1.4] [.my-work-next_&]:font-[700] [.my-work-next_&]:[text-underline-offset:4px] [.my-work-next_&]:p-[12px_14px] [.my-work-next_&]:[text-decoration:none] upto-1100:[.my-work-primary-record_.my-work-next_&]:px-[10px] [.client-job-next_&]:inline-flex [.client-job-next_&]:items-center [.client-job-next_&]:justify-between [.client-job-next_&]:gap-3 [.client-job-next_&]:text-[16px] [.client-job-next_&]:leading-[1.4] [.client-job-next_&]:font-[700] [.client-job-next_&]:[text-underline-offset:4px] [.client-job-next_&]:p-[12px_14px] [.client-job-next_&]:[text-decoration:none] upto-1100:[.client-job-primary-record_.client-job-next_&]:px-[10px] [.candidate-confirmation_&]:text-[16px] [.candidate-confirmation_&]:bg-acid [.candidate-confirmation_&]:text-ink [.candidate-confirmation_&]:border-acid [.finance-case-actions_&]:flex [.finance-case-actions_&]:justify-between [.finance-case-actions_&]:gap-3 [.finance-case-actions_&]:text-[15px] [.finance-case-actions_&]:p-3 [.finance-detail-page_.finance-tax-callout_&]:hidden [.tax-page_.tax-action-buttons_&]:text-[16px] [.profile-document_&]:gap-[9px] [.profile-document_.portfolio-delete-confirmation_&:first-child]:[box-shadow:3px_3px_0_var(--color-vermilion)] [.recon-form_&]:[justify-self:start] [.recon-form_&]:min-h-10 [.recon-form_&]:p-[8px_16px]" disabled={busy || stale} onClick={() => { setDraft(draftOf(profile)); setSkills(profile.skills.join(', ')); setEditing(true); setLatest(null); setError(null); }}><Pencil size={18} aria-hidden="true" />Chỉnh sửa hồ sơ</button>
      <Link className={adminDisputesShared2Class} to={'/profiles/' + encodeURIComponent(user.id)}>Xem hồ sơ công khai trong Marketplace ↗</Link></ActionGroup></div>
    {notice && <p role="status">{notice}</p>}<DisputeError error={error} />
    {identityRetry && <div className="profile-identity-retry [.profile-document_&]:p-[20px_24px] [.profile-document_&]:[border-width:2px] [.profile-document_&]:border-solid [.profile-document_&]:border-ink [.profile-document_&]:m-[20px_0] [.profile-document_&]:bg-cream [.profile-document_&]:[border-top-width:6px] [.profile-document_&]:[border-top-style:solid] [.profile-document_&]:border-t-acid [.profile-document_&_p]:max-w-[68ch] [.profile-document_&_p]:text-[16px] [.profile-document_&_p]:leading-[1.5]"><p>Hồ sơ đã lưu trên máy chủ; danh tính phiên cần được đọc lại.</p><button className={buttonSecondaryClass} onClick={() => { void onReconcileUser?.().then(() => { setIdentityRetry(false); setError(null); }).catch(setError); }}>Đọc lại danh tính phiên</button></div>}
    {editing && draft && <form className="profile-editor max-w-[54rem] my-[2rem] py-[1.5rem] [border-top-width:2px] [border-top-style:solid] border-t-ink [&_fieldset]:min-w-0 [&_fieldset]:m-[0_0_1.25rem] [&_fieldset]:p-0 [&_fieldset]:[border-width:0] [&_fieldset]:border-none [&_fieldset]:border-[color:currentcolor] [&_label]:grid [&_label]:gap-[.5rem] [&_label]:my-[1rem] [&_input]:w-full [&_input]:min-w-0 [&_select]:w-full [&_select]:min-w-0 [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:min-h-[7rem] [.profile-document_&]:max-w-[none] [.profile-document_&]:m-[26px_0] [.profile-document_&]:pt-5 [.profile-document_&]:[border-top-width:3px] [.profile-document_&]:[border-top-style:solid] [.profile-document_&]:border-t-ink [.profile-document_&_label]:text-[15px] [.profile-document_&_label]:font-[650] [.profile-document_&_label]:min-w-0 [.profile-document_&_input]:bg-cream [.profile-document_&_input]:[border-width:2px] [.profile-document_&_input]:border-solid [.profile-document_&_input]:border-ink [.profile-document_&_input]:p-[10px_12px] [.profile-document_&_input]:text-[16px] [.profile-document_&_input]:font-[400] [.profile-document_&_select]:bg-cream [.profile-document_&_select]:[border-width:2px] [.profile-document_&_select]:border-solid [.profile-document_&_select]:border-ink [.profile-document_&_select]:p-[10px_12px] [.profile-document_&_select]:text-[16px] [.profile-document_&_select]:font-[400] [.profile-document_&_textarea]:bg-cream [.profile-document_&_textarea]:[border-width:2px] [.profile-document_&_textarea]:border-solid [.profile-document_&_textarea]:border-ink [.profile-document_&_textarea]:p-[10px_12px] [.profile-document_&_textarea]:text-[16px] [.profile-document_&_textarea]:font-[400] [.profile-document_&_textarea]:min-h-36" onSubmit={e => { e.preventDefault(); void mutate('profile'); }}>
      <SectionHeading title="Thông tin hồ sơ" level={3} />
      <fieldset disabled={busy || stale}>
        <fieldset className={profileFieldGroupClass}><legend><span>01</span> Danh tính hiển thị</legend><div className="[.profile-document_&]:grid [.profile-document_&]:grid-cols-2 [.profile-document_&]:gap-[0_24px]">
        <label>Tên hiển thị<input value={draft.displayName} maxLength={80} onChange={e => change('displayName', e.target.value)} /></label>
        <label>Tiêu đề giới thiệu<input value={draft.headline || ''} maxLength={120} onChange={e => change('headline', e.target.value || null)} /></label>
        <label>Giới thiệu<textarea value={draft.bio || ''} maxLength={2000} onChange={e => change('bio', e.target.value || null)} /></label>
        <label>URL ảnh đại diện HTTPS<input value={draft.avatarUrl || ''} maxLength={2048} onChange={e => change('avatarUrl', e.target.value || null)} /></label>
        </div></fieldset>
        <fieldset className={profileFieldGroupClass}><legend><span>02</span> Khu vực & ngôn ngữ</legend>
        <label>Quốc gia<select value={draft.countryCode || ''} onChange={e => change('countryCode', e.target.value || null)}><option value="">Chưa khai báo</option>{countryCodes.map(c => <option key={c}>{c}</option>)}</select></label>
        <fieldset><legend>Ngôn ngữ và trình độ</legend>{draft.languages.map((l, i) => <div className="profile-language grid grid-cols-[1fr_1fr_auto] gap-[1rem] [align-items:end] [.profile-document_&]:grid [.profile-document_&]:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)_auto] [.profile-document_&]:items-center [.profile-document_&]:gap-5 [.profile-document_&]:[border-bottom-width:1px] [.profile-document_&]:[border-bottom-style:solid] [.profile-document_&]:border-b-line [.profile-document_&]:pb-3 upto-1100:[.profile-document_&]:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] upto-1100:[.profile-document_&]:gap-[0_16px]" key={i}>
          <label>Mã ngôn ngữ {i + 1}<input maxLength={35} value={l.code} onChange={e => change('languages', draft.languages.map((v, n) => n === i ? { ...v, code: e.target.value } : v))} /></label>
          <label>Trình độ {i + 1}<input maxLength={40} value={l.proficiency} onChange={e => change('languages', draft.languages.map((v, n) => n === i ? { ...v, proficiency: e.target.value } : v))} /></label>
          <button type="button" className={adminDisputesSharedClass} onClick={() => change('languages', draft.languages.filter((_, n) => n !== i))}>Bỏ ngôn ngữ {i + 1}</button>
        </div>)}<button type="button" className={adminDisputesSharedClass} disabled={draft.languages.length >= 20} onClick={() => change('languages', [...draft.languages, { code: '', proficiency: '' }])}>Thêm ngôn ngữ</button></fieldset>
        </fieldset>
        <fieldset className={profileFieldGroupClass}><legend><span>03</span> Thông tin theo vai trò</legend><div className="[.profile-document_&]:grid [.profile-document_&]:grid-cols-2 [.profile-document_&]:gap-[0_24px]">
        {user.userType === 'FREELANCER' ? <>
          <label>Đơn giá USD / giờ<input type="number" min="0.01" max="999999.99" step="0.01" value={draft.hourlyRateUsd ?? ''} onChange={e => change('hourlyRateUsd', e.target.value === '' ? null : Number(e.target.value))} /></label>
          <label>Khả năng nhận việc<input maxLength={40} value={draft.availability || ''} onChange={e => change('availability', e.target.value || null)} /></label>
        </> : <><label>Tên công ty<input maxLength={120} value={draft.companyName || ''} onChange={e => change('companyName', e.target.value || null)} /></label><label>Website công ty HTTPS<input maxLength={2048} value={draft.companyWebsite || ''} onChange={e => change('companyWebsite', e.target.value || null)} /></label></>}
        </div></fieldset>
      </fieldset>
      {stale && <div className="feedback-document profile-reconciliation mt-0 mx-0 mb-6 bg-[color:color-mix(in_srgb,_var(--color-acid)_26%,_var(--color-cream))] p-4 [border-top-width:2px] [border-top-style:solid] border-t-ink [&_p]:max-w-[var(--content-measure)] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-3 [&_p]:whitespace-pre-wrap [&_p]:wrap-anywhere [&_p]:text-[17px] [&_p]:leading-[1.6] [.profile-document_&]:p-[20px_24px] [.profile-document_&]:bg-pale-acid [.profile-document_&]:[border-width:2px] [.profile-document_&]:border-solid [.profile-document_&]:border-ink [.profile-document_&]:m-[20px_0] [.profile-document_&_p]:max-w-[68ch] [.profile-document_&_p]:text-[16px] [.profile-document_&_p]:leading-[1.5]"><p>Bản nháp được giữ. Đọc hồ sơ mới nhất và xác nhận dùng phiên bản mới trước khi lưu lại.</p><button type="button" className={buttonSecondaryClass} onClick={() => void reconcileDraft()}>Đọc phiên bản mới nhất</button>{latest && <><p>Tên trên máy chủ: {latest.displayName}</p><button type="button" className={buttonSecondaryClass} onClick={() => { setDraft({ ...draft, version: latest.version }); setStale(false); }}>Giữ bản nháp, dùng phiên bản mới</button></>}</div>}
      <ActionGroup><button className={buttonClass} disabled={busy || stale}>{busy ? 'Đang lưu…' : 'Lưu hồ sơ'}</button><button type="button" className={buttonSecondaryClass} disabled={busy || stale} onClick={() => { setEditing(false); }}>Đóng bản nháp</button></ActionGroup>
      {user.userType === 'FREELANCER' && <fieldset className="profile-field-group [.profile-document_.profile-editor_&]:[border-bottom-width:1px] [.profile-document_.profile-editor_&]:[border-bottom-style:solid] [.profile-document_.profile-editor_&]:border-b-line [.profile-document_.profile-editor_&]:p-[10px_0_20px] [.profile-document_.profile-editor_&]:mb-[22px] [.profile-document_&_legend]:text-[19px] [.profile-document_&_legend]:font-[800] [.profile-document_&_legend]:p-[0_0_6px] [.profile-document_&_legend>span]:inline-block [.profile-document_&_legend>span]:bg-mint [.profile-document_&_legend>span]:p-[4px_8px] [.profile-document_&_legend>span]:[border-width:1px] [.profile-document_&_legend>span]:border-solid [.profile-document_&_legend>span]:border-ink [.profile-document_&_legend>span]:mr-2 [.profile-document_&_legend>span]:text-[15px] [.profile-document_&]:mt-[26px]"><legend><span>04</span> Kỹ năng</legend><label>Kỹ năng (phân cách bằng dấu phẩy)<input value={skills} disabled={busy || stale} onChange={e => setSkills(e.target.value)} /></label><button type="button" className={buttonSecondaryClass} disabled={busy || stale} onClick={() => void mutate('skills')}>Lưu kỹ năng</button></fieldset>}
    </form>}
    {user.userType === 'FREELANCER' && <Portfolio userId={user.id} editable />}
  </section>;
}
