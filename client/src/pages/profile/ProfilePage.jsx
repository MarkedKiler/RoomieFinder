import { useCallback, useEffect, useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import userApi from '../../api/user.api';
import { useAuth } from '../../hooks/useAuth';
import { useAutoDismiss } from '../../hooks/useAutoDismiss';
import { getRoleLabel } from '../../utils/roles';

const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const [profileForm, setProfileForm] = useState({
    full_name: '',
    phone: '',
    avatar_url: '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const clearProfileStatus = useCallback(() => setProfileStatus({ type: '', message: '' }), []);
  const clearPasswordStatus = useCallback(() => setPasswordStatus({ type: '', message: '' }), []);
  useAutoDismiss(profileStatus.message, clearProfileStatus, 3000);
  useAutoDismiss(passwordStatus.message, clearPasswordStatus, 3000);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        phone: user.phone || '',
        avatar_url: user.avatar_url || '',
      });
    }
  }, [user]);

  const validateProfile = () => {
    const errors = {};
    const fullName = profileForm.full_name.trim();
    const phone = profileForm.phone.trim();
    const avatar = profileForm.avatar_url.trim();

    if (!fullName || fullName.length < 2 || fullName.length > 120) {
      errors.full_name = 'Họ tên phải từ 2 đến 120 ký tự';
    }
    if (phone && !PHONE_REGEX.test(phone)) {
      errors.phone = 'Số điện thoại không hợp lệ';
    }
    if (avatar && !/^https?:\/\/.+/.test(avatar)) {
      errors.avatar_url = 'Avatar URL phải bắt đầu bằng http:// hoặc https://';
    }

    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;

    try {
      setSavingProfile(true);
      setProfileStatus({ type: '', message: '' });
      const res = await userApi.updateProfile({
        full_name: profileForm.full_name.trim(),
        phone: profileForm.phone.trim() || null,
        avatar_url: profileForm.avatar_url.trim() || null,
      });
      setUser(res.data);
      setProfileStatus({ type: 'success', message: res.message || 'Cập nhật hồ sơ thành công' });
    } catch (err) {
      setProfileStatus({ type: 'error', message: err.message || 'Cập nhật thất bại' });
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePassword = () => {
    const errors = {};
    if (!passwordForm.current_password) {
      errors.current_password = 'Vui lòng nhập mật khẩu hiện tại';
    }
    if (!passwordForm.new_password || passwordForm.new_password.length < 6) {
      errors.new_password = 'Mật khẩu mới phải có ít nhất 6 ký tự';
    } else if (passwordForm.new_password === passwordForm.current_password) {
      errors.new_password = 'Mật khẩu mới phải khác mật khẩu hiện tại';
    }
    if (passwordForm.confirm_password !== passwordForm.new_password) {
      errors.confirm_password = 'Mật khẩu xác nhận không khớp';
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;

    try {
      setSavingPassword(true);
      setPasswordStatus({ type: '', message: '' });
      const res = await userApi.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      setPasswordStatus({ type: 'success', message: res.message || 'Đổi mật khẩu thành công' });
    } catch (err) {
      setPasswordStatus({ type: 'error', message: err.message || 'Đổi mật khẩu thất bại' });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="page-header">
        <h1>Thông tin cá nhân</h1>
        <p>Quản lý hồ sơ tài khoản và mật khẩu của bạn</p>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`btn ${activeTab === 'profile' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('profile')}
        >
          Hồ sơ cá nhân
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'password' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('password')}
        >
          Đổi mật khẩu
        </button>
      </div>

      {activeTab === 'profile' ? (
        <div className="card">
          {profileStatus.message && (
            <div className={`alert alert-${profileStatus.type}`}>{profileStatus.message}</div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <img
              src={
                profileForm.avatar_url ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'user'}`
              }
              alt="Avatar preview"
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid #e2e8f0',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{user?.email}</div>
              <span className={`badge badge-${user?.role || 'user'}`} style={{ marginTop: 4 }}>
                Vai trò: {getRoleLabel(user?.role)}
              </span>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="full_name">
                Họ và tên
              </label>
              <input
                id="full_name"
                className="form-input"
                value={profileForm.full_name}
                onChange={(e) => {
                  setProfileForm((p) => ({ ...p, full_name: e.target.value }));
                  setProfileErrors((p) => ({ ...p, full_name: '' }));
                }}
              />
              {profileErrors.full_name && <div className="form-error">{profileErrors.full_name}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="phone">
                Số điện thoại
              </label>
              <input
                id="phone"
                className="form-input"
                placeholder="0912345678"
                value={profileForm.phone}
                onChange={(e) => {
                  setProfileForm((p) => ({ ...p, phone: e.target.value }));
                  setProfileErrors((p) => ({ ...p, phone: '' }));
                }}
              />
              {profileErrors.phone && <div className="form-error">{profileErrors.phone}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="avatar_url">
                Avatar URL
              </label>
              <input
                id="avatar_url"
                className="form-input"
                placeholder="https://..."
                value={profileForm.avatar_url}
                onChange={(e) => {
                  setProfileForm((p) => ({ ...p, avatar_url: e.target.value }));
                  setProfileErrors((p) => ({ ...p, avatar_url: '' }));
                }}
              />
              {profileErrors.avatar_url && (
                <div className="form-error">{profileErrors.avatar_url}</div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} />
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          {passwordStatus.message && (
            <div className={`alert alert-${passwordStatus.type}`}>{passwordStatus.message}</div>
          )}

          <form onSubmit={handlePasswordSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="current_password">
                Mật khẩu hiện tại
              </label>
              <input
                id="current_password"
                type="password"
                className="form-input"
                value={passwordForm.current_password}
                onChange={(e) => {
                  setPasswordForm((p) => ({ ...p, current_password: e.target.value }));
                  setPasswordErrors((p) => ({ ...p, current_password: '' }));
                }}
              />
              {passwordErrors.current_password && (
                <div className="form-error">{passwordErrors.current_password}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new_password">
                Mật khẩu mới
              </label>
              <input
                id="new_password"
                type="password"
                className="form-input"
                value={passwordForm.new_password}
                onChange={(e) => {
                  setPasswordForm((p) => ({ ...p, new_password: e.target.value }));
                  setPasswordErrors((p) => ({ ...p, new_password: '' }));
                }}
              />
              {passwordErrors.new_password && (
                <div className="form-error">{passwordErrors.new_password}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm_password">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirm_password"
                type="password"
                className="form-input"
                value={passwordForm.confirm_password}
                onChange={(e) => {
                  setPasswordForm((p) => ({ ...p, confirm_password: e.target.value }));
                  setPasswordErrors((p) => ({ ...p, confirm_password: '' }));
                }}
              />
              {passwordErrors.confirm_password && (
                <div className="form-error">{passwordErrors.confirm_password}</div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
              <KeyRound size={16} />
              {savingPassword ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
