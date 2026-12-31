# AI Studio API One-Click (PG Cookie Local)

Cổng API trung gian cục bộ (local gateway) chuyển đổi tài khoản **Google AI Studio** thành API tương thích **OpenAI (`/v1`)** và **Google Gemini (`/v1beta`)**, hỗ trợ xoay vòng đa tài khoản tự động (`round_robin`), giữ Cookie sống, kèm giao diện Web Console và tiện ích trình duyệt (Extension) **Việt hóa 100%** (có nút chuyển đổi **`VI ⇄ 中文`** ngay trên giao diện).

> **Phiên bản:** `v2026.12.31.1-stable` (tích hợp từ upstream `sitingge/aistudio-api-oneclick`, phát triển trên nền `DeconstructedCube/aistudio-api`).

---

## Tính năng nổi bật

- **Giao diện tiếng Việt mặc định (`VI ⇄ 中文`):** Toàn bộ Web Console và Extension Chrome/Edge/Firefox đều đã được Việt hóa đầy đủ (kể cả trang đăng nhập, cài đặt, cảnh báo và tooltip). Có thể chuyển sang tiếng Trung bất cứ lúc nào bằng nút `VI ⇄ 中文`.
- **Xoay vòng đa tài khoản đồng thời (`round_robin`):** Khi có nhiều request gọi cùng lúc, hệ thống tự phân phối đều sang các tài khoản khả dụng trong pool. Hỗ trợ thêm chiến lược `sticky` trong `config.yaml`.
- **Hỗ trợ model & mức độ suy nghĩ (Thinking Level) mới nhất:**
  - Lấy chính xác danh sách mức suy nghĩ theo từng model (bao gồm `minimal`, `low`, `medium`, `high`, `extra-high` / `xhigh`).
  - Hỗ trợ `gemini-helium` (đã thêm alias `gemini-4-helium` và `featured-helium`), `gemini-4-neon`, `gemini-4-carbon`, `gemma-4` và model tạo ảnh có thinking.
- **Phân biệt `Trial Pro` và `Pro` trả phí:** Tự động nhận diện tài khoản dùng thử và tự động cách ly lỗi **theo từng cặp tài khoản + model** (`不支持: <model> ×`), tránh làm hỏng cả tài khoản khi chỉ một model bị giới hạn.
- **Extension đồng bộ Cookie chế độ kép `v2.3.10`:**
  - Tự động đồng bộ Cookie khi chạy cục bộ (không cần mật khẩu).
  - Yêu cầu mật khẩu quản trị Web khi kết nối từ xa.
  - Hỗ trợ **Chrome / Edge** (Manifest V3) và **Firefox** (gói `.xpi`).
  - Đã bao gồm sẵn file đóng gói tiếng Việt `extension/extension.zip` và `extension-firefox/aistudio-pg-cookie-sync.xpi`.
- **Bảo mật & quản trị chặt chẽ:**
  - Đặt **Mật khẩu quản trị Web** (mã hóa `PBKDF2-SHA256`) ngay trong giao diện Cài đặt.
  - **Whitelist / Blacklist IP** kèm hàng đợi duyệt yêu cầu truy cập và nhật ký kiểm tra truy cập (Access Audit Log).
  - Tạo nhiều **API Key** riêng cho từng người dùng/ứng dụng với giới hạn model, RPM, hạn mức ngày/tổng và tự động vô hiệu hóa khi hết hạn.
  - Tùy chỉnh `server.host` và `server.port` trực tiếp trên Web UI.
  - Hỗ trợ **Cache Replay**, bảo vệ nháp YAML khi gặp xung đột `409`, ghi YAML giữ nguyên comment.
- **Cập nhật mới nhất (`v2026.12.27.2`):**
  - Thêm công tắc **Ẩn chuỗi suy nghĩ gốc (tắt `mode=1`, mặc định tắt)** ngay trong phần Cài đặt giúp giữ nguyên khả năng suy luận mà không đè lên RP preset trên SillyTavern.
  - Khôi phục hành vi mặc định `auto` cho `gemini-4-carbon`, bổ sung nhịp giữ kết nối (`10s` non-stream OpenAI, `5s` fake-stream Gemini), tối ưu HTTP/2 PING (`50s` / giới hạn 16 lần im lặng) cho các request rất dài.
  - Sửa cách tính tốc độ `tok/s` khi suy nghĩ ẩn / giả stream kèm chú thích chi tiết trên giao diện Diagnostics.
