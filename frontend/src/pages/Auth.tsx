import { appSharedClass, authSharedClass, buttonClass, eyebrowClass, fieldClass } from '@/components/ui/classNames';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '@/api/client';
import { useSession } from '@/auth/session';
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
  return <div className="grid grid-cols-[minmax(0,_1fr)_auto] [&_input]:col-[1_/_-1] [&_input]:row-[1] [&_input]:pr-[70px]! [&_button]:z-1 [&_button]:col-[2] [&_button]:row-[1] [&_button]:self-center [&_button]:[border-width:0] [&_button]:border-none [&_button]:border-[color:currentcolor] [&_button]:[border-left-width:1px] [&_button]:[border-left-style:solid] [&_button]:border-l-line [&_button]:p-[5px_12px] [&_button]:bg-[color:transparent] [&_button]:text-ink [&_button]:text-[12px] [&_button]:font-[900] [&_button:focus-visible]:[outline-offset:-3px]">
    <input id={id} type={visible ? 'text' : 'password'} minLength={autoComplete === 'new-password' ? 6 : undefined} required
      autoComplete={autoComplete} value={value} onChange={event => onChange(event.target.value)} />
    <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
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
    <div className="[border-bottom-width:3px] [border-bottom-style:solid] border-b-ink p-[15px_0_31px] [&_h1]:m-[13px_0_16px] [&_h1]:text-[length:clamp(44px,_5vw,_74px)] [&_h1]:leading-[.98] [&_h1]:tracking-[-.068em] [&_h1_em]:not-italic [&_h1_em]:text-vermilion [&_p]:max-w-[54ch] [&_p]:m-0 [&_p]:text-[17px] upto-760:pt-[2px] upto-520:[&_h1]:text-[44px]"><span className={eyebrowClass}>FreelaX / Vào không gian công việc</span>
      <h1 id="auth-title">Công việc<br /><em>có căn cứ.</em></h1>
      <p>Đăng nhập để tiếp tục công việc, bàn giao và theo dõi bằng chứng thanh toán theo vai trò của bạn.</p></div>
    <div className="max-w-180 p-[29px_0_0] upto-760:pt-[22px]">
      <div className="[&_h2]:m-[13px_0_8px] [&_h2]:text-[length:clamp(26px,_3vw,_34px)] [&_h2]:leading-[1.12] [&_h2]:tracking-[-.05em] [&_p]:max-w-[62ch] [&_p]:m-[0_0_22px] [&_p]:text-soft-ink"><span className="inline-block py-1 px-2 bg-mint text-ink text-label leading-[1.4] font-[750] tracking-[.02em]">01 / Đăng nhập</span>
        <h2>Chào mừng trở lại.</h2><p>Vai trò Client hoặc Freelancer được xác nhận từ Marketplace sau khi đăng nhập.</p></div>
      {reason && <p className="[border-left-width:6px] [border-left-style:solid] border-l-acid m-[18px_0_0] p-[10px_14px] bg-pale-acid text-[14px] font-[750]" role="status">{reason}</p>}
      {registered && <p className="max-w-215 my-6 mx-0 py-3 px-4 bg-pale-mint text-[14px]" role="status">Tài khoản đã được tạo. Đăng nhập để bắt đầu.</p>}
      <form className="auth-form grid gap-[10px] [&_input:not([type='radio'])]:w-full [&_input:not([type='radio'])]:min-w-0 [&_input:not([type='radio'])]:min-h-[46px] [&_input:not([type='radio'])]:[border-width:2px] [&_input:not([type='radio'])]:border-solid [&_input:not([type='radio'])]:border-ink [&_input:not([type='radio'])]:[border-radius:0] [&_input:not([type='radio'])]:p-[10px_12px] [&_input:not([type='radio'])]:bg-cream [&_input:not([type='radio'])]:text-ink [&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[46px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:[border-radius:0] [&_select]:p-[10px_12px] [&_select]:bg-cream [&_select]:text-ink [&_input::placeholder]:text-soft-ink" onSubmit={submit}>
        <label className={fieldClass} htmlFor="signin-email">Email</label>
        <input id="signin-email" type="email" autoComplete="username" required value={email}
          onChange={event => setEmail(event.target.value)} />
        <label className={fieldClass} htmlFor="signin-password">Mật khẩu</label>
        <PasswordInput id="signin-password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <p className={authSharedClass} role="alert">{error}</p>}
        <button className={buttonClass} type="submit" disabled={busy}>{busy ? 'Đang xác minh…' : 'Đăng nhập'}</button>
      </form>
      <p className="m-[26px_0_0] text-[14px] [&_a]:ml-[5px] [&_a]:font-[900] [&_a]:[text-underline-offset:4px]">Chưa có tài khoản? <Link to="/register">Tạo tài khoản</Link></p>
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
    <div className="[border-bottom-width:3px] [border-bottom-style:solid] border-b-ink p-[15px_0_31px] [&_h1]:m-[13px_0_16px] [&_h1]:text-[length:clamp(44px,_5vw,_74px)] [&_h1]:leading-[.98] [&_h1]:tracking-[-.068em] [&_h1_em]:not-italic [&_h1_em]:text-vermilion [&_p]:max-w-[54ch] [&_p]:m-0 [&_p]:text-[17px] upto-760:pt-[2px] upto-520:[&_h1]:text-[44px]"><span className={eyebrowClass}>FreelaX / Bắt đầu</span>
      <h1 id="auth-title">Cùng làm việc.<br /><em>Rõ từng bước.</em></h1>
      <p>Một tài khoản cho công việc, quy trình bàn giao và bằng chứng tài chính theo từng job.</p></div>
    <div className="max-w-180 p-[29px_0_0] upto-760:pt-[22px]">
      <div className="[&_h2]:m-[13px_0_8px] [&_h2]:text-[length:clamp(26px,_3vw,_34px)] [&_h2]:leading-[1.12] [&_h2]:tracking-[-.05em] [&_p]:max-w-[62ch] [&_p]:m-[0_0_22px] [&_p]:text-soft-ink"><span className="inline-block py-1 px-2 bg-mint text-ink text-label leading-[1.4] font-[750] tracking-[.02em]">02 / Tạo tài khoản</span>
        <h2>Bạn tham gia với vai trò nào?</h2>
        <p>Vai trò này được lưu ở Marketplace. Thông tin thuế và ngân hàng chỉ cần khi đăng ký Freelancer.</p></div>
      <form className="auth-form grid gap-[10px] [&_input:not([type='radio'])]:w-full [&_input:not([type='radio'])]:min-w-0 [&_input:not([type='radio'])]:min-h-[46px] [&_input:not([type='radio'])]:[border-width:2px] [&_input:not([type='radio'])]:border-solid [&_input:not([type='radio'])]:border-ink [&_input:not([type='radio'])]:[border-radius:0] [&_input:not([type='radio'])]:p-[10px_12px] [&_input:not([type='radio'])]:bg-cream [&_input:not([type='radio'])]:text-ink [&_select]:w-full [&_select]:min-w-0 [&_select]:min-h-[46px] [&_select]:[border-width:2px] [&_select]:border-solid [&_select]:border-ink [&_select]:[border-radius:0] [&_select]:p-[10px_12px] [&_select]:bg-cream [&_select]:text-ink [&_input::placeholder]:text-soft-ink" onSubmit={submit}>
        <fieldset className="grid grid-cols-2 gap-[10px] min-w-0 [border-width:0] border-none border-[color:currentcolor] m-[5px_0_9px] p-0 [&_legend]:m-[0_0_10px] [&_legend]:text-[13px] [&_legend]:font-[850] upto-520:grid-cols-[1fr]"><legend>Chọn vai trò</legend>
          <label className="flex items-start gap-3 min-w-0 [border-width:2px] border-solid border-ink p-[15px] cursor-pointer [&:has(input:checked)]:bg-mint [&:has(input:checked)]:[box-shadow:inset_0_-5px_var(--color-ink)] [&:has(input:focus-visible)]:[outline-width:3px] [&:has(input:focus-visible)]:[outline-style:solid] [&:has(input:focus-visible)]:outline-cobalt [&:has(input:focus-visible)]:[outline-offset:3px] [&_input]:[flex:0_0_auto] [&_input]:w-[17px] [&_input]:h-[17px] [&_input]:m-[3px_0_0] [&_input]:accent-ink [&_span]:min-w-0 [&_strong]:block [&_strong]:text-[16px] [&_small]:block [&_small]:mt-1 [&_small]:text-[12px] [&_small]:leading-[1.3]"><input type="radio" name="userType" value="FREELANCER"
            checked={role === 'FREELANCER'} onChange={() => setRole('FREELANCER')} />
            <span><strong>Freelancer</strong><small>Tìm việc và phát triển sự nghiệp</small></span></label>
          <label className="flex items-start gap-3 min-w-0 [border-width:2px] border-solid border-ink p-[15px] cursor-pointer [&:has(input:checked)]:bg-mint [&:has(input:checked)]:[box-shadow:inset_0_-5px_var(--color-ink)] [&:has(input:focus-visible)]:[outline-width:3px] [&:has(input:focus-visible)]:[outline-style:solid] [&:has(input:focus-visible)]:outline-cobalt [&:has(input:focus-visible)]:[outline-offset:3px] [&_input]:[flex:0_0_auto] [&_input]:w-[17px] [&_input]:h-[17px] [&_input]:m-[3px_0_0] [&_input]:accent-ink [&_span]:min-w-0 [&_strong]:block [&_strong]:text-[16px] [&_small]:block [&_small]:mt-1 [&_small]:text-[12px] [&_small]:leading-[1.3]"><input type="radio" name="userType" value="CLIENT"
            checked={role === 'CLIENT'} onChange={() => setRole('CLIENT')} />
            <span><strong>Client</strong><small>Đăng dự án và tìm nhân sự</small></span></label>
        </fieldset>
        <div className="grid grid-cols-2 gap-[12px_18px] [&>div]:grid [&>div]:gap-[6px] [&>div]:min-w-0 upto-520:grid-cols-[1fr]">
          <div><label className={fieldClass} htmlFor="register-name">Họ và tên / tên hiển thị</label>
            <input id="register-name" autoComplete="name" required value={displayName}
              onChange={event => setDisplayName(event.target.value)} /></div>
          <div><label className={fieldClass} htmlFor="register-email">Email</label>
            <input id="register-email" type="email" autoComplete="email" required value={email}
              onChange={event => setEmail(event.target.value)} /></div>
        </div>
        <label className={fieldClass} htmlFor="register-password">Mật khẩu <small>Ít nhất 6 ký tự</small></label>
        <PasswordInput id="register-password" value={password} onChange={setPassword} autoComplete="new-password" />
        {role === 'FREELANCER' && <fieldset className="min-w-0 [border-width:0] border-none border-[color:currentcolor] [border-top-width:3px] [border-top-style:solid] border-t-ink m-[18px_0_0] p-[21px_0_0] [&_legend]:[float:left] [&_legend]:w-full [&_legend]:p-[0_0_6px] [&_legend]:text-[18px] [&_legend]:font-[900] [&_p]:[clear:both] [&_p]:max-w-[58ch] [&_p]:m-[0_0_16px] [&_p]:text-soft-ink [&_p]:text-[13px]">
          <legend>Thông tin bắt buộc cho Freelancer</legend>
          <p>Marketplace yêu cầu hồ sơ thuế và tài khoản nhận trước khi tạo tài khoản Freelancer.</p>
          <div className="grid grid-cols-2 gap-[12px_18px] [&>div]:grid [&>div]:gap-[6px] [&>div]:min-w-0 upto-520:grid-cols-[1fr]">
            <div><label className={fieldClass} htmlFor="register-tax">Mã số thuế</label>
              <input id="register-tax" required value={taxCode} onChange={event => setTaxCode(event.target.value)} /></div>
            <div><label className={fieldClass} htmlFor="register-identity">Số giấy tờ định danh</label>
              <input id="register-identity" required value={identityNumber}
                onChange={event => setIdentityNumber(event.target.value)} /></div>
            <div><label className={fieldClass} htmlFor="register-nationality">Quốc tịch</label>
              <input id="register-nationality" required value={nationality}
                onChange={event => setNationality(event.target.value)} /></div>
            <div><label className={fieldClass} htmlFor="register-address">Địa chỉ thuế</label>
              <input id="register-address" required value={taxAddress}
                onChange={event => setTaxAddress(event.target.value)} /></div>
            <div><label className={fieldClass} htmlFor="register-bank">Ngân hàng nhận</label>
              <select id="register-bank" required value={bankCode}
                onChange={event => setBankCode(event.target.value as BankCode | '')}>
                <option value="">Chọn ngân hàng</option>
                {banks.map(bank => <option key={bank.value} value={bank.value}>{bank.label}</option>)}
              </select></div>
            <div><label className={fieldClass} htmlFor="register-account">Số tài khoản nhận</label>
              <input id="register-account" required autoComplete="off" value={bankAccountNumber}
                onChange={event => setBankAccountNumber(event.target.value)} /></div>
          </div>
        </fieldset>}
        {error && <p className={authSharedClass} role="alert">{error}</p>}
        <button className={buttonClass} type="submit" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</button>
      </form>
      <p className="m-[26px_0_0] text-[14px] [&_a]:ml-[5px] [&_a]:font-[900] [&_a]:[text-underline-offset:4px]">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </div>
  </section>;
}

