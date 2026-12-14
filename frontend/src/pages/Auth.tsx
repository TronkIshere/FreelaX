import { appSharedClass, authSharedClass, buttonClass, eyebrowClass, fieldClass } from '@/components/ui/classNames';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '@/api/client';
import { useSession } from '@/auth/useSession';
import type { BankCode, RegisterInput, UserType } from '@/api/types';

const banks: { value: BankCode; label: string }[] = [
  { value: 'VIETCOMBANK', label: 'Vietcombank' },
  { value: 'VIETINBANK', label: 'VietinBank' },
  { value: 'BIDV', label: 'BIDV' },
  { value: 'AGRIBANK', label: 'Agribank' },
  { value: 'TECHCOMBANK', label: 'Techcombank' },
  { value: 'MBBANK', label: 'MB Bank' },
  { value: 'ACB', label: 'ACB' },
  { value: 'VPBANK', label: 'VPBank' },
  { value: 'SACOMBANK', label: 'Sacombank' },
  { value: 'TPBANK', label: 'TPBank' },
];

function PasswordInput({ id, value, onChange, autoComplete }: {
  id: string; value: string; onChange: (value: string) => void; autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] [&_button:focus-visible]:[outline-offset:-3px]">
    <input className={"col-span-full row-1 pr-17.5!"} id={id} type={visible ? 'text' : 'password'} minLength={autoComplete === 'new-password' ? 6 : undefined} required
      autoComplete={autoComplete} value={value} onChange={event => onChange(event.target.value)} />
    <button className={"z-1 col-2 row-1 self-center [border-width:0] border-none border-current [border-left-width:1px] [border-left-style:solid] border-l-line p-[5px_12px] bg-transparent text-ink text-[12px] font-black"} type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? 'Ẩn' : 'Hiện'}</button>
  </div>;
}

function SignIn({ reason, registered }: { reason?: string; registered: boolean }) {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="min-w-0" aria-labelledby="auth-title">
    <div className="[border-bottom-width:3px] [border-bottom-style:solid] border-b-ink p-[15px_0_31px] [&_h1_em]:not-italic [&_h1_em]:text-vermilion upto-760:pt-0.5"><span className={eyebrowClass}>FreelaX / Vào không gian công việc</span>
      <h1 className={"m-[13px_0_16px] text-[clamp(44px,5vw,74px)] leading-[.98] tracking-[-.068em] upto-520:text-[44px]"} id="auth-title">Công việc<br /><em>có căn cứ.</em></h1>
      <p className={"max-w-[54ch] m-0 text-[17px]"}>Đăng nhập để tiếp tục công việc, bàn giao và theo dõi bằng chứng thanh toán theo vai trò của bạn.</p></div>
    <div className="max-w-180 p-[29px_0_0] upto-760:pt-5.5">
      <div className=""><span className="inline-block py-1 px-2 bg-mint text-ink text-label leading-[1.4] font-[750] tracking-[.02em]">01 / Đăng nhập</span>
        <h2 className={"m-[13px_0_8px] text-[clamp(26px,3vw,34px)] leading-[1.12] tracking-tighter"}>Chào mừng trở lại.</h2><p className={"max-w-[62ch] m-[0_0_22px] text-soft-ink"}>Vai trò Client hoặc Freelancer được xác nhận từ Marketplace sau khi đăng nhập.</p></div>
      {reason && <p className="[border-left-width:6px] [border-left-style:solid] border-l-acid m-[18px_0_0] p-[10px_14px] bg-pale-acid text-meta font-[750]" role="status">{reason}</p>}
      {registered && <p className="max-w-215 my-6 mx-0 py-3 px-4 bg-pale-mint text-meta" role="status">Tài khoản đã được tạo. Đăng nhập để bắt đầu.</p>}
      <form className="auth-form grid gap-2.5 [&_input:not([type='radio'])]:w-full [&_input:not([type='radio'])]:min-w-0 [&_input:not([type='radio'])]:min-h-11.5 [&_input:not([type='radio'])]:[border-width:2px] [&_input:not([type='radio'])]:border-solid [&_input:not([type='radio'])]:border-ink [&_input:not([type='radio'])]:rounded-none [&_input:not([type='radio'])]:p-[10px_12px] [&_input:not([type='radio'])]:bg-cream [&_input:not([type='radio'])]:text-ink [&_input::placeholder]:text-soft-ink" onSubmit={submit}>
        <label className={fieldClass} htmlFor="signin-email">Email</label>
        <input id="signin-email" type="email" autoComplete="username" required value={email}
          onChange={event => setEmail(event.target.value)} />
        <label className={fieldClass} htmlFor="signin-password">Mật khẩu</label>
        <PasswordInput id="signin-password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <p className={authSharedClass} role="alert">{error}</p>}
        <button className={buttonClass} type="submit" disabled={busy}>{busy ? 'Đang xác minh…' : 'Đăng nhập'}</button>
      </form>
      <p className="m-[26px_0_0] text-meta">Chưa có tài khoản? <Link className={"ml-1.25 font-black underline-offset-4"} to="/register">Tạo tài khoản</Link></p>
    </div>
  </section>;
}

