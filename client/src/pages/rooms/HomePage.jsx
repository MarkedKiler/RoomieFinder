import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import roomApi from '../../api/room.api';
import savedRoomApi from '../../api/savedRoom.api';
import { useAuth } from '../../hooks/useAuth';
import RoomCard from '../../components/rooms/RoomCard';
import RoomSearchFilters from '../../components/rooms/RoomSearchFilters';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';

const initialFilters = {
  keyword: '', district: '', priceRange: '', areaRange: '',
  status: '', amenities: [], sort: 'newest',
};

function buildParams(filters, page) {
  const params = { page, limit: 12, sort: filters.sort };
  if (filters.keyword) params.keyword = filters.keyword;
  if (filters.district) params.district = filters.district;
  if (filters.status) params.status = filters.status;
  if (filters.amenities.length) params.amenities = filters.amenities.join(',');
  if (filters.priceRange) {
    const [min, max] = filters.priceRange.split('-');
    if (min) params.minPrice = min;
    if (max) params.maxPrice = max;
  }
  if (filters.areaRange) {
    const [min, max] = filters.areaRange.split('-');
    if (min) params.minArea = min;
    if (max) params.maxArea = max;
  }
  return params;
}

export default function HomePage({ isAdvancedPage = false }) {
  const { authNotice, clearAuthNotice, isAuthenticated } = useAuth();
  const [savedIds,setSavedIds] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState({ total_rooms: 0, available_rooms: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(initialFilters);
  const [filterOptions, setFilterOptions] = useState({ districts: [], amenities: [] });
  const [filterError, setFilterError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const fetchRooms = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const res = await roomApi.getRooms(buildParams(filters, page));
      if (requestId.current !== currentRequest) return;
      setRooms(res.data.rooms || []);
      setPagination(res.data.pagination || { page, limit: 12, total: 0, totalPages: 1 });
      if (res.data.stats) setStats(res.data.stats);
    } catch (err) {
      if (requestId.current === currentRequest) setError(err.message || 'Không thể tải danh sách phòng trọ');
    } finally {
      if (requestId.current === currentRequest) setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchRooms();
    return () => { requestId.current += 1; };
  }, [fetchRooms]);

  useEffect(() => {
    let active = true;
    roomApi.getFilters()
      .then((res) => { if (active) setFilterOptions(res.data || { districts: [], amenities: [] }); })
      .catch((err) => { if (active) setFilterError(err.message || 'Không tải được danh sách khu vực và tiện ích'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) { setSavedIds([]); return undefined; }
    savedRoomApi.list().then(res => {if(active) setSavedIds((res.data||[]).map(x=>x.id));})
      .catch(()=>{if(active)setSavedIds([]);});
    return ()=>{active=false;};
  },[isAuthenticated]);

  const applyFilters = (next) => {
    setPage(1);
    setFilters({ ...next, amenities: [...next.amenities] });
  };

  return (
    <div>
      {authNotice && (
        <div className={`alert ${authNotice.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ justifyContent: 'space-between' }}>
          <span>{authNotice.message}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={clearAuthNotice}>Đóng</button>
        </div>
      )}
      <section className="hero-header">
        <h1 className="hero-title">{isAdvancedPage ? 'Tìm trọ nâng cao' : 'Phòng trọ'}</h1>
        <p className="hero-subtitle">
          Tổng {stats.total_rooms.toLocaleString('vi-VN')} phòng trọ
          ({stats.available_rooms.toLocaleString('vi-VN')} phòng đang còn trống)
        </p>
        {!isAdvancedPage && (
          <div className="hero-actions">
            <Link to="/dang-tin" className="btn btn-cta-soft">Đăng tin cho thuê</Link>
          </div>
        )}
      </section>
      <RoomSearchFilters
        filters={filters} onApply={applyFilters} filterOptions={filterOptions}
        filterError={filterError} isAdvancedPage={isAdvancedPage}
      />
      <p className="room-result-count" role="status">
        {loading ? 'Đang tìm phòng...' : error ? '' : `Kết quả phù hợp: ${pagination.total.toLocaleString('vi-VN')} phòng trọ`}
      </p>
      {loading ? (
        <Loading message="Đang tải danh sách phòng trọ..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState title="Không tìm thấy phòng phù hợp" description="Hãy thử thay đổi từ khóa hoặc bộ lọc." />
      ) : (
        <>
          <div className="rooms-grid">
            {rooms.map((room) => <RoomCard key={room.id} room={room} initialSaved={savedIds.includes(room.id)} onSavedChange={saved=>setSavedIds(current=>saved?[...new Set([...current,room.id])]:current.filter(id=>id!==room.id))} />)}
          </div>
          <div className="pagination" style={{ marginTop: 28 }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Hiển thị <strong>{rooms.length}</strong> / <strong>{pagination.total.toLocaleString('vi-VN')}</strong> phòng trọ — Trang <strong>{pagination.page}</strong>/{pagination.totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1}
                onClick={() => { setPage((p) => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Trang trước</button>
              <button type="button" className="btn btn-outline btn-sm" disabled={page >= pagination.totalPages}
                onClick={() => { setPage((p) => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Trang sau</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
