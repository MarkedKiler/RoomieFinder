import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ProfilePage from '../pages/profile/ProfilePage';
import BecomeLandlordPage from '../pages/profile/BecomeLandlordPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import ForbiddenPage from '../pages/error/ForbiddenPage';
import NotFoundPage from '../pages/error/NotFoundPage';
import { useAuth } from '../hooks/useAuth';

function HomePlaceholder() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
      <h1 style={{ marginTop: 0 }}>Roomie Finder</h1>
      <p style={{ color: '#64748b', maxWidth: 560, margin: '0 auto 24px' }}>
        Nền tảng tìm phòng trọ và bạn ở ghép. (Trang danh sách phòng của Thành viên 3 sẽ được gắn tại
        route <code>/</code>).
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {isAuthenticated ? (
          <>
            <Link to="/profile" className="btn btn-primary">
              Hồ sơ cá nhân ({user?.full_name})
            </Link>
            <Link to="/landlord-profile" className="btn btn-outline">
              {user?.role === 'landlord' ? 'Hồ sơ chủ trọ' : 'Đăng ký làm chủ trọ'}
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin/users" className="btn btn-outline">
                Trang quản trị Admin
              </Link>
            )}
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-primary">
              Đăng nhập
            </Link>
            <Link to="/register" className="btn btn-outline">
              Đăng ký tài khoản
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePlaceholder />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/landlord-profile" element={<BecomeLandlordPage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={['admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>
        </Route>

        <Route element={<MainLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
