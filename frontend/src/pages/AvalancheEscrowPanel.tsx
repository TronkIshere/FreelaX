import { buttonClass, buttonSecondaryClass, metadataClass } from '@/components/ui/classNames';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/api/client';
import { ActionGroup, SectionHeading } from '@/components/ui/PageBlocks';
import { availableAvalancheActions, deliveryDateSeconds, offersForChainState, type AvalancheActionOffer } from '@/lib/avalancheActions';
import type { AvalancheActionInput, AvalancheContractView } from '@/api/avalancheTypes';
import { actionText, offerText, chainInstant, chainStatusText, walletErrorText, environmentBadge, environmentBanner, explorerTxUrl, issuerAlertText, shortHash, stateText, tokenLabel, usdcFromBaseUnits } from '@/lib/avalanchePresentation';
import { EvmWallet, WalletError } from '@/api/evmWallet';
import { AvalanchePayoutSection } from './AvalanchePayoutSection';
import type { ContractSubmission, Dispute, User } from '@/api/types';

export const avalancheUiEnabled = () => import.meta.env.VITE_AVALANCHE_ENABLED === 'true';

type Props = {
  contractId: string; user: User; isClient: boolean; isFreelancer: boolean;
  /** Administrator who is not a participant: may settle a recorded dispute decision (arbiter role). */
  isArbiter?: boolean;
  submissions?: readonly Pick<ContractSubmission, 'id' | 'version' | 'status'>[];
  /** R14 item 1: SHA-256 fingerprint of the terms both parties accepted (hex, no 0x), compared with the hash anchored on chain. */
  termsFingerprint?: string | null;
  dispute?: Pick<Dispute, 'disputeId' | 'status' | 'openedBy'> | null;
  onChanged?: () => void; walletFactory?: () => EvmWallet;
};

function message(error: unknown): string {
  if (error instanceof WalletError) return walletErrorText(error);
  if (error instanceof ApiError) return error.message;
  return 'Không thể hoàn tất thao tác. Hãy thử lại.';
}

/** The deadline of an EIP-2612 Permit offered with a v2 fund action, or null when the typed data is not a permit. */
export function permitDeadlineOf(typedData: string | null | undefined): number | null {
  if (!typedData) return null;
  try {
    const parsed = JSON.parse(typedData) as { primaryType?: string; message?: { deadline?: string | number } };
    const deadline = Number(parsed.message?.deadline);
    return parsed.primaryType === 'Permit' && Number.isSafeInteger(deadline) && deadline > 0 ? deadline : null;
  } catch { return null; }
}

