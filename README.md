# Tiện Trọ (Roomie Finder)

Nền tảng đăng tin tìm phòng trọ, tìm bạn ở ghép và quản lý tin cho thuê trực tuyến.

## Công nghệ sử dụng

- **Frontend:** React (Vite), React Router v6, Axios, Lucide React
- **Backend:** Node.js, Express.js, Express Validator, JWT, Bcrypt, Nodemailer
- **Database:** PostgreSQL
- **Tùy chọn mở rộng:** Gemini API (gợi ý mô tả phòng trọ), Google Apps Script / Brevo / Gmail SMTP (gửi OTP 6 số)

---

## Hướng dẫn cài đặt & chạy dự án

### 1. Chuẩn bị Database (PostgreSQL)

1. Tạo một database mới trong PostgreSQL (ví dụ: `roomie_finder`).
2. Chạy lần lượt các file SQL sau vào database vừa tạo:
   - `database/RoomieFinderDB.sql` (khởi tạo bảng và dữ liệu mẫu)
   - `database/migrations/20261214_decimal_price.sql` (hỗ trợ giá thuê & diện tích số thập phân)
   - `database/migrations/20261214_email_verification.sql` (thêm cột xác thực OTP Gmail và đánh dấu `is_verified = TRUE` cho dữ liệu mẫu)
   - `database/migrations/20261216_room_available_slots.sql` (thêm cột số chỗ trống `available_slots` cho phòng trọ)
   - `database/migrations/20261216_comments_and_seed.sql` (tạo bảng `comments` và seed bình luận mẫu)

### 2. Cấu hình & chạy Backend (`server/`)

```bash
cd server
npm install
```

Tạo file `server/.env` từ `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/roomie_finder
JWT_SECRET=your_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Tùy chọn AI tạo mô tả phòng (không bắt buộc)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# Tùy chọn gửi OTP (Google Apps Script Webhook cho Render, hoặc Gmail SMTP cho local)
MAIL_WEBHOOK_URL=
MAIL_WEBHOOK_SECRET=
BREVO_API_KEY=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_app_password
MAIL_FROM=Roomie Finder <your_gmail@gmail.com>
OTP_EXPIRES_MINUTES=10
```

> **Lưu ý về Gmail OTP:**
> - Khi cấu hình `MAIL_WEBHOOK_URL` (Google Apps Script), `BREVO_API_KEY` hoặc `SMTP_USER` + `SMTP_PASS`, hệ thống gửi mã OTP 6 số thật về Gmail của người đăng ký.
> - Nếu chạy ở máy local (`development`) mà **không cấu hình** các biến trên, server tự động bật **Dev OTP Fallback**: in mã OTP ra terminal server và hiển thị gợi ý mã OTP ngay trên màn hình xác thực để tiện kiểm thử.

Hash lại mật khẩu mặc định (`123456`) cho toàn bộ tài khoản mẫu trong DB:

```bash
npm run seed:reset-passwords
```

*(Tùy chọn)* Nạp thêm dữ liệu mẫu tin tìm bạn ở ghép nếu cần:

```bash
node scripts/seed-roommates.js
```

Khởi động server:

```bash
npm run dev
```

Kiểm tra API hoạt động tại: `http://localhost:5000/api/health`.

### 3. Cấu hình & chạy Frontend (`client/`)

Mở một terminal mới:

```bash
cd client
npm install
```

Tạo file `client/.env` từ `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

Khởi động giao diện:

```bash
npm run dev
```

Truy cập ứng dụng tại: `http://localhost:5173`.

### 4. Chạy kiểm thử tự động (Unit Tests)

Tại thư mục gốc của dự án:

```bash
node --test tests/*.test.js tests/*.test.cjs
```

---

## Auth & Phân quyền

### 1. Tài khoản test mẫu (mật khẩu mặc định: `123456`)

| Vai trò | Email mẫu | Quyền hạn chính |
|---|---|---|
| `admin` | `user001@roomfinder.vn` | Quản lý người dùng, phân quyền, duyệt/từ chối hồ sơ chủ trọ |
| `landlord` | `user002@roomfinder.vn` – `user051@roomfinder.vn` | Quản lý hồ sơ chủ trọ, đăng/sửa/xóa/đổi trạng thái & số chỗ trống tin phòng |
| `user` | `user052@roomfinder.vn` – `user100@roomfinder.vn` | Xem/tìm phòng, lưu tin, đăng & quản lý tin ở ghép của tôi, quản lý hồ sơ, đăng ký làm chủ trọ |

### 2. Cơ chế xác thực (JWT & Gmail OTP)

- Mật khẩu được hash bằng `bcrypt` (10 salt rounds) trước khi lưu vào PostgreSQL (`users.password_hash`).
- Mỗi email đã xác thực chỉ được dùng cho **1 tài khoản duy nhất** (kiểm tra không phân biệt hoa/thường cả ở service lẫn unique index trong DB).
- Khi đăng ký (`POST /api/auth/register`), tài khoản mới ở trạng thái chưa xác thực (`is_verified = false`) và nhận mã OTP 6 số. Sau khi xác thực thành công (`POST /api/auth/verify-email`), server mới cấp JWT token chứa `{ id, role }`.
- Hỗ trợ đăng nhập (`POST /api/auth/login`) bằng **Email hoặc Số điện thoại**.
- Client lưu token trong `localStorage` và tự động đính kèm header `Authorization: Bearer <token>` qua Axios interceptor (`client/src/api/axiosClient.js`).

