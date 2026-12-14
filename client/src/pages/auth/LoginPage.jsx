import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Lock,
  LogIn,
  Mail,
  Phone,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

const isPhoneLike = (value) => /^[0+]/.test(value.trim()) && !value.includes('@');

const validateField = (name, value) => {
  if (name === 'identifier') {
    const raw = value.trim();
    if (!raw) return 'Vui lòng nhập email hoặc số điện thoại';
    const cleanPhone = raw.replace(/[\s.-]/g, '');
    if (!EMAIL_REGEX.test(raw) && !PHONE_REGEX.test(cleanPhone)) {
      return 'Email hoặc số điện thoại không đúng định dạng';
    }
    return '';
  }

  if (name === 'password') {
    if (!value) return 'Mật khẩu không được để trống';
    return '';
  }

  return '';
};

export default function LoginPage() {
  const { login, authNotice, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ identifier: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const clearServerError = useCallback(() => setServerError(''), []);
  useAutoDismiss(serverError, clearServerError, 3000);

  const validateForm = () => {
    const errors = {
      identifier: validateField('identifier', form.identifier),
      password: validateField('password', form.password),
    };

    Object.keys(errors).forEach((key) => {
      if (!errors[key]) delete errors[key];
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
    if (authNotice) clearAuthNotice();
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setServerError('');
      if (authNotice) clearAuthNotice();

      const rawIdentifier = form.identifier.trim();
      const normalizedIdentifier = rawIdentifier.includes('@')
        ? rawIdentifier.toLowerCase()
        : rawIdentifier.replace(/[\s.-]/g, '');

      await login({
        identifier: normalizedIdentifier,
        password: form.password,
      });

      navigate(from, { replace: true });
    } catch (err) {
      if (Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach((item) => {
          const fieldKey = item.field === 'email' ? 'identifier' : item.field;
          mapped[fieldKey] = item.message;
        });
        setFieldErrors(mapped);
      }
      setServerError(err.message || 'Đăng nhập thất bại');
      if (err.status === 403 && Array.isArray(err.errors)) {
        const verifyInfo = err.errors.find((item) => item.field === 'verification');
        if (verifyInfo?.message) {
          setUnverifiedEmail(verifyInfo.message);
        }
      } else {
        setUnverifiedEmail('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const showPhoneIcon = isPhoneLike(form.identifier);

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Home size={22} />
          </div>
          <h1>Đăng nhập</h1>
          <p>Chào mừng bạn quay lại Tiện Trọ</p>
        </div>

        {authNotice && (
          <div
            className={`alert ${authNotice.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ justifyContent: 'space-between' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {authNotice.type === 'success' ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertCircle size={17} />
              )}
              {authNotice.message}
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={clearAuthNotice}
              aria-label="Đóng thông báo"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <div>
              <span>{serverError}</span>
              {unverifiedEmail && (
                <div style={{ marginTop: 6 }}>
                  <Link
                    to="/register"
                    state={{ pendingVerifyEmail: unverifiedEmail }}
                    className="auth-link"
                    style={{ fontWeight: 600 }}
                  >
                    Nhập mã OTP xác thực cho {unverifiedEmail} →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="identifier">
              Email hoặc Số điện thoại <span className="required-mark">*</span>
            </label>
            <div className="input-wrapper">
              {showPhoneIcon ? (
                <Phone size={17} className="input-icon" />
              ) : (
                <Mail size={17} className="input-icon" />
              )}
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                className={`form-input has-icon-left ${fieldErrors.identifier ? 'is-invalid' : ''}`}
                placeholder="Email hoặc SĐT (VD: 0995822412)"
                value={form.identifier}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
            </div>
            {fieldErrors.identifier && <div className="form-error">{fieldErrors.identifier}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Mật khẩu <span className="required-mark">*</span>
            </label>
            <div className="input-wrapper">
              <Lock size={17} className="input-icon" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={`form-input has-icon-left has-icon-right ${
                  fieldErrors.password ? 'is-invalid' : ''
                }`}
                placeholder="Nhập mật khẩu"
                value={form.password}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {fieldErrors.password && <div className="form-error">{fieldErrors.password}</div>}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            <LogIn size={16} />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="auth-footer">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="auth-link">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