export function AvalancheEscrowPanel({ contractId, user, isClient, isFreelancer, isArbiter = false, submissions = [], dispute = null, onChanged, walletFactory, termsFingerprint = null }: Props) {
  const [view, setView] = useState<AvalancheContractView | null>(null);
  const [extensionDate, setExtensionDate] = useState('');
  const [evmWallet, setEvmWallet] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async (refresh = false) => {
    try {
      const next = refresh ? await api.avalancheRefresh(contractId) : await api.avalancheStatus(contractId);
      if (alive.current) { setView(next); setError(''); }
    } catch (cause) {
      if (alive.current) setError(message(cause));
    }
  }, [contractId]);

  useEffect(() => { void load(); }, [load]);
  const party = isClient || isFreelancer;
  useEffect(() => {
    if (!party || !view?.avalancheEnabled || view.networkId === null) return;
    api.evmWalletCurrent().then(w => { if (alive.current) setEvmWallet(w?.walletAddress ?? null); }, () => { if (alive.current) setEvmWallet(null); });
  }, [party, view?.avalancheEnabled, view?.networkId]);
  useEffect(() => {
    const open = view?.transactions.some(t => !['FINALIZED', 'REVERTED', 'FAILED', 'REPLACED'].includes(t.status));
    if (!open) return;
    const id = window.setInterval(() => void load(true), 5000);
    return () => window.clearInterval(id);
  }, [view, load]);

  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await work(); await load(true); onChanged?.(); } catch (cause) { if (alive.current) setError(message(cause)); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }

  const enable = () => run(async () => { setView(await api.avalancheEnable(contractId)); });

  function inputFor(offer: AvalancheActionOffer): AvalancheActionInput {
    const input: AvalancheActionInput = { ...offer.input, idempotencyKey: crypto.randomUUID() };
    if (offer.needsDate) {
      const seconds = deliveryDateSeconds(extensionDate);
      if (seconds === null) throw new WalletError('Hãy chọn hạn bàn giao mới.', 'NO_DATE');
      input.newDeliveryDueAt = seconds;
    }
    return input;
  }

  const linkWallet = () => run(async () => {
    const env = view?.environment;
    if (!env) throw new WalletError('Chưa biết môi trường mạng.', 'NO_ENV');
    const wallet = (walletFactory ?? (() => new EvmWallet()))();
    const { address } = await wallet.connect(env.chainId);
    const challenge = await api.evmWalletChallenge(address);
    const signature = await wallet.personalSign(challenge.message, address);
    const bound = await api.evmWalletVerify(challenge.challengeId, signature);
    setEvmWallet(bound.walletAddress);
  });

  /** Connects the wallet and refuses an account other than the linked one before anything is signed or sent (the escrow would reject it on chain anyway). */
  async function connectLinked(wallet: EvmWallet, chainId: number) {
    const connected = await wallet.connect(chainId);
    if (evmWallet && connected.address.toLowerCase() !== evmWallet.toLowerCase()) {
      throw new WalletError('The selected account is not the linked wallet.', 'ACCOUNT_NOT_LINKED');
    }
    return connected;
  }

  /** F13: each party signs the SAME typed data (same deadline); the party who completes the pair sends the refund. */
  async function mutualRefundWithWallet(wallet: EvmWallet, address: string, chainId: number) {
    const pending = view?.mutualRefund ?? null;
    let state = pending;
    const mine = isClient ? pending?.clientSigned : pending?.freelancerSigned;
    if (!mine) {
      const prepared = await api.avalanchePrepare(contractId, 'mutual-refund',
        pending ? { authorizationDeadline: pending.authorizationDeadline } : {});
      if (!prepared.typedData || !prepared.typedDataDigest || prepared.authorizationDeadline == null) {
        throw new WalletError('Yêu cầu ký không hợp lệ.', 'TYPED_DATA_INVALID');
      }
      const signature = await wallet.signTypedData(prepared.typedData, address, chainId);
      const next = await api.avalancheMutualRefundSignature(contractId,
        { authorizationDeadline: prepared.authorizationDeadline, typedDataDigest: prepared.typedDataDigest, signature });
      if (alive.current) setView(next);
      state = next.mutualRefund ?? null;
    }
    if (!(state?.clientSigned && state?.freelancerSigned)) return; // waiting for the other party
    const input = { idempotencyKey: crypto.randomUUID() };
    const final = await api.avalanchePrepare(contractId, 'mutual-refund', input);
    let last: string | null = null;
    for (const tx of final.transactions) last = await wallet.sendPrepared(tx, address, chainId);
    if (last) await api.avalancheRecordTransaction(contractId, 'mutual-refund', last, input);
  }

  /** R12: both parties sign the SAME settlement typed data (same outcome and deadline); the second signer sends it. */
  async function mutualSettleWithWallet(offer: AvalancheActionOffer, wallet: EvmWallet, address: string, chainId: number) {
    const release = offer.input.releaseToFreelancer === true;
    const disputeId = offer.input.disputeId;
    if (!disputeId) throw new WalletError('Không tìm thấy tranh chấp đã ghi nhận.', 'NO_DISPUTE');
    const pending = view?.mutualSettlements?.find(s => s.releaseToFreelancer === release) ?? null;
    let state: { clientSigned: boolean; freelancerSigned: boolean } | null = pending;
    const mine = isClient ? pending?.clientSigned : pending?.freelancerSigned;
    if (!mine) {
      const prepared = await api.avalanchePrepare(contractId, 'mutual-settle',
        { disputeId, releaseToFreelancer: release, ...(pending ? { authorizationDeadline: pending.authorizationDeadline } : {}) });
      if (!prepared.typedData || !prepared.typedDataDigest || prepared.authorizationDeadline == null) {
        throw new WalletError('Yêu cầu ký không hợp lệ.', 'TYPED_DATA_INVALID');
      }
      const signature = await wallet.signTypedData(prepared.typedData, address, chainId);
      const next = await api.avalancheMutualSettlementSignature(contractId, { disputeId, releaseToFreelancer: release,
        authorizationDeadline: prepared.authorizationDeadline, typedDataDigest: prepared.typedDataDigest, signature });
      if (alive.current) setView(next);
      state = next.mutualSettlements?.find(s => s.releaseToFreelancer === release) ?? null;
    }
    if (!(state?.clientSigned && state?.freelancerSigned)) return; // waiting for the other party
    const input = { idempotencyKey: crypto.randomUUID(), disputeId, releaseToFreelancer: release };
    const final = await api.avalanchePrepare(contractId, 'mutual-settle', input);
    let last: string | null = null;
    for (const tx of final.transactions) last = await wallet.sendPrepared(tx, address, chainId);
    if (last) await api.avalancheRecordTransaction(contractId, 'mutual-settle', last, input);
  }

  const withWallet = (offer: AvalancheActionOffer) => run(async () => {
    const env = view?.environment;
    if (!env) throw new WalletError('Chưa biết môi trường mạng.', 'NO_ENV');
    if (offer.action === 'mutual-settle') {
      const wallet = (walletFactory ?? (() => new EvmWallet()))();
      const { address } = await connectLinked(wallet, env.chainId);
      await mutualSettleWithWallet(offer, wallet, address, env.chainId);
      return;
    }
    if (offer.action === 'mutual-refund') {
      const wallet = (walletFactory ?? (() => new EvmWallet()))();
      const { address } = await connectLinked(wallet, env.chainId);
      await mutualRefundWithWallet(wallet, address, env.chainId);
      return;
    }
    const action = offer.action;
    const input = inputFor(offer);
    let prepared = await api.avalanchePrepare(contractId, action, input);
    const wallet = (walletFactory ?? (() => new EvmWallet()))();
    const { address } = await connectLinked(wallet, env.chainId);
    const permitDeadline = action === 'fund' ? permitDeadlineOf(prepared.typedData) : null;
    if (permitDeadline !== null && prepared.typedData) {
      // R14 item 4 (escrow v2): one EIP-2612 permit signature replaces the approve transaction
      const permitSignature = await wallet.signTypedData(prepared.typedData, address, env.chainId);
      Object.assign(input, { permitSignature, permitDeadline });
      prepared = await api.avalanchePrepare(contractId, action, input);
    }
    let last: string | null = null;
    for (const tx of prepared.transactions) last = await wallet.sendPrepared(tx, address, env.chainId);
    if (last) await api.avalancheRecordTransaction(contractId, action, last, input);
  });

  const withSimulatedAccount = (offer: AvalancheActionOffer) => run(async () => {
    await api.avalancheExecute(contractId, offer.action, inputFor(offer));
  });

  if (!view || !view.avalancheEnabled || (isArbiter && view.networkId === null)) {
    return error ? <p role="alert">{error}</p> : null;
  }
  const env = view.environment;
  const onAvalanche = view.networkId !== null;
  const simulatedAccounts = !!env && env.backendSignersAvailable && env.simulated;
  // The gateway's simulated accounts sign as its own test buyer/freelancer, never as the parties' linked wallets, so for the
  // parties they can only revert (2026-11-20). They stay for the arbiter (resolve) and for a release by someone other than the
  // client after the review window (sent by the relayer; the contract allows anyone then).
  const simulatedFor = (a: AvalancheActionOffer) => simulatedAccounts && (isArbiter || (a.action === 'release' && !isClient));
  const allowed = availableAvalancheActions({ userId: user.id, isClient, isFreelancer, isArbiter, submissions, dispute })
    .filter(a => a.wallet || simulatedFor(a));
  const offered = offersForChainState(allowed, view.chain, isClient, Math.floor(Date.now() / 1000)); // R12 mutual-settle: Disputed only
  return <section className="review-action avalanche-panel min-w-0 pb-6" aria-label="Ký quỹ Avalanche">
    <SectionHeading title="Ký quỹ Avalanche" />
    {env && <p className={'avalanche-banner p-[0.5rem_0.75rem] [border-radius:6px] [border-width:1px] border-solid border-[color:currentColor] [&.simulated]:bg-pale-amber [&.simulated]:text-deep-warning-ink [&.testnet]:bg-sky-cobalt [&.testnet]:text-deep-cobalt' + (env.simulated ? ' simulated' : ' testnet')} role="note">
      <strong>{environmentBadge(env)}</strong> — {environmentBanner(env)}
    </p>}
    {error && <p role="alert">{error}</p>}
    {view.notice && <p role="status">{view.notice}</p>}
    {!onAvalanche && isClient && <ActionGroup>
      <button className={buttonClass} disabled={busy} onClick={() => void enable()}>Dùng ký quỹ Avalanche cho hợp đồng này</button>
    </ActionGroup>}
    {!onAvalanche && !isClient && <p>Hợp đồng này chưa dùng ký quỹ Avalanche.</p>}
    {onAvalanche && !!view.issuerAlerts?.length && <div className="avalanche-stuck" role="alert" data-testid="issuer-alerts">
      <strong>Ký quỹ đang bị kẹt (mô phỏng/testnet)</strong>
      <ul>{view.issuerAlerts.map(a => <li key={a.code + (a.address ?? '')}>{issuerAlertText(a.code, a.blocks)}</li>)}</ul>
      <small>Không có rút tiền đặc quyền, đường vòng hay chuyển hướng tiền. Ký quỹ giữ nguyên cho đến khi nhà phát hành gỡ biện pháp kiểm soát; khi đó thao tác bình thường sẽ thành công.</small>
    </div>}
    {onAvalanche && view.chain && <p>Trạng thái trên chuỗi: <strong>{chainStatusText(view.chain.status)}</strong></p>}
    {onAvalanche && view.chain && <dl className="avalanche-chain-facts" aria-label="Dữ liệu ký quỹ đọc từ chuỗi">
      <div><dt>Số tiền ký quỹ</dt><dd>{usdcFromBaseUnits(view.chain.amountBaseUnits) ?? '—'} {tokenLabel(env?.simulated ?? true)}</dd></div>
      <div><dt>Lượt chỉnh sửa</dt><dd>{view.chain.revisionsUsed}/{view.chain.maxRevisions}</dd></div>
      <div><dt>Hạn bàn giao</dt><dd>{chainInstant(view.chain.deliveryDueAt)}</dd></div>
      <div><dt>Hạn nghiệm thu</dt><dd>{chainInstant(view.chain.reviewDueAt)}</dd></div>
      {view.chain.termsHash && <div><dt>Hash điều khoản (neo trên chuỗi)</dt><dd><code>{view.chain.termsHash}</code>
        {termsFingerprint && <> · {view.chain.termsHash.toLowerCase() === '0x' + termsFingerprint.toLowerCase() ? 'khớp với bản điều khoản hai bên đã chấp nhận' : 'KHÔNG khớp với bản điều khoản đã chấp nhận'}</>}</dd></div>}
      {!!view.chain.disputeDueAt && <div><dt>Hạn arbiter chính quyết định</dt><dd>{chainInstant(view.chain.disputeDueAt)} (sau hạn, arbiter dự phòng cũng được quyết)</dd></div>}
    </dl>}
    {onAvalanche && party && evmWallet === null && env && <ActionGroup label="Ví EVM">
      <span>Bạn chưa liên kết ví EVM cho ký quỹ Avalanche.</span>
      <button className={buttonClass} disabled={busy} onClick={() => void linkWallet()}>Liên kết ví EVM</button>
    </ActionGroup>}
    {onAvalanche && party && evmWallet && <p className={metadataClass}>Ví EVM đã liên kết: <code>{shortHash(evmWallet)}</code></p>}
    {onAvalanche && view.mutualRefund && <p role="status" data-testid="mutual-refund-state">
      Hoàn tiền thỏa thuận: Client {view.mutualRefund.clientSigned ? 'đã ký' : 'chưa ký'}, Freelancer {view.mutualRefund.freelancerSigned ? 'đã ký' : 'chưa ký'};
      chữ ký hết hạn lúc {chainInstant(view.mutualRefund.authorizationDeadline)}.
    </p>}
    {onAvalanche && view.mutualSettlements?.map(s => <p role="status" key={String(s.releaseToFreelancer)} data-testid="mutual-settlement-state">
      {offerText('mutual-settle', s.releaseToFreelancer ? 'release' : 'refund')}: Client {s.clientSigned ? 'đã ký' : 'chưa ký'},
      Freelancer {s.freelancerSigned ? 'đã ký' : 'chưa ký'}; chữ ký hết hạn lúc {chainInstant(s.authorizationDeadline)}.
    </p>)}
    {onAvalanche && env && offered.length > 0 && <ActionGroup label="Thao tác ký quỹ">
      {offered.map(a => <span key={a.action + (a.variant ?? '')} data-action={a.action} data-variant={a.variant}>
        {a.needsDate && <label>Hạn bàn giao mới<input type="datetime-local" value={extensionDate} disabled={busy}
          onChange={event => setExtensionDate(event.target.value)} /></label>}
        {a.wallet && <button className={buttonClass} disabled={busy || (a.needsDate && !extensionDate)} onClick={() => void withWallet(a)}>{offerText(a.action, a.variant)} bằng ví</button>}
        {simulatedFor(a) && <button className={buttonSecondaryClass} disabled={busy || (a.needsDate && !extensionDate)}
          onClick={() => void withSimulatedAccount(a)}>{offerText(a.action, a.variant)} bằng tài khoản mô phỏng</button>}
        {!a.wallet && a.walletUnavailableReason && <small> {a.walletUnavailableReason}</small>}
      </span>)}
    </ActionGroup>}
    {onAvalanche && <ul className="avalanche-transactions [list-style:none] p-0 grid gap-[0.5rem]" aria-label="Giao dịch ký quỹ">
      {view.transactions.map(t => {
        const s = stateText(t.status);
        const link = env ? explorerTxUrl(env.explorerBaseUrl, t.txHash) : null;
        return <li key={t.id} data-state={t.status}>
          <span>{actionText(t.action)}</span>{' '}
          <span className={'badge [.avalanche-transactions_&]:inline-block [.avalanche-transactions_&]:p-[0_0.5rem] [.avalanche-transactions_&]:[border-radius:999px] [.avalanche-transactions_&]:[border-width:1px] [.avalanche-transactions_&]:border-solid [.avalanche-transactions_&]:border-[color:currentColor] [.avalanche-transactions_&]:text-[0.8rem] [.avalanche-transactions_&:where(.tone-success)]:text-success-ink [.avalanche-transactions_&:where(.tone-danger)]:text-danger-ink [.avalanche-transactions_&:where(.tone-warning)]:text-warning-ink tone-' + s.tone} title={s.detail}>{s.label}</span>{' '}
          {env && <span className="badge [.avalanche-transactions_&]:inline-block [.avalanche-transactions_&]:p-[0_0.5rem] [.avalanche-transactions_&]:[border-radius:999px] [.avalanche-transactions_&]:[border-width:1px] [.avalanche-transactions_&]:border-solid [.avalanche-transactions_&]:border-[color:currentColor] [.avalanche-transactions_&]:text-[0.8rem] [.avalanche-transactions_&:where(.tone-success)]:text-success-ink [.avalanche-transactions_&:where(.tone-danger)]:text-danger-ink [.avalanche-transactions_&:where(.tone-warning)]:text-warning-ink">{environmentBadge({ environment: env.environment, simulated: t.chainId === 31337 })}</span>}{' '}
          {t.txHash && (link ? <a href={link} target="_blank" rel="noreferrer noopener">{shortHash(t.txHash)}</a> : <code>{shortHash(t.txHash)}</code>)}
          <small> {s.detail}</small>
          {t.errorClass && <small> Mã lỗi: {t.errorClass}</small>}
        </li>;
      })}
    </ul>}
    {onAvalanche && isFreelancer && env && view.chain?.status === 'RELEASED' &&
      <AvalanchePayoutSection contractId={contractId} expectedChainId={env.chainId} simulated={env.simulated} walletFactory={walletFactory} />}
    {onAvalanche && <ActionGroup><button className={buttonSecondaryClass} disabled={busy} onClick={() => void run(async () => undefined)}>Làm mới trạng thái</button></ActionGroup>}
  </section>;
}
