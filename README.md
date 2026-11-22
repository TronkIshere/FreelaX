# FreelaX

**Thuê freelancer, trả bằng USDC, tiền do hợp đồng thông minh trên Avalanche giữ, không do nền tảng giữ.**

FreelaX là marketplace hai phía cho **Client** (thuê việc) và **Freelancer** (nhận việc). Hệ thống bao trọn vòng đời của một Job: đăng việc, thống nhất điều khoản, ký quỹ USDC trên **Avalanche C-Chain**, bàn giao, nghiệm thu hoặc tranh chấp, giải ngân, đổi sang VND và lập chứng từ khấu trừ thuế.

```text
USD của Client → USDC trong ví Client → Escrow trên Avalanche C-Chain → USDC trong ví Freelancer → VND + chứng từ thuế
```

## Đang chạy trên Avalanche Fuji

Hợp đồng escrow của FreelaX đang chạy công khai trên **Avalanche Fuji**, mã nguồn đã được xác minh trên Snowtrace: ai cũng đọc được đúng luật đang giữ tiền và tự kiểm từng giao dịch, không cần tin nền tảng.

| Mạng | Hợp đồng escrow | Token |
| --- | --- | --- |
| **Avalanche Fuji** (43113) | [`0x8Ce84118…3C0Cc4Ae81`](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113) · *Verified (Exact Match)* | USDC của Circle |
| **Local** (Anvil, 31337) | Cùng mã hợp đồng, dựng toàn bộ ứng dụng bằng một lệnh | MockUSDC |

Bản trên Fuji do chính chủ dự án ký triển khai bằng keystore; backend không giữ khóa nào chuyển được tiền ([giao dịch triển khai và cấu hình đọc lại trên chuỗi](docs/avalanche-migration/phase-3/evidence/FUJI-OBS-escrow-v2-deployment-20261122.md)).

## Điểm khác biệt

