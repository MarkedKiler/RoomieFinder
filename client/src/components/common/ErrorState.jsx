import { AlertCircle } from 'lucide-react';

export default function ErrorState({
  title = 'Đã xảy ra lỗi',
  message = 'Không thể tải dữ liệu. Vui lòng thử lại.',
  onRetry = null,
}) {
  return (
    <div className="state-box">
      <AlertCircle size={36} color="#dc2626" />
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