### 3. Phân quyền Backend & Frontend

- **Backend:**
  - `verifyToken` (`server/src/middlewares/auth.middleware.js`): kiểm tra JWT hợp lệ, truy vấn lại user từ PostgreSQL và gắn `req.user = { id, role }`.
  - `requireRole(...allowedRoles)` (`server/src/middlewares/role.middleware.js`): kiểm tra vai trò; trả về `403 Forbidden` nếu không đủ quyền.
- **Frontend:**
  - `ProtectedRoute` (`client/src/routes/ProtectedRoute.jsx`): chặn người dùng chưa đăng nhập truy cập trang cá nhân (`/profile`, `/saved-rooms`, `/my-rooms`, `/my-roommates`, `/rooms/:id/edit`, `/landlord-profile`).
  - `RoleRoute` (`client/src/routes/RoleRoute.jsx`): chặn người dùng không đủ vai trò (ví dụ `user` hoặc `landlord` truy cập `/admin/users` sẽ chuyển về `/403`).
  - `GuestRoute` (`client/src/routes/GuestRoute.jsx`): tự động điều hướng nếu đã đăng nhập.

---

## Danh sách API chính

| Nhóm | Method & Endpoint | Quyền truy cập | Mô tả |
|---|---|---|---|
| Auth | `POST /api/auth/register` | Public | Đăng ký tài khoản & gửi mã OTP 6 số |
| Auth | `POST /api/auth/verify-email` | Public | Xác thực OTP 6 số và nhận JWT token |
| Auth | `POST /api/auth/resend-verification` | Public | Gửi lại mã OTP xác thực |
| Auth | `POST /api/auth/login` | Public | Đăng nhập bằng email hoặc SĐT |
| Auth | `GET /api/auth/me` | Đã đăng nhập | Lấy thông tin người dùng hiện tại |
| User | `PATCH /api/users/me` | Đã đăng nhập | Cập nhật họ tên, SĐT, avatar URL |
| User | `PATCH /api/users/me/password` | Đã đăng nhập | Đổi mật khẩu |
| Landlord | `POST /api/landlords` | Đã đăng nhập | Đăng ký hồ sơ chủ trọ & nâng role lên `landlord` |
| Landlord | `GET /api/landlords/me`, `PUT /api/landlords/me` | `landlord`, `admin` | Xem & cập nhật hồ sơ chủ trọ |
| Rooms | `GET /api/rooms`, `GET /api/rooms/filters`, `GET /api/rooms/:id` | Public | Tìm kiếm, lọc, sắp xếp, phân trang & xem chi tiết phòng |
| Rooms | `GET /api/rooms/mine` | `landlord`, `admin` | Danh sách phòng của chủ trọ hiện tại |
| Rooms | `POST /api/rooms`, `PUT /api/rooms/:id`, `PATCH /api/rooms/:id/status`, `DELETE /api/rooms/:id` | `landlord`, `admin` | Tạo, sửa (gồm số chỗ trống), đổi trạng thái, xóa phòng |
| Saved | `GET /api/saved-rooms`, `POST /api/saved-rooms/:roomId`, `DELETE /api/saved-rooms/:roomId` | Đã đăng nhập | Xem, lưu và bỏ lưu phòng yêu thích |
| Roommates | `GET /api/roommates`, `POST /api/roommates`, `DELETE /api/roommates/:id` | Public (GET) / Auth | Tìm kiếm, lọc, đăng và xóa tin tìm bạn ở ghép |
| Roommates | `GET /api/roommates/mine` | Đã đăng nhập | Xem danh sách tin tìm bạn ở ghép của bản thân |
| Comments | `GET /api/comments?targetType=&targetId=` | Public | Lấy danh sách bình luận của phòng trọ hoặc tin ở ghép |
| Comments | `POST /api/comments`, `DELETE /api/comments/:id` | Đã đăng nhập | Đăng bình luận mới hoặc xóa bình luận (chính chủ / admin) |
| AI | `POST /api/ai/room-description` | `landlord`, `admin` | Gợi ý mô tả phòng trọ bằng Gemini AI (tùy chọn) |
| Admin | `GET /api/admin/users` | `admin` | Danh sách user (tìm kiếm, lọc role, phân trang) |
| Admin | `PATCH /api/admin/users/:id/role`, `DELETE /api/admin/users/:id` | `admin` | Đổi vai trò hoặc xóa tài khoản user |
| Admin | `PATCH /api/admin/landlords/:id/verify`, `DELETE /api/admin/landlords/:id/reject` | `admin` | Duyệt / hủy duyệt hoặc từ chối đơn chủ trọ (tự động gửi Gmail thông báo) |

### Format lỗi thống nhất

Mọi lỗi API đều đi qua `error.middleware.js` và trả về cùng cấu trúc:

```json
{
  "success": false,
  "message": "Mô tả lỗi",
  "errors": [
    {
      "field": "email",
      "message": "Email không đúng định dạng"
    }
  ]
}
```
