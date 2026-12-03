# IMPLEMENTATION GUIDE — ROOMIE FINDER

Tài liệu này mô tả kiến trúc kỹ thuật và các bước xây dựng hệ thống **Roomie Finder** theo từng giai đoạn.

---

## 1. Kiến trúc & Cấu trúc thư mục

Hệ thống được tách thành 3 phần chính:

```text
roomie-finder/
├── database/                # Script SQL & sơ đồ ERD
├── postman/                 # Postman Collection kiểm thử API
├── server/                  # Backend REST API (Node.js + Express + pg)
│   ├── scripts/             # Script tiện ích (reset mật khẩu seed)
│   └── src/
│       ├── config/          # Biến môi trường (env.js) & PostgreSQL Pool (db.js)
│       ├── controllers/     # Nhận request, gọi service, trả JSON response
│       ├── middlewares/     # auth, role, validate, error handling
│       ├── repositories/    # Truy vấn SQL trực tiếp tới PostgreSQL
│       ├── routes/          # Định nghĩa endpoint và gắn middleware
│       ├── services/        # Xử lý logic nghiệp vụ
│       ├── utils/           # ApiError, asyncHandler, jwt, password
│       └── validators/      # Rule kiểm tra dữ liệu đầu vào (express-validator)
└── client/                  # Frontend SPA (React + Vite)
    └── src/
        ├── api/             # Axios instance & các module gọi API
        ├── components/      # Component dùng chung (Navbar, Loading, EmptyState, ErrorState)
        ├── context/         # AuthContext quản lý trạng thái đăng nhập
        ├── hooks/           # Custom hook (useAuth)
        ├── layouts/         # MainLayout, AdminLayout
        ├── pages/           # Các trang Auth, Profile, Landlord, Admin, Error
        └── routes/          # AppRouter, ProtectedRoute, RoleRoute
```

---

## 2. Các bước triển khai đã thực hiện

### Bước 1: Thiết kế Database & Dữ liệu mẫu
- Xây dựng file `database/RoomieFinderDB.sql` trên PostgreSQL gồm các bảng: `users`, `landlords`, `rooms`, `amenities`, `room_amenities`, `saved_rooms` với khóa chính, khóa ngoại (`ON DELETE CASCADE` / `SET NULL`) và ràng buộc `CHECK`.
- Viết script `server/scripts/reset-seed-passwords.js` dùng `bcrypt` (10 salt rounds) để chuẩn hóa mật khẩu đăng nhập (`123456`) cho toàn bộ 100 tài khoản mẫu.

### Bước 2: Xây dựng bộ khung Backend (`server/`)
- Cấu hình Express với `cors`, `helmet`, `morgan`, JSON parser và kết nối PostgreSQL qua `pg.Pool` (`server/src/config/db.js`).
- Tạo lớp `ApiError`, wrapper `asyncHandler`, middleware `validate.middleware.js` và `error.middleware.js` để chuẩn hóa toàn bộ response lỗi theo định dạng:
  ```json
  {
    "success": false,
    "message": "Thông báo lỗi",
    "errors": [{ "field": "...", "message": "..." }]
  }
  ```

### Bước 3: Xác thực & Phân quyền (Auth + Middlewares)
- Cài đặt `utils/password.js` (hash/compare `bcrypt`) và `utils/jwt.js` (sign/verify JWT).
- Triển khai `auth.repository.js` / `user.repository.js`, `auth.service.js`, `auth.controller.js`, `auth.routes.js` cho `register`, `login`, `me`.
- Xây dựng 2 middleware dùng chung cho cả nhóm:
  - `verifyToken` (`auth.middleware.js`): xác thực Bearer Token, truy vấn lại user từ DB và gắn `req.user = { id, role }`.
  - `requireRole(...roles)` (`role.middleware.js`): kiểm tra vai trò và trả về `403 Forbidden` nếu không đủ quyền.

### Bước 4: Nghiệp vụ User, Chủ trọ & Admin
- **User (`user.*`):** cập nhật thông tin cá nhân và đổi mật khẩu (xác minh mật khẩu cũ trước khi cập nhật hash mới).
- **Landlord (`landlord.*`):** dùng SQL Transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) trong `landlord.repository.js` để tạo hồ sơ chủ trọ đồng thời nâng vai trò tài khoản lên `landlord`.
- **Admin (`admin.user.*`):** phân trang + tìm kiếm + lọc người dùng (`LEFT JOIN landlords`), đổi vai trò, xóa user và xác minh chủ trọ.

### Bước 5: Xây dựng Frontend (`client/`)
- Khởi tạo Vite React, cấu hình `axiosClient.js` tự đính kèm JWT header và lắng nghe `401` để xóa phiên hết hạn.
- Quản lý phiên đăng nhập toàn cục bằng `AuthContext.jsx` và `useAuth.js`.
- Tạo 3 component trạng thái dùng chung (`Loading.jsx`, `EmptyState.jsx`, `ErrorState.jsx`) và 2 layout (`MainLayout.jsx`, `AdminLayout.jsx`).
- Thiết lập điều hướng và bảo vệ route (`ProtectedRoute`, `RoleRoute`) cùng các trang `LoginPage`, `RegisterPage`, `ProfilePage`, `BecomeLandlordPage`, `AdminUsersPage`, `ForbiddenPage`, `NotFoundPage`.

### Bước 6: Kiểm thử & Tài liệu hóa
- Kiểm thử toàn bộ endpoint Auth, User, Landlord, Admin bằng Postman (bao gồm các case `200/201`, `400`, `401`, `403`, `404`, `409`) và lưu collection vào `postman/`.
- Hoàn thiện hướng dẫn cài đặt và đặc tả phân quyền trong `README.md`.

---

## 3. Quy ước tích hợp cho các module tiếp theo

Để các thành viên phát triển tiếp phần **Phòng trọ (`rooms`)**, **Tiện ích (`amenities`)** và **Lưu tin (`saved_rooms`)** không bị xung đột:

1. **Bảo vệ route Backend:**
   ```js
   const { verifyToken } = require('../middlewares/auth.middleware');
   const { requireRole } = require('../middlewares/role.middleware');

   router.post('/', verifyToken, requireRole('landlord', 'admin'), roomController.create);
   ```
2. **Thông tin người dùng trong Controller:** đọc từ `req.user` (`{ id, role }`).
3. **Gắn route mới:** thêm 1 dòng `router.use('/rooms', require('./room.routes'))` vào `server/src/routes/index.js`.
4. **Giao diện Frontend:** tái sử dụng `Loading`, `EmptyState`, `ErrorState` trong `client/src/components/common/` và gắn route mới vào `client/src/routes/AppRouter.jsx`.
