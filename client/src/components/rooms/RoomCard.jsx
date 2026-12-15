import { formatArea } from '../../utils/decimalValues';
import { Link } from 'react-router-dom';
import SaveRoomButton from './SaveRoomButton';
import { Award, MapPin, Maximize2 } from 'lucide-react';
import { formatPrice, formatPricePerPerson, getRoomPhoto } from '../../utils/roomHelpers';

export default function RoomCard({ room, showSplitPrice = false, allowSave = true, initialSaved = false, onSavedChange }) {
  const amenities = Array.isArray(room.amenities) ? room.amenities : [];
  const visibleAmenities = amenities.slice(0, 3);
  const remainingCount = amenities.length - visibleAmenities.length;

  return (
    <article className="room-card room-card-with-action">
      <Link to={`/rooms/${room.id}`} className="room-card-clickable">
      <div className="room-card-media">
        <img
          src={getRoomPhoto(room.id)}
          alt={room.title}
          className="room-card-img"
          loading="lazy"
        />

        <div className="room-badges-top">
          <span
            className={room.status === 'available' ? 'room-badge-available' : 'room-badge-rented'}
          >
            {room.status === 'available'
              ? `Còn ${room.available_slots ?? 1} chỗ`
              : 'Đã thuê'}
          </span>

          {room.landlord_verified && (
            <span className="room-badge-vip">
              <Award size={12} />
              Đã xác thực
            </span>
          )}
        </div>

        <span className="room-metric-pill">
          <Maximize2 size={12} />
          {formatArea(room.area)} m²
        </span>
      </div>

      <div className="room-card-body">
        <h3 className="room-card-title" title={room.title}>
          {room.title}
        </h3>

        <div className="room-card-price-row">
          <span className="room-card-price">{formatPrice(room.price)}</span>
          {showSplitPrice && (
            <span className="room-card-subprice">~{formatPricePerPerson(room.price, 2)}</span>
          )}
        </div>

        <div className="room-card-location" title={room.address}>
          <MapPin size={14} style={{ flexShrink: 0 }} />
          <span>{room.district || room.address}</span>
        </div>

        {visibleAmenities.length > 0 && (
          <div className="room-card-tags">
            {visibleAmenities.map((item) => (
              <span key={item.id} className="room-tag">
                {item.name}
              </span>
            ))}
            {remainingCount > 0 && <span className="room-tag">+{remainingCount}</span>}
          </div>
        )}
      </div>
      </Link>
      {allowSave && <div className="room-card-action"><SaveRoomButton key={`${room.id}-${initialSaved}`} roomId={room.id} initialSaved={initialSaved} onChanged={onSavedChange}/></div>}
    </article>
  );
}
