# FUNCTIONAL SPECIFICATION — TIỆN TRỌ (ROOMIE FINDER)

## 1. Giới thiệu tổng quan

**Tiện Trọ (Roomie Finder)** là nền tảng web hỗ trợ sinh viên và người đi làm tìm kiếm phòng trọ, tìm bạn ở ghép và giúp chủ trọ đăng tin, quản lý phòng cho thuê một cách trực quan, minh bạch.

- **Stack công nghệ:** React (Vite) + Node.js (Express) + PostgreSQL.
- **Trạng thái hiện tại:** Đã hoàn thiện đầy đủ các phân hệ **Database & Migrations, Xác thực Gmail OTP & Phân quyền, Trang chủ & Danh sách trọ nâng cao, CRUD Phòng trọ & Số chỗ trống, Lưu phòng yêu thích, Tìm bạn ở ghép & Tin ở ghép của tôi, Gợi ý mô tả AI và Quản trị người dùng / Chủ trọ**, đồng thời đã triển khai public trên **Vercel & Render**.

---

## 2. Vai trò người dùng & Phân quyền

Hệ thống hỗ trợ 3 vai trò chính (lưu tại `users.role`):

| Vai trò | Mô tả | Quyền hạn chính |
|---|---|---|
| `user` | Người tìm phòng (mặc định khi đăng ký) | Quản lý hồ sơ cá nhân, đổi mật khẩu, xem/tìm kiếm phòng, lưu tin phòng yêu thích, đăng và quản lý tin tìm bạn ở ghép của tôi (`/my-roommates`), đăng ký làm chủ trọ |
| `landlord` | Chủ trọ (sau khi đăng ký hồ sơ `landlords`) | Toàn bộ quyền của `user` + quản lý hồ sơ chủ trọ, đăng/sửa/xóa, cập nhật số chỗ trống (`available_slots`) và đổi trạng thái (`available` / `rented`) tin phòng của mình, dùng AI tạo mô tả phòng |
| `admin` | Quản trị viên | Quản lý danh sách người dùng, thay đổi vai trò, xóa tài khoản, duyệt/hủy duyệt hoặc từ chối đơn đăng ký chủ trọ, quản lý/chỉnh sửa tin phòng |

---

## 3. Đặc tả chức năng

### A. Xác thực tài khoản & Bảo mật (Authentication)
- **Đăng ký & Chống trùng email (`POST /api/auth/register`):**
  - Nhập họ tên, email, mật khẩu (tối thiểu 6 ký tự), số điện thoại (tùy chọn).
  - Ràng buộc **1 email đã xác thực – 1 tài khoản** (chuẩn hóa chữ thường, kiểm tra trùng ở service lẫn unique index trong DB, trả `409 Conflict` nếu đã tồn tại; nếu email trước đó chưa hoàn tất OTP thì cho phép đăng ký lại để nhận mã OTP mới).
  - Mật khẩu được hash bằng `bcrypt` (10 salt rounds) trước khi lưu.
- **Xác thực Gmail bằng mã OTP 6 số (`POST /api/auth/verify-email`, `POST /api/auth/resend-verification`):**
  - Sau khi đăng ký, hệ thống sinh mã OTP 6 số (mặc định hết hạn sau 10 phút) và gửi về Gmail qua **Google Apps Script Webhook / Brevo API** (trên môi trường deploy) hoặc **Gmail SMTP / Dev OTP Fallback** (ở local).
  - Có nút **Gửi lại mã OTP** kèm bộ đếm ngược 60 giây chống spam.
  - Xác thực thành công mới cấp JWT token đăng nhập.
- **Đăng nhập (`POST /api/auth/login`):**
  - Hỗ trợ đăng nhập bằng **Email hoặc Số điện thoại** + mật khẩu.
  - Chặn tài khoản chưa xác thực email (`403 Forbidden`) và cung cấp lối tắt chuyển ngay sang màn hình nhập OTP.
- **Đăng xuất & Khôi phục phiên (`GET /api/auth/me`):**
  - Tự động khôi phục phiên đăng nhập từ `localStorage` khi tải lại trang; tự động đăng xuất khi gặp lỗi `401`.

### B. Trang chủ & Danh sách trọ (`/`, `/tim-tro`, `/rooms/:id`)
- **Trang chủ (`/`):**
  - Hero Banner với thanh **tìm kiếm nhanh 1 dòng** (nhập từ khóa → điều hướng sang `/tim-tro?keyword=...`).
  - Các **chip lối tắt** theo mức giá phổ biến và khu vực nổi bật (bấm để lọc ngay tại `/tim-tro`).
  - Hiển thị **6 phòng trọ mới đăng nhất** và **6 tin tìm bạn ở ghép mới nhất** (bấm vào tin ở ghép để mở thẳng popup chi tiết tại `/o-ghep`), kèm nút **Xem tất cả** và khối giới thiệu ưu điểm nền tảng.
- **Danh sách trọ (`/tim-tro`):**
  - Tìm kiếm theo từ khóa (tiêu đề, địa chỉ, khu vực).
  - Lọc đa tiêu chí: **Khu vực**, **Khoảng giá**, **Diện tích**, **Trạng thái** (`Còn trống` / `Đã thuê`), **Tiện ích** (`amenities`).
  - Sắp xếp (Mới nhất, Giá tăng dần, Giá giảm dần, Diện tích lớn nhất) và phân trang 12 phòng/trang.
