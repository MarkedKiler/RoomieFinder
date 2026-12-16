import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, MapPin, Search, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react';
import roomApi from '../../api/room.api';
import roommateApi from '../../api/roommate.api';
import savedRoomApi from '../../api/savedRoom.api';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice, getRoomPhoto } from '../../utils/roomHelpers';
import RoomCard from '../../components/rooms/RoomCard';
import RoomSearchFilters from '../../components/rooms/RoomSearchFilters';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';

const initialFilters = {
  keyword: '', district: '', priceRange: '', areaRange: '',
  status: '', amenities: [], sort: 'newest',
};

const QUICK_PRICE_RANGES = [
  { label: 'Dưới 2 triệu', value: '0-2000000' },
  { label: '2 – 3.5 triệu', value: '2000000-3500000' },
  { label: '3.5 – 5 triệu', value: '3500000-5000000' },
];

function buildParams(filters, page, limit = 12) {
  const params = { page, limit, sort: filters.sort };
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [quickKeyword, setQuickKeyword] = useState('');
  const [savedIds, setSavedIds] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roommates, setRoommates] = useState([]);
  const [roommateTotal, setRoommateTotal] = useState(0);
  const [roommateLoading, setRoommateLoading] = useState(!isAdvancedPage);
  const [roommateError, setRoommateError] = useState('');
  const [stats, setStats] = useState({ total_rooms: 0, available_rooms: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(() =>
    isAdvancedPage
      ? {
          ...initialFilters,
          keyword: searchParams.get('keyword') || '',
          district: searchParams.get('district') || '',
          priceRange: searchParams.get('priceRange') || '',
        }
      : initialFilters
  );
  const [filterOptions, setFilterOptions] = useState({ districts: [], amenities: [] });
  const [filterError, setFilterError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const pageLimit = isAdvancedPage ? 12 : 6;

  const fetchRooms = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const res = await roomApi.getRooms(buildParams(filters, page, pageLimit));
      if (requestId.current !== currentRequest) return;
      setRooms(res.data.rooms || []);
      setPagination(res.data.pagination || { page, limit: pageLimit, total: 0, totalPages: 1 });
      if (res.data.stats) setStats(res.data.stats);
    } catch (err) {
      if (requestId.current === currentRequest) {
        setError(err.message || 'Không thể tải danh sách phòng trọ');
      }
    } finally {
      if (requestId.current === currentRequest) setLoading(false);
    }
  }, [page, filters, pageLimit]);

  useEffect(() => {
    fetchRooms();
    return () => { requestId.current += 1; };
  }, [fetchRooms]);

  const fetchLatestRoommates = useCallback(async () => {
    if (isAdvancedPage) return;
    try {
      setRoommateLoading(true);
      setRoommateError('');
      const res = await roommateApi.getPosts({ page: 1, limit: 6 });
      setRoommates(res.data?.posts || []);
      setRoommateTotal(res.data?.pagination?.total || 0);
    } catch (err) {
      setRoommateError(err.message || 'Không thể tải danh sách tìm bạn ở ghép');
    } finally {
      setRoommateLoading(false);
    }
  }, [isAdvancedPage]);

  useEffect(() => {
    fetchLatestRoommates();
  }, [fetchLatestRoommates]);

  useEffect(() => {
    let active = true;
    roomApi.getFilters()
      .then((res) => { if (active) setFilterOptions(res.data || { districts: [], amenities: [] }); })
      .catch((err) => {
        if (active) setFilterError(err.message || 'Không tải được danh sách khu vực và tiện ích');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) { setSavedIds([]); return undefined; }
    savedRoomApi.list()
      .then((res) => { if (active) setSavedIds((res.data || []).map((x) => x.id)); })
      .catch(() => { if (active) setSavedIds([]); });
    return () => { active = false; };
  }, [isAuthenticated]);

  const applyFilters = (next) => {
    setPage(1);
    setFilters({ ...next, amenities: [...next.amenities] });
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const cleaned = quickKeyword.trim();
    navigate(cleaned ? `/tim-tro?keyword=${encodeURIComponent(cleaned)}` : '/tim-tro');
  };

  const handleSavedChange = (roomId, saved) => {
    setSavedIds((current) =>
      saved ? [...new Set([...current, roomId])] : current.filter((id) => id !== roomId)
    );
  };

  if (!isAdvancedPage) {
    const popularDistricts = (filterOptions.districts || []).slice(0, 6);

    return (
      <div>
        {authNotice && (
          <div
            className={`alert ${authNotice.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ justifyContent: 'space-between' }}
          >
            <span>{authNotice.message}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={clearAuthNotice}>
              Đóng
            </button>
          </div>
        )}

        <section className="home-hero card">
          <div className="home-hero-badge">Nền tảng tìm phòng trọ & bạn ở ghép</div>
          <h1 className="hero-title">Tìm phòng trọ ưng ý, kết nối bạn ở ghép hợp gu</h1>
          <p className="hero-subtitle">
            Hiện có <strong>{stats.total_rooms.toLocaleString('vi-VN')}</strong> phòng trọ (
            <strong>{stats.available_rooms.toLocaleString('vi-VN')}</strong> phòng đang còn trống)
            với thông tin minh bạch, cập nhật liên tục.
          </p>

          <form className="home-quick-search" onSubmit={handleQuickSearch}>
            <div className="home-quick-input-wrap">
              <Search size={18} className="home-quick-icon" />
              <input
                type="text"
                className="form-input home-quick-input"
                placeholder="Nhập tên phòng, đường, quận/huyện muốn tìm..."
                value={quickKeyword}
                onChange={(e) => setQuickKeyword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Tìm kiếm
            </button>
          </form>

          <div className="hero-actions">
            <Link to="/tim-tro" className="btn btn-outline">
              <SlidersHorizontal size={16} />
              Khám phá danh sách trọ
            </Link>
            <Link to="/o-ghep" className="btn btn-outline">
              <Users size={16} />
              Tìm bạn ở ghép
            </Link>
            <Link to="/dang-tin" className="btn btn-cta-soft">
              Đăng tin cho thuê
            </Link>
          </div>
        </section>

        <section className="home-shortcuts">
          <div className="home-shortcut-group">
            <span className="home-shortcut-label">Mức giá phổ biến:</span>
            <div className="home-chips">
              {QUICK_PRICE_RANGES.map((item) => (
                <Link
                  key={item.value}
                  to={`/tim-tro?priceRange=${encodeURIComponent(item.value)}`}
                  className="home-chip"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {popularDistricts.length > 0 && (
            <div className="home-shortcut-group">
              <span className="home-shortcut-label">Khu vực nổi bật:</span>
              <div className="home-chips">
                {popularDistricts.map((district) => (
                  <Link
                    key={district}
                    to={`/tim-tro?district=${encodeURIComponent(district)}`}
                    className="home-chip"
                  >
                    <MapPin size={13} />
                    {district}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="home-section">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Phòng trọ mới đăng</h2>
              <p className="home-section-sub">Gợi ý 6 phòng mới nhất — dùng Danh sách trọ để lọc chi tiết hơn</p>
            </div>
            <Link to="/tim-tro" className="btn btn-outline btn-sm">
              Xem tất cả <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <Loading message="Đang tải phòng trọ mới nhất..." />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchRooms} />
          ) : rooms.length === 0 ? (
            <EmptyState title="Chưa có phòng trọ nào" description="Hãy quay lại sau nhé." />
          ) : (
            <>
              <div className="rooms-grid">
                {rooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    initialSaved={savedIds.includes(room.id)}
                    onSavedChange={(saved) => handleSavedChange(room.id, saved)}
                  />
                ))}
              </div>
              <div className="home-see-all">
                <Link to="/tim-tro" className="btn btn-primary">
                  Xem tất cả {stats.total_rooms.toLocaleString('vi-VN')} phòng trọ
                  <ArrowRight size={16} />
                </Link>
              </div>
            </>
          )}
        </section>

        <section className="home-section">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Tin tìm bạn ở ghép mới nhất</h2>
              <p className="home-section-sub">
                Gợi ý 6 tin ở ghép gần nhất — bấm vào tin để xem chi tiết và bình luận
              </p>
            </div>
            <Link to="/o-ghep" className="btn btn-outline btn-sm">
              Xem tất cả <ArrowRight size={15} />
            </Link>
          </div>

          {roommateLoading ? (
            <Loading message="Đang tải tin tìm bạn ở ghép..." />
          ) : roommateError ? (
            <ErrorState message={roommateError} onRetry={fetchLatestRoommates} />
          ) : roommates.length === 0 ? (
            <EmptyState
              title="Chưa có tin tìm bạn ở ghép nào"
              description="Hãy là người đầu tiên đăng tin ở ghép trên Tiện Trọ."
            />
          ) : (
            <>
              <div className="rooms-grid">
                {roommates.map((post) => {
                  const isHasRoom = post.post_type === 'has_room';
                  const photoSrc = post.image_url || getRoomPhoto(post.id + 3);
                  return (
                    <article key={post.id} className="room-card room-card-with-action">
                      <Link
                        to={`/o-ghep?postId=${post.id}`}
                        state={{ selectedPost: post }}
                        className="room-card-clickable"
                      >
                        <div className="room-card-media">
                          <img
                            src={photoSrc}
                            alt={post.title}
                            className="room-card-img"
                            loading="lazy"
                          />
                          <div className="room-badges-top">
                            <span
                              className={
                                isHasRoom ? 'room-badge-available' : 'room-badge-rented'
                              }
                            >
                              {isHasRoom ? 'Đã có phòng' : 'Đang tìm phòng'}
                            </span>
                          </div>
                        </div>
                        <div className="room-card-body">
                          <h3 className="room-card-title" title={post.title}>
                            {post.title}
                          </h3>
                          <p
                            className="room-card-address"
                            style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                          >
                            <MapPin size={13} style={{ flexShrink: 0 }} />
                            <span>{post.location}</span>
                          </p>
                          <div className="room-card-price-row">
                            <span className="room-card-price">
                              {formatPrice(post.price)}
                            </span>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                              {post.author_name}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })}
              </div>
              <div className="home-see-all">
                <Link to="/o-ghep" className="btn btn-primary">
                  Xem tất cả {roommateTotal > 0 ? `${roommateTotal.toLocaleString('vi-VN')} ` : ''}tin ở ghép
                  <ArrowRight size={16} />
                </Link>
              </div>
            </>
          )}
        </section>

        <section className="home-highlights">
          <div className="card home-highlight-card">
            <SlidersHorizontal size={22} color="#ea580c" />
            <h3>Tìm lọc chuyên sâu</h3>
            <p>Lọc theo khu vực, khoảng giá, diện tích, trạng thái và đầy đủ tiện ích phòng.</p>
          </div>
          <div className="card home-highlight-card">
            <ShieldCheck size={22} color="#ea580c" />
            <h3>Chủ trọ xác thực</h3>
            <p>Hồ sơ chủ trọ được kiểm duyệt rõ ràng, kết nối trực tiếp qua SĐT và Zalo.</p>
          </div>
          <div className="card home-highlight-card">
            <Users size={22} color="#ea580c" />
            <h3>Cộng đồng ở ghép</h3>
            <p>Đăng tin tìm bạn ở ghép theo ngân sách và thói quen sinh hoạt ngay trên Tiện Trọ.</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      {authNotice && (
        <div
          className={`alert ${authNotice.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ justifyContent: 'space-between' }}
        >
          <span>{authNotice.message}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={clearAuthNotice}>
            Đóng
          </button>
        </div>
      )}
      <section className="hero-header">
        <h1 className="hero-title">Danh sách trọ</h1>
        <p className="hero-subtitle">
          Tổng {stats.total_rooms.toLocaleString('vi-VN')} phòng trọ
          ({stats.available_rooms.toLocaleString('vi-VN')} phòng đang còn trống)
        </p>
      </section>
      <RoomSearchFilters
        filters={filters}
        onApply={applyFilters}
        filterOptions={filterOptions}
        filterError={filterError}
        isAdvancedPage={isAdvancedPage}
      />
      <p className="room-result-count" role="status">
        {loading
          ? 'Đang tìm phòng...'
          : error
            ? ''
            : `Kết quả phù hợp: ${pagination.total.toLocaleString('vi-VN')} phòng trọ`}
      </p>
      {loading ? (
        <Loading message="Đang tải danh sách phòng trọ..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Không tìm thấy phòng phù hợp"
          description="Hãy thử thay đổi từ khóa hoặc bộ lọc."
        />
      ) : (
        <>
          <div className="rooms-grid">
            {rooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                initialSaved={savedIds.includes(room.id)}
                onSavedChange={(saved) => handleSavedChange(room.id, saved)}
              />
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
