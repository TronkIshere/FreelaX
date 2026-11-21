# FreelaX: nghiệp vụ hệ thống (rail Avalanche)

> Viết lại ngày 2026-11-22 theo code trên `master`.
> FreelaX là bản mô phỏng phát triển, không xử lý tiền thật; mọi số tiền, phí, thuế, chi trả là **mô phỏng**. Chỉ hỗ trợ
> LOCAL_SIMULATION (Anvil 31337) và AVALANCHE_FUJI (43113, testnet); Mainnet ngoài phạm vi
> ([SIMULATION_SCOPE](../SIMULATION_SCOPE.md)).

FreelaX là marketplace hai phía: **Client** thuê việc, **Freelancer** nhận việc. Tiền ký quỹ do hợp đồng `FreelaXEscrow` trên
Avalanche C-Chain giữ, không do nền tảng giữ; marketplace giữ nghiệp vụ, sổ cái, phí, thuế và thông báo. Bản hợp đồng đang dùng
là [FreelaXEscrowV2 trên Fuji](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113) (mã nguồn đã xác minh); trên máy local cùng mã đó chạy trên Anvil.

## Đọc tài liệu theo thứ tự

| # | Tài liệu | Đọc để biết |
| --- | --- | --- |
| 1 | File này | Sản phẩm làm gì, ai làm gì, quy tắc đã chốt |
| 2 | [Luồng tiền](PAYMENT_FLOW.md) | Tiền nằm ở đâu ở từng bước, bằng chứng nào, phí và thuế |
| 3 | [`FreelaXEscrowV2.sol`](../../avalanche-contracts/src/FreelaXEscrowV2.sol) | Luật escrow trên chuỗi |
| 4 | [Kiến trúc đích](../avalanche-migration/03-target-architecture.md) | Gateway, ký theo vai trò, theo dõi giao dịch |
| 5 | [README gốc](../../README.md#dành-cho-ban-giám-khảo) | Khởi chạy, tài khoản, kịch bản end-to-end |

## Ai làm gì

- **Client:** đăng Job có ngân sách, sản phẩm bàn giao và tiêu chí nghiệm thu; chọn Freelancer; liên kết ví EVM; ký `approve`
  và `fund` để nạp USDC vào escrow; giải ngân (`release`), yêu cầu sửa hoặc mở tranh chấp.
- **Freelancer:** đọc điều khoản rồi ứng tuyển; chỉ bắt đầu làm khi escrow đã có tiền trên chuỗi; bàn giao kèm bằng chứng và ký
  ghi nhận bàn giao; nhận USDC vào ví khi được giải ngân; tự ký chuyển USDC tới đối tác để nhận VND; nhận chứng từ khấu trừ thuế.
- **Arbiter / Admin:** xử lý tranh chấp, kết quả toàn bộ cho một bên; mọi quyết định có audit.
- **Đối tác off-ramp (LOCAL: mock có nhãn):** cấp địa chỉ nạp, xác nhận chi VND.
- **MISA (mô phỏng):** lập chứng từ khấu trừ PDF/XML.

## Một Job đi từ đầu đến cuối

```text
Đăng Job ─► Hai bên xác nhận cùng một bản điều khoản (fingerprint) ─► Ứng tuyển ─► Giao việc
   ─► Client ký approve + fund ─► Escrow trên C-Chain có tiền (finalized)
   ─► Freelancer bàn giao ─► Client: Giải ngân │ Yêu cầu sửa │ Mở tranh chấp
        (hết 72 giờ không quyết định ─► bất kỳ ai gọi được release())
   ─► USDC vào ví Freelancer ─► MISA lập chứng từ TNCN 2% + GTGT 5%
   ─► Freelancer ký chuyển USDC tới đối tác ─► Đối tác chi VND
Hoàn tiền: cả hai bên ký mutualRefund ─► USDC về ví Client
Tranh chấp: arbiter resolveDispute, hoặc cả hai bên ký mutualSettleDispute; quá 14 ngày thì arbiter dự phòng cũng quyết được
```

## Quy tắc đã chốt

| Quy tắc | Giá trị |
| --- | --- |
| Hạn nạp | 48 giờ từ lúc backend ký điều khoản nạp |
| Thời hạn duyệt | **72 giờ** sau bàn giao. Hết hạn mà Client im lặng thì bất kỳ ai cũng gọi được `release()`, kể cả khi hợp đồng bị tạm dừng |
| Gia hạn bàn giao | Một lần, tối đa **hạn gốc + 7 ngày**, chỉ khi Client duyệt trên chuỗi |
| Số lần sửa | Tối đa 2 |
| Điều khoản | Hai bên xác nhận cùng một fingerprint SHA-256; khi nạp, fingerprint được neo lên chuỗi (`termsHash`). Hash trên chuỗi khác bản đã chấp nhận thì việc nạp không được ghi nhận |
| Nạp tiền | Một chữ ký EIP-2612 `permit` rồi một giao dịch `fundWithPermit` (hoặc `approve` + `fund`) |
| Bằng chứng bàn giao | URL HTTPS, tùy chọn kèm tệp (PDF, PNG, JPEG, ZIP, TXT ≤ 5 MB) lưu theo SHA-256 của nội dung; hash nằm trong `evidenceHash` trên chuỗi. Lưu ít nhất tới hết hạn tranh chấp cộng 90 ngày (hiện chưa xóa tệp nào) |
| Tranh chấp | Khóa escrow. Arbiter quyết định toàn phần cho một bên, hoặc hai bên cùng ký thỏa thuận. Quá **14 ngày** mà arbiter chính chưa quyết thì arbiter dự phòng (cố định lúc nạp) cũng được quyết |
| Phí FreelaX | 3% giá hợp đồng, là số liệu kế toán; toàn bộ USDC được giải ngân cho Freelancer |
| Thuế (mô phỏng) | Nghị định 117/2025: **TNCN 2% + GTGT 5%** trên doanh thu quy đổi VND; USDC trong ví không bị trừ. Ví dụ 20 USD × 25.729,72 = 514.594 VND → TNCN 10.292, GTGT 25.730 VND |
| Tỷ giá | USD/VND từ nhà cung cấp tỷ giá, làm tròn 2 chữ số, lưu nguồn và thời điểm |
| Ví | MetaMask (EIP-1193), liên kết bằng chữ ký EIP-191; chỉ chain 31337 và 43113. Backend không giữ khóa Fuji |

## Giới hạn hiện tại

Mỗi Job chỉ có một Milestone. Đối tác chi VND chỉ là mock LOCAL. Hợp đồng v2 chưa có audit độc lập. Tệp bằng chứng chưa được
quét mã độc. Chưa chạy trọn một Job trên Fuji. Toàn bộ tiền là mô phỏng hoặc test USDC.

## Mã nguồn theo nghiệp vụ

| Nghiệp vụ | Vị trí chính |
| --- | --- |
| Job, ứng tuyển, điều khoản | `frontend/src/Workflow.tsx`, `marketplace-backend/.../service/impl/JobServiceImpl.java` |
| Escrow trên chuỗi | `avalanche-contracts/src/FreelaXEscrowV2.sol` (v1: `FreelaXEscrow.sol`) |
| Tệp bằng chứng | `marketplace-backend/.../service/EvidenceFileService.java`, `controller/EvidenceFileController.java` |
| Ký điều khoản, gọi gateway | `marketplace-backend/.../service/impl/AvalancheActionAuthorizer.java`, `AvalancheEscrowServiceImpl.java` |
| Gateway (gửi, theo dõi, quét event) | `avalanche-integration/` |
| Panel escrow | `frontend/src/AvalancheEscrowPanel.tsx`, `avalancheActions.ts` |
| Chi trả VND | `AvalanchePayoutServiceImpl.java`, `payout/avalanche/` |
| Phí, thuế, chứng từ | `payout/avalanche/SolanaRailFeeTaxRules.java`, `AvalancheTaxCertificatePreparer.java`, `misa-backend/.../TaxScheme.java` |
