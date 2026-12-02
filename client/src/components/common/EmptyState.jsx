import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'Chưa có dữ liệu',
  description = 'Không tìm thấy kết quả phù hợp.',
  action = null,
}) {
  return (
    <div className="state-box">
      <Inbox size={36} color="#94a3b8" />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
