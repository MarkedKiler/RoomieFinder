export default function Loading({ message = 'Đang tải dữ liệu...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p style={{ marginBottom: 0 }}>{message}</p>
    </div>
  );
}
