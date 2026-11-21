# Luồng tiền của một Job (rail Avalanche)

> Viết lại ngày 2026-11-22 theo code trên `master`. Mọi số tiền, phí, thuế, chi trả là **mô phỏng**; chỉ LOCAL_SIMULATION (Anvil 31337) và Fuji (43113),
> Mainnet ngoài phạm vi ([SIMULATION_SCOPE](../SIMULATION_SCOPE.md)).

```text
 USDC trong ví Client (MetaMask)
   │ 1. Client ký permit + fundWithPermit ─────── bằng chứng: receipt finalized + event Funded + TermsAnchored
   ▼
 Escrow FreelaXEscrow trên Avalanche C-Chain
   │ 2. Freelancer bàn giao, ký submit (evidenceHash do backend ký EIP-712)
   │ 3. Client: release │ yêu cầu sửa (tối đa 2) │ mở tranh chấp
   │    hết hạn duyệt 72 giờ ─► bất kỳ ai gọi được release()
   ▼
 USDC trong ví Freelancer ─────────────────────── bằng chứng: event Released
   │ 4. Freelancer tự ký chuyển USDC tới địa chỉ nạp của đối tác off-ramp
   │    ───────────────────────────────────────── bằng chứng: receipt finalized, đúng token, đúng một log Transfer
   ▼
 Đối tác off-ramp (LOCAL: mock có nhãn) chi VND ─ bằng chứng: tham chiếu chi trả của đối tác
   │ 5. Khi escrow đã release, MISA (mô phỏng) lập chứng từ khấu trừ TNCN 2% + GTGT 5%
   ▼
 Chứng từ PDF/XML trong Thu nhập → Chứng từ thuế
```

**Hoàn tiền:** trước tranh chấp, `mutualRefund` cần chữ ký EIP-712 của **cả** Client và Freelancer; ai cũng nộp được giao dịch,
USDC về ví Client. Trong tranh chấp: arbiter (snapshot lúc nạp) gọi `resolveDispute`, hoặc hai bên cùng ký `mutualSettleDispute`;
quá `disputeDueAt` (14 ngày sau khi mở) thì arbiter dự phòng (cũng snapshot lúc nạp) cũng gọi được `resolveDispute`, nên tiền
không bị khóa vô thời hạn. Kết quả luôn là toàn bộ cho một bên, không chia.

**Điều khoản neo trên chuỗi.** Khi nạp, `FundAuthorization` mang `termsHash` = fingerprint SHA-256 của bản điều khoản hai bên đã
chấp nhận; hợp đồng lưu nó và phát `TermsAnchored`. Marketplace chỉ ghi nhận việc nạp khi hash đọc lại trên chuỗi khớp.

**Hợp đồng đang dùng:** [FreelaXEscrowV2 trên Fuji](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113) (USDC test của Circle). Trên local, cùng mã v2 chạy trên Anvil với MockUSDC.

**Nền tảng không chạm được vào tiền.** Escrow bất biến, không có hàm rút đặc quyền. Backend chỉ ký điều khoản EIP-712; admin,
pauser, backend signer không chuyển được USDC đang ký quỹ. `pause` chỉ chặn nạp mới, không chặn release, hoàn tiền hay gia hạn.

## Quy tắc trên chuỗi

| Quy tắc | Giá trị | Nơi thi hành |
| --- | --- | --- |
| Hạn nạp | 48 giờ từ lúc backend ký `FundAuthorization` | `AvalancheActionAuthorizer` (`fundingExpiresAt`) |
| Thời hạn duyệt | 72 giờ sau bàn giao (hợp đồng cho phép 24–168) | `FreelaXEscrow.fund`, `release` |
| Gia hạn bàn giao | Một lần, tối đa hạn gốc + 7 ngày, Client duyệt trên chuỗi | `requestExtension`, `approveExtension` |
| Hạn tranh chấp | 14 ngày; sau đó arbiter dự phòng cũng quyết được | `openDispute`, `resolveDispute` (v2) |
| Nạp bằng permit | Một chữ ký EIP-2612; relayer chỉ nộp được kèm chữ ký EIP-712 của Client | `fundWithPermit` (v2) |
| Số lần sửa | Tối đa 2 | `requestRevision` |
| Duyệt | Chính là giao dịch `release()`; marketplace không có nút duyệt thay | `ContractSubmissionService` |
| Tài sản | USDC native, nhận diện theo `(chainId, địa chỉ hợp đồng)`; USDC.e bị từ chối | gateway, manifest |

## Phí và thuế

| Mục | Cách tính | Nguồn |
| --- | --- | --- |
| Phí nền tảng | `round(giá hợp đồng × 3%, 0,01 USD)`, chỉ là số liệu kế toán: toàn bộ USDC được release và chuyển cho đối tác | `SolanaRailFeeTaxRules.platformFeeUsd` |
| Tỷ giá | USD/VND từ nhà cung cấp tỷ giá, làm tròn 2 chữ số; nguồn và thời điểm được lưu | `ExchangeRateProvider`, `storedTaxRate` |
| Doanh thu chịu thuế | `round(giá hợp đồng × tỷ giá, 1 VND)` | `taxableAmountVnd` |
| TNCN | `round(doanh thu chịu thuế × 2%, 1 VND)` | `misa-backend` `TaxScheme`, `TaxEngineService` |
| GTGT | `round(doanh thu chịu thuế × 5%, 1 VND)` | như trên |

Sàn khấu trừ thay theo cơ chế Nghị định 117/2025 (mô phỏng). USDC trong ví Freelancer **không** bị trừ; chứng từ chỉ ghi nhận số
khấu trừ. Chứng từ được lập khi escrow đã release (hợp đồng `COMPLETED`), không chờ chi VND.

Ví dụ (đúng số trên màn chứng từ, có golden test): 20 USD × 25.729,72 = **514.594 VND** doanh thu chịu thuế → TNCN 2% =
**10.292 VND**, GTGT 5% = **25.730 VND**. Phí nền tảng 3% = 0,60 USD.

## Trạng thái một giao dịch

`CREATED` → `SIGNED` → `SUBMITTED` → `PENDING` → `CONFIRMED` → `FINALIZED`; ngoài ra `REVERTED`, `FAILED`, `REPLACED`, `UNKNOWN`.

- Một bước tiền chỉ được ghi nhận khi receipt `status = 1` từ đúng hợp đồng và block đã `finalized`. Phản hồi HTTP thành công
  không bao giờ được tính là xong.
- `UNKNOWN` **không** có nghĩa là thất bại: gateway tra lại theo cùng idempotency key, không gửi lệnh mới.
- `eth_getLogs` rỗng gần đầu chuỗi không được coi là "không có sự kiện"; luôn đối chiếu receipt và `getEscrow()`.
- Release và refund loại trừ nhau; trạng thái kết thúc trên chuỗi là nguồn sự thật.

## Theo dõi của Admin

- Trang tài chính của hợp đồng hiện các chặng: ký quỹ, giải ngân trên chuỗi, chi VND, chứng từ thuế.
- Báo cáo escrow bị kẹt (USDC bị blacklist, O-6): chỉ báo cáo, không có rút đặc quyền hay chuyển hướng tự động.
- Gateway báo sức khỏe log scanner và đối chiếu với provider RPC thứ hai cùng mạng.

## Job cũ

Job tạo trước khi chuyển sang Avalanche chỉ còn để đọc; Job mới luôn đi rail Avalanche.
