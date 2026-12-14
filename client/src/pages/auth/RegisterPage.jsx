import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  Phone,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

const validateField = (name, value, form) => {
  if (name === 'full_name') {
    const fullName = value.trim();
    if (!fullName) return 'Họ tên không được để trống';
    if (fullName.length < 2 || fullName.length > 120) {
      return 'Họ tên phải từ 2 đến 120 ký tự';
    }
    return '';
  }

  if (name === 'email') {
    const email = value.trim();
    if (!email) return 'Email không được để trống';
    if (email.length > 150) return 'Email tối đa 150 ký tự';
    if (!EMAIL_REGEX.test(email)) return 'Email không đúng định dạng';
    return '';
  }

  if (name === 'phone') {
    const phone = value.trim();
    if (phone && !PHONE_REGEX.test(phone)) {
      return 'Số điện thoại không hợp lệ (VD: 0912345678 hoặc +84912345678)';
    }
    return '';
  }

  if (name === 'password') {
    if (!value) return 'Mật khẩu không được để trống';
    if (value.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự';
    if (value.length > 100) return 'Mật khẩu tối đa 100 ký tự';
    return '';
  }

  if (name === 'confirm_password') {
    if (!value) return 'Vui lòng xác nhận mật khẩu';
    if (value !== form.password) return 'Mật khẩu xác nhận không khớp';
    return '';
  }

  return '';
};

export default function RegisterPage() {
  const { register, verifyEmail, resendVerification, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialPendingEmail = location.state?.pendingVerifyEmail || '';

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [pendingEmail, setPendingEmail] = useState(initialPendingEmail);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const clearServerError = useCallback(() => setServerError(''), []);
  useAutoDismiss(serverError, clearServerError, 4000);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const validateForm = () => {
    const errors = {
      full_name: validateField('full_name', form.full_name, form),
      email: validateField('email', form.email, form),
      phone: validateField('phone', form.phone, form),
      password: validateField('password', form.password, form),
      confirm_password: validateField('confirm_password', form.confirm_password, form),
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
    setFieldErrors((prev) => {
      const next = { ...prev, [name]: '' };
      if (name === 'password' && form.confirm_password && value === form.confirm_password) {
        next.confirm_password = '';
      }
      return next;
    });
    setServerError('');
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value, form);
    setFieldErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setServerError('');
      clearAuthNotice();

      const result = await register({
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });

      if (result?.requiresVerification) {
        const targetEmail = result.user?.email || form.email.trim().toLowerCase();
        setPendingEmail(targetEmail);
        setResendCooldown(60);
        setSuccessMessage(
          result.devOtp
            ? `Chế độ test (chưa cấu hình SMTP): Mã OTP của bạn là ${result.devOtp}`
            : `Mã OTP 6 số đã được gửi tới ${targetEmail}. Vui lòng kiểm tra hộp thư (hoặc thư mục Spam).`
        );
        return;
      }

      navigate('/', { replace: true });
    } catch (err) {
      if (Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
      } else if (err.status === 409) {
        setFieldErrors((prev) => ({
          ...prev,
          email: err.message || 'Email đã được sử dụng',
        }));
      }
      setServerError(err.message || 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanedOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setServerError('Vui lòng nhập đủ 6 chữ số OTP');
      return;
    }

    try {
      setSubmitting(true);
      setServerError('');
      await verifyEmail({ email: pendingEmail, code: cleanedOtp });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Xác thực OTP thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    try {
      setResending(true);
      setServerError('');
      const result = await resendVerification({ email: pendingEmail });
      setResendCooldown(60);
      setSuccessMessage(
        result?.devOtp
          ? `Chế độ test (chưa cấu hình SMTP): Mã OTP mới là ${result.devOtp}`
          : `Đã gửi lại mã OTP mới tới ${pendingEmail}`
      );
    } catch (err) {
      setServerError(err.message || 'Không thể gửi lại mã OTP');
    } finally {
      setResending(false);
    }
  };

  const isPasswordLongEnough = form.password.length >= 6;

  if (pendingEmail) {
    return (
      <div className="auth-wrapper">
        <div className="card auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <Mail size={22} />
            </div>
            <h1>Xác thực Gmail</h1>
            <p>
              Nhập mã OTP 6 số đã gửi tới <strong>{pendingEmail}</strong>
            </p>
          </div>

          {successMessage && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
              <span>{successMessage}</span>
            </div>
          )}

          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="otp_code">
                Mã OTP 6 số <span className="required-mark">*</span>
              </label>
              <input
                id="otp_code"
                name="otp_code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="form-input"
                style={{ textAlign: 'center', fontSize: 22, letterSpacing: 6, fontWeight: 700 }}
                placeholder="000000"
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setServerError('');
                }}
                disabled={submitting}
                autoFocus
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              <CheckCircle2 size={16} />
              {submitting ? 'Đang xác thực...' : 'Xác nhận OTP'}
            </button>
          </form>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 16,
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleResendOtp}
              disabled={resendCooldown > 0 || resending}
            >
              {resending
                ? 'Đang gửi...'
                : resendCooldown > 0
                  ? `Gửi lại mã (${resendCooldown}s)`
                  : 'Gửi lại mã OTP'}
            </button>
            <Link to="/login" className="auth-link" style={{ fontSize: 14 }}>
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Home size={22} />
          </div>
          <h1>Đăng ký tài khoản</h1>
          <p>Tạo tài khoản mới để tìm phòng hoặc đăng tin cho thuê</p>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="full_name">
              Họ và tên <span className="required-mark">*</span>
            </label>
            <div className="input-wrapper">
              <User size={17} className="input-icon" />
              <input
                id="full_name"
                name="full_name"
                autoComplete="name"
                className={`form-input has-icon-left ${fieldErrors.full_name ? 'is-invalid' : ''}`}
                placeholder="Nguyễn Văn A"
                value={form.full_name}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
            </div>
            {fieldErrors.full_name && <div className="form-error">{fieldErrors.full_name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email <span className="required-mark">*</span>
            </label>
            <div className="input-wrapper">
              <Mail size={17} className="input-icon" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className={`form-input has-icon-left ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="example@gmail.com"
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
            </div>
            {fieldErrors.email && <div className="form-error">{fieldErrors.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="phone">
              Số điện thoại <span className="optional-mark">(tùy chọn)</span>
            </label>
            <div className="input-wrapper">
              <Phone size={17} className="input-icon" />
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                className={`form-input has-icon-left ${fieldErrors.phone ? 'is-invalid' : ''}`}
                placeholder="0912345678"
                value={form.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
            </div>
            {fieldErrors.phone && <div className="form-error">{fieldErrors.phone}</div>}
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
                autoComplete="new-password"
                className={`form-input has-icon-left has-icon-right ${
                  fieldErrors.password ? 'is-invalid' : ''
                }`}
                placeholder="Ít nhất 6 ký tự"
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
            {fieldErrors.password ? (
              <div className="form-error">{fieldErrors.password}</div>
            ) : (
              form.password && (
                <div className={`form-hint ${isPasswordLongEnough ? 'is-valid' : ''}`}>
                  <CheckCircle2 size={14} />
                  <span>Tối thiểu 6 ký tự ({form.password.length}/6)</span>
                </div>
              )
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirm_password">
              Xác nhận mật khẩu <span className="required-mark">*</span>
            </label>
            <div className="input-wrapper">
              <Lock size={17} className="input-icon" />
              <input
                id="confirm_password"
                name="confirm_password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={`form-input has-icon-left has-icon-right ${
                  fieldErrors.confirm_password ? 'is-invalid' : ''
                }`}
                placeholder="Nhập lại mật khẩu"
                value={form.confirm_password}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={submitting}
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                tabIndex={-1}
              >
                {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {fieldErrors.confirm_password && (
              <div className="form-error">{fieldErrors.confirm_password}</div>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <p className="auth-footer">
          Đã có tài khoản?{' '}
          <Link to="/login" className="auth-link">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
