import { formatArea } from '../../utils/decimalValues';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Clock,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import roomApi from '../../api/room.api';
import SaveRoomButton from '../../components/rooms/SaveRoomButton';
import savedRoomApi from '../../api/savedRoom.api';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice, getRoomPhoto } from '../../utils/roomHelpers';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import CommentSection from '../../components/common/CommentSection';

export default function RoomDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [isSaved,setIsSaved] = useState(false);
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await roomApi.getRoomById(id);
      setRoom(res.data);
    } catch (err) {
      setError(err.message || 'Không thể tải thông tin phòng trọ');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);
  useEffect(()=>{
    let active=true;
    if(!isAuthenticated){setIsSaved(false);return undefined;}
    savedRoomApi.list().then(r=>{if(active)setIsSaved((r.data||[]).some(x=>String(x.id)===String(id)));}).catch(()=>{});
    return ()=>{active=false;};
  },[isAuthenticated,id]);

  // Favorite status is per-user and never exposed to visitors.
  // The room itself remains public.
  if (loading) {
    return <Loading message="Đang tải chi tiết phòng trọ..." />;
  }

  if (error || !room) {
    return (
      <ErrorState
        title="Không tìm thấy phòng trọ"
        message={error || 'Tin đăng không tồn tại hoặc đã bị xóa.'}
        onRetry={fetchDetail}
      />
    );
  }

  const amenities = Array.isArray(room.amenities) ? room.amenities : [];
  const contactName = room.landlord_name || room.owner_name || 'Chủ trọ Tiện Trọ';
  const contactPhone = room.landlord_phone || room.owner_phone || 'Chưa cập nhật';

  return (
    <div>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        style={{ marginBottom: 18 }}
        onClick={() => navigate(-1)}
      >
        <ArrowLeft size={15} />
        Quay lại
      </button>

      <div className="room-detail-grid">
        <div className="card">
          <img src={getRoomPhoto(room.id)} alt={room.title} className="room-detail-hero" />

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18 }}>
            <span
              className={room.status === 'available' ? 'room-badge-available' : 'room-badge-rented'}
            >
              {room.status === 'available'
                ? `Còn trống (${room.available_slots ?? 1} chỗ)`
                : 'Đã thuê (0 chỗ)'}
            </span>
            {room.landlord_verified && (
              <span className="room-badge-vip">
                <Award size={12} />
                Chủ trọ đã xác thực
              </span>
            )}
          </div>

          <div style={{marginTop:12}}><SaveRoomButton key={`${room.id}-${isSaved}`} roomId={room.id} initialSaved={isSaved} onChanged={setIsSaved}/></div>
          <h1 style={{ margin: '12px 0 8px', fontSize: '1.55rem', lineHeight: 1.3 }}>
            {room.title}
          </h1>

          <div className="room-card-location" style={{ fontSize: '0.94rem' }}>
            <MapPin size={16} style={{ flexShrink: 0, color: 'var(--primary)' }} />
            <span style={{ whiteSpace: 'normal' }}>{room.address}</span>
          </div>

          <div className="detail-stat-grid">
            <div className="detail-stat">
              <div className="detail-stat-label">Giá thuê</div>
              <div className="detail-stat-value" style={{ color: 'var(--primary)' }}>
                {formatPrice(room.price)}
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">Diện tích</div>
              <div className="detail-stat-value">
                <Maximize2 size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                {formatArea(room.area)} m²
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">Chỗ trống</div>
              <div className="detail-stat-value">
                {room.status === 'available' ? `${room.available_slots ?? 1} chỗ` : '0 chỗ (Đã thuê)'}
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">Khu vực</div>
              <div className="detail-stat-value" style={{ fontSize: '0.95rem' }}>
                {room.district || 'Chưa cập nhật'}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem' }}>Mô tả chi tiết</h3>
            <p style={{ margin: 0, color: '#374151', whiteSpace: 'pre-line' }}>
              {room.description || 'Chủ trọ chưa thêm mô tả chi tiết cho phòng này.'}
            </p>
          </div>

          <div style={{ marginTop: 24 }}>
            <h3
              style={{
                margin: '0 0 12px',
                fontSize: '1.05rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={17} color="var(--primary)" />
              Tiện ích phòng ({amenities.length})
            </h3>
            {amenities.length > 0 ? (
              <div className="amenity-chips">
                {amenities.map((item) => (
                  <span key={item.id} className="room-tag" style={{ padding: '6px 12px', fontSize: '0.86rem' }}>
                    {item.name}
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Chưa cập nhật danh sách tiện ích.
              </p>
            )}
          </div>

          <CommentSection targetType="room" targetId={room.id} />
        </div>

        <aside className="card" style={{ position: 'sticky', top: 88 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem' }}>Thông tin liên hệ chủ trọ</h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <img
              src={
                room.owner_avatar ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${room.owner_id || 'landlord'}`
              }
              alt={contactName}
              className="avatar-md"
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>{contactName}</div>
              <span
                className={`badge ${room.landlord_verified ? 'badge-verified' : 'badge-pending'}`}
                style={{ marginTop: 4 }}
              >
                {room.landlord_verified ? 'Chủ trọ đã xác thực' : 'Chủ trọ Tiện Trọ'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.92rem' }}>
              <Phone size={16} color="var(--primary)" />
              <strong>{contactPhone}</strong>
            </div>

            {room.landlord_contact_hours && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                <Clock size={16} />
                <span>Giờ liên hệ: {room.landlord_contact_hours}</span>
              </div>
            )}

            {room.landlord_zalo && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                <MessageCircle size={16} />
                <span style={{ wordBreak: 'break-all' }}>{room.landlord_zalo}</span>
              </div>
            )}
          </div>

          {contactPhone !== 'Chưa cập nhật' && (
            <a href={`tel:${contactPhone}`} className="btn btn-primary btn-full">
              <Phone size={16} />
              Gọi ngay: {contactPhone}
            </a>
          )}

          <Link to="/" className="btn btn-outline btn-full" style={{ marginTop: 10 }}>
            Xem thêm phòng trọ khác
          </Link>
        </aside>
      </div>
    </div>
  );
}
