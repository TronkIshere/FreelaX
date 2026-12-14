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
import { useSession } from '@/auth/useSession';
import { ClientApplicants, JobDetail, MyApplications } from '@/pages/Workflow';
import { MyWork } from '@/pages/WorkLifecycle';
import { JobEditor } from '@/pages/JobEditor';
import type { User, UserType } from '@/api/types';
import { kineticVariants, useKineticMotion } from '@/components/ui/kinetic';
import { appSharedClass } from '@/components/ui/classNames';

function Brand() {
  return <div className="brand text-[38px] leading-none font-black tracking-[-.04em] whitespace-nowrap in-[.masthead]:text-[42px]" aria-label="FreelaX">Freela<span className={"text-vermilion"}>X</span></div>;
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
      <motion.span className="flex flex-col gap-2 items-center justify-center w-full min-w-0 min-h-19.5 py-3 px-2 motion-reduce:transform-none! motion-reduce:[transition:none]! motion-reduce:animate-none!" data-motion={enabled ? 'on' : 'off'} initial={false}
        variants={kineticVariants('ledger', enabled)} animate={enabled && focused ? 'active' : 'rest'}
        whileHover={enabled ? 'active' : undefined} transition={transition}>
        <Icon className="nav-mark w-[26px] h-[26px] [fill:none] [stroke:currentColor] [stroke-width:1.8px] [stroke-linecap:square] [stroke-linejoin:miter]" size={24} strokeWidth={1.8} aria-hidden="true" focusable="false" /><span>{label}</span>
      </motion.span>
      {isActive && <motion.span className="nav-accent absolute -bottom-1 left-0 right-0 h-1 bg-vermilion origin-[left] motion-reduce:transform-none! motion-reduce:[transition:none]! motion-reduce:animate-none!" aria-hidden="true"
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

  return <div className="app-shell w-[min(100%,var(--shell-width))] m-auto pt-0 px-[clamp(16px,3vw,40px)] pb-12 flex flex-col min-h-dvh">
    <a className="skip-link absolute -top-25 left-5 z-10 p-[10px_14px] bg-ink text-cream focus:top-2.5" href="#main">Đi tới nội dung</a>
    <header className="masthead grid items-center bg-ink text-cream [border-width:0] border-none border-current p-6 min-h-26 grid-cols-[auto_minmax(0,1fr)_auto] gap-6 [&_:is(a,button):focus-visible]:outline-acid upto-1120:grid-cols-[minmax(0,1fr)_auto] upto-1120:gap-4 upto-760:grid-cols-[minmax(0,1fr)_auto] upto-760:gap-4 upto-760:py-4 upto-760:px-0 upto-520:grid-cols-[minmax(0,1fr)]">
      <div className="grid gap-2.5 upto-520:col-1 upto-520:row-1"><Brand /><span className="text-cream text-[11px] font-semibold tracking-[.06em] uppercase">Work / People / Payment</span></div>
      <nav className="primary-nav grid grid-cols-5 min-w-0 gap-1 [&_a:focus-visible]:[outline-width:2px] [&_a:focus-visible]:[outline-style:dashed] [&_a:focus-visible]:outline-cream [&_a:focus-visible]:[outline-offset:-5px] [&_a.active:focus-visible]:outline-ink upto-1120:col-span-full upto-1120:row-2 upto-1120:[border-top-width:1px] upto-1120:[border-top-style:solid] upto-1120:border-t-soft-ink upto-1120:pt-3 upto-520:col-1 upto-520:row-3 upto-520:grid-cols-3" aria-label="Điều hướng chính">
        {nav.map(item => <PrimaryNavigationItem key={item.path} path={item.path} label={item.label} end={item.end} />)}
      </nav>
      <div className="shell-account flex items-center justify-end gap-4 min-w-0 upto-1120:col-2 upto-1120:row-1 upto-520:col-1 upto-520:row-2 upto-520:justify-between upto-520:flex-wrap">
        <div className="identity max-w-[19ch] [justify-self:end] flex flex-col items-end gap-1 min-w-0 [.masthead_&_span]:text-mint [.masthead_&_span]:text-[15px] [.masthead_&_strong]:text-body upto-760:col-span-full upto-760:row-2 upto-760:[justify-self:start] upto-760:items-start upto-520:[.masthead_.shell-account_&]:items-start upto-520:[.masthead_.shell-account_&_strong]:text-left"><span className={"text-label leading-[1.4] font-semibold text-soft-ink"}>{hasAuthority(user, 'ROLE_ADMIN') ? 'Admin' : role === 'CLIENT' ? 'Client' : 'Freelancer'}</span><strong className={"max-w-[36ch] text-[15px] leading-[1.4] wrap-anywhere text-right upto-760:text-left"}>{user.displayName}</strong></div>
        <ActionGroup label="Phiên làm việc">
          {hasAuthority(user, 'ROLE_ADMIN') && <NavLink className="admin-entry text-cream border-cream text-label font-black underline-offset-4 whitespace-nowrap" to="/admin/disputes">Quản trị</NavLink>}
          <button className="min-h-11 whitespace-nowrap bg-transparent text-left font-[650] text-cream [border-width:1px] border-solid border-cream p-[8px_14px] text-body [&:hover:not(:disabled)]:border-b-vermilion" type="button" onClick={() => void logout()} disabled={loggingOut}>
            {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</button>
        </ActionGroup>
      </div>
    </header>
    {logoutError && <p className="logout-error [border-left-width:5px] [border-left-style:solid] border-l-vermilion m-0! p-[8px_11px] bg-pale-vermilion text-ink text-label font-extrabold mt-3!" role="alert">{logoutError}</p>}
    {role === 'FREELANCER' && location.pathname.startsWith('/work') && <nav className="subnav [&_a:focus-visible]:[outline-offset:-3px] flex flex-wrap gap-y-2 gap-x-6 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line mt-3 p-0 [&_a:hover]:text-ink [&_a:hover]:[text-decoration:underline] [&_a:hover]:underline-offset-4 [&_a.active]:border-b-ink [&_a.active]:text-ink [&_a.active]:font-bold upto-520:grid upto-520:grid-cols-3 upto-520:gap-2 [.app-shell:has(.explore-page)>&]:gap-2 [.app-shell:has(.explore-page)>&]:[border-bottom-width:2px] [.app-shell:has(.explore-page)>&]:[border-bottom-style:solid] [.app-shell:has(.explore-page)>&]:border-b-ink [.app-shell:has(.explore-page)>&]:mt-4 [.app-shell:has(.explore-page)>&_a]:p-[12px_24px] [.app-shell:has(.explore-page)>&_a]:text-body [.app-shell:has(.explore-page)>&_a]:font-[650] [.app-shell:has(.explore-page)>&_a]:text-ink [.app-shell:has(.explore-page)>&_a.active]:bg-acid [.app-shell:has(.explore-page)>&_a.active]:border-b-vermilion [.app-shell:has(.explore-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.applications-page)>&]:gap-2 [.app-shell:has(.applications-page)>&]:[border-bottom-width:2px] [.app-shell:has(.applications-page)>&]:[border-bottom-style:solid] [.app-shell:has(.applications-page)>&]:border-b-ink [.app-shell:has(.applications-page)>&]:mt-4 [.app-shell:has(.applications-page)>&_a]:p-[12px_24px] [.app-shell:has(.applications-page)>&_a]:text-body [.app-shell:has(.applications-page)>&_a]:font-[650] [.app-shell:has(.applications-page)>&_a]:text-ink [.app-shell:has(.applications-page)>&_a.active]:bg-acid [.app-shell:has(.applications-page)>&_a.active]:border-b-vermilion [.app-shell:has(.applications-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&]:gap-2 [.app-shell:has(.my-work-page)>&]:[border-bottom-width:2px] [.app-shell:has(.my-work-page)>&]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&]:border-b-ink [.app-shell:has(.my-work-page)>&]:mt-4 [.app-shell:has(.my-work-page)>&_a]:p-[12px_24px] [.app-shell:has(.my-work-page)>&_a]:text-body [.app-shell:has(.my-work-page)>&_a]:font-[650] [.app-shell:has(.my-work-page)>&_a]:text-ink [.app-shell:has(.my-work-page)>&_a.active]:bg-acid [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&_a.active]:border-b-vermilion" aria-label="Khu vực công việc Freelancer">
      <NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/work" end>Khám phá</NavLink>
      <NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/work/applications">Ứng tuyển</NavLink>
      <NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/work/mine">Công việc của tôi</NavLink>
    </nav>}
    {hasAuthority(user, 'ROLE_ADMIN') && location.pathname.startsWith('/admin/') && <nav className="subnav [&_a:focus-visible]:[outline-offset:-3px] flex flex-wrap gap-y-2 gap-x-6 [border-bottom-width:1px] [border-bottom-style:solid] border-b-line mt-3 p-0 [&_a:hover]:text-ink [&_a:hover]:[text-decoration:underline] [&_a:hover]:underline-offset-4 [&_a.active]:border-b-ink [&_a.active]:text-ink [&_a.active]:font-bold upto-520:grid upto-520:grid-cols-3 upto-520:gap-2 [.app-shell:has(.explore-page)>&]:gap-2 [.app-shell:has(.explore-page)>&]:[border-bottom-width:2px] [.app-shell:has(.explore-page)>&]:[border-bottom-style:solid] [.app-shell:has(.explore-page)>&]:border-b-ink [.app-shell:has(.explore-page)>&]:mt-4 [.app-shell:has(.explore-page)>&_a]:p-[12px_24px] [.app-shell:has(.explore-page)>&_a]:text-body [.app-shell:has(.explore-page)>&_a]:font-[650] [.app-shell:has(.explore-page)>&_a]:text-ink [.app-shell:has(.explore-page)>&_a.active]:bg-acid [.app-shell:has(.explore-page)>&_a.active]:border-b-vermilion [.app-shell:has(.explore-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.applications-page)>&]:gap-2 [.app-shell:has(.applications-page)>&]:[border-bottom-width:2px] [.app-shell:has(.applications-page)>&]:[border-bottom-style:solid] [.app-shell:has(.applications-page)>&]:border-b-ink [.app-shell:has(.applications-page)>&]:mt-4 [.app-shell:has(.applications-page)>&_a]:p-[12px_24px] [.app-shell:has(.applications-page)>&_a]:text-body [.app-shell:has(.applications-page)>&_a]:font-[650] [.app-shell:has(.applications-page)>&_a]:text-ink [.app-shell:has(.applications-page)>&_a.active]:bg-acid [.app-shell:has(.applications-page)>&_a.active]:border-b-vermilion [.app-shell:has(.applications-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&]:gap-2 [.app-shell:has(.my-work-page)>&]:[border-bottom-width:2px] [.app-shell:has(.my-work-page)>&]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&]:border-b-ink [.app-shell:has(.my-work-page)>&]:mt-4 [.app-shell:has(.my-work-page)>&_a]:p-[12px_24px] [.app-shell:has(.my-work-page)>&_a]:text-body [.app-shell:has(.my-work-page)>&_a]:font-[650] [.app-shell:has(.my-work-page)>&_a]:text-ink [.app-shell:has(.my-work-page)>&_a.active]:bg-acid [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-width:4px] [.app-shell:has(.my-work-page)>&_a.active]:[border-bottom-style:solid] [.app-shell:has(.my-work-page)>&_a.active]:border-b-vermilion" aria-label="Khu vực quản trị"><NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/admin/disputes">Tranh chấp</NavLink><NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/admin/reviews">Đánh giá được báo cáo</NavLink><NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/admin/partner-reconciliation">Đối soát ký quỹ</NavLink><NavLink className={"inline-flex items-center min-w-0 min-h-11 [border-bottom-width:2px] [border-bottom-style:solid] border-b-transparent py-2 px-1 text-soft-ink [text-decoration:none] text-meta leading-normal font-medium wrap-anywhere upto-520:justify-center upto-520:py-2 upto-520:px-0 upto-520:text-center"} to="/admin/unified-reconciliation">Đối soát USDC</NavLink></nav>}
    <main id="main" className="min-w-0 min-h-107.5 flex-1 animate-[enter_.16s_ease-out_both] focus-visible:[outline-width:3px] [&:focus-visible]:[outline-style:solid] focus-visible:outline-cobalt focus-visible:outline-offset-[3px] motion-reduce:animate-none" tabIndex={-1}>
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
    <footer className="flex flex-wrap justify-between gap-y-3 gap-x-4 [border-top-width:1px] [border-top-style:solid] border-t-line mt-12 pt-4 text-soft-ink text-label leading-normal font-medium upto-520:flex-col [.overview-page+&]:mt-6 [.app-shell:has(.overview-page)_&]:mt-6"><span className="app-footer-brand text-[15px] leading-[1.4] font-medium">FreelaX / Marketplace</span></footer>
  </div>;
}

export function App() {
  const { session, retryRestore } = useSession();
  if (session.status === 'checking') {
    return <div className="w-[min(100%,var(--shell-width))] m-auto pt-0 px-[clamp(16px,3vw,40px)] pb-12 min-h-screen"><header className={appSharedClass}><Brand /></header><main id="main">
      <StatePanel kind="loading" title="Đang khôi phục phiên làm việc" body="Đang xác minh phiên và vai trò tài khoản từ Marketplace." />
    </main></div>;
  }
  if (session.status === 'error') {
    return <div className="w-[min(100%,var(--shell-width))] m-auto pt-0 px-[clamp(16px,3vw,40px)] pb-12 min-h-screen"><header className={appSharedClass}><Brand /></header><main id="main">
      <StatePanel kind="error" title="Chưa thể xác minh phiên" body={session.message}
        action={{ label: 'Thử lại', onClick: retryRestore }} />
    </main></div>;
  }
  if (session.status === 'guest') return <AuthEntry reason={session.reason} brand={<Brand />} />;
  return <RoleShell user={session.user} />;
}
