# FUNCTIONAL SPECIFICATION — ROOMIE FINDER

## 1. Giới thiệu tổng quan

**Roomie Finder** là nền tảng web hỗ trợ sinh viên và người đi làm tìm kiếm phòng trọ, tìm bạn ở ghép và giúp chủ trọ đăng tin, quản lý phòng cho thuê một cách trực quan, minh bạch.

- **Stack công nghệ:** React (Vite) + Node.js (Express) + PostgreSQL.
- **Trạng thái hiện tại:** Đã hoàn thành toàn bộ phần **Database, Bộ khung hệ thống, Xác thực (Auth), Phân quyền, Quản lý Hồ sơ, Chủ trọ và Quản trị người dùng (Admin)**. Các chức năng về **Phòng trọ (CRUD, Tìm kiếm/Lọc, Lưu tin, AI)** đang trong lộ trình hoàn thiện tiếp theo.

---

## 2. Vai trò người dùng & Phân quyền

Hệ thống hỗ trợ 3 vai trò chính (lưu tại `users.role`):

| Vai trò | Mô tả | Quyền hạn chính |
|---|---|---|
| `user` | Người tìm phòng (mặc định khi đăng ký) | Quản lý hồ sơ cá nhân, đổi mật khẩu, đăng ký làm chủ trọ, xem/tìm kiếm và lưu tin phòng trọ |
| `landlord` | Chủ trọ (sau khi đăng ký hồ sơ `landlords`) | Toàn bộ quyền của `user` + quản lý hồ sơ chủ trọ, đăng/sửa/xóa và cập nhật trạng thái phòng trọ của mình |
| `admin` | Quản trị viên | Quản lý danh sách người dùng, thay đổi vai trò, xóa tài khoản, xác minh (`is_verified`) hồ sơ chủ trọ, kiểm duyệt tin đăng |

---

## 3. Đặc tả chức năng

### 3.1. Nhóm chức năng đã hoàn thành

#### A. Xác thực tài khoản (Authentication)
- **Đăng ký (`POST /api/auth/register`):**
  - Nhập họ tên, email, mật khẩu (tối thiểu 6 ký tự), số điện thoại (tùy chọn).
  - Kiểm tra trùng email (`409 Conflict`), validate dữ liệu ở cả Frontend và Backend.
  - Mật khẩu được hash bằng `bcrypt` trước khi lưu DB; tài khoản mới mặc định có vai trò `user`.
- **Đăng nhập (`POST /api/auth/login`):**
  - Xác thực email và mật khẩu bằng `bcrypt.compare`.
  - Trả về JWT token (chứa `{ id, role }`) và thông tin người dùng (ẩn `password_hash`).
- **Đăng xuất:** Xóa token khỏi `localStorage` ở Frontend và đưa về trang đăng nhập.
- **Phiên đăng nhập (`GET /api/auth/me`):** Tự động khôi phục thông tin người dùng khi tải lại trang nếu còn token hợp lệ; tự động đăng xuất khi gặp lỗi `401`.

#### B. Quản lý hồ sơ cá nhân (`/profile`)
- **Cập nhật thông tin (`PATCH /api/users/me`):** Cho phép đổi họ tên, số điện thoại, avatar URL (có xem trước ảnh đại diện).
- **Đổi mật khẩu (`PATCH /api/users/me/password`):** Yêu cầu nhập đúng mật khẩu hiện tại, mật khẩu mới tối thiểu 6 ký tự và khác mật khẩu cũ.

#### C. Đăng ký & Quản lý hồ sơ Chủ trọ (`/landlord-profile`)
- **Đăng ký làm chủ trọ (`POST /api/landlords`):**
  - Người dùng nhập tên hiển thị, số CCCD (9–12 chữ số, duy nhất), số điện thoại liên hệ, khung giờ liên hệ, Zalo/Messenger, địa chỉ.
  - Hệ thống sử dụng Database Transaction để tạo bản ghi trong bảng `landlords` và nâng `users.role` từ `user` lên `landlord`, đồng thời cấp JWT token mới.
- **Xem & cập nhật hồ sơ chủ trọ (`GET /api/landlords/me`, `PUT /api/landlords/me`):**
  - Chỉ cho phép vai trò `landlord` hoặc `admin`.
  - Hiển thị trạng thái xác minh (`Đã xác minh` / `Chờ Admin xác minh`).

#### D. Quản trị người dùng (`/admin/users`)
- Chỉ cho phép vai trò `admin` (chặn cả UI qua `RoleRoute` → `/403` và API qua `requireRole('admin')` → `403`).
- **Danh sách người dùng (`GET /api/admin/users`):** Hỗ trợ tìm kiếm theo tên/email, lọc theo vai trò (`user`, `landlord`, `admin`), phân trang và hiển thị đủ 4 trạng thái (`loading`, `empty`, `error`, `success`).
- **Thay đổi vai trò (`PATCH /api/admin/users/:id/role`):** Admin đổi vai trò của người dùng khác (chặn tự đổi vai trò chính mình).
- **Xác minh chủ trọ (`PATCH /api/admin/landlords/:id/verify`):** Admin duyệt hoặc hủy duyệt hồ sơ chủ trọ.
- **Xóa người dùng (`DELETE /api/admin/users/:id`):** Xóa tài khoản khỏi hệ thống (chặn tự xóa chính mình).

---

### 3.2. Nhóm chức năng đang phát triển (Lộ trình tiếp theo)

- **Quản lý Phòng trọ (Core CRUD — Thành viên 2):**
  - Chủ trọ (`landlord`) đăng tin phòng mới, chỉnh sửa, xóa và cập nhật trạng thái (`available` / `rented`).
  - Upload hình ảnh phòng trọ (Multer / Cloudinary).
  - Trang chi tiết phòng trọ hiển thị đầy đủ giá thuê, diện tích, địa chỉ, tiện ích (`amenities`) và thông tin liên hệ chủ trọ.
- **Tìm kiếm, Lọc, Lưu tin & AI (Thành viên 3):**
  - Trang danh sách phòng trọ tại `/` tích hợp tìm kiếm theo từ khóa, lọc theo quận/giá/diện tích/tiện ích, sắp xếp và phân trang.
  - Lưu/bỏ lưu phòng trọ quan tâm (`saved_rooms`).
  - Tích hợp AI (Gemini API) gợi ý viết mô tả phòng trọ tự động.
