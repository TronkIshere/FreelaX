import { useState } from 'react';
import { motion } from 'motion/react';
import { Bell, BriefcaseBusiness, ChartNoAxesColumnIncreasing, House, UserRound } from 'lucide-react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, hasAuthority } from '@/api/client';
import { AdminDisputes, AdminDisputeDetail } from '@/pages/AdminDisputes';
import { Account } from '@/pages/Account';
import { AdminReviews, AdminReview } from '@/pages/AdminReviews';
import { PublicProfile } from '@/pages/PublicProfile';
import { Activity } from '@/pages/Activity';
import { AuthEntry } from '@/pages/Auth';
import { ActionGroup, StatePanel } from '@/components/ui/PageBlocks';
import { FinanceHome, TaxRecordDetail, TaxRecordsPage } from '@/pages/Finance';
import { PartnerReconciliation } from '@/pages/PartnerReconciliation';
import { UnifiedReconciliation } from '@/pages/UnifiedReconciliation';
import { ClientJobs, FreelancerDiscovery } from '@/pages/Jobs';
import { Overview } from '@/pages/Overview';
import { useSession } from '@/auth/session';
import { ClientApplicants, JobDetail, MyApplications } from '@/pages/Workflow';
import { MyWork } from '@/pages/WorkLifecycle';
import { JobEditor } from '@/pages/JobEditor';
import type { User, UserType } from '@/api/types';
import { kineticVariants, useKineticMotion } from '@/components/ui/kinetic';
import { appSharedClass } from '@/components/ui/classNames';

function Brand() {
  return <div className="brand text-[38px] leading-none font-[900] tracking-[-.04em] whitespace-nowrap [.masthead_&]:text-[42px] [&_span]:text-vermilion" aria-label="FreelaX">Freela<span>X</span></div>;
}

function PrimaryNavigationItem({ path, label, end }: { path: string; label: string; end: boolean }) {
  const icons: Record<string, typeof House> = { '/': House, '/work': BriefcaseBusiness,
    '/finance': ChartNoAxesColumnIncreasing, '/activity': Bell, '/account': UserRound };
  const Icon = icons[path];
  const { enabled, transition } = useKineticMotion();
  const [focused, setFocused] = useState(false);
  return <NavLink to={path} end={end} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    className={({ isActive }) => 'relative flex items-stretch justify-center min-w-0 min-h-[78px] p-0 text-cream [text-decoration:none] text-center text-[17px] leading-[1.2] font-[700] wrap-anywhere [&.active]:bg-acid [&.active]:text-ink [&.active]:font-[800] upto-520:min-h-12 upto-520:py-2 upto-520:px-1 upto-520:text-[14px]' + (isActive ? ' active' : '')}>
    {({ isActive }) => <>
      <motion.span className="flex flex-col gap-2 items-center justify-center w-full min-w-0 min-h-[78px] py-3 px-2 motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!" data-motion={enabled ? 'on' : 'off'} initial={false}
        variants={kineticVariants('ledger', enabled)} animate={enabled && focused ? 'active' : 'rest'}
        whileHover={enabled ? 'active' : undefined} transition={transition}>
        <Icon className="nav-mark w-[26px] h-[26px] [fill:none] [stroke:currentColor] [stroke-width:1.8px] [stroke-linecap:square] [stroke-linejoin:miter]" size={24} strokeWidth={1.8} aria-hidden="true" focusable="false" /><span>{label}</span>
      </motion.span>
      {isActive && <motion.span className="nav-accent absolute -bottom-1 left-0 right-0 h-1 bg-vermilion [transform-origin:left] motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!" aria-hidden="true"
        initial={enabled ? { scaleX: 0.65 } : false} animate={{ scaleX: 1 }} transition={transition} />}
    </>}
  </NavLink>;
}

