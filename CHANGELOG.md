# Thay đổi

Chi tiết từng bước, quyết định của chủ dự án và kết quả kiểm thử nằm ở
[AUTONOMOUS_EXECUTION_LOG](docs/avalanche-migration/AUTONOMOUS_EXECUTION_LOG.md) (L-052 đến L-058) và
[PROJECT_STATUS](docs/avalanche-migration/PROJECT_STATUS.md) ("R14 implementation status").

## 2026-11-22: Escrow v2, triển khai Fuji, gói nâng cấp R14

### Đã triển khai
- **FreelaXEscrowV2 trên Fuji** (chain 43113): `0x8Ce84118F145183E7F1076626438393C0Cc4Ae81`, mã nguồn xác minh trên
  [Snowtrace](https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113).
  Chủ dự án ký triển khai bằng keystore của mình. Token: USDC test của Circle trên Fuji.
- **Chuyển ứng dụng sang Fuji**: file `docker-compose.fuji.yml` khởi động lại riêng gateway trên hợp đồng Fuji, hướng dẫn ở README mục 7.

### Hợp đồng (`avalanche-contracts`)
- Thêm `FreelaXEscrowV2.sol` cạnh v1 (v1 không đổi):
  - `termsHash` nằm trong chữ ký EIP-712 khi nạp, lưu trong escrow, phát event `TermsAnchored`; hash 0 bị từ chối.
  - Tranh chấp có hạn 14 ngày (`disputeDueAt`); quá hạn thì arbiter dự phòng (cố định lúc nạp, không ai gán lại được) cũng
    được quyết; `pause` không chặn đường này.
  - `fundWithPermit`: nạp bằng một chữ ký EIP-2612; người khác (relayer) chỉ nộp được nếu kèm chữ ký EIP-712 của Client trên
    đúng điều khoản; permit bị front-run vẫn nạp được, permit hết hạn hoặc dùng lại thì không.
- `DeployV2.s.sol` (cùng chain guard, manifest ghi `contractVersion: "2"`); stack local và `deploy-local.sh` dùng v2.
- MockUSDC (chỉ local) có EIP-2612 `permit` như USDC của Circle.

### Gateway (`avalanche-integration`)
- Đọc cả v1 và v2 (chữ ký điều khoản, trạng thái escrow, event `TermsAnchored`, `fundWithPermit`, dữ liệu permit cho Client ký).
- Manifest ghi v2 mà hợp đồng thật không phải v2 thì từ chối khởi động.
- Trên Fuji: nạp đúng một khóa ký điều khoản (vai trò AUTHORIZATION) từ keystore của chủ dự án, chỉ khi địa chỉ khớp
  `authSigner` của manifest (`AVALANCHE_FUJI_AUTHORIZATION_*`). Không khóa nào khác, không khóa chuyển được tiền.
- Cảnh báo vận hành (cờ `AVALANCHE_ALERTS_ENABLED`, mặc định tắt): giao dịch treo, scanner tụt hoặc lỗi, hai provider RPC lệch;
  `GET /api/v1/avalanche/alerts`. Chỉ báo cáo, không tự sửa gì.

### Marketplace và giao diện
- Neo fingerprint điều khoản hai bên đã chấp nhận lên chuỗi; hash trên chuỗi khác thì không ghi nhận nạp tiền. Panel Avalanche
  hiện hash và cho biết có khớp không, cùng hạn quyết định tranh chấp.
- Tệp bằng chứng bàn giao lưu theo SHA-256 của nội dung (migration V11, chỉ thêm); hash nằm trong `evidenceHash` trên chuỗi;
  hai bên tải về và kiểm lại hash. Bàn giao cũ được ghi "Chỉ có URL".
- Nạp tiền trong giao diện dùng một chữ ký permit rồi một giao dịch.
- Golden test cho số liệu chứng từ thuế (20 USD × 25.729,72 = 514.594 VND → TNCN 10.292, GTGT 25.730).

### Tài liệu
- `docs/business/README.md` và `PAYMENT_FLOW.md` viết lại theo rail Avalanche; tài liệu chỉ nói về rail Solana cũ đã xóa
  (còn trong lịch sử git và branch `solana`).
- README: phần "Đã triển khai trên Avalanche Fuji", chức năng v2, số liệu kiểm thử mới.
- Bản nghiên cứu khả thi eERC, webhook Data API, FreelaX L1 (chưa có code).

### E2E toàn bộ các khâu (2026-11-22)
- Kịch bản `drive` thêm luồng: nạp bằng một chữ ký permit và một giao dịch, hash điều khoản trên chuỗi phải bằng fingerprint
  của hợp đồng, tệp bằng chứng (Client không được tải lên, hash lạ bị từ chối, người ngoài không tải về được, Client tải về và
  tính lại hash), rồi giải ngân.
- Lỗi tìm thấy và đã sửa: khi không bật luồng thanh toán cũ, hợp đồng không lưu fingerprint điều khoản, nên hash neo trên chuỗi
  chỉ gồm giá và hạn (thiếu sản phẩm bàn giao và tiêu chí nghiệm thu), và giao diện không có gì để so. Giờ mọi hợp đồng lưu
  fingerprint của toàn bộ điều khoản Job lúc giao việc; thông tin hợp đồng trả về fingerprint này để giao diện so với chuỗi.
- `drive` (52 bước), `browser` (16), `outage` (10): **PASS** trên toàn stack Docker Compose.

### Kiểm thử (build sạch, 2026-11-22)
Foundry 98 pass · Gateway 132 (0 lỗi, 3 tùy chọn bỏ qua) · Marketplace / Payment / MISA 472 / 72 / 26 · Frontend 33 file / 903 ·
Docker Compose `drive` trên v2: PASS.

### Chưa làm hoặc chưa kiểm
- Chưa chạy trọn một Job trên Fuji (gateway với keystore, MetaMask, test USDC của Circle).
- Luồng permit và tệp bằng chứng đã có trong kịch bản `drive` và ví giả lập trên trình duyệt; chưa thử bằng MetaMask thật.
- Hợp đồng v2 chưa có audit độc lập. Tệp bằng chứng chưa có quét mã độc và chưa có job xóa theo hạn lưu trữ.
- Nhiều milestone trong một Job, CCTP, CI (cần push lên GitHub) chưa làm.
