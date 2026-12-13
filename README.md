# Roomie Finder

Nền tảng đăng tin tìm phòng trọ và bạn ở ghép.

## Công nghệ sử dụng

- **Frontend:** React (Vite), React Router v6, Axios, Lucide React
- **Backend:** Node.js, Express.js, Express Validator, JWT, Bcrypt
- **Database:** PostgreSQL

---

## Hướng dẫn cài đặt & chạy dự án

### 1. Chuẩn bị Database (PostgreSQL)

1. Tạo một database mới trong PostgreSQL.
2. Chạy file `database/RoomieFinderDB.sql` vào database vừa tạo để khởi tạo bảng và dữ liệu mẫu.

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
```

Hash lại mật khẩu mặc định (`123456`) cho toàn bộ tài khoản mẫu trong DB:

```bash
npm run seed:reset-passwords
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

---

## Auth & Phân quyền

### 1. Tài khoản test mẫu (mật khẩu mặc định: `123456`)

| Vai trò | Email mẫu | Quyền hạn chính |
|---|---|---|
| `admin` | `user001@roomfinder.vn` | Quản lý người dùng, phân quyền, duyệt hồ sơ chủ trọ, kiểm duyệt |
| `landlord` | `user002@roomfinder.vn` – `user051@roomfinder.vn` | Quản lý hồ sơ chủ trọ, đăng/sửa/xóa tin phòng |
| `user` | `user052@roomfinder.vn` – `user100@roomfinder.vn` | Xem/tìm phòng, lưu tin, quản lý hồ sơ cá nhân, đăng ký làm chủ trọ |

### 2. Cơ chế xác thực (JWT)

- Mật khẩu được hash bằng `bcrypt` (10 salt rounds) trước khi lưu vào PostgreSQL (`users.password_hash`).
- Khi đăng ký (`POST /api/auth/register`) hoặc đăng nhập (`POST /api/auth/login`), server trả về JWT token chứa `{ id, role }`.
- Client lưu token trong `localStorage` và tự động đính kèm header `Authorization: Bearer <token>` qua Axios interceptor (`client/src/api/axiosClient.js`).
- Nếu token hết hạn hoặc không hợp lệ (`401 Unauthorized`), client tự xóa token và đưa về trạng thái chưa đăng nhập.

### 3. Phân quyền Backend (Middlewares)

- `verifyToken` (`server/src/middlewares/auth.middleware.js`): kiểm tra JWT hợp lệ, truy vấn lại user hiện tại từ PostgreSQL và gắn `req.user = { id, role }`.
- `requireRole(...allowedRoles)` (`server/src/middlewares/role.middleware.js`): kiểm tra `req.user.role` có nằm trong danh sách vai trò được phép hay không; nếu không sẽ trả về `403 Forbidden`.
- Ví dụ sử dụng trong route:
  ```js
  router.post('/', verifyToken, requireRole('landlord', 'admin'), controller.create);
  ```

### 4. Phân quyền Frontend (Route Guards)

- `ProtectedRoute` (`client/src/routes/ProtectedRoute.jsx`): chặn người dùng chưa đăng nhập truy cập các trang cá nhân (`/profile`, `/landlord-profile`), chuyển hướng về `/login`.
- `RoleRoute` (`client/src/routes/RoleRoute.jsx`): chặn người dùng không đủ vai trò (ví dụ `user` hoặc `landlord` truy cập `/admin/users`), chuyển hướng về trang `/403`.

### 5. Danh sách API Auth, User, Landlord & Admin

| Nhóm | Method & Endpoint | Quyền truy cập | Mô tả |
|---|---|---|---|
| Auth | `POST /api/auth/register` | Public | Đăng ký tài khoản mới (mặc định role `user`) |
| Auth | `POST /api/auth/login` | Public | Đăng nhập, nhận JWT token |
| Auth | `GET /api/auth/me` | Đã đăng nhập | Lấy thông tin người dùng hiện tại |
| User | `PATCH /api/users/me` | Đã đăng nhập | Cập nhật họ tên, SĐT, avatar URL |
| User | `PATCH /api/users/me/password` | Đã đăng nhập | Đổi mật khẩu |
| Landlord | `POST /api/landlords` | Đã đăng nhập | Đăng ký hồ sơ chủ trọ & nâng role lên `landlord` |
| Landlord | `GET /api/landlords/me` | `landlord`, `admin` | Xem hồ sơ chủ trọ của bản thân |
| Landlord | `PUT /api/landlords/me` | `landlord`, `admin` | Cập nhật hồ sơ chủ trọ của bản thân |
| Admin | `GET /api/admin/users` | `admin` | Danh sách user (tìm kiếm, lọc role, phân trang) |
| Admin | `PATCH /api/admin/users/:id/role` | `admin` | Thay đổi vai trò của user |
| Admin | `DELETE /api/admin/users/:id` | `admin` | Xóa tài khoản user |
| Admin | `PATCH /api/admin/landlords/:id/verify` | `admin` | Xác minh / hủy xác minh hồ sơ chủ trọ |

### 6. Format lỗi thống nhất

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

## Bổ sung: tìm kiếm, phòng đã lưu và quản lý tin (bản tích hợp)

Phần mở rộng gồm tìm kiếm/lọc/sắp xếp và phân trang phòng, trang `/saved-rooms`, trang `/my-rooms`, sửa tin `/rooms/:id/edit`, cập nhật trạng thái, xóa tin, tìm kiếm tin ở ghép, và công cụ tạo mô tả AI ở form đăng tin.

Xem **[PROJECT_COMPLETION_GUIDE.md](./PROJECT_COMPLETION_GUIDE.md)** để biết endpoint, phân quyền, cách cấu hình PostgreSQL, biến môi trường, kiểm thử và deploy. AI tùy chọn, không chặn việc đăng tin nếu thiếu khóa.

Các nút chức năng bổ sung đều có tên rõ ràng như Lưu tin, Bỏ lưu, Edit, Save, Delete, Đánh dấu đã thuê và Xóa lọc.