function RoleShell({ user }: { user: User }) {
  const { signOut, reconcileUser } = useSession();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const role: UserType = user.userType;
  const location = useLocation();
  const nav = [
    { path: '/', label: 'Tổng quan', end: true },
    { path: '/work', label: 'Công việc', end: false },
    { path: '/finance', label: role === 'CLIENT' ? 'Thanh toán' : 'Thu nhập', end: false },
    { path: '/activity', label: 'Hoạt động', end: false },
    { path: '/account', label: 'Tài khoản', end: false },
  ];

  async function logout() {
    if (loggingOut) return;
    setLogoutError('');
    setLoggingOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof ApiError ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.');
    } finally {
      setLoggingOut(false);
    }
  }

  return <div className="app-shell w-[min(100%,_var(--shell-width))] m-auto pt-0 px-[clamp(16px,_3vw,_40px)] pb-12 flex flex-col min-h-[100dvh]">
    <a className="skip-link absolute -top-25 left-5 z-10 p-[10px_14px] bg-ink text-cream [&:focus]:top-[10px]" href="#main">Đi tới nội dung</a>
    <header className="masthead grid items-center bg-ink text-cream [border-width:0] border-none border-[color:currentcolor] p-6 min-h-26 grid-cols-[auto_minmax(0,_1fr)_auto] gap-6 [&_:is(a,_button):focus-visible]:outline-acid upto-1120:grid-cols-[minmax(0,_1fr)_auto] upto-1120:gap-4 upto-760:grid-cols-[minmax(0,_1fr)_auto] upto-760:gap-4 upto-760:py-4 upto-760:px-0 upto-520:grid-cols-[minmax(0,_1fr)]">
      <div className="grid gap-[10px] upto-520:[.masthead_&]:col-[1] upto-520:[.masthead_&]:row-[1]"><Brand /><span className="text-cream text-[11px] font-[600] tracking-[.06em] uppercase">Work / People / Payment</span></div>
      <nav className="primary-nav grid grid-cols-5 min-w-0 gap-1 [&_a:focus-visible]:[outline-width:2px] [&_a:focus-visible]:[outline-style:dashed] [&_a:focus-visible]:outline-cream [&_a:focus-visible]:[outline-offset:-5px] [&_a.active:focus-visible]:outline-ink upto-1120:[.masthead_&]:col-[1_/_-1] upto-1120:[.masthead_&]:row-[2] upto-1120:[.masthead_&]:[border-top-width:1px] upto-1120:[.masthead_&]:[border-top-style:solid] upto-1120:[.masthead_&]:border-t-soft-ink upto-1120:[.masthead_&]:pt-3 upto-520:[.masthead_&]:col-[1] upto-520:[.masthead_&]:row-[3] upto-520:grid-cols-3" aria-label="Điều hướng chính">
        {nav.map(item => <PrimaryNavigationItem key={item.path} path={item.path} label={item.label} end={item.end} />)}
      </nav>
      <div className="shell-account flex items-center justify-end gap-4 min-w-0 upto-1120:col-[2] upto-1120:row-[1] upto-520:[.masthead_&]:col-[1] upto-520:[.masthead_&]:row-[2] upto-520:[.masthead_&]:justify-between upto-520:[.masthead_&]:flex-wrap">
        <div className="identity [.shell-account_&]:max-w-[19ch] [justify-self:end] flex flex-col items-end gap-1 min-w-0 [&_span]:text-label [&_span]:leading-[1.4] [&_span]:font-[600] [&_span]:text-soft-ink [.masthead_&_span]:text-mint [.masthead_&_span]:text-[15px] [&_strong]:max-w-[36ch] [&_strong]:text-[15px] [&_strong]:leading-[1.4] [&_strong]:wrap-anywhere [&_strong]:text-right [.masthead_&_strong]:text-[16px] upto-760:col-[1_/_-1] upto-760:row-[2] upto-760:[justify-self:start] upto-760:items-start upto-760:[&_strong]:text-left upto-520:[.masthead_.shell-account_&]:items-start upto-520:[.masthead_.shell-account_&_strong]:text-left"><span>{hasAuthority(user, 'ROLE_ADMIN') ? 'Admin' : role === 'CLIENT' ? 'Client' : 'Freelancer'}</span><strong>{user.displayName}</strong></div>
        <ActionGroup label="Phiên làm việc">
          {hasAuthority(user, 'ROLE_ADMIN') && <NavLink className="admin-entry [.masthead_&]:text-cream [.masthead_&]:border-cream text-[13px] font-[900] [text-underline-offset:4px] whitespace-nowrap [.applications-empty_&]:inline-flex [.applications-empty_&]:items-center [.applications-empty_&]:gap-2 [.applications-empty_&]:text-[16px] [.my-work-empty_&]:inline-flex [.my-work-empty_&]:items-center [.my-work-empty_&]:gap-2 [.my-work-empty_&]:text-[16px] [.job-editor-closing_&]:text-cream [.job-editor-closing_&]:text-[16px] [.job-editor-closing_&]:font-[600] [.candidates-read-only_&]:inline-flex [.candidates-read-only_&]:items-center [.candidates-read-only_&]:gap-[10px] [.candidates-read-only_&]:text-[16px] [.profile-document_&]:text-[15px] [.profile-document_&]:font-[700] [.profile-document_&]:wrap-anywhere [.recon-row-id_&]:font-[750]" to="/admin/disputes">Quản trị</NavLink>}
          <button className="min-h-11 whitespace-nowrap [border-width:0] border-none border-[color:currentcolor] [border-bottom-width:1px] [border-bottom-style:solid] border-b-ink p-[5px_0] bg-[color:transparent] text-ink text-left text-[14px] font-[650] [.masthead_&]:text-cream [.masthead_&]:[border-width:1px] [.masthead_&]:border-solid [.masthead_&]:border-cream [.masthead_&]:p-[8px_14px] [.masthead_&]:text-[16px] [&:hover:not(:disabled)]:border-b-vermilion [.cancellation-document>&]:mt-3 [.cancellation-document>&]:mr-4 [.cancellation-document>&]:mb-0 [.cancellation-document>&]:ml-0 [.candidate-reference_&]:text-[14px] [.profile-document_.profile-language_&]:text-[14px] [.profile-document_.portfolio-section>&]:mr-[18px] [.profile-document_.portfolio-section>&]:text-[15px] upto-1100:[.profile-document_.profile-language_&]:col-[1_/_-1] upto-1100:[.profile-document_.profile-language_&]:[justify-self:start]" type="button" onClick={() => void logout()} disabled={loggingOut}>
            {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</button>
        </ActionGroup>
      </div>
    </header>
    {logoutError && <p className="logout-error [border-left-width:5px] [border-left-style:solid] border-l-vermilion m-0! p-[8px_11px] bg-pale-vermilion text-ink text-[13px] font-[800] mt-3! [.job-detail_.action-band_&]:basis-full" role="alert">{logoutError}</p>}
    {role === 'FREELANCER' && location.pathname.startsWith('/work') && <nav className="subnav [&_a:focus-visible]:[outline-offset:-3px] flex flex-wrap gap-y-2 gap-x-6 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line mt-3 p-0 [&_a]:inline-flex [&_a]:items-center [&_a]:min-w-0 [&_a]:min-h-11 [&_a]:[border-bottom-width:2px] [&_a]:[border-bottom-style:solid] [&_a]:border-b-[color:transparent] [&_a]:py-2 [&_a]:px-1 [&_a]:text-soft-ink [&_a]:[text-decoration:none] [&_a]:text-[14px] [&_a]:leading-[1.5] [&_a]:font-[500] [&_a]:wrap-anywhere [&_a:hover]:text-ink [&_a:hover]:[text-decoration:underline] [&_a:hover]:[text-underline-offset:4px] [&_a.active]:border-b-ink [&_a.active]:text-ink [&_a.active]:font-[700] upto-520:grid upto-520:grid-cols-3 upto-520:gap-2 upto-520:[&_a]:justify-center upto-520:[&_a]:py-2 upto-520:[&_a]:px-0 upto-520:[&_a]:text-center [.app-shell:has(.explore-page)>&]:gap-2 [.app-shell:has(.explore-page)>&]:[border-bottom-width:2px] [.app-shell:has(.explore-page)>&]:[border-bottom-style:solid] [.app-shell:has(.explore-page)>&]:border-b-ink [.app-shell:has(.explore-page)>&]:mt-4 [.app-shell:has(.explore-page)>&_a]:p-[12px_24px] [.app-shell:has(.explore-page)>&_a]:text-[16px] [.app-shell:has(.explore-page)>&_a]:font-[650] [.app-shell:has(.explore-page)>&_a]:text-ink [.app-shell:has(.explore-page)>&_a.active]:bg-acid [.app-shell:has(.explore-page)>&_a.active]:border-b-vermilion [.app-shell:has(.explore-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.applications-page)>&]:gap-2 [.app-shell:has(.applications-page)>&]:[border-bottom-width:2px] [.app-shell:has(.applications-page)>&]:[border-bottom-style:solid] [.app-shell:has(.applications-page)>&]:border-b-ink [.app-shell:has(.applications-page)>&]:mt-4 [.app-shell:has(.applications-page)>&_a]:p-[12px_24px] [.app-shell:has(.applications-page)>&_a]:text-[16px] [.app-shell:has(.applications-page)>&_a]:font-[650] [.app-shell:has(.applications-page)>&_a]:text-ink [.app-shell:has(.applications-page)>&_a.active]:bg-acid [.app-shell:has(.applications-page)>&_a.active]:border-b-vermilion [.app-shell:has(.applications-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&]:gap-2 [.app-shell:has(.my-work-page)>&]:[border-bottom-width:2px] [.app-shell:has(.my-work-page)>&]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&]:border-b-ink [.app-shell:has(.my-work-page)>&]:mt-4 [.app-shell:has(.my-work-page)>&_a]:p-[12px_24px] [.app-shell:has(.my-work-page)>&_a]:text-[16px] [.app-shell:has(.my-work-page)>&_a]:font-[650] [.app-shell:has(.my-work-page)>&_a]:text-ink [.app-shell:has(.my-work-page)>&_a.active]:bg-acid [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&_a.active]:border-b-vermilion" aria-label="Khu vực công việc Freelancer">
      <NavLink to="/work" end>Khám phá</NavLink>
      <NavLink to="/work/applications">Ứng tuyển</NavLink>
      <NavLink to="/work/mine">Công việc của tôi</NavLink>
    </nav>}
    {hasAuthority(user, 'ROLE_ADMIN') && location.pathname.startsWith('/admin/') && <nav className="subnav [&_a:focus-visible]:[outline-offset:-3px] flex flex-wrap gap-y-2 gap-x-6 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line mt-3 p-0 [&_a]:inline-flex [&_a]:items-center [&_a]:min-w-0 [&_a]:min-h-11 [&_a]:[border-bottom-width:2px] [&_a]:[border-bottom-style:solid] [&_a]:border-b-[color:transparent] [&_a]:py-2 [&_a]:px-1 [&_a]:text-soft-ink [&_a]:[text-decoration:none] [&_a]:text-[14px] [&_a]:leading-[1.5] [&_a]:font-[500] [&_a]:wrap-anywhere [&_a:hover]:text-ink [&_a:hover]:[text-decoration:underline] [&_a:hover]:[text-underline-offset:4px] [&_a.active]:border-b-ink [&_a.active]:text-ink [&_a.active]:font-[700] upto-520:grid upto-520:grid-cols-3 upto-520:gap-2 upto-520:[&_a]:justify-center upto-520:[&_a]:py-2 upto-520:[&_a]:px-0 upto-520:[&_a]:text-center [.app-shell:has(.explore-page)>&]:gap-2 [.app-shell:has(.explore-page)>&]:[border-bottom-width:2px] [.app-shell:has(.explore-page)>&]:[border-bottom-style:solid] [.app-shell:has(.explore-page)>&]:border-b-ink [.app-shell:has(.explore-page)>&]:mt-4 [.app-shell:has(.explore-page)>&_a]:p-[12px_24px] [.app-shell:has(.explore-page)>&_a]:text-[16px] [.app-shell:has(.explore-page)>&_a]:font-[650] [.app-shell:has(.explore-page)>&_a]:text-ink [.app-shell:has(.explore-page)>&_a.active]:bg-acid [.app-shell:has(.explore-page)>&_a.active]:border-b-vermilion [.app-shell:has(.explore-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.applications-page)>&]:gap-2 [.app-shell:has(.applications-page)>&]:[border-bottom-width:2px] [.app-shell:has(.applications-page)>&]:[border-bottom-style:solid] [.app-shell:has(.applications-page)>&]:border-b-ink [.app-shell:has(.applications-page)>&]:mt-4 [.app-shell:has(.applications-page)>&_a]:p-[12px_24px] [.app-shell:has(.applications-page)>&_a]:text-[16px] [.app-shell:has(.applications-page)>&_a]:font-[650] [.app-shell:has(.applications-page)>&_a]:text-ink [.app-shell:has(.applications-page)>&_a.active]:bg-acid [.app-shell:has(.applications-page)>&_a.active]:border-b-vermilion [.app-shell:has(.applications-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&]:gap-2 [.app-shell:has(.my-work-page)>&]:[border-bottom-width:2px] [.app-shell:has(.my-work-page)>&]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&]:border-b-ink [.app-shell:has(.my-work-page)>&]:mt-4 [.app-shell:has(.my-work-page)>&_a]:p-[12px_24px] [.app-shell:has(.my-work-page)>&_a]:text-[16px] [.app-shell:has(.my-work-page)>&_a]:font-[650] [.app-shell:has(.my-work-page)>&_a]:text-ink [.app-shell:has(.my-work-page)>&_a.active]:bg-acid [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&_a.active]:border-b-vermilion" aria-label="Khu vực quản trị"><NavLink to="/admin/disputes">Tranh chấp</NavLink><NavLink to="/admin/reviews">Đánh giá được báo cáo</NavLink><NavLink to="/admin/partner-reconciliation">Đối soát ký quỹ</NavLink><NavLink to="/admin/unified-reconciliation">Đối soát USDC</NavLink></nav>}
    <main id="main" className="min-w-0 min-h-[430px] flex-1 animate-[enter_.16s_ease-out_both] [&:focus-visible]:[outline-width:3px] [&:focus-visible]:[outline-style:solid] [&:focus-visible]:outline-cobalt [&:focus-visible]:[outline-offset:3px] motion-reduce:animate-[none]" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Overview user={user} />} />
        <Route path="/work" element={role === 'CLIENT' ? <ClientJobs /> : <FreelancerDiscovery />} />
        {role === 'CLIENT' && <>
          <Route path="/work/new" element={<JobEditor user={user} />} />
          <Route path="/work/:jobId/edit" element={<JobEditor user={user} />} />
        </>}
        {role === 'FREELANCER' && <>
          <Route path="/work/applications" element={<MyApplications />} />
          <Route path="/work/mine" element={<MyWork />} />
        </>}
        <Route path="/work/:jobId" element={<JobDetail user={user} />} />
        {role === 'CLIENT' && <Route path="/work/:jobId/applications" element={<ClientApplicants user={user} />} />}
        <Route path="/finance" element={<FinanceHome user={user} />} />
        <Route path="/finance/tax-records" element={<TaxRecordsPage />} />
        <Route path="/finance/tax-records/:taxRecordId" element={<TaxRecordDetail />} />
        <Route path="/activity" element={<Activity />} />
        <Route path="/admin/disputes" element={<AdminDisputes user={user} />} />
        <Route path="/admin/disputes/:disputeId" element={<AdminDisputeDetail user={user} />} />
        <Route path="/admin/reviews" element={<AdminReviews user={user} />} />
        <Route path="/admin/reviews/:reviewId" element={<AdminReview user={user} />} />
        <Route path="/admin/partner-reconciliation" element={hasAuthority(user, 'ROLE_ADMIN') ? <PartnerReconciliation /> : <Navigate to="/" replace />} />
        <Route path="/admin/unified-reconciliation" element={hasAuthority(user, 'ROLE_ADMIN') ? <UnifiedReconciliation /> : <Navigate to="/" replace />} />
        <Route path="/profiles/:userId" element={<PublicProfile user={user} />} />
        <Route path="/account" element={<Account user={user} onLogout={() => void logout()} loggingOut={loggingOut} onReconcileUser={reconcileUser} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
    <footer className="flex flex-wrap justify-between gap-y-3 gap-x-4 [border-top-width:1px] [border-top-style:solid] border-t-line mt-12 pt-4 text-soft-ink text-label leading-[1.5] font-[500] upto-520:flex-col [.overview-page+&]:mt-6 [.app-shell:has(.overview-page)_&]:mt-6"><span className="app-footer-brand text-[15px] leading-[1.4] font-[500]">FreelaX / Marketplace</span></footer>
  </div>;
}

export function App() {
  const { session, retryRestore } = useSession();
  if (session.status === 'checking') {
    return <div className="w-[min(100%,_var(--shell-width))] m-auto pt-0 px-[clamp(16px,_3vw,_40px)] pb-12 min-h-[100vh]"><header className={appSharedClass}><Brand /></header><main id="main">
      <StatePanel kind="loading" title="Đang khôi phục phiên làm việc" body="Đang xác minh phiên và vai trò tài khoản từ Marketplace." />
    </main></div>;
  }
  if (session.status === 'error') {
    return <div className="w-[min(100%,_var(--shell-width))] m-auto pt-0 px-[clamp(16px,_3vw,_40px)] pb-12 min-h-[100vh]"><header className={appSharedClass}><Brand /></header><main id="main">
      <StatePanel kind="error" title="Chưa thể xác minh phiên" body={session.message}
        action={{ label: 'Thử lại', onClick: retryRestore }} />
    </main></div>;
  }
  if (session.status === 'guest') return <AuthEntry reason={session.reason} brand={<Brand />} />;
  return <RoleShell user={session.user} />;
}
