import { BrowserRouter, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import GuestRoute from './GuestRoute';
import HomePage from '../pages/rooms/HomePage';
import RoommatePage from '../pages/rooms/RoommatePage';
import PostRoomPage from '../pages/rooms/PostRoomPage';
import RoomDetailPage from '../pages/rooms/RoomDetailPage';
import SavedRoomsPage from '../pages/rooms/SavedRoomsPage';
import MyRoomsPage from '../pages/rooms/MyRoomsPage';
import MyRoommatesPage from '../pages/rooms/MyRoommatesPage';
import EditRoomPage from '../pages/rooms/EditRoomPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ProfilePage from '../pages/profile/ProfilePage';
import BecomeLandlordPage from '../pages/profile/BecomeLandlordPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import ForbiddenPage from '../pages/error/ForbiddenPage';
import NotFoundPage from '../pages/error/NotFoundPage';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage key="home" isAdvancedPage={false} />} />
          <Route path="/tim-tro" element={<HomePage key="advanced" isAdvancedPage={true} />} />
          <Route path="/o-ghep" element={<RoommatePage />} />
          <Route path="/dang-tin" element={<PostRoomPage />} />
          <Route path="/rooms/:id" element={<RoomDetailPage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/saved-rooms" element={<SavedRoomsPage />} />
            <Route path="/my-rooms" element={<MyRoomsPage />} />
            <Route path="/my-roommates" element={<MyRoommatesPage />} />
            <Route path="/rooms/:id/edit" element={<EditRoomPage />} />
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
