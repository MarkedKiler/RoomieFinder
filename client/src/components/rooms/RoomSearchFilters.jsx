import { useEffect, useState } from 'react';

const priceRanges = [
  ['', 'Tất cả mức giá'], ['0-1999999', 'Dưới 2 triệu'],
  ['2000000-4000000', '2–4 triệu'], ['4000001-6000000', 'Trên 4–6 triệu'],
  ['6000000-', 'Trên 6 triệu'],
];
const areaRanges = [
  ['', 'Tất cả diện tích'], ['0-20', 'Dưới 20 m²'],
  ['20-30', '20–30 m²'], ['30-50', '30–50 m²'], ['50-', 'Trên 50 m²'],
];
const defaults = {
  keyword: '', district: '', priceRange: '', areaRange: '',
  status: '', amenities: [], sort: 'newest',
};

export default function RoomSearchFilters({ filters, onApply, filterOptions, filterError, isAdvancedPage }) {
  const [draft, setDraft] = useState(filters);
  const [expanded, setExpanded] = useState(isAdvancedPage);
  useEffect(() => setDraft(filters), [filters]);

  const update = (key, value) => setDraft((old) => ({ ...old, [key]: value }));
  const toggleAmenity = (id) => setDraft((old) => ({
    ...old,
    amenities: old.amenities.includes(id)
      ? old.amenities.filter((item) => item !== id)
      : [...old.amenities, id],
  }));
  const submit = (event) => { event.preventDefault(); onApply(draft); };
  const reset = () => { setDraft(defaults); onApply(defaults); };

  return (
    <form className="filter-box" onSubmit={submit} aria-label="Tìm kiếm và lọc phòng trọ">
      <label htmlFor="room-keyword" className="sr-only-room">Tìm kiếm phòng trọ</label>
      <input
        id="room-keyword" className="search-bar-input room-keyword" type="search"
        placeholder="Tìm theo tên phòng trọ, địa chỉ, khu vực..."
        value={draft.keyword} onChange={(event) => update('keyword', event.target.value)}
      />
      <div className="room-filter-toolbar">
        <label className="room-select-field">
          <span>Mức giá</span>
          <select className="filter-pill-select no-left-icon" value={draft.priceRange}
            onChange={(e) => update('priceRange', e.target.value)}>
            {priceRanges.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
          </select>
        </label>
        <label className="room-select-field">
          <span>Khu vực</span>
          <select className="filter-pill-select no-left-icon" value={draft.district}
            onChange={(e) => update('district', e.target.value)}>
            <option value="">Tất cả khu vực</option>
            {(filterOptions.districts || []).map((district) => (
              <option key={district} value={district}>{district}</option>
            ))}
          </select>
        </label>
        <button type="button" className="filter-pill-btn" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ẩn bộ lọc nâng cao' : 'Bộ lọc nâng cao'}
        </button>
        <label className="room-select-field room-sort-field">
          <span>Sắp xếp</span>
          <select className="filter-pill-select no-left-icon" value={draft.sort}
            onChange={(e) => { const next = { ...draft, sort: e.target.value }; setDraft(next); onApply(next); }}>
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
            <option value="area_asc">Diện tích tăng dần</option>
            <option value="area_desc">Diện tích giảm dần</option>
          </select>
        </label>
      </div>
      {expanded && (
        <div className="advanced-panel">
          <div className="advanced-panel-grid">
            <label className="room-select-field"><span>Diện tích</span>
              <select className="form-select" value={draft.areaRange}
                onChange={(e) => update('areaRange', e.target.value)}>
                {areaRanges.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
              </select>
            </label>
            <label className="room-select-field"><span>Trạng thái phòng</span>
              <select className="form-select" value={draft.status}
                onChange={(e) => update('status', e.target.value)}>
                <option value="">Tất cả trạng thái</option>
                <option value="available">Còn phòng</option>
                <option value="rented">Đã thuê</option>
              </select>
            </label>
          </div>
          <div className="room-amenity-label">Tiện ích phòng trọ</div>
          <div className="amenity-chips">
            {(filterOptions.amenities || []).map((amenity) => (
              <button type="button" key={amenity.id}
                aria-pressed={draft.amenities.includes(Number(amenity.id))}
                className={`amenity-chip ${draft.amenities.includes(Number(amenity.id)) ? 'selected' : ''}`}
                onClick={() => toggleAmenity(Number(amenity.id))}>
                {amenity.name}
              </button>
            ))}
          </div>
          {filterError && <p className="room-filter-error">{filterError}</p>}
        </div>
      )}
      <div className="room-filter-actions">
        <button className="btn btn-primary" type="submit">Tìm kiếm</button>
        <button className="btn btn-outline" type="button" onClick={reset}>Xóa bộ lọc</button>
      </div>
    </form>
  );
}
