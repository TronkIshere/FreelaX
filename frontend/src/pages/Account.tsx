import { PageHeading } from '@/components/ui/PageBlocks';
import type { User } from '@/api/types';
import { OwnProfile, ProfilePlate } from './Profile';
import { LogOut } from 'lucide-react';
import { RoughBurst, RoughUnderline } from '@/components/ui/kinetic';
import { eyebrowClass } from '@/components/ui/classNames';

export function Account({ user, onLogout, loggingOut, onReconcileUser }: {
  user: User; onLogout: () => void; loggingOut: boolean; onReconcileUser?: () => Promise<void>;
}) {
  const client = user.userType === 'CLIENT';
  return <div className="account-page">
    <PageHeading eyebrow="Tài khoản / Marketplace" title={<>Tài khoản <span className="inline-block relative text-vermilion">của bạn.<RoughUnderline seedKey="account-title" className="absolute w-[65%] h-[15px] -bottom-2 left-[16%]" /><RoughBurst seedKey="account-title-rays" size={34} accent="ink" className="absolute right-[-35px] -top-3" /></span></>}
      description="Thông tin xác thực được lấy từ /auth/me. Vai trò hiện tại quyết định các khu vực công việc và tài chính có thể xem."
      aside={client ? 'CLIENT / Đăng việc và duyệt bàn giao' : 'FREELANCER / Ứng tuyển và bàn giao'} />
    <section className="account-document [&_h2]:m-[13px_0_6px] [&_h2]:text-[clamp(30px,3vw,38px)] [&_h2]:leading-[1.15] [&_h2]:tracking-[-.04em] grid grid-cols-[112px_minmax(0,1fr)] gap-7.5 max-w-none m-[30px_0_0] p-[26px_30px] [border-width:2px] border-solid border-ink [border-top-width:8px] [border-top-style:solid] border-t-acid bg-cream [box-shadow:5px_5px_0_var(--color-ink)] [.account-page_&_h2]:text-action [.account-page_&_h2]:leading-[1.18] [.account-page_&_h2]:m-[12px_0_14px] [.account-page_&_h2]:tracking-tight upto-1100:grid-cols-[88px_minmax(0,1fr)] upto-1100:p-5.5 upto-1100:gap-6 upto-1100:[.account-page_&_h2]:text-[32px]" aria-labelledby="account-identity-title">
      <ProfilePlate name={user.displayName} role={user.userType} />
      <div className="min-w-0"><span className="inline-block p-[4px_9px] bg-acid text-meta font-extrabold">Danh tính phiên</span>
      <h2 id="account-identity-title">{user.displayName}</h2>
      <dl className="account-record [&_div:last-child]:[border-bottom-width:0] [&_div:last-child]:[border-bottom-style:none] [&_div:last-child]:border-b-current max-w-none [.account-document_&_div]:grid-cols-[minmax(150px,.5fr)_minmax(0,1fr)] [.account-document_&_dt]:text-[12px] [.account-document_&_dt]:font-black [.account-document_&_dt]:uppercase [.account-document_&_dt]:tracking-wider [.account-document_&_dd]:m-0 [.account-document_&_dd]:text-[18px] [.account-document_&_dd]:font-[850] [.account-document_&_dd]:wrap-anywhere upto-520:[.account-document_&_div]:grid-cols-[1fr] upto-520:[.account-document_&_div]:gap-0.75 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6 p-0 m-0 [border-width:0] border-none border-current [.account-page_&_div]:block [.account-page_&_div]:p-0 [.account-page_&_div]:[border-width:0] [.account-page_&_div]:border-none [.account-page_&_div]:border-current [.account-page_&_div]:min-w-0 [.account-page_&_dt]:text-meta [.account-page_&_dt]:font-[650] [.account-page_&_dt]:normal-case [.account-page_&_dt]:tracking-normal [.account-page_&_dt]:mb-1 [.account-page_&_dt]:text-soft-ink [.account-page_&_dd]:text-[17px] [.account-page_&_dd]:font-[650] [.account-page_&_dd]:leading-normal upto-1100:grid-cols-2">
        <div className={"grid grid-cols-[minmax(150px,.5fr)_1fr] gap-5 items-baseline [border-bottom-width:1px] [border-bottom-style:solid] border-b-line p-[14px_0] upto-520:grid-cols-[1fr] upto-520:gap-0.5"}><dt>Email</dt><dd>{user.email}</dd></div>
        <div className={"grid grid-cols-[minmax(150px,.5fr)_1fr] gap-5 items-baseline [border-bottom-width:1px] [border-bottom-style:solid] border-b-line p-[14px_0] upto-520:grid-cols-[1fr] upto-520:gap-0.5"}><dt>Vai trò</dt><dd>{client ? 'Client' : 'Freelancer'}</dd></div>
      </dl>
      <details className="technical-evidence account-technical min-w-0 [border-top-width:1px] [border-top-style:solid] border-t-line [&>summary::marker]:text-ink [&>summary:hover]:text-ink [&[open]>summary]:text-ink [:is(&)_code]:leading-normal [:is(&)_code]:whitespace-pre-wrap [:is(&)_code]:block [:is(&)_code]:p-[0_0_16px] [:is(&)_code]:wrap-anywhere [:is(&)_code]:text-label m-[16px_0_0] [border-bottom-width:0] [border-bottom-style:none] border-b-current [.account-page_&_summary]:p-[10px_0_0] [.account-page_&_summary]:text-meta [.account-page_&_code]:block [.account-page_&_code]:pt-2.5 [.account-page_&_code]:text-meta"><summary className={"py-4 px-0 text-soft-ink cursor-pointer text-meta leading-normal font-[650] wrap-anywhere"}>Mã tài khoản Marketplace</summary>
        <code>{user.id}</code></details></div>
    </section>
    <OwnProfile key={user.id} user={user} onReconcileUser={onReconcileUser} />
    <section className="account-actions flex justify-between items-center gap-6.25 upto-520:items-start upto-520:flex-col max-w-none p-6 bg-ink text-cream [border-width:2px] border-solid border-ink mt-8 [.account-page_&_h2]:text-[25px] [.account-page_&_p]:text-[15px] [.account-page_&_p]:leading-normal" aria-label="Phiên đăng nhập">
      <div><span className={eyebrowClass}>Phiên hiện tại</span><h2 className={"m-[5px_0] text-[24px] tracking-[-.03em]"}>Hoàn tất phiên làm việc?</h2>
        <p className={"m-0 text-meta"}>Đăng xuất khỏi tài khoản này trên trình duyệt hiện tại.</p></div>
      <button className="button inline-flex items-center justify-center min-h-11.5 max-w-full p-[11px_20px] [border-width:2px] border-solid bg-ink text-cream [text-decoration:none] text-center leading-[1.35] text-[15px] font-[750] wrap-anywhere [transition:background-color_.16s_ease-out,color_.16s_ease-out] [&:hover:not(:disabled)]:bg-ink [&:hover:not(:disabled)]:text-cream [&:hover:not(:disabled)]:[text-decoration:underline] [&:hover:not(:disabled)]:underline-offset-4 motion-reduce:[transition:none] border-cream gap-2.5 shrink-0 [.account-page_&:focus-visible]:outline-cobalt" type="button" onClick={onLogout} disabled={loggingOut}>
        <LogOut size={20} aria-hidden="true" />
        {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </button>
    </section>
  </div>;
}
