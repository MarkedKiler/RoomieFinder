import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const errors = {};
    const fullName = form.full_name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName) {
      errors.full_name = 'Họ tên không được để trống';
    } else if (fullName.length < 2 || fullName.length > 120) {
      errors.full_name = 'Họ tên phải từ 2 đến 120 ký tự';
    }

    if (!email) {
      errors.email = 'Email không được để trống';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email = 'Email không đúng định dạng';
    }

    if (phone && !PHONE_REGEX.test(phone)) {
      errors.phone = 'Số điện thoại không hợp lệ';
    }

    if (!form.password) {
      errors.password = 'Mật khẩu không được để trống';
    } else if (form.password.length < 6) {
      errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    if (form.confirm_password !== form.password) {
      errors.confirm_password = 'Mật khẩu xác nhận không khớp';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setServerError('');
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
      }
      setServerError(err.message || 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card">
        <div className="page-header">
          <h1>Đăng ký tài khoản</h1>
          <p>Tạo tài khoản mới để tìm phòng hoặc đăng tin cho thuê</p>
        </div>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="full_name">
              Họ và tên
            </label>
            <input
              id="full_name"
              name="full_name"
              className="form-input"
              placeholder="Nguyễn Văn A"
              value={form.full_name}
              onChange={handleChange}
            />
            {fieldErrors.full_name && <div className="form-error">{fieldErrors.full_name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="form-input"
              placeholder="example@gmail.com"
              value={form.email}
              onChange={handleChange}
            />
            {fieldErrors.email && <div className="form-error">{fieldErrors.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="phone">
              Số điện thoại (tùy chọn)
            </label>
            <input
              id="phone"
              name="phone"
              className="form-input"
              placeholder="0912345678"
              value={form.phone}
              onChange={handleChange}
            />
            {fieldErrors.phone && <div className="form-error">{fieldErrors.phone}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="form-input"
              placeholder="Ít nhất 6 ký tự"
              value={form.password}
              onChange={handleChange}
            />
            {fieldErrors.password && <div className="form-error">{fieldErrors.password}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirm_password">
              Xác nhận mật khẩu
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              className="form-input"
              placeholder="Nhập lại mật khẩu"
              value={form.confirm_password}
              onChange={handleChange}
            />
            {fieldErrors.confirm_password && (
              <div className="form-error">{fieldErrors.confirm_password}</div>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <p style={{ marginTop: 16, textAlign: 'center', fontSize: '0.9rem', color: '#64748b' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 600 }}>
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