function Register() {
  const navigate = useNavigate();
  const [role, setRole] = useState<UserType>('FREELANCER');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [nationality, setNationality] = useState('');
  const [taxAddress, setTaxAddress] = useState('');
  const [bankCode, setBankCode] = useState<BankCode | ''>('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const common = { displayName: displayName.trim(), email: email.trim(), password };
    const input: RegisterInput = role === 'CLIENT'
      ? { ...common, userType: 'CLIENT' }
      : { ...common, userType: 'FREELANCER', taxCode: taxCode.trim(),
        identityNumber: identityNumber.trim(), nationality: nationality.trim(),
        taxAddress: taxAddress.trim(), bankCode: bankCode as BankCode,
        bankAccountNumber: bankAccountNumber.trim() };
    try {
      await api.register(input);
      navigate('/login?registered=1', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="min-w-0" aria-labelledby="auth-title">
    <div className="[border-bottom-width:3px] [border-bottom-style:solid] border-b-ink p-[15px_0_31px] [&_h1_em]:not-italic [&_h1_em]:text-vermilion upto-760:pt-0.5"><span className={eyebrowClass}>FreelaX / Bắt đầu</span>
      <h1 className={"m-[13px_0_16px] text-[clamp(44px,5vw,74px)] leading-[.98] tracking-[-.068em] upto-520:text-[44px]"} id="auth-title">Cùng làm việc.<br /><em>Rõ từng bước.</em></h1>
      <p className={"max-w-[54ch] m-0 text-[17px]"}>Một tài khoản cho công việc, quy trình bàn giao và bằng chứng tài chính theo từng job.</p></div>
    <div className="max-w-180 p-[29px_0_0] upto-760:pt-5.5">
      <div className=""><span className="inline-block py-1 px-2 bg-mint text-ink text-label leading-[1.4] font-[750] tracking-[.02em]">02 / Tạo tài khoản</span>
        <h2 className={"m-[13px_0_8px] text-[clamp(26px,3vw,34px)] leading-[1.12] tracking-tighter"}>Bạn tham gia với vai trò nào?</h2>
        <p className={"max-w-[62ch] m-[0_0_22px] text-soft-ink"}>Vai trò này được lưu ở Marketplace. Thông tin thuế và ngân hàng chỉ cần khi đăng ký Freelancer.</p></div>
      <form className="auth-form grid gap-2.5 [&_input:not([type='radio'])]:w-full [&_input:not([type='radio'])]:min-w-0 [&_input:not([type='radio'])]:min-h-11.5 [&_input:not([type='radio'])]:[border-width:2px] [&_input:not([type='radio'])]:border-solid [&_input:not([type='radio'])]:border-ink [&_input:not([type='radio'])]:rounded-none [&_input:not([type='radio'])]:p-[10px_12px] [&_input:not([type='radio'])]:bg-cream [&_input:not([type='radio'])]:text-ink [&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-11.5 [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:rounded-none [&_select]:p-[10px_12px] [&_select]:bg-cream [&_select]:text-ink [&_input::placeholder]:text-soft-ink" onSubmit={submit}>
        <fieldset className="grid grid-cols-2 gap-2.5 min-w-0 [border-width:0] border-none border-current m-[5px_0_9px] p-0 upto-520:grid-cols-[1fr]"><legend className={"m-[0_0_10px] text-label font-[850]"}>Chọn vai trò</legend>
          <label className="flex items-start gap-3 min-w-0 [border-width:2px] border-solid border-ink p-3.75 cursor-pointer [&:has(input:checked)]:bg-mint [&:has(input:checked)]:[box-shadow:inset_0_-5px_var(--color-ink)] [&:has(input:focus-visible)]:[outline-width:3px] [&:has(input:focus-visible)]:[outline-style:solid] [&:has(input:focus-visible)]:outline-cobalt [&:has(input:focus-visible)]:outline-offset-[3px]"><input className={"flex-[0_0_auto] w-4.25 h-4.25 m-[3px_0_0] accent-ink"} type="radio" name="userType" value="FREELANCER"
            checked={role === 'FREELANCER'} onChange={() => setRole('FREELANCER')} />
            <span className={"min-w-0"}><strong className={"block text-body"}>Freelancer</strong><small className={"block mt-1 text-[12px] leading-[1.3]"}>Tìm việc và phát triển sự nghiệp</small></span></label>
          <label className="flex items-start gap-3 min-w-0 [border-width:2px] border-solid border-ink p-3.75 cursor-pointer [&:has(input:checked)]:bg-mint [&:has(input:checked)]:[box-shadow:inset_0_-5px_var(--color-ink)] [&:has(input:focus-visible)]:[outline-width:3px] [&:has(input:focus-visible)]:[outline-style:solid] [&:has(input:focus-visible)]:outline-cobalt [&:has(input:focus-visible)]:outline-offset-[3px]"><input className={"flex-[0_0_auto] w-4.25 h-4.25 m-[3px_0_0] accent-ink"} type="radio" name="userType" value="CLIENT"
            checked={role === 'CLIENT'} onChange={() => setRole('CLIENT')} />
            <span className={"min-w-0"}><strong className={"block text-body"}>Client</strong><small className={"block mt-1 text-[12px] leading-[1.3]"}>Đăng dự án và tìm nhân sự</small></span></label>
        </fieldset>
        <div className="grid grid-cols-2 gap-[12px_18px] upto-520:grid-cols-[1fr]">
          <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-name">Họ và tên / tên hiển thị</label>
            <input id="register-name" autoComplete="name" required value={displayName}
              onChange={event => setDisplayName(event.target.value)} /></div>
          <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-email">Email</label>
            <input id="register-email" type="email" autoComplete="email" required value={email}
              onChange={event => setEmail(event.target.value)} /></div>
        </div>
        <label className={fieldClass} htmlFor="register-password">Mật khẩu <small>Ít nhất 6 ký tự</small></label>
        <PasswordInput id="register-password" value={password} onChange={setPassword} autoComplete="new-password" />
        {role === 'FREELANCER' && <fieldset className="min-w-0 [border-width:0] border-none border-current [border-top-width:3px] [border-top-style:solid] border-t-ink m-[18px_0_0] p-[21px_0_0]">
          <legend className={"float-left w-full p-[0_0_6px] text-[18px] font-black"}>Thông tin bắt buộc cho Freelancer</legend>
          <p className={"clear-both max-w-[58ch] m-[0_0_16px] text-soft-ink text-label"}>Marketplace yêu cầu hồ sơ thuế và tài khoản nhận trước khi tạo tài khoản Freelancer.</p>
          <div className="grid grid-cols-2 gap-[12px_18px] upto-520:grid-cols-[1fr]">
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-tax">Mã số thuế</label>
              <input id="register-tax" required value={taxCode} onChange={event => setTaxCode(event.target.value)} /></div>
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-identity">Số giấy tờ định danh</label>
              <input id="register-identity" required value={identityNumber}
                onChange={event => setIdentityNumber(event.target.value)} /></div>
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-nationality">Quốc tịch</label>
              <input id="register-nationality" required value={nationality}
                onChange={event => setNationality(event.target.value)} /></div>
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-address">Địa chỉ thuế</label>
              <input id="register-address" required value={taxAddress}
                onChange={event => setTaxAddress(event.target.value)} /></div>
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-bank">Ngân hàng nhận</label>
              <select id="register-bank" required value={bankCode}
                onChange={event => setBankCode(event.target.value as BankCode | '')}>
                <option value="">Chọn ngân hàng</option>
                {banks.map(bank => <option key={bank.value} value={bank.value}>{bank.label}</option>)}
              </select></div>
            <div className={"grid gap-1.5 min-w-0"}><label className={fieldClass} htmlFor="register-account">Số tài khoản nhận</label>
              <input id="register-account" required autoComplete="off" value={bankAccountNumber}
                onChange={event => setBankAccountNumber(event.target.value)} /></div>
          </div>
        </fieldset>}
        {error && <p className={authSharedClass} role="alert">{error}</p>}
        <button className={buttonClass} type="submit" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</button>
      </form>
      <p className="m-[26px_0_0] text-meta">Đã có tài khoản? <Link className={"ml-1.25 font-black underline-offset-4"} to="/login">Đăng nhập</Link></p>
    </div>
  </section>;
}

function FxPoster() {
  return <aside className="sticky top-5 min-w-0 h-[min(730px,calc(100vh-40px))] min-h-137.5 overflow-hidden bg-vermilion text-ink [border-width:3px] border-solid border-ink [&_p_em]:not-italic [&_p_em]:bg-ink [&_p_em]:text-cream upto-760:-order-1 upto-760:relative upto-760:top-auto upto-760:h-43.75 upto-760:min-h-0" aria-label="FreelaX editorial poster">
    <div className="relative z-2 flex justify-between gap-2.5 [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink p-[16px_14px] text-[10px] leading-tight tracking-[.04em] upto-760:p-[8px_10px]"><strong className={"font-[950]"}>FREELAX / GLOBAL WORK</strong><span>ISSUE 01 — 2026</span></div>
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true"><span className="absolute top-[15%] right-[-35%] w-[110%] aspect-[1] [border-width:55px] border-solid border-mint rounded-[50%] upto-1050:[border-width:40px]" /><span className="absolute top-[47%] right-[-22%] w-[78%] h-9 bg-acid transform-[rotate(-18deg)]" /></div>
    <div className="relative z-1 m-[8px_0_0_-13px] text-[clamp(150px,19vw,310px)] leading-[.84] font-[1000] tracking-[-.15em] whitespace-nowrap upto-1050:text-[clamp(145px,19vw,230px)] upto-760:-mt-1.25 upto-760:text-[160px]" aria-hidden="true">F<span className={"text-cream [text-shadow:3px_3px_0_var(--color-ink),-3px_-3px_0_var(--color-ink)]"}>X</span></div>
    <p className={"relative z-2 w-fit m-[10px_0_0_19px] p-[9px_11px_9px_0] bg-vermilion text-[clamp(20px,2.15vw,34px)] leading-[1.2] font-[950] tracking-[-.035em] upto-760:absolute upto-760:top-10.5 upto-760:right-4 upto-760:m-0 upto-760:text-body upto-520:right-2.25 upto-520:p-[5px_7px] upto-520:bg-cream upto-520:text-label upto-520:leading-[1.2]"}>WORK.<br />PEOPLE.<br />PAYMENT.<br /><em>WITHOUT<br />BORDERS.</em></p>
    <div className="absolute z-2 right-0 bottom-0 left-0 flex justify-between gap-2.5 [align-items:end] [border-top-width:2px] [border-top-style:solid] border-t-ink p-[12px_14px] bg-acid text-[10px] font-black upto-760:p-[6px_10px]"><span>THỰC HIỆN / BÀN GIAO / BẰNG CHỨNG</span><strong className={"text-[27px] leading-none upto-760:text-[17px]"}>FX↗</strong></div>
  </aside>;
}

export function AuthEntry({ reason, brand }: { reason?: string; brand: ReactNode }) {
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const registered = new URLSearchParams(location.search).get('registered') === '1';
  return <div className="w-[min(100%,var(--shell-width))] m-auto pt-0 px-[clamp(16px,3vw,40px)] pb-12 min-h-screen">
    <a className="skip-link absolute -top-25 left-5 z-10 p-[10px_14px] bg-ink text-cream focus:top-2.5" href="#main">Đi tới nội dung</a>
    <header className={appSharedClass}>{brand}<span className="text-[12px] tracking-[.09em] font-[850] text-soft-ink">MARKETPLACE / 01</span></header>
    <main id="main" className="grid grid-cols-[minmax(0,7fr)_minmax(260px,3fr)] gap-[clamp(24px,3vw,54px)] [align-items:start] p-[42px_0_58px] upto-1050:grid-cols-[minmax(0,6fr)_minmax(240px,4fr)] upto-1050:gap-6.25 upto-760:grid-cols-[1fr] upto-760:pt-6.25">
      {isRegister ? <Register /> : <SignIn reason={reason} registered={registered} />}
      <FxPoster />
    </main>
    <footer className="flex flex-wrap justify-between gap-y-3 gap-x-4 [border-top-width:1px] [border-top-style:solid] border-t-line mt-12 pt-4 text-soft-ink text-label leading-normal font-medium upto-520:flex-col [.overview-page+&]:mt-6"><span>FreelaX / Marketplace</span><span>Công việc có người, trạng thái và bằng chứng</span></footer>
  </div>;
}
