# IMPLEMENTATION GUIDE — TIỆN TRỌ (ROOMIE FINDER)

Tài liệu này mô tả kiến trúc kỹ thuật và các bước xây dựng hoàn chỉnh hệ thống **Tiện Trọ (Roomie Finder)**.

---

## 1. Kiến trúc & Cấu trúc thư mục

Hệ thống được tách thành 4 phần chính (kèm unit tests và cấu hình deploy):

```text
RoomieFinder/
├── database/                      # Script SQL gốc, migrations & sơ đồ ERD
│   ├── RoomieFinderDB.sql
│   ├── erd.png
│   └── migrations/
│       ├── 20261214_decimal_price.sql
│       └── 20261214_email_verification.sql
├── postman/                       # Postman Collection kiểm thử API
├── tests/                         # Unit tests (node:test)
├── render.yaml                    # Cấu hình deploy Backend (Render)
├── server/                        # Backend REST API (Node.js + Express + pg)
│   ├── scripts/                   # reset-seed-passwords.js, seed-roommates.js
│   └── src/
│       ├── config/                # env.js & PostgreSQL Pool (db.js)
│       ├── controllers/           # auth, user, landlord, admin.user, room, roommate
│       ├── middlewares/           # auth, role, validate, error handling
│       ├── repositories/          # user, landlord, room, saved-room, roommate
│       ├── routes/                # index.js & các route module (kể cả ai.routes.js)
│       ├── services/              # auth, user, landlord, room, roommate
│       ├── utils/                 # ApiError, asyncHandler, jwt, password, mailer
│       └── validators/            # express-validator & decimal.validator.js
└── client/                        # Frontend SPA (React + Vite)
    ├── vercel.json                # Cấu hình deploy Frontend (Vercel)
    └── src/
        ├── api/                   # axiosClient, auth, user, room, savedRoom, roommate, ai
        ├── components/
        │   ├── common/            # Navbar, Loading, EmptyState, ErrorState
        │   └── rooms/             # RoomCard, RoomSearchFilters, SaveRoomButton
        ├── context/               # AuthContext
        ├── hooks/                 # useAuth, useAutoDismiss
        ├── layouts/               # MainLayout, AdminLayout
        ├── pages/                 # auth, profile, rooms, admin, error
        ├── routes/                # AppRouter, GuestRoute, ProtectedRoute, RoleRoute
        └── utils/                 # decimalValues, roles, roomHelpers
```

---

## 2. Các bước triển khai thực hiện

### Bước 1: Thiết kế Database, Dữ liệu mẫu & Migrations
- Khởi tạo schema trong `database/RoomieFinderDB.sql` trên PostgreSQL gồm các bảng: `users`, `landlords`, `rooms`, `amenities`, `room_amenities`, `saved_rooms`, `roommate_posts` với khóa chính, khóa ngoại (`ON DELETE CASCADE` / `SET NULL`) và ràng buộc `CHECK` / `UNIQUE`.
- Bổ sung `database/migrations/20261214_decimal_price.sql` để lưu giá thuê `NUMERIC(14,2)` và diện tích `NUMERIC(6,2)` (hỗ trợ cả số nguyên và số thập phân 2 chữ số).
- Bổ sung `database/migrations/20261214_email_verification.sql` thêm `is_verified`, `verification_code`, `verification_expires_at`, đánh dấu xác thực sẵn cho dữ liệu mẫu và tạo unique index `LOWER(email)`.
- Chạy `server/scripts/reset-seed-passwords.js` để hash mật khẩu `123456` bằng `bcrypt` (10 salt rounds) cho 100 tài khoản mẫu, và `seed-roommates.js` cho tin ở ghép.

### Bước 2: Xây dựng bộ khung Backend (`server/`)
- Cấu hình Express với `cors`, `helmet`, `morgan`, JSON parser và kết nối PostgreSQL qua `pg.Pool` (`server/src/config/db.js`).
- Tạo lớp `ApiError`, wrapper `asyncHandler`, middleware `validate.middleware.js` và `error.middleware.js` để chuẩn hóa toàn bộ response lỗi theo định dạng `{ success: false, message, errors? }`.

