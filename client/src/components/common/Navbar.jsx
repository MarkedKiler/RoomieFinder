import { NavLink, useNavigate } from 'react-router-dom';
import { Home, LogOut, Shield, UserCheck, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <Home size={22} />
          <span>Roomie Finder</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Trang chủ
          </NavLink>

          {isAuthenticated && (
            <>
              <NavLink
                to="/profile"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <User size={15} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                Hồ sơ
              </NavLink>

              <NavLink
                to="/landlord-profile"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <UserCheck size={15} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                {user?.role === 'landlord' ? 'Hồ sơ chủ trọ' : 'Đăng ký chủ trọ'}
              </NavLink>

              {user?.role === 'admin' && (
                <NavLink
                  to="/admin/users"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Shield size={15} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                  Quản trị
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="nav-user">
          {isAuthenticated ? (
            <>
              <img
                src={
                  user?.avatar_url ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'user'}`
                }
                alt={user?.full_name}
                className="avatar-sm"
              />
              <div style={{ fontSize: '0.88rem' }}>
                <div style={{ fontWeight: 600 }}>{user?.full_name}</div>
                <span className={`badge badge-${user?.role || 'user'}`}>{user?.role}</span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-outline btn-sm">
                Đăng nhập
              </NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Đăng ký
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