- **Cập nhật mới nhất (`v2026.12.30.1`):**
  - Gia cố bảo mật toàn diện (PR#13), sửa lỗi Schema/tool index (PR#6) và **11 bản vá ổn định/giao thức** (xử lý 504/400 chính xác hơn, nhắc đồng bộ cổng Extension khi đổi cổng lắng nghe).
  - Nâng cấp **Extension `v2.3.10`** (Chrome/Edge/Firefox) sửa lỗi nhận nhầm chưa đăng nhập và lỗi đè slot `u/0` khi đăng nhập nhiều tài khoản.
  - **Hỗ trợ đầy đủ Linux / VPS:** bảng điều khiển dòng lệnh Linux, bộ cài trình duyệt tùy chỉnh đường dẫn (hỗ trợ Xvfb/noVNC), tùy chọn **Gia hạn trực tiếp VPS** và tài liệu hướng dẫn trong `docs/LINUX_VPS_KEEPALIVE.md`, `docs/LINUX_VPS_MANUAL.md`.
- **Cập nhật mới nhất (`v2026.12.31.1`):**
  - Thêm bảng **Dung lượng lưu trữ & Dọn dẹp an toàn 1 chạm** ngay trong mục Cài đặt (`StorageCleanupCard`), chỉ xóa cache tạm/bản sao lưu cũ/log xoay vòng, tuyệt đối không chạm Cookie hay cấu hình.
  - Tự động dọn cache biên dịch `.deps` sau khi build/khởi động trên cả 4 nền tảng (Windows / Linux / macOS / Termux), thêm giới hạn xoay vòng log Docker.
  - Sửa lỗi hiển thị IP ngoại mạng thành `unknown` khi chạy qua tunnel/reverse proxy và đồng nhất định dạng nhật ký hoạt động.

---

## Yêu cầu hệ thống

- **Windows 10/11 64-bit** (khuyến nghị, hỗ trợ chạy 1-click bằng `start.bat`).
- Hỗ trợ thêm **Linux / macOS** và **Docker**.
- Trình duyệt **Google Chrome**, **Microsoft Edge** hoặc **Mozilla Firefox** để đăng nhập Google AI Studio và đồng bộ Cookie.
- Kết nối Internet ổn định (lần chạy đầu tiên cần tải Python / dependencies).

> Bản này đã đi kèm sẵn `waa-signer/bin/waa-signer.exe` cho Windows nên người dùng thông thường **không cần cài Go hay Zig**.

---

## Hướng dẫn cài đặt nhanh trên Windows (Khuyên dùng)

### Bước 1: Tải mã nguồn về máy
- **Cách A (tải ZIP):** Bấm nút **Code → Download ZIP** trên GitHub, giải nén vào đường dẫn **ngắn, không dấu tiếng Việt, không khoảng trắng** và không nằm trong `C:\Program Files` (ví dụ: `D:\pg-cookie-local` hoặc `G:\pg-cookie-local`).
- **Cách B (dùng Git):**
  ```bash
  git clone https://github.com/abcxyzeric/pg-cookie-local.git
  cd pg-cookie-local
  ```

### Bước 2: Khởi động lần đầu
1. Nhấp đúp file **`start.bat`**.
2. Nếu Windows SmartScreen hiện cảnh báo *"Windows protected your PC"*, bấm **`More info` → `Run anyway`**.
3. Lần đầu chạy, script sẽ tự động:
   - Cài `uv` và Python 3.11+ nếu máy chưa có.
   - Tạo môi trường ảo `.venv` gọn ngay bên trong thư mục dự án và cài các thư viện cần thiết.
   - Khởi chạy dịch vụ Gateway tại địa chỉ `http://127.0.0.1:8080` và mở Web Console tại **`http://127.0.0.1:8080/pool`**.
4. Những lần sau chỉ cần nhấp đúp **`start.bat`** là chạy ngay.

> **Khi nào cần chạy `install.bat`?**
> Chỉ cần chạy `install.bat` nếu bạn muốn **tự biên dịch lại** `waa-signer/bin/waa-signer.exe` từ mã nguồn Go/C++ hoặc muốn sửa/cài lại toàn bộ môi trường Python.

### Các script tiện ích đi kèm
| Tệp | Chức năng |
| --- | --- |
| `start.bat` | Khởi động Gateway và mở Web Console |
| `install.bat` | Cài đặt đầy đủ và tự biên dịch lại `waa-signer.exe` (không bắt buộc nếu dùng bản sẵn có) |
| `Dung-dich-vu.bat` | Dừng toàn bộ dịch vụ Gateway đang chạy |
| `Dong-trinh-duyet-nen.bat` | Đóng các tiến trình trình duyệt chạy nền (dịch vụ vẫn chạy) |
| `Tao-loi-tat-Desktop.bat` | Tạo biểu tượng lối tắt ngoài Desktop |
| `Bat-tu-khoi-dong.bat` | Bật tự khởi động cùng Windows |
| `Tat-tu-khoi-dong.bat` | Tắt tự khởi động cùng Windows |
| `Huong-dan-doc-truoc.txt` | Tệp hướng dẫn nhanh đi kèm dự án |

---

## Hướng dẫn nạp tài khoản Google AI Studio

### Cách 1: Dùng Extension `v2.3.6` tự động đồng bộ (Khuyên dùng)

#### Trên Google Chrome / Microsoft Edge
1. Mở trang quản lý tiện ích:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
2. Bật công tắc **Chế độ nhà phát triển (Developer mode)**.
3. Bấm **Tải tiện ích đã giải nén (Load unpacked)**.
4. Chọn thư mục **`extension`** bên trong thư mục dự án vừa giải nén.
5. Mở [https://aistudio.google.com/](https://aistudio.google.com/), đăng nhập tài khoản Google của bạn.
6. Bấm vào biểu tượng tiện ích **AI Studio PG · Cookie 同步** trên thanh công cụ trình duyệt → xác nhận địa chỉ Gateway là `http://127.0.0.1:8080` → bấm đồng bộ tài khoản.

> Lặp lại với nhiều hồ sơ trình duyệt (Chrome Profile) khác nhau nếu bạn muốn thêm nhiều tài khoản Google vào pool.

#### Trên Mozilla Firefox
- Mở `about:debugging#/runtime/this-firefox` → chọn **Tải tiện ích tạm thời (Load Temporary Add-on...)** → chọn file `extension-firefox/manifest.json` hoặc gói **`extension-firefox/aistudio-pg-cookie-sync.xpi`**.
- Để cài cố định trên Firefox bản Developer/Nightly (tắt kiểm tra chữ ký), xem thêm hướng dẫn trong `extension-firefox/火狐安装说明.txt`.

### Cách 2: Nhập Cookie thủ công
1. Mở Web Console tại **`http://127.0.0.1:8080/pool`**.
2. Vào mục **Quản lý Cookie** → bấm **Nhập Cookie**.
3. Dán Cookie ở định dạng JSON hoặc Header (`SID=...; HSID=...; SAPISID=...`) và lưu lại.

---

## Hướng dẫn kết nối với SillyTavern / Cherry Studio / Client khác

### Thông số kết nối
- **OpenAI-compatible Base URL:** `http://127.0.0.1:8080/v1`
- **Google Gemini Base URL:** `http://127.0.0.1:8080/v1beta`
- **API Key:**
  - Mặc định trong `config.yaml`, `api_keys: []` nên gọi nội bộ (`127.0.0.1`) không bắt buộc xác thực. Nếu ứng dụng bắt phải nhập ô API Key, bạn có thể điền tạm bất kỳ chuỗi nào (ví dụ `sk-local`).
  - **Khuyến nghị:** Vào **Cài đặt → Quản lý API Key** trên Web Console để tạo API Key riêng nếu muốn quản lý hạn mức hoặc chia sẻ cho người khác.

### Thiết lập nhanh trên SillyTavern
1. Chọn mục **API Connections** → **Chat Completion**.
2. **Chat Completion Source:** chọn `Custom (OpenAI-compatible)`.
3. **Custom Endpoint (Base URL):** nhập `http://127.0.0.1:8080/v1`.
4. **Custom API Key:** nhập API Key bạn đã tạo (hoặc `sk-local` nếu chưa đặt key).
5. Bấm **Connect** để tải danh sách model từ Gateway và chọn model muốn dùng.

### Chọn model & mức suy nghĩ (Thinking Level)
- Trong Web Console, mở mục **Tổng quan / Cài đặt** để bật/tắt danh mục model và các biến thể suy nghĩ (`minimal`, `low`, `medium`, `high`, `xhigh`) phù hợp với từng model.
- Hỗ trợ chọn các biến thể như `gemini-helium`, `gemini-4-neon`, `gemini-4-carbon`, `gemma-4`... tùy theo quyền hạn tài khoản Google bạn đã nạp (Free / Trial Pro / Pro / Ultra).

---

## Chia sẻ qua mạng LAN / Internet (Quan trọng về bảo mật)

Trước khi mở cổng cho thiết bị khác trong mạng LAN hoặc công khai qua VPS / Cloudflare Tunnel, **hãy thực hiện đầy đủ 3 bước sau**:

1. **Đặt Mật khẩu quản trị Web:** Vào **Cài đặt → Kiểm soát truy cập quản trị** trên Web Console để tạo mật khẩu.
2. **Tạo API Key riêng:** Vào **Cài đặt → Quản lý API Key** để tạo key riêng cho từng người/thiết bị (có thể giới hạn model được phép dùng, RPM, hạn mức ngày/tổng và ngày hết hạn tự vô hiệu hóa).
3. **Bật Whitelist / Blacklist IP:** Chỉ cho phép các IP tin cậy truy cập hoặc duyệt yêu cầu từ hàng đợi chờ duyệt.

> **Cảnh báo:** Bản mới mặc định chặn các yêu cầu truy cập trái phép từ proxy/tunnel công khai nếu chưa xác thực mật khẩu quản trị Web, đồng thời ẩn `/docs` và `/openapi.json` công khai.

---

## Cài đặt trên Linux / macOS & Docker

### Linux / macOS
```bash
chmod +x install.sh start.sh
./install.sh
./start.sh
```

### Docker
```bash
docker compose up -d
```
Xem thêm `docker-compose.deploy.yml`, `.env.example` và `docs/NETWORK_ACCESS_GUIDE.md` nếu triển khai trên VPS. Bản này cũng hỗ trợ tính năng **Docker hot-update** (tự cập nhật và khởi động lại tại chỗ).

---

## Xử lý lỗi thường gặp (FAQ)

### 1. Lỗi không mở được cổng `8080` (`WinError 10013` / `WinError 10048`)
- Có phần mềm khác đang chiếm cổng `8080`.
- **Cách xử lý:** Chạy trên cổng khác bằng lệnh:
  ```bat
  set AISTUDIO_PORT=8088
  start.bat
  ```
  Sau đó đổi mục `server.port` trong giao diện **Cài đặt** của Web Console để lưu cố định.

### 2. Web Console báo lệch phiên bản Extension
- Mở `chrome://extensions` (hoặc `edge://extensions`) và bấm nút **Tải lại (Reload)** ở tiện ích **AI Studio PG · Cookie 同步**, hoặc bấm nút tự tải lại ngay trên hộp thoại cảnh báo của Web Console.
- Sau khi cập nhật giao diện Web, nhấn **`Ctrl + F5`** để xóa cache trình duyệt cũ.

### 3. Mất kết nối hoặc báo lỗi quyền khi mở qua mạng LAN
- Kiểm tra Windows Firewall đã mở cổng `8080` (hoặc cổng bạn chọn) chưa.
- Kiểm tra IP thiết bị đã có trong **Whitelist IP** của Web Console chưa.

### 4. Cảnh báo bảo mật khi chia sẻ thư mục
- Repo công khai này được xuất bản **hoàn toàn sạch** (`api_keys: []`, không kèm `data/` hay Cookie cá nhân).
- **Sau khi bạn đã sử dụng, tuyệt đối KHÔNG gửi thư mục `data/` hoặc file `config.yaml` của bạn cho người khác**, vì chúng chứa Cookie đăng nhập Google, mật khẩu quản trị và API Key cá nhân.

---

## Tài liệu tham khảo khác

- [README_EN.md](README_EN.md) — Tài liệu tiếng Anh gốc.
- [CHANGELOG.md](CHANGELOG.md) — Nhật ký thay đổi chi tiết qua từng phiên bản.
- [docs/NETWORK_ACCESS_GUIDE.md](docs/NETWORK_ACCESS_GUIDE.md) — Hướng dẫn cấu hình truy cập mạng và reverse proxy.

---

## Bản quyền & Ghi công (Credits & License)

Dự án được phát hành theo giấy phép **MIT License** (xem chi tiết trong [LICENSE](LICENSE) và [NOTICE](NOTICE)):

- Dự án gốc: [`DeconstructedCube/aistudio-api`](https://github.com/DeconstructedCube/aistudio-api) — Copyright (c) 2026 DeconstructedCube
- Bản one-click: [`sitingge/aistudio-api-oneclick`](https://github.com/sitingge/aistudio-api-oneclick) — Copyright (c) 2026 sitingge
- Bản đóng gói này chỉ phục vụ mục đích học tập và sử dụng cá nhân. Người dùng tự chịu trách nhiệm tuân thủ điều khoản dịch vụ của Google khi sử dụng.