### Bước 3: Xác thực Gmail OTP, Đăng nhập & Phân quyền
- Cài đặt `utils/password.js` (`bcrypt`), `utils/jwt.js` (`jsonwebtoken`) và `utils/mailer.js` (`nodemailer`).
- Triển khai `auth.*` và `user.repository.js`:
  - `register`: kiểm tra trùng email không phân biệt hoa/thường (`409`), tạo OTP 6 số (dùng `crypto.randomInt`), gửi qua Gmail SMTP hoặc tự chuyển sang **Dev OTP Fallback** nếu chưa cấu hình SMTP trong `.env`.
  - `verifyEmail` & `resendVerification`: kiểm tra mã OTP và hạn sử dụng trước khi mở khóa `is_verified = true` và cấp JWT token.
  - `login`: hỗ trợ đăng nhập bằng Email hoặc Số điện thoại; chặn tài khoản chưa verify (`403`).
- Xây dựng 2 middleware dùng chung:
  - `verifyToken` (`auth.middleware.js`): xác thực Bearer Token, truy vấn lại user từ DB và gắn `req.user = { id, role }`.
  - `requireRole(...roles)` (`role.middleware.js`): kiểm tra vai trò và trả về `403 Forbidden` nếu không đủ quyền.

### Bước 4: Nghiệp vụ User, Chủ trọ & Quản trị (Admin)
- **User (`user.*`):** cập nhật thông tin cá nhân và đổi mật khẩu (xác minh mật khẩu cũ trước khi lưu hash mới).
- **Landlord (`landlord.*`):** dùng SQL Transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) trong `landlord.repository.js` để tạo hồ sơ chủ trọ đồng thời nâng vai trò tài khoản lên `landlord`.
- **Admin (`admin.user.*`):**
  - Tìm kiếm, lọc vai trò, phân trang danh sách người dùng (`LEFT JOIN landlords`).
  - Đổi vai trò, xóa tài khoản, duyệt/hủy duyệt chủ trọ (`PATCH /api/admin/landlords/:id/verify`).
  - Từ chối đơn đăng ký chủ trọ (`DELETE /api/admin/landlords/:id/reject`): chạy transaction xóa hồ sơ `landlords` và trả vai trò về `user` mà vẫn giữ nguyên tài khoản.

### Bước 5: Nghiệp vụ Phòng trọ, Lưu tin, Ở ghép & AI
- **Phòng trọ (`room.*`):**
  - Tìm kiếm đa tiêu chí, lọc khoảng giá/diện tích/khu vực/trạng thái/tiện ích (`room_amenities`), sắp xếp, phân trang bằng truy vấn tham số hóa an toàn chống SQL Injection.
  - CRUD phòng trọ bảo vệ bằng `verifyToken` + `requireRole('landlord', 'admin')` và kiểm tra quyền sở hữu (`owner_id` hoặc `admin`).
  - Hỗ trợ validate số nguyên và số thập phân tối đa 2 chữ số (`decimal.validator.js`).
- **Lưu tin (`saved-room.*`):** Lưu/bỏ lưu và liệt kê phòng yêu thích của user hiện tại.
- **Ở ghép (`roommate.*`):** Đăng tin ở ghép (`has_room` / `seeking_room`), lọc, tìm kiếm và xóa tin của chính chủ.
- **AI (`ai.routes.js`):** Endpoint gọi Gemini API sinh mô tả phòng trọ (tùy chọn theo `GEMINI_API_KEY`).

### Bước 6: Xây dựng Frontend (`client/`)
- Cấu hình Vite React, `axiosClient.js` tự đính kèm JWT header và phát sự kiện `auth:unauthorized` khi gặp `401`.
- Quản lý phiên đăng nhập toàn cục bằng `AuthContext.jsx` và `useAuth.js`.
- Tách rõ **Trang chủ (`/`)** (Hero tìm kiếm nhanh, chip lối tắt giá/khu vực, 6 phòng mới nhất, 6 tin tìm bạn ở ghép mới nhất bấm mở popup chi tiết, thẻ ưu điểm) với **Danh sách trọ (`/tim-tro`)** (bộ lọc nâng cao đầy đủ + phân trang).
- Hoàn thiện các luồng giao diện: Đăng ký + nhập OTP 6 số, Đăng nhập, Hồ sơ cá nhân, Đăng ký chủ trọ, Đăng/Sửa/Quản lý phòng, Lưu phòng, Tìm bạn ở ghép, Trang quản trị (`/admin/users`) và trang lỗi (`403`, `404`).

### Bước 7: Kiểm thử & Đóng gói
- Lưu Postman Collection kiểm thử API trong `postman/`.
- Viết unit test bằng `node:test` trong `tests/` (`completion.test.js`, `day2.test.js`, `decimal-price-area.test.cjs`).
- Hoàn thiện cấu hình deploy (`render.yaml`, `client/vercel.json`) và bộ tài liệu (`README.md`, `FUNCTIONAL_SPECIFICATION.md`, `IMPLEMENTATION_GUIDE.md`).