function FxPoster() {
  return <aside className="sticky top-5 min-w-0 h-[min(730px,_calc(100vh_-_40px))] min-h-[550px] overflow-hidden bg-vermilion text-ink [border-width:3px] border-solid border-ink [&_p]:relative [&_p]:z-2 [&_p]:w-[fit-content] [&_p]:m-[10px_0_0_19px] [&_p]:p-[9px_11px_9px_0] [&_p]:bg-vermilion [&_p]:text-[length:clamp(20px,_2.15vw,_34px)] [&_p]:leading-[1.2] [&_p]:font-[950] [&_p]:tracking-[-.035em] [&_p_em]:not-italic [&_p_em]:bg-ink [&_p_em]:text-cream upto-760:order-[-1] upto-760:relative upto-760:top-auto upto-760:h-[175px] upto-760:min-h-0 upto-760:[&_p]:absolute upto-760:[&_p]:top-[42px] upto-760:[&_p]:right-4 upto-760:[&_p]:m-0 upto-760:[&_p]:text-[16px] upto-520:[&_p]:right-[9px] upto-520:[&_p]:p-[5px_7px] upto-520:[&_p]:bg-cream upto-520:[&_p]:text-[13px] upto-520:[&_p]:leading-[1.2]" aria-label="FreelaX editorial poster">
    <div className="relative z-2 flex justify-between gap-[10px] [border-bottom-width:2px] [border-bottom-style:solid] border-b-ink p-[16px_14px] text-[10px] leading-[1.25] tracking-[.04em] [&_strong]:font-[950] upto-760:p-[8px_10px]"><strong>FREELAX / GLOBAL WORK</strong><span>ISSUE 01 — 2026</span></div>
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true"><span className="absolute top-[15%] right-[-35%] w-[110%] [aspect-ratio:1] [border-width:55px] border-solid border-mint [border-radius:50%] upto-1050:[border-width:40px]" /><span className="absolute top-[47%] right-[-22%] w-[78%] h-9 bg-acid [transform:rotate(-18deg)]" /></div>
    <div className="relative z-1 m-[8px_0_0_-13px] text-[length:clamp(150px,_19vw,_310px)] leading-[.84] font-[1000] tracking-[-.15em] whitespace-nowrap [&_span]:text-cream [&_span]:[text-shadow:3px_3px_0_var(--color-ink),_-3px_-3px_0_var(--color-ink)] upto-1050:text-[length:clamp(145px,_19vw,_230px)] upto-760:mt-[-5px] upto-760:text-[160px]" aria-hidden="true">F<span>X</span></div>
    <p>WORK.<br />PEOPLE.<br />PAYMENT.<br /><em>WITHOUT<br />BORDERS.</em></p>
    <div className="absolute z-2 right-0 bottom-0 left-0 flex justify-between gap-[10px] [align-items:end] [border-top-width:2px] [border-top-style:solid] border-t-ink p-[12px_14px] bg-acid text-[10px] font-[900] [&_strong]:text-[27px] [&_strong]:leading-none upto-760:p-[6px_10px] upto-760:[&_strong]:text-[17px]"><span>THỰC HIỆN / BÀN GIAO / BẰNG CHỨNG</span><strong>FX↗</strong></div>
  </aside>;
}

