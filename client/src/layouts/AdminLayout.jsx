import { NavLink, Outlet } from 'react-router-dom';
import { Users, ArrowLeft } from 'lucide-react';
import Navbar from '../components/common/Navbar';

export default function AdminLayout() {
  return (
    <>
      <Navbar />
      <main className="main-content">
        <div className="container admin-shell">
          <aside className="admin-sidebar">
            <h3>Bảng điều khiển</h3>
            <div className="admin-menu">
              <NavLink
                to="/admin/users"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Users size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                Quản lý người dùng
              </NavLink>
              <NavLink to="/" className="nav-link">
                <ArrowLeft size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                Về trang chủ
              </NavLink>
            </div>
          </aside>

          <section>
            <Outlet />
          </section>
        </div>
      </main>
    </>
  );
}
