import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="state-box" style={{ maxWidth: 520, margin: '40px auto' }}>
      <FileQuestion size={48} color="#64748b" />
      <h2 style={{ margin: '12px 0 6px' }}>404 - Không tìm thấy trang</h2>
      <p>Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.</p>
      <Link to="/" className="btn btn-primary">
        Về trang chủ
      </Link>
    </div>
  );
}