export function AuthEntry({ reason, brand }: { reason?: string; brand: ReactNode }) {
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const registered = new URLSearchParams(location.search).get('registered') === '1';
  return <div className="w-[min(100%,_var(--shell-width))] m-auto pt-0 px-[clamp(16px,_3vw,_40px)] pb-12 min-h-[100vh]">
    <a className="skip-link absolute -top-25 left-5 z-10 p-[10px_14px] bg-ink text-cream [&:focus]:top-[10px]" href="#main">Đi tới nội dung</a>
    <header className={appSharedClass}>{brand}<span className="text-[12px] tracking-[.09em] font-[850] text-soft-ink">MARKETPLACE / 01</span></header>
    <main id="main" className="grid grid-cols-[minmax(0,_7fr)_minmax(260px,_3fr)] gap-[clamp(24px,_3vw,_54px)] [align-items:start] p-[42px_0_58px] upto-1050:grid-cols-[minmax(0,_6fr)_minmax(240px,_4fr)] upto-1050:gap-[25px] upto-760:grid-cols-[1fr] upto-760:pt-[25px]">
      {isRegister ? <Register /> : <SignIn reason={reason} registered={registered} />}
      <FxPoster />
    </main>
    <footer className="flex flex-wrap justify-between gap-y-3 gap-x-4 [border-top-width:1px] [border-top-style:solid] border-t-line mt-12 pt-4 text-soft-ink text-label leading-[1.5] font-[500] upto-520:flex-col [.overview-page+&]:mt-6 [.app-shell:has(.overview-page)_&]:mt-6"><span>FreelaX / Marketplace</span><span>Công việc có người, trạng thái và bằng chứng</span></footer>
  </div>;
}
