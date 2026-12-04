import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Save } from 'lucide-react';
import userApi from '../../api/user.api';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';
import Loading from '../../components/common/Loading';

const CCCD_REGEX = /^[0-9]{9,12}$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export default function BecomeLandlordPage() {
  const { user, updateAuthTokenAndRefresh } = useAuth();

  const [isExistingLandlord, setIsExistingLandlord] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [form, setForm] = useState({
    display_name: '',
    cccd: '',
    contact_phone: '',
    contact_hours: '',
    zalo_or_messenger: '',
    address: '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const clearStatus = useCallback(() => setStatus({ type: '', message: '' }), []);
  useAutoDismiss(status.message, clearStatus, 3000);

  useEffect(() => {
    const loadLandlord = async () => {
      if (user?.role === 'user') {
        setIsExistingLandlord(false);
        setLoadingProfile(false);
        return;
      }

      try {
        setLoadingProfile(true);
        const res = await userApi.getMyLandlord();
        const data = res.data;
        setIsExistingLandlord(true);
        setIsVerified(Boolean(data.is_verified));
        setForm({
          display_name: data.display_name || '',
          cccd: data.cccd || '',
          contact_phone: data.contact_phone || '',
          contact_hours: data.contact_hours || '',
          zalo_or_messenger: data.zalo_or_messenger || '',
          address: data.address || '',
        });
      } catch (err) {
        if (err.status === 404) {
          setIsExistingLandlord(false);
        } else {
          setStatus({ type: 'error', message: err.message || 'Không thể tải hồ sơ chủ trọ' });
        }
      } finally {
        setLoadingProfile(false);
      }
    };

    loadLandlord();
  }, [user?.role]);

  const validateForm = () => {
    const nextErrors = {};
    if (!form.display_name.trim() || form.display_name.trim().length < 2) {
      nextErrors.display_name = 'Tên hiển thị phải từ 2 đến 120 ký tự';
    }
    if (!isExistingLandlord && !CCCD_REGEX.test(form.cccd.trim())) {
      nextErrors.cccd = 'Số CCCD phải gồm 9 đến 12 chữ số';
    }
    if (!PHONE_REGEX.test(form.contact_phone.trim())) {
      nextErrors.contact_phone = 'Số điện thoại liên hệ không hợp lệ';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setStatus({ type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setStatus({ type: '', message: '' });

      if (isExistingLandlord) {
        const res = await userApi.updateMyLandlord({
          display_name: form.display_name.trim(),
          contact_phone: form.contact_phone.trim(),
          contact_hours: form.contact_hours.trim() || null,
          zalo_or_messenger: form.zalo_or_messenger.trim() || null,
          address: form.address.trim() || null,
        });
        setStatus({ type: 'success', message: res.message || 'Cập nhật hồ sơ chủ trọ thành công' });
      } else {
        const res = await userApi.registerLandlord({
          display_name: form.display_name.trim(),
          cccd: form.cccd.trim(),
          contact_phone: form.contact_phone.trim(),
          contact_hours: form.contact_hours.trim() || undefined,
          zalo_or_messenger: form.zalo_or_messenger.trim() || undefined,
          address: form.address.trim() || undefined,
        });
        setIsExistingLandlord(true);
        setIsVerified(Boolean(res.data?.landlord?.is_verified));
        await updateAuthTokenAndRefresh(res.data?.token);
        setStatus({
          type: 'success',
          message: res.message || 'Đăng ký chủ trọ thành công! Bạn đã có quyền đăng tin.',
        });
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Thao tác thất bại' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProfile) {
    return <Loading message="Đang tải hồ sơ chủ trọ..." />;
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>{isExistingLandlord ? 'Hồ sơ chủ trọ' : 'Đăng ký làm chủ trọ'}</h1>
          <p>
            {isExistingLandlord
              ? 'Cập nhật thông tin liên hệ hiển thị trên tin đăng phòng của bạn'
              : 'Hoàn tất hồ sơ để mở quyền đăng tin cho thuê phòng trọ'}
          </p>
        </div>

        {isExistingLandlord && (
          <span className={`badge ${isVerified ? 'badge-verified' : 'badge-pending'}`}>
            {isVerified ? <CheckCircle2 size={14} /> : <Clock size={14} />}
            {isVerified ? 'Đã xác minh' : 'Chờ Quản trị viên xác minh'}
          </span>
        )}
      </div>

      <div className="card">
        {status.message && <div className={`alert alert-${status.type}`}>{status.message}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="display_name">
              Tên hiển thị (Nhà trọ / Chủ trọ)
            </label>
            <input
              id="display_name"
              name="display_name"
              className="form-input"
              placeholder="Ví dụ: Nhà trọ Minh Anh"
              value={form.display_name}
              onChange={handleChange}
            />
            {errors.display_name && <div className="form-error">{errors.display_name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cccd">
              Số CCCD / CMND
            </label>
            <input
              id="cccd"
              name="cccd"
              className="form-input"
              placeholder="012345678901"
              value={form.cccd}
              onChange={handleChange}
              disabled={isExistingLandlord}
            />
            {errors.cccd && <div className="form-error">{errors.cccd}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="contact_phone">
              Số điện thoại liên hệ
            </label>
            <input
              id="contact_phone"
              name="contact_phone"
              className="form-input"
              placeholder="0912345678"
              value={form.contact_phone}
              onChange={handleChange}
            />
            {errors.contact_phone && <div className="form-error">{errors.contact_phone}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="contact_hours">
              Khung giờ liên hệ
            </label>
            <input
              id="contact_hours"
              name="contact_hours"
              className="form-input"
              placeholder="08:00 - 21:00 hàng ngày"
              value={form.contact_hours}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="zalo_or_messenger">
              Zalo / Messenger
            </label>
            <input
              id="zalo_or_messenger"
              name="zalo_or_messenger"
              className="form-input"
              placeholder="https://zalo.me/0912345678"
              value={form.zalo_or_messenger}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="address">
              Địa chỉ khu trọ
            </label>
            <input
              id="address"
              name="address"
              className="form-input"
              placeholder="Số 10, Cầu Giấy, Hà Nội"
              value={form.address}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Save size={16} />
            {submitting
              ? 'Đang xử lý...'
              : isExistingLandlord
                ? 'Cập nhật hồ sơ chủ trọ'
                : 'Đăng ký làm chủ trọ'}
          </button>
        </form>
      </div>
    </div>
  );
}
