import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, PlusCircle, X } from 'lucide-react';
import roomApi from '../../api/room.api';
import { useAuth } from '../../hooks/useAuth';
import RoomCard from '../../components/rooms/RoomCard';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';

export default function HomePage({ isAdvancedPage = false }) {
  const { authNotice, clearAuthNotice } = useAuth();

  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState({ total_rooms: 0, available_rooms: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const res = await roomApi.getRooms({ page, limit: 12 });
      setRooms(res.data.rooms || []);
      setPagination(res.data.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 });
      if (res.data.stats) setStats(res.data.stats);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách phòng trọ');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return (
    <div>
      {authNotice && (
        <div
          className={`alert ${authNotice.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ justifyContent: 'space-between' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {authNotice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            {authNotice.message}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={clearAuthNotice}
            aria-label="Đóng thông báo"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="hero-header">
        <h1 className="hero-title">{isAdvancedPage ? 'Tìm trọ nâng cao' : 'Phòng trọ'}</h1>
        <p className="hero-subtitle">
          Tổng {stats.total_rooms.toLocaleString('vi-VN')} phòng trọ đã được tổng hợp trên Tiện Trọ (
          {stats.available_rooms.toLocaleString('vi-VN')} phòng đang còn trống)
        </p>

        {!isAdvancedPage && (
          <div className="hero-actions">
            <Link to="/dang-tin" className="btn btn-cta-soft">
              <PlusCircle size={16} />
              Đăng tin cho thuê
            </Link>
          </div>
        )}
      </section>

      {loading ? (
        <Loading message="Đang tải danh sách phòng trọ..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Chưa có phòng trọ nào"
          description="Hiện chưa có tin phòng trọ nào được đăng tải trên hệ thống."
        />
      ) : (
        <>
          <div className="rooms-grid">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>

          <div className="pagination" style={{ marginTop: 28 }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Hiển thị <strong>{rooms.length}</strong> /{' '}
              <strong>{pagination.total.toLocaleString('vi-VN')}</strong> phòng trọ — Trang{' '}
              <strong>{pagination.page}</strong>/{pagination.totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Trang trước
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Trang sau
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
