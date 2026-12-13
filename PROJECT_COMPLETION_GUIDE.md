# RoomieFinder – Bàn giao bản tích hợp

## Công nghệ và phạm vi

- React 18 + Vite; Express + Node.js 18+; PostgreSQL (đúng với source nhóm).
- Giữ nguyên Auth JWT, hồ sơ người dùng, đăng tin, chi tiết phòng, ở ghép và dữ liệu database có sẵn.
- Search/Filter/Sort + Pagination: từ bản Ngày 2.
- Saved Rooms: POST/GET/DELETE theo tài khoản đăng nhập; chống lưu trùng bằng UNIQUE(user_id,room_id).
- Room Management: danh sách tin của tôi; sửa toàn bộ thông tin; cập nhật trạng thái; xóa sau khi xác nhận.
- Tìm bạn ở ghép: thêm Search + lọc Đã có phòng/Đang tìm phòng.
- AI: mô tả tự động qua Gemini REST, chỉ hoạt động khi server có `GEMINI_API_KEY` hợp lệ.

## Chạy tại máy

1. Cài Node.js 18+ và PostgreSQL.
2. Tạo database, nhập file `database/RoomieFinderDB.sql` bằng psql hoặc pgAdmin. **Cảnh báo:** file có DROP TABLE và dữ liệu mẫu; KHÔNG chạy vào DB đang dùng thật.
3. Trong `server`, copy `.env.example` thành `.env` rồi cấu hình `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`.
4. Terminal tại `server`: `npm ci` và `npm run dev`.
5. Trong `client`, copy `.env.example` thành `.env`, cấu hình `VITE_API_URL=http://localhost:5000/api`.
6. Terminal tại `client`: `npm ci` và `npm run dev`.
7. Mở `http://localhost:5173` và thử `/tim-tro`, `/o-ghep`, `/saved-rooms`, `/my-rooms`.

**Chú ý:** Source ZIP không có thư mục `.git`. Nếu muốn Git commit/push, hãy dùng repo đã clone từ GitHub để tích hợp bản này, không tự zip đè lên `main` khi người khác đang làm.

## API mới

| Method | Endpoint | Quyền | Ghi chú |
| --- | --- | --- | --- |
| GET | /api/rooms/mine | JWT | Chỉ tin của chủ tài khoản |
| PUT | /api/rooms/:id | JWT + owner/admin | Body cùng schema với tạo phòng |
| PATCH | /api/rooms/:id/status | JWT + owner/admin | `{ "status": "rented" }` hoặc `available` |
| DELETE | /api/rooms/:id | JWT + owner/admin | Xóa thật, saved_rooms tự xóa theo ON DELETE CASCADE |
| GET | /api/saved-rooms | JWT | Phòng đã lưu của user hiện tại |
| POST | /api/saved-rooms/:roomId | JWT | Lưu tin, idempotent |
| DELETE | /api/saved-rooms/:roomId | JWT | Bỏ lưu, idempotent |
| POST | /api/ai/generate-description | JWT + landlord/admin | Tạo mô tả AI khi có key |
| GET | /api/roommates?keyword=...&postType=has_room | Public | Tìm kiếm và lọc loại tin |

## Phân quyền

- Khách: xem danh sách, lọc, xem chi tiết, xem tin ở ghép. Chọn “Lưu tin” sẽ chuyển đến đăng nhập.
- Tài khoản User: lưu/bỏ lưu và xem danh sách yêu thích.
- Landlord: tạo và quản lý chính các tin do mình sở hữu, tạo mô tả AI.
- Admin: có thể chỉnh sửa/xóa tin của người khác theo API, vẫn cần JWT và xác thực quyền.
- Server so sánh `owner_id` với user id lấy từ JWT; không nhận owner id từ client.

## Kiểm thử quan trọng

- `node tests/day2.test.js` – test lọc, sắp xếp và validation bằng mock.
- `node tests/completion.test.js` – test quyền sửa/xóa, cập nhật trạng thái và saved room repository mock.
- Login user A, lưu tin X → trang yêu thích thấy X; login user B → không thấy tin lưu của A.
- Landlord A sửa/xóa tin của landlord B → 403; admin thử cập nhật tin → thành công.
- Thử cập nhật trạng thái `available` ↔ `rented` và quay lại danh sách.
- AI thiếu key trả 503 có thông báo; user vẫn tự gõ mô tả được.
- Tắt Backend khi đang tìm kiếm, UI có thông báo lỗi.

## Deploy (cần thực hiện trên tài khoản của nhóm)

1. Tạo PostgreSQL có thể truy cập từ backend. Import schema vào database mới, không nhập vào database production đã có dữ liệu.
2. Render: chọn `render.yaml` ở gốc, cấu hình `DATABASE_URL`, `CLIENT_URL`, `JWT_SECRET`; `GEMINI_API_KEY` chỉ nếu dùng AI. Kiểm tra `/api/health`.
3. Vercel: import repository, Root Directory `client`, build command `npm run build`, output directory `dist`.
4. Vercel environment: `VITE_API_URL=https://<backend-host>/api`, redeploy sau khi sửa env.
5. Render environment: `CLIENT_URL=https://<frontend-host>` để CORS hoạt động; restart backend.
6. Kiểm tra Login, Search, Saved Rooms, Edit, Status, Delete và reload route React trực tiếp.
7. Không commit `.env`, không đặt AI key ở frontend. Không công bố URL deploy nếu chưa kiểm tra hoạt động.

## Hạn chế và cần đồng bộ nhóm

- Chưa deploy public: cần tài khoản hosting và thông tin PostgreSQL thật.
- AI không thể hoạt động nếu thiếu key hoặc quota Gemini.
- Chưa có kiểm thử end-to-end trên Postgres thật/Browser; các unit test mock không thay thế kiểm thử này.
- Trang quản lý phòng hiện thực hiện hard delete, nhóm cần thống nhất có chuyển soft delete/approval workflow hay không.
- Room images giữ cơ chế ảnh mẫu của source nhóm, chưa có luồng upload ảnh thật.
- Đề thầy có thể ưu tiên SQL Server, nhưng source hiện tại dùng PostgreSQL; không tự ý đổi DB khi nhóm chưa thống nhất.
