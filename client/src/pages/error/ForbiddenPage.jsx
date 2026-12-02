import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="state-box" style={{ maxWidth: 520, margin: '40px auto' }}>
      <ShieldAlert size={48} color="#dc2626" />
      <h2 style={{ margin: '12px 0 6px' }}>403 - Không có quyền truy cập</h2>
      <p>Bạn không có quyền xem trang này. Vui lòng quay lại trang chủ hoặc đổi tài khoản.</p>
      <Link to="/" className="btn btn-primary">
        Về trang chủ
      </Link>
    </div>
  );
}