- **Chi tiết phòng trọ (`/rooms/:id`):**
  - Hiển thị đầy đủ hình ảnh, giá thuê, diện tích (hỗ trợ số nguyên & số thập phân 2 chữ số), **số chỗ trống còn lại**, địa chỉ, mô tả, danh sách tiện ích, trạng thái phòng và thông tin liên hệ chủ trọ.

### C. Lưu phòng yêu thích (`/saved-rooms`)
- Người dùng đã đăng nhập có thể bấm nút trái tim trên card phòng hoặc trang chi tiết để **Lưu tin / Bỏ lưu** (`POST /api/saved-rooms/:roomId`, `DELETE /api/saved-rooms/:roomId`).
- Xem lại toàn bộ phòng đã lưu tại `/saved-rooms` (`GET /api/saved-rooms`).

### D. Đăng & Quản lý tin phòng trọ (`/dang-tin`, `/my-rooms`, `/rooms/:id/edit`)
- Dành cho `landlord` và `admin`:
  - **Đăng tin mới (`POST /api/rooms`):** Validate cả Frontend và Backend (tiêu đề, giá thuê, diện tích, số chỗ trống, khu vực, địa chỉ, tiện ích, trạng thái).
  - **Gợi ý mô tả bằng AI (`POST /api/ai/room-description`):** Tùy chọn gọi Gemini AI tạo đoạn mô tả phòng trọ chuyên nghiệp từ các thông số đã nhập (không chặn đăng tin nếu chưa cấu hình API key).
  - **Quản lý tin của tôi (`/my-rooms`):** Xem danh sách tin đã đăng, hiển thị số chỗ trống (`available_slots`), đổi nhanh trạng thái (`Còn trống` ↔ `Đã thuê` qua `PATCH /api/rooms/:id/status`), chỉnh sửa thông tin (`PUT /api/rooms/:id`) hoặc xóa tin (`DELETE /api/rooms/:id`). Khi giảm số chỗ trống về `0` rồi lưu, hệ thống tự động chuyển phòng sang trạng thái `Đã thuê`.

### E. Tìm bạn ở ghép (`/o-ghep`, `/my-roommates`)
- Xem và lọc tin ở ghép theo loại (`Tất cả`, `Đã có phòng`, `Đang tìm phòng`) và tìm kiếm theo khu vực/từ khóa (`GET /api/roommates`).
- Người dùng đã đăng nhập có thể đăng tin ở ghép mới (`POST /api/roommates`), quản lý các tin đã đăng tại trang **Tin ở ghép của tôi (`/my-roommates`, `GET /api/roommates/mine`)** và xóa tin của chính mình (`DELETE /api/roommates/:id`), hỗ trợ liên hệ nhanh qua SĐT & Zalo.

### F. Hồ sơ cá nhân & Đăng ký Chủ trọ (`/profile`, `/landlord-profile`)
- **Hồ sơ cá nhân (`/profile`):** Cập nhật họ tên, số điện thoại, avatar URL (`PATCH /api/users/me`) và đổi mật khẩu (`PATCH /api/users/me/password`).
- **Đăng ký làm chủ trọ (`/landlord-profile`):** Nhập tên hiển thị, CCCD (9–12 chữ số, duy nhất), SĐT, giờ liên hệ, Zalo/Messenger, địa chỉ (`POST /api/landlords`). Hệ thống dùng Transaction tạo hồ sơ `landlords` và nâng vai trò lên `landlord`. Cho phép xem/cập nhật hồ sơ tại `GET/PUT /api/landlords/me`.

### G. Quản trị người dùng & Duyệt chủ trọ (`/admin/users`)
- Chỉ cho phép vai trò `admin` (chặn UI qua `RoleRoute` → `/403` và API qua `requireRole('admin')` → `403`).
- **Danh sách người dùng (`GET /api/admin/users`):** Tìm kiếm theo tên/email, lọc theo vai trò, phân trang và hiển thị đủ 4 trạng thái (`loading`, `empty`, `error`, `success`).
- **Thay đổi vai trò (`PATCH /api/admin/users/:id/role`)** và **Xóa tài khoản (`DELETE /api/admin/users/:id`)** (có chặn tự thao tác lên chính mình).
- **Xử lý hồ sơ chủ trọ:**
  - **Duyệt / Hủy duyệt (`PATCH /api/admin/landlords/:id/verify`):** Xác minh hồ sơ chủ trọ và gửi Gmail thông báo chúc mừng khi phê duyệt.
  - **Từ chối đơn đăng ký (`DELETE /api/admin/landlords/:id/reject`):** Xóa hồ sơ `landlords` đang chờ duyệt, trả vai trò tài khoản về `user` (giữ nguyên tài khoản) và gửi Gmail thông báo lý do/kết quả từ chối.

### H. Bình luận bài đăng (`/rooms/:id`, `/o-ghep`)
- Hỗ trợ bình luận dùng chung cho cả **Phòng trọ** (`target_type = 'room'`) và **Tin tìm bạn ở ghép** (`target_type = 'roommate'`).
- Khách vãng lai xem được bình luận; người dùng đã đăng nhập có thể gửi bình luận mới (`POST /api/comments`) và xóa bình luận của chính mình (Admin có quyền xóa mọi bình luận).
