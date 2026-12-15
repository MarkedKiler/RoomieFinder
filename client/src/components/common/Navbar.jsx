import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Home,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getRoleLabel } from '../../utils/roles';

export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const closeAllMenus = () => {
    setMenuOpen(false);
    setDropdownOpen(false);
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="navbar-top">
          <NavLink to="/" className="brand" onClick={closeAllMenus}>
            <span className="brand-mark">
              <Home size={19} />
            </span>
            <span className="brand-text">
              <span className="brand-name">Tiện Trọ</span>
              <span className="brand-sub">Tìm phòng & ở ghép</span>
            </span>
          </NavLink>

          <button
            type="button"
            className="btn btn-outline btn-sm mobile-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <NavLink
            to="/"
            end
            onClick={closeAllMenus}
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            Trang chủ
          </NavLink>

          <NavLink
            to="/tim-tro"
            onClick={closeAllMenus}
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            Danh sách trọ
          </NavLink>

          <NavLink
            to="/o-ghep"
            onClick={closeAllMenus}
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            Tìm bạn ở ghép
          </NavLink>

          <NavLink
            to="/dang-tin"
            onClick={closeAllMenus}
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            Đăng tin phòng
          </NavLink>

          {isAuthenticated && <NavLink to="/saved-rooms" onClick={closeAllMenus} className={({isActive})=>`nav-tab ${isActive?'active':''}`}>Tin đã lưu</NavLink>}
          {isAuthenticated && (user?.role === 'landlord' || user?.role === 'admin') && <NavLink to="/my-rooms" onClick={closeAllMenus} className={({isActive})=>`nav-tab ${isActive?'active':''}`}>Tin của tôi</NavLink>}
          {isAuthenticated && user?.role === 'user' && <NavLink to="/my-roommates" onClick={closeAllMenus} className={({isActive})=>`nav-tab ${isActive?'active':''}`}>Tin của tôi</NavLink>}
          {isAuthenticated && user?.role === 'admin' && (
            <NavLink
              to="/admin/users"
              onClick={closeAllMenus}
              className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
            >
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className={`nav-user ${menuOpen ? 'open' : ''}`}>
          {loading ? (
            <span className="nav-loading">Đang kiểm tra phiên...</span>
          ) : isAuthenticated ? (
            <>
              <NavLink
                to="/dang-tin"
                onClick={closeAllMenus}
                className="btn btn-pill-outline btn-sm nav-post-cta"
              >
                <PlusCircle size={15} />
                Đăng tin
              </NavLink>

              <div className="user-dropdown" ref={dropdownRef}>
                <button
                  type="button"
                  className={`user-dropdown-trigger ${dropdownOpen ? 'open' : ''}`}
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={dropdownOpen}
                >
                  <img
                    src={
                      user?.avatar_url ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'user'}`
                    }
                    alt={user?.full_name}
                    className="avatar-sm"
                  />
                  <div className="user-dropdown-meta">
                    <div className="user-dropdown-name">{user?.full_name}</div>
                    <span className={`badge badge-${user?.role || 'user'}`}>
                      {getRoleLabel(user?.role)}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`user-dropdown-chevron ${dropdownOpen ? 'rotated' : ''}`}
                  />
                </button>

                {dropdownOpen && (
                  <div className="user-dropdown-menu" role="menu">
                    <div className="user-dropdown-header">
                      <div className="user-dropdown-header-name">{user?.full_name}</div>
                      <div className="user-dropdown-header-email">{user?.email}</div>
                    </div>

                    <Link
                      to="/profile"
                      role="menuitem"
                      className="user-dropdown-item"
                      onClick={closeAllMenus}
                    >
                      <User size={16} />
                      <span>Thông tin cá nhân</span>
                    </Link>

                    <Link
                      to="/my-roommates"
                      role="menuitem"
                      className="user-dropdown-item"
                      onClick={closeAllMenus}
                    >
                      <Home size={16} />
                      <span>Tin ở ghép của tôi</span>
                    </Link>

                    <Link
                      to="/landlord-profile"
                      role="menuitem"
                      className="user-dropdown-item"
                      onClick={closeAllMenus}
                    >
                      <UserCheck size={16} />
                      <span>
                        {user?.role === 'landlord' ? 'Hồ sơ chủ trọ' : 'Đăng ký làm chủ trọ'}
                      </span>
                    </Link>

                    {user?.role === 'admin' && (
                      <Link
                        to="/admin/users"
                        role="menuitem"
                        className="user-dropdown-item"
                        onClick={closeAllMenus}
                      >
                        <Shield size={16} />
                        <span>Quản trị hệ thống</span>
                      </Link>
                    )}

                    <div className="user-dropdown-divider" />

                    <button
                      type="button"
                      role="menuitem"
                      className="user-dropdown-item user-dropdown-item-danger"
                      onClick={handleLogout}
                    >
                      <LogOut size={16} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={closeAllMenus} className="nav-login-link">
                Đăng nhập
              </NavLink>
              <NavLink to="/register" onClick={closeAllMenus} className="btn btn-pill-outline btn-sm">
                <PlusCircle size={15} />
                Đăng ký ngay
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
