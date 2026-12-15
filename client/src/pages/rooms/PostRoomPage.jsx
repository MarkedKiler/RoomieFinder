import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  LogIn,
  PlusCircle,
  UserCheck,
} from 'lucide-react';
import roomApi from '../../api/room.api';
import { isValidDecimal } from '../../utils/decimalValues';
import aiApi from '../../api/ai.api';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';
import Loading from '../../components/common/Loading';

export default function PostRoomPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [filterOptions, setFilterOptions] = useState({ districts: [], amenities: [] });
  const [form, setForm] = useState({
    title: '',
    price: '',
    area: '',
    district: '',
    address: '',
    description: '',
    status: 'available',
    available_slots: '1',
    amenity_ids: [],
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const clearFeedback = useCallback(() => setFeedback({ type: '', message: '' }), []);
  useAutoDismiss(feedback.message, clearFeedback, 3000);

  useEffect(() => {
    roomApi
      .getFilters()
      .then((res) => setFilterOptions(res.data || { districts: [], amenities: [] }))
      .catch(() => {});
  }, []);

  if (authLoading) {
    return <Loading message="Đang kiểm tra tài khoản..." />;
  }

  if (!isAuthenticated) {
    return (
      <div className="state-box" style={{ maxWidth: 560, margin: '36px auto', padding: '44px 28px' }}>
        <LogIn size={44} color="var(--primary)" />
        <h3>Đăng nhập để đăng tin phòng trọ</h3>
        <p>
          Bạn cần đăng nhập tài khoản <strong>Chủ trọ</strong> trên Tiện Trọ để đăng tin và quản lý
          phòng cho thuê.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/login" state={{ from: { pathname: '/dang-tin' } }} className="btn btn-primary">
            Đăng nhập ngay
          </Link>
          <Link to="/register" className="btn btn-outline">
            Tạo tài khoản mới
          </Link>
        </div>
      </div>
    );
  }

  const canPost = user?.role === 'landlord' || user?.role === 'admin';

  if (!canPost) {
    return (
      <div className="state-box" style={{ maxWidth: 580, margin: '36px auto', padding: '44px 28px' }}>
        <UserCheck size={44} color="var(--primary)" />
        <h3>Nâng cấp lên tài khoản Chủ trọ để đăng tin</h3>
        <p>
          Tài khoản hiện tại của bạn đang là <strong>Người tìm trọ</strong>. Hoàn tất hồ sơ Chủ trọ
          chỉ trong 1 phút để mở khóa quyền đăng tin phòng trọ ngay lập tức!
        </p>
        <Link to="/landlord-profile" className="btn btn-primary">
          <UserCheck size={16} />
          Đăng ký làm Chủ trọ ngay
        </Link>
      </div>
    );
  }

  const validateForm = () => {
    const errors = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      errors.title = 'Tiêu đề tin đăng phải có ít nhất 5 ký tự';
    }
    if (!isValidDecimal(form.price, 100000, 999999999999.99)) {
      errors.price = 'Giá thuê tối thiểu 100.000 VNĐ, tối đa 2 chữ số thập phân';
    }
    if (!isValidDecimal(form.area, 5, 1000)) {
      errors.area = 'Diện tích từ 5 đến 1.000 m², tối đa 2 chữ số thập phân';
    }
    if (
      form.available_slots === '' ||
      !Number.isInteger(Number(form.available_slots)) ||
      Number(form.available_slots) < 0 ||
      Number(form.available_slots) > 50
    ) {
      errors.available_slots = 'Số chỗ trống phải là số nguyên từ 0 đến 50';
    }
    if (!form.district.trim()) {
      errors.district = 'Vui lòng nhập hoặc chọn khu vực';
    }
    if (!form.address.trim() || form.address.trim().length < 5) {
      errors.address = 'Địa chỉ chi tiết phải có ít nhất 5 ký tự';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const toggleAmenity = (id) => {
    setForm((prev) => ({
      ...prev,
      amenity_ids: prev.amenity_ids.includes(id)
        ? prev.amenity_ids.filter((item) => item !== id)
        : [...prev.amenity_ids, id],
    }));
  };

  const generateDescription = async () => {
    if (!form.title.trim() || Number(form.price) <= 0 || Number(form.area) <= 0 || !form.district.trim()) {
      setFeedback({type:'error',message:'Nhập tiêu đề, giá, diện tích và khu vực trước khi tạo mô tả AI'});
      return;
    }
    setGenerating(true);
    setFeedback({type:'',message:''});
    try {
      const selected = filterOptions.amenities.filter(a => form.amenity_ids.includes(a.id)).map(a=>a.name);
      const response = await aiApi.generateDescription({title:form.title,price:Number(form.price),area:Number(form.area),district:form.district,amenities:selected});
      setForm(previous=>({...previous,description:response.data.description}));
      setFeedback({type:'success',message:'Đã tạo mô tả. Hãy đọc và chỉnh sửa trước khi đăng.'});
    }catch(err){setFeedback({type:'error',message:err.message||'Không thể tạo mô tả AI; hãy nhập thủ công.'});}
    finally{setGenerating(false);}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setFeedback({ type: '', message: '' });

      const res = await roomApi.createRoom({
        title: form.title.trim(),
        price: Number(form.price),
        area: Number(form.area),
        district: form.district.trim(),
        address: form.address.trim(),
        description: form.description.trim() || undefined,
        status: Number(form.available_slots) === 0 ? 'rented' : form.status,
        available_slots: Number(form.available_slots),
        amenity_ids: form.amenity_ids,
      });

      setFeedback({ type: 'success', message: res.message || 'Đăng tin phòng trọ thành công!' });
      const createdId = res.data?.id;
      if (createdId) {
        setTimeout(() => navigate(`/rooms/${createdId}`), 600);
      }
    } catch (err) {
      if (Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
      }
      setFeedback({ type: 'error', message: err.message || 'Đăng tin thất bại' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <section className="hero-header">
        <h1 className="hero-title">Đăng tin phòng trọ</h1>
        <p className="hero-subtitle">
          Điền đầy đủ thông tin phòng, giá thuê và tiện ích để tiếp cận hàng nghìn người tìm trọ
          trên Tiện Trọ
        </p>
      </section>

      <div className="card">
        {feedback.message && (
          <div className={`alert alert-${feedback.type}`}>
            {feedback.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Tiêu đề tin đăng <span className="required-mark">*</span>
            </label>
            <input
              id="title"
              name="title"
              className={`form-input ${fieldErrors.title ? 'is-invalid' : ''}`}
              placeholder="VD: Phòng trọ full nội thất, có ban công thoáng mát tại Cầu Giấy"
              value={form.title}
              onChange={handleChange}
            />
            {fieldErrors.title && <div className="form-error">{fieldErrors.title}</div>}
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="price">
                Giá thuê (VNĐ/tháng) <span className="required-mark">*</span>
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="100000"
                step="any"
                className={`form-input ${fieldErrors.price ? 'is-invalid' : ''}`}
                placeholder="VD: 3500000"
                value={form.price}
                onChange={handleChange}
              />
              {fieldErrors.price && <div className="form-error">{fieldErrors.price}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="area">
                Diện tích (m²) <span className="required-mark">*</span>
              </label>
              <input
                id="area"
                name="area"
                type="number"
                min="5"
                step="any"
                className={`form-input ${fieldErrors.area ? 'is-invalid' : ''}`}
                placeholder="VD: 28"
                value={form.area}
                onChange={handleChange}
              />
              {fieldErrors.area && <div className="form-error">{fieldErrors.area}</div>}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="district">
                Khu vực / Quận huyện <span className="required-mark">*</span>
              </label>
              <input
                id="district"
                name="district"
                list="district-suggestions"
                className={`form-input ${fieldErrors.district ? 'is-invalid' : ''}`}
                placeholder="VD: Quận Cầu Giấy, Hà Nội"
                value={form.district}
                onChange={handleChange}
              />
              <datalist id="district-suggestions">
                {filterOptions.districts.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              {fieldErrors.district && <div className="form-error">{fieldErrors.district}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="status">
                Trạng thái phòng
              </label>
              <select
                id="status"
                name="status"
                className="form-select"
                value={form.status}
                onChange={handleChange}
              >
                <option value="available">Còn trống</option>
                <option value="rented">Đã thuê</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="available_slots">
              Số chỗ (slot) trống <span className="required-mark">*</span>
            </label>
            <input
              id="available_slots"
              name="available_slots"
              type="number"
              min="0"
              max="50"
              step="1"
              className={`form-input ${fieldErrors.available_slots ? 'is-invalid' : ''}`}
              placeholder="VD: 1"
              value={form.available_slots}
              onChange={handleChange}
            />
            {fieldErrors.available_slots && (
              <div className="form-error">{fieldErrors.available_slots}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="address">
              Địa chỉ chi tiết <span className="required-mark">*</span>
            </label>
            <input
              id="address"
              name="address"
              className={`form-input ${fieldErrors.address ? 'is-invalid' : ''}`}
              placeholder="Số nhà, ngõ/đường, phường/xã..."
              value={form.address}
              onChange={handleChange}
            />
            {fieldErrors.address && <div className="form-error">{fieldErrors.address}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Mô tả chi tiết
            </label>
            <textarea
              id="description"
              name="description"
              className="form-textarea"
              placeholder="Mô tả về vị trí, giờ giấc, chi phí điện nước, nội thất..."
              value={form.description}
              onChange={handleChange}
            />
            <button type="button" className="btn btn-outline btn-sm" style={{marginTop:8}} disabled={generating} onClick={generateDescription}>{generating?'Đang tạo mô tả...':'Tạo mô tả bằng AI'}</button>
          </div>

          {filterOptions.amenities.length > 0 && (
            <div className="form-group">
              <div className="form-label">Tiện ích có sẵn</div>
              <div className="amenity-chips">
                {filterOptions.amenities.map((item) => {
                  const selected = form.amenity_ids.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`amenity-chip ${selected ? 'selected' : ''}`}
                      onClick={() => toggleAmenity(item.id)}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Đang đăng tin...' : 'Đăng tin ngay'}
          </button>
        </form>
      </div>
    </div>
  );
}