1. **Tự giải ngân, không ai chặn được.** Hết hạn duyệt 72 giờ mà Client im lặng, **bất kỳ ai** cũng gọi được `release()` và USDC đi thẳng vào ví Freelancer. Kể cả khi hợp đồng bị tạm dừng, tiền đến hạn vẫn giải ngân được. ([`release`](avalanche-contracts/src/FreelaXEscrowV2.sol#L252))
2. **Nền tảng không chạm được vào tiền.** Escrow là hợp đồng bất biến, không có hàm rút tiền đặc quyền. Backend chỉ ký điều khoản bằng EIP-712; admin, pauser, backend signer đều không chuyển được USDC đang ký quỹ.
3. **Điều khoản nằm trên chuỗi, không nằm trong database.** Fingerprint của bản điều khoản hai bên đã đồng ý được ký vào lệnh nạp và lưu trong escrow (`termsHash`). Khi tranh chấp, bằng chứng bàn giao (hash của chính nội dung tệp) được so với đúng bản đó, không phải bản nền tảng có thể sửa.
4. **Tranh chấp không kẹt tiền vô thời hạn.** Quá 14 ngày mà arbiter chưa quyết thì arbiter dự phòng, được cố định ngay lúc nạp, có quyền quyết. Không ai gán lại được arbiter; hai bên vẫn có thể tự thỏa thuận bằng hai chữ ký. ([`resolveDispute`](avalanche-contracts/src/FreelaXEscrowV2.sol#L269))
5. **Mỗi bước tiền đều có bằng chứng độc lập.** Receipt và event trên chuỗi ở mức `finalized`, sao kê đối tác, chứng từ thuế. Một phản hồi HTTP thành công không bao giờ được tính là đã xong.

## Avalanche được tận dụng thế nào

| Điểm | Cách FreelaX dùng |
| --- | --- |
| **Hợp đồng giữ tiền, luật nằm trên chuỗi** | [Hợp đồng escrow](avalanche-contracts/src/FreelaXEscrowV2.sol) thi hành toàn bộ luật escrow: nạp, gia hạn, bàn giao, yêu cầu sửa, tranh chấp có hạn chót, giải ngân, phán quyết, hoàn tiền. Mọi hạn chót và bộ đếm đều kiểm bằng `block.timestamp` trên chuỗi. |
| **EIP-712 thay cho đồng ký** | Backend ký điều khoản có cấu trúc (`FundAuthorization` kèm `termsHash`, `SubmitAuthorization`, `RevisionAuthorization`) gắn chain id, địa chỉ hợp đồng, escrowId, nonce và deadline, nên **không replay được** sang escrow, chain hay hợp đồng khác. Freelancer không thể tự khởi động đồng hồ duyệt bằng bằng chứng mà marketplace chưa ghi nhận |
| **Hai bên tự thỏa thuận, không cần nền tảng** | Hoàn tiền (`mutualRefund`) và giải quyết tranh chấp (`mutualSettleDispute`) chỉ cần chữ ký EIP-712 của **cả Client và Freelancer**; ai cũng nộp được giao dịch |
| **Tách vai trò khóa** | Authorization signer, arbiter, relayer, pauser, admin là các khóa riêng; không vai trò nào vừa ký điều khoản vừa chuyển được tiền. Arbiter được snapshot lúc nạp, không ai gán lại được |
| **Finality nhanh, xác nhận theo `finalized`** | Một bước tiền chỉ được ghi nhận khi block đã `finalized`. Giao dịch tự ký trên Fuji: có receipt sau khoảng **3,6 giây**, `finalized` sau **8,5–12,2 giây** ([đo đạc](docs/avalanche-migration/phase-1/evidence/live/FUJI-OBS-e1-human-signed-run-20261105.md)) |
| **Xử lý đúng Continuous Execution (Helicon, ACP-194)** | Giao dịch được chấp nhận chưa chắc đã chạy: chỉ receipt `status = 1` từ đúng hợp đồng mới tính. `eth_getLogs` rỗng gần đầu chuỗi không bị coi là "không có sự kiện"; luôn đối chiếu receipt và đọc state `getEscrow()` |
| **USDC native của Circle** | Tài sản nhận diện theo `(chainId, địa chỉ hợp đồng)`, không theo tên. Token cố định lúc triển khai; USDC.e (bridged, cùng tên "USDC Coin") bị từ chối |
| **Event log và kiểm chứng công khai** | Mỗi chuyển trạng thái phát event. Gateway quét log theo cursor, chống trùng theo `(txHash, logIndex)`, đối chiếu với provider thứ hai cùng mạng |
| **Hệ sinh thái EVM** | Solidity + OpenZeppelin v5.7 (`AccessControl`, `ReentrancyGuard`, `EIP712`, `SafeERC20`), Foundry 1.8.7 (fuzz, invariant), Slither, web3j 6.1.0, MetaMask qua EIP-1193 |
| **An toàn mạng** | Chỉ chấp nhận chain **31337** (Anvil) và **43113** (Fuji); Mainnet và chain lạ bị từ chối ngay khi khởi động |

**Triển khai do con người ký.** Script triển khai có chain guard (từ chối Mainnet và chain lạ), ghi manifest và được xác minh trên Snowtrace ([quy trình](docs/avalanche-migration/phase-3/fuji-v2-deployment.md)). Trên Fuji, backend chỉ giữ đúng một khóa ký điều khoản do chủ dự án tạo, khóa này không chuyển được tiền; gateway tự kiểm code, token và decimals của manifest trước khi chấp nhận.

## Chức năng

| Nhóm | Đã có |
| --- | --- |
| Tài khoản | Đăng ký Client hoặc Freelancer; Admin cấp riêng; profile, kỹ năng, portfolio, hồ sơ công khai; **liên kết ví EVM** bằng chữ ký EIP-191 |
| Job và hợp đồng | Job có sản phẩm bàn giao, tiêu chí nghiệm thu, hạn, số lần sửa; tìm việc, ứng tuyển; hai bên xác nhận **cùng một bản điều khoản** (fingerprint SHA-256), fingerprint này được **neo lên chuỗi** khi nạp; giao diện cho biết hash trên chuỗi có khớp bản đã chấp nhận không |
| Ký quỹ | Client nạp bằng MetaMask với **một chữ ký permit** (hoặc `approve` + `fund`); công việc chỉ mở khi escrow đã có tiền trên chuỗi; hash điều khoản trên chuỗi khác bản đã chấp nhận thì không được ghi nhận |
| Bàn giao và nghiệm thu | Bàn giao có bằng chứng và phiên bản; **tệp bằng chứng lưu theo SHA-256 của chính nội dung** (PDF, ảnh, ZIP, văn bản ≤ 5 MB), hash nằm trong `evidenceHash` trên chuỗi, hai bên tải về và kiểm lại hash; Client **giải ngân / yêu cầu sửa (tối đa 2) / mở tranh chấp** với đồng hồ đếm ngược; gia hạn một lần ≤ 7 ngày, Client duyệt trên chuỗi |
| Tranh chấp | Mở tranh chấp khóa escrow; arbiter quyết định, hoặc hai bên tự thỏa thuận bằng hai chữ ký; **quá 14 ngày** thì arbiter dự phòng cũng được quyết |
| Chi trả VND | **Non-custodial**: Freelancer tự ký chuyển USDC tới đối tác off-ramp; gateway chứng minh giao dịch từ receipt (đúng token, đúng một log `Transfer`) rồi mới hỏi trạng thái chi VND; tiến trình tự cập nhật |
| Chứng từ thuế | Khi escrow được giải ngân, tự lập chứng từ khấu trừ **TNCN 2% + GTGT 5%** theo cơ chế của Nghị định 117/2025, tải PDF/XML |
| Quản trị | Trang tài chính của hợp đồng theo từng chặng (ký quỹ, giải ngân trên chuỗi, chi VND, chứng từ thuế); báo cáo escrow bị kẹt; quyết định Admin có audit |
| Vận hành | Cảnh báo cho người vận hành (bật bằng cờ): giao dịch treo quá ngưỡng, log scanner tụt hoặc lỗi, hai provider RPC lệch đầu chuỗi; xem tại `GET /api/v1/avalanche/alerts` |
| Độ tin cậy | Idempotency key cho mỗi bước tiền; 10 trạng thái giao dịch; `UNKNOWN` thì tra cứu lại, không gửi lệnh mới; chịu được sự cố RPC, node, đối tác, DB mà không chi trùng |
| Khác | Finance, Activity, thông báo, đánh giá hai chiều và reputation |

Đã kiểm chứng bằng unit/integration test, E2E trên Anvil và Docker Compose (drive, browser, outage) (release, hoàn tiền, tranh chấp, hết hạn review, sự cố) và browser test với tài khoản mới đăng ký. Kết quả Avalanche: [PROJECT_STATUS](docs/avalanche-migration/PROJECT_STATUS.md).

## Giao diện

Các ảnh dưới đây chụp nguyên trang trên stack **LOCAL_SIMULATION** (Anvil chain 31337, USDC mô phỏng), dùng hai tài khoản demo mới đăng ký: Client *Nguyễn Minh Anh* và Freelancer *Trần Quốc Bảo*. Cả năm ảnh theo cùng một Job, **"Landing page React cho cửa hàng cà phê"** trị giá **20 USD**, từ lúc đăng việc tới khi có chứng từ thuế. Không có tiền thật.

### 1. Tổng quan (Freelancer)

![Tổng quan: thẻ Job cần xử lý với trạng thái đã giải ngân trên chuỗi](pics/01-tong-quan.png)

Trang chủ sau khi đăng nhập. Thẻ **Cần xử lý** đưa Job quan trọng nhất lên đầu, kèm giá trị ($20.00) và nhãn trạng thái tiền lấy từ chuỗi: **Đã giải ngân trên chuỗi (mô phỏng)**. Nút **Đối chiếu tài chính** dẫn thẳng tới phần đối soát của Job đó. Bên dưới là thống kê trạng thái hồ sơ (1 Hoàn thành), cột **Công việc gần đây** và danh sách ứng tuyển gần đây.

### 2. Đăng công việc (Client)

![Đăng công việc: form bốn bước với bản xem trước bên phải](pics/02-dang-cong-viec.png)

Client chốt toàn bộ điều khoản **trước khi** mở tuyển, theo bốn bước:

1. **Nội dung công việc:** tiêu đề, mô tả, danh mục, kỹ năng (tối đa 10).
2. **Điều kiện thực hiện:** ngân sách USD, hạn bàn giao (ít nhất 24 giờ từ hiện tại), thời hạn review 72 giờ, số lần chỉnh sửa tối đa (0 đến 2).
3. **Sản phẩm bàn giao:** 1 đến 10 sản phẩm, mỗi sản phẩm có mô tả.
4. **Điều kiện nghiệm thu:** 1 đến 20 tiêu chí để đánh giá kết quả.

Khung **Bản xem trước** bên phải cập nhật ngay khi nhập. Các điều khoản này về sau được hai bên cùng xác nhận (fingerprint) và gắn vào escrow trên Avalanche.

### 3. Hợp đồng và ký quỹ Avalanche (Client)

![Hồ sơ công việc: bản bàn giao, đồng hồ review và panel Ký quỹ Avalanche với ba giao dịch đã chốt](pics/03-hop-dong-ky-quy-avalanche.png)

Hồ sơ đầy đủ của một Job đã hoàn thành:

- **Điều khoản và hợp đồng/milestone:** hạn bàn giao, review 72 giờ mỗi lượt, lượt chỉnh sửa đã dùng (0/2), giá trị 20 USD.
- **Bản bàn giao #1:** sản phẩm và bằng chứng nghiệm thu (URL HTTPS), thời điểm gửi, hạn nghiệm thu và số phút còn lại trước khi đủ điều kiện tự duyệt.
- **Tranh chấp hợp đồng:** chưa có hồ sơ; từ đây có thể mở tranh chấp.
- **Ký quỹ Avalanche:** nhãn *Mô phỏng* nói rõ đây là USDC không có giá trị thật. Panel đọc trạng thái trực tiếp từ hợp đồng (**Đã giải ngân cho Freelancer**), hiện ví EVM đã liên kết và ba giao dịch **Nạp tiền ký quỹ → Ghi nhận bàn giao → Giải ngân**, mỗi giao dịch có mã hash và nhãn **Đã chốt** (`finalized`).
- Thanh tiến trình **Assigned → Working → Review → Revision → Approved**, lịch sử bàn giao và phần đánh giá hai chiều.

### 4. Thu nhập Freelancer

![Thu nhập theo công việc: bốn thẻ giải thích luồng tiền và bảng lịch sử thu nhập](pics/04-thu-nhap-freelancer.png)

Bốn thẻ trên cùng giải thích luồng tiền bằng ngôn ngữ người dùng: **Giữ tiền** (Client nạp ký quỹ trước khi bắt đầu), **Chi trả** (sau khi kết quả được duyệt), **Hoàn tiền** (khi công việc đủ điều kiện hủy). Bảng **Lịch sử thu nhập** liệt kê từng Job với giá trị, trạng thái (**Đã giải ngân trên chuỗi (mô phỏng)**, rail *Ký quỹ Avalanche*), trạng thái chi trả VND và nút **Xem chi tiết**. Tab **Chứng từ thuế** nằm ngay bên cạnh.

### 5. Chứng từ thuế (MISA mô phỏng)

![Hồ sơ chứng từ: thu nhập chịu thuế, TNCN 2%, GTGT 5% và nút tải PDF/XML](pics/05-chung-tu-thue.png)

Khi escrow được giải ngân, MISA (mô phỏng) phát hành chứng từ khấu trừ thuế cho Job:

- **Thu nhập chịu thuế** quy đổi sang VND, **TNCN đã khấu trừ (2%)** và **GTGT khấu trừ thay (5%)**, theo cơ chế sàn khấu trừ thay của Nghị định 117/2025. USDC Freelancer đã nhận trong ví **không bị trừ**.
- **Tiền công, phí và thuế:** giá trị công việc, tỷ giá USD/VND kèm nguồn và thời điểm quan sát, ngày phát hành, ngày gửi cơ quan thuế, lần đồng bộ gần nhất.
- **Chứng từ và trạng thái:** trạng thái hồ sơ là căn cứ đối chiếu; cảnh báo hiện rõ khi chưa xác minh được trạng thái chi trả. Freelancer **Tải PDF** hoặc **Tải XML**.

## Đọc tài liệu theo thứ tự

1. [Nghiệp vụ hệ thống](docs/business/README.md): sản phẩm làm gì, ai làm gì, quy tắc đã chốt.
2. [Luồng tiền](docs/business/PAYMENT_FLOW.md): tiền nằm ở đâu, bằng chứng nào, phí và thuế, ví dụ 20 USD.
3. [Phạm vi mô phỏng](docs/SIMULATION_SCOPE.md): môi trường được hỗ trợ và ràng buộc.
4. [Avalanche migration](docs/avalanche-migration/README.md), trạng thái trong [PROJECT_STATUS](docs/avalanche-migration/PROJECT_STATUS.md), cách chạy local trong [local-runbook](docs/avalanche-migration/phase-2/local-runbook.md).
5. [Triển khai trên Fuji](docs/avalanche-migration/phase-3/fuji-v2-deployment.md) và [bằng chứng triển khai](docs/avalanche-migration/phase-3/evidence/FUJI-OBS-escrow-v2-deployment-20261122.md).

## Kiến trúc nhanh

```text
Trình duyệt (React/TypeScript, :8080) ── ví MetaMask (EIP-1193) ──────────────┐
      │  /api/v1                                                              │ approve, fund, release, submit...
      ▼                                                                       ▼
Marketplace Backend (:9191) ── Job, hợp đồng, PaymentFlow, đối soát      Avalanche C-Chain
      ├──► Avalanche Gateway (:9194) ── web3j: dựng, ký EIP-712, gửi, ──► FreelaXEscrow.sol + USDC
      │                                 theo dõi receipt, quét event       (Anvil 31337 / Fuji 43113)
      ├──► Payment Backend (:9190) ──── đối tác USD/VND, sao kê độc lập
      └──► MISA Backend (:9192) ─────── chứng từ khấu trừ thuế PDF/XML
MySQL (mỗi service một schema) · Redis · mọi cổng chỉ bind 127.0.0.1
```

Hợp đồng on-chain quyết định **tiền, trạng thái escrow, hạn, bộ đếm, phán quyết**; marketplace quyết định **nghiệp vụ, sổ cái, phí, thuế, thông báo**.

| Thư mục | Công nghệ | Vai trò |
| --- | --- | --- |
| `avalanche-contracts/` | Solidity 0.8.38, OpenZeppelin v5.7.0, Foundry 1.8.7 | Escrow, script triển khai có chain guard, manifest |
| `avalanche-integration/` | Java 21, Spring, web3j 6.1.0 | Gateway: cấp nonce qua DB, signer theo vai trò, tx tracker 10 trạng thái, log scanner |
| `marketplace-backend/` | Java 17, Spring Boot, Flyway | Nghiệp vụ chính, scheduler, đối soát, chi trả, thuế |
| `frontend/` | React, TypeScript, Vite | Giao diện; panel escrow chỉ hiện hành động mà trạng thái trên chuỗi cho phép |
| `payment-backend/` | Java 17 | Đối tác USD/VND, sao kê |
| `misa-backend/` | Java 17 | Chứng từ thuế |

## Kiểm thử

| Phần | Kết quả |
| --- | --- |
| Hợp đồng (Foundry: unit, fuzz, invariant) | 98 pass (gồm termsHash, hạn tranh chấp, arbiter dự phòng, permit, front-run permit, invariant "tranh chấp quá hạn luôn có lối ra") |
| Avalanche Gateway (Testcontainers + Anvil thật) | 132 test, 0 lỗi, 3 test tùy chọn bỏ qua |
| Marketplace / Payment / MISA | 472 / 72 / 26 |
| Frontend (Vitest) | 33 file, 903 test |
| Toàn stack Docker Compose | `drive` (52 bước: liên kết ví, nạp bằng permit, hash điều khoản trên chuỗi khớp fingerprint, tệp bằng chứng tải lên và kiểm hash, giải ngân, chi trả, hoàn tiền thỏa thuận, escrow bị kẹt, tất toán tranh chấp, quyết định Admin, arbiter), `browser` (16 bước trên trình duyệt thật), `outage` (10 bước: sập gateway, RPC, chain, backend, DB, giao dịch treo và bị hoàn tác): **PASS** 2026-11-22 ([evidence](docs/avalanche-migration/phase-2/evidence/compose-avalanche-20261122-e2e/)) |
| Avalanche Fuji | Triển khai, xác minh mã nguồn trên Snowtrace và đọc lại cấu hình trên chuỗi: **xong** ([bằng chứng](docs/avalanche-migration/phase-3/evidence/FUJI-OBS-escrow-v2-deployment-20261122.md)) |
| MetaMask thật | Liên kết ví, nạp escrow, giải ngân, theo dõi tới `finalized`: **PASS** ([evidence](docs/avalanche-migration/phase-2/evidence/LOCAL_SIMULATION-b7-metamask-20261120.json)) |
| Phân tích tĩnh | Slither, kết quả đã phân loại ([output](docs/avalanche-migration/phase-2/evidence/slither-escrow-2026-11-03.txt)) |

## Dành cho ban giám khảo

Đi hết một Job từ đăng việc tới chứng từ thuế mất khoảng **15 phút**.

### 1. Đọc gì trước

README này → [hợp đồng escrow](avalanche-contracts/src/FreelaXEscrowV2.sol) (luật escrow, [bản trên Snowtrace](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113)) → [Luồng tiền](docs/business/PAYMENT_FLOW.md) → [Kiến trúc đích](docs/avalanche-migration/03-target-architecture.md).

### 2. Khởi chạy bằng một lệnh

Cần **Docker**, **Git Bash** và **Node**. Java, Foundry và toolchain frontend chạy trong image, không cần cài.

```bash
bash docs/avalanche-migration/phase-2/compose-avalanche/start-dev.sh
```

Script dựng Anvil (chain 31337), triển khai escrow và USDC bằng Foundry, cấp vai trò cho gateway, rồi bật các service. Sẵn sàng khi in ra `stack left running`; mở **http://localhost:8080**.

| Cổng (127.0.0.1) | Dịch vụ |
| --- | --- |
| 8080 | Giao diện (đổi bằng `FREELAX_HTTP_BIND=127.0.0.1:<port>` nếu bận) |
| 9191 / 9194 | Marketplace API / Avalanche Gateway |
| 8545 | Anvil (RPC cho MetaMask) |

Mỗi lần chạy là một stack mới. Dừng: `bash docs/avalanche-migration/phase-2/compose-avalanche/stop-dev.sh`.

### 3. Tài khoản đăng nhập

| Vai trò | Cách có tài khoản | Ghi chú |
| --- | --- | --- |
| **Client** | Đăng ký mới tại trang đăng ký, chọn vai trò Client | |
| **Freelancer** | Đăng ký mới, chọn vai trò Freelancer, điền phần **thông tin bắt buộc cho Freelancer** (thuế và ngân hàng, gồm số định danh và quốc tịch) | Thông tin này dùng để lập chứng từ thuế. Có sẵn tài khoản seed `freelancer.seed@example.com` |
| **Admin** | `admin.e2e@example.test` | Dùng cho nhánh tranh chấp |

Mật khẩu của tài khoản seed được sinh mới mỗi lần chạy, xem bằng:

```bash
grep -E "DEMO_(ADMIN|FREELANCER)_PASSWORD" .avalanche-dev/env
```

Mỗi tài khoản chỉ giữ một phiên đăng nhập: dùng **một hồ sơ trình duyệt cho mỗi vai trò** (hoặc một cửa sổ thường và một cửa sổ ẩn danh).

### 4. Chuẩn bị ví MetaMask

1. Thêm mạng: RPC `http://127.0.0.1:8545`, chain ID `31337`. Tạo **một account cho Client và một account cho Freelancer**.
2. Cấp coin trả gas và USDC thử nghiệm cho từng account (địa chỉ `<token>` nằm trong `avalanche-contracts/deployments/LOCAL_SIMULATION.json`):

```bash
docker exec fxav-anvil-1 cast rpc anvil_setBalance <ví> 0x56BC75E2D63100000 --rpc-url http://localhost:8545
docker exec fxav-anvil-1 cast send --unlocked --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 <token> "mint(address,uint256)" <ví> 1000000000 --rpc-url http://localhost:8545
```

Lệnh thứ nhất cấp 100 coin gốc của chain local, lệnh thứ hai cấp 1.000 USDC (6 decimals).

3. Trong ứng dụng, mỗi người bấm **Liên kết ví EVM** và ký thông điệp trong MetaMask. Giao diện từ chối nếu MetaMask đang ở mạng khác hoặc đang chọn account không phải ví đã liên kết.

### 5. Kịch bản end-to-end

| # | Ai | Thao tác | Kết quả cần thấy |
| --- | --- | --- | --- |
| 1 | Client | *Đăng công việc*: ngân sách nhỏ (ví dụ 5 USD), hạn bàn giao ít nhất 24 giờ, một sản phẩm và một tiêu chí nghiệm thu | Job hiện điều khoản và thời hạn duyệt |
| 2 | Freelancer | Mở Job, tick đồng ý điều khoản, **Ứng tuyển** | |
| 3 | Client | Mở danh sách ứng tuyển, **Chọn Freelancer** và xác nhận | Hai bên đã đồng ý cùng một bản điều khoản; hợp đồng được tạo trên rail Avalanche |
| 4 | Client | Trong panel Avalanche, bấm **Nạp tiền ký quỹ**: ký **một permit** trong MetaMask rồi xác nhận một giao dịch `fundWithPermit` | Giao dịch đi qua *Đã gửi* → *Đã vào khối* → **Đã chốt**; trạng thái trên chuỗi **Đã nạp tiền** |
| 5 | Freelancer | **Gửi bàn giao** (tóm tắt, URL HTTPS và tùy chọn một tệp bằng chứng), rồi **Ghi nhận bàn giao** bằng MetaMask | **Đã bàn giao, chờ nghiệm thu**, đồng hồ 72 giờ chạy trên chuỗi |
| 6 | Client | Bấm **Giải ngân** trong MetaMask | **Đã giải ngân cho Freelancer**: USDC nằm trong ví của Freelancer |
| 7 | Freelancer | Trang *Thu nhập* → **Yêu cầu chi trả**, ký chuyển USDC tới đối tác | Tiến trình tự cập nhật tới khi đối tác xác nhận chi VND |
| 8 | Freelancer | *Thu nhập* → *Chứng từ thuế* | Chứng từ khấu trừ **TNCN 2% + GTGT 5%**; **Tải PDF / XML** |

Trên rail Avalanche, việc duyệt chính là giao dịch `release()` trên chuỗi; marketplace không có nút duyệt thay.

**Các nhánh khác** (thay bước 6):
- **Yêu cầu chỉnh sửa** (tối đa 2 lần): Freelancer bàn giao lại, đồng hồ duyệt bắt đầu lại.
- **Tranh chấp:** một bên bấm **Mở tranh chấp**, escrow bị khóa. Admin vào `/admin/disputes`, tiếp nhận hồ sơ, chọn giải ngân cho Freelancer hoặc hoàn cho Client, rồi bấm **Thực thi quyết định tranh chấp**. Hoặc hai bên cùng ký **Tất toán tranh chấp theo thỏa thuận**.
- **Hoàn tiền thỏa thuận:** trước khi có tranh chấp, cả hai bên ký thì USDC về lại ví Client.
- **Tự giải ngân sau 72 giờ:** khi hết hạn duyệt, panel hiện nút **Giải ngân** cho người khác Client. Kịch bản thời gian này được chứng minh bằng test [`test_release_clientAnytimeAnyoneAfterTheReviewWindow`](avalanche-contracts/test/FreelaXEscrowCore.t.sol#L462) và [`test_pauseBlocksOnlyFundingNotReleaseOrExtension`](avalanche-contracts/test/FreelaXEscrowCore.t.sol#L507).

### 6. Chạy tự động

Các driver chạy ngay sau khi stack khởi động, kết quả ghi vào `.avalanche-dev/evidence/`:

```bash
bash docs/avalanche-migration/phase-2/compose-avalanche/start-dev.sh drive.mjs outage.mjs
```

- `drive.mjs`: toàn bộ luồng qua API với tài khoản mới: liên kết ví, nạp, bàn giao, giải ngân, chi trả, hoàn tiền thỏa thuận, escrow bị kẹt, tất toán tranh chấp theo thỏa thuận, quyết định Admin, thực thi của arbiter.
- `outage.mjs`: giả lập sự cố bằng Docker: dừng gateway, tạm dừng RPC, khởi động lại chain và backend, dừng database, giao dịch treo, giao dịch bị hoàn tác; kiểm tra hệ thống phục hồi mà không chi trùng.
- `browser.mjs`: kịch bản trên trình duyệt thật, cần thêm `PLAYWRIGHT_CORE` (xem [local-runbook](docs/avalanche-migration/phase-2/local-runbook.md)).

### 7. Chuyển sang hợp đồng trên Fuji

Lệnh ở mục 2 luôn chạy trên **Anvil local** với hợp đồng vừa triển khai; nó không dùng tới hợp đồng trên Fuji. Muốn ứng dụng làm việc với [hợp đồng escrow trên Fuji](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113), chỉ cần khởi động lại **gateway** bằng file [`docker-compose.fuji.yml`](docs/avalanche-migration/phase-2/compose-avalanche/docker-compose.fuji.yml). Các service khác giữ nguyên. File này làm 4 việc:

- trỏ gateway tới RPC Fuji (`api.avax-test.network`, dự phòng `publicnode.com`);
- đọc manifest [`AVALANCHE_FUJI.json`](avalanche-contracts/deployments/AVALANCHE_FUJI.json);
- tắt signer phát triển;
- nạp keystore **auth-signer**, khóa chỉ ký điều khoản và không chuyển được tiền.

Chạy trong Git Bash, từ thư mục gốc, ngay sau `start-dev.sh` và trước khi tạo Job:

```bash
export FUJI_KEYSTORE_DIR="$HOME/.freelax-fuji-keystores"        # thư mục chứa keystore auth-signer, nằm ngoài repo
read -rsp "auth-signer password: " AVALANCHE_FUJI_AUTHORIZATION_KEYSTORE_PASSWORD; echo
export AVALANCHE_FUJI_AUTHORIZATION_KEYSTORE_PASSWORD
D=docs/avalanche-migration/phase-2/compose-avalanche
docker compose -p fxav -f docker-compose.yml -f $D/docker-compose.anvil.yml -f $D/docker-compose.fuji.yml \
  --env-file .avalanche-dev/env --profile avalanche up -d --no-deps --force-recreate avalanche-integration
curl -s http://127.0.0.1:9194/api/v1/avalanche/status      # environment AVALANCHE_FUJI, chain 43113
```

Khi khởi động, gateway tự kiểm tra hợp đồng trong manifest: mã đã triển khai, token, decimals và địa chỉ auth-signer. Chỉ cần một điểm không khớp là gateway không chạy, nên không thể vô tình trỏ sang chain khác hay Mainnet. Muốn quay về Anvil, chạy lại `start-dev.sh`.

Trên Fuji:

- MetaMask dùng mạng **Avalanche Fuji C-Chain** (chain ID `43113`). Ví Client và ví Freelancer cần testnet AVAX ([faucet](https://core.app/tools/testnet-faucet/)), ví Client cần thêm USDC test của Circle ([faucet.circle.com](https://faucet.circle.com)). Lệnh cấp coin ở mục 4 chỉ dùng cho Anvil.
- Hai bên tự ký mọi giao dịch trong MetaMask. Arbiter là ví triển khai, phân xử tranh chấp bằng ví của mình ([quy trình](docs/avalanche-migration/phase-3/fuji-v2-deployment.md)).
- Mọi giao dịch đều tra được trên [Snowtrace testnet](https://testnet.snowtrace.io).

## Lộ trình

| Hạng mục | Hướng phát triển |
| --- | --- |
| Fuji | Chạy trọn một Job qua ứng dụng web trên Fuji với MetaMask và USDC test của Circle; audit độc lập hợp đồng escrow trước khi dùng rộng |
| Trải nghiệm ví | Relayer trả gas cho người dùng (hợp đồng đã cho phép nộp `fundWithPermit` bằng chữ ký của Client) |
| Sản phẩm | Nhiều milestone trong một Job (hợp đồng đã tách escrow theo milestone); nạp USDC từ chain khác qua Circle CCTP; chat làm bằng chứng tranh chấp; tối ưu mobile |
| Vận hành | Kênh gửi cảnh báo tới người vận hành (email, chat); cảnh báo tranh chấp sắp tới hạn; CI chạy mọi bộ test |
| Nghiên cứu | eERC (ẩn số tiền), webhook của Avalanche Data API, FreelaX L1 riêng ([bản nghiên cứu](docs/avalanche-migration/phase-3/r14-feasibility-12-13-15.md)) |

## Tài liệu

- [Nghiệp vụ hệ thống](docs/business/README.md) và [Luồng tiền](docs/business/PAYMENT_FLOW.md)
- [Nghiên cứu kỹ thuật Avalanche](docs/avalanche-migration/01-avalanche-technical-research.md), [kiến trúc đích](docs/avalanche-migration/03-target-architecture.md)
- [Vòng đời giao dịch và đối soát](docs/avalanche-migration/phase-2/06-transaction-lifecycle-and-reconciliation-plan.md), [rà soát bảo mật](docs/avalanche-migration/security-review-2026-11-05.md)
- [Phạm vi và môi trường](docs/SIMULATION_SCOPE.md)
- Fuji: [quy trình triển khai](docs/avalanche-migration/phase-3/fuji-v2-deployment.md), [bằng chứng triển khai](docs/avalanche-migration/phase-3/evidence/FUJI-OBS-escrow-v2-deployment-20261122.md)
- [Thay đổi gần đây](CHANGELOG.md)
- Trạng thái và quyết định: [PROJECT_STATUS](docs/avalanche-migration/PROJECT_STATUS.md)
