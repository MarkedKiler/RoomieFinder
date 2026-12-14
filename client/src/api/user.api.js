import axiosClient from './axiosClient';

const userApi = {
  updateProfile: (data) => axiosClient.patch('/users/me', data),
  changePassword: (data) => axiosClient.patch('/users/me/password', data),

  registerLandlord: (data) => axiosClient.post('/landlords', data),
  getMyLandlord: () => axiosClient.get('/landlords/me'),
  updateMyLandlord: (data) => axiosClient.put('/landlords/me', data),

  getAdminUsers: (params) => axiosClient.get('/admin/users', { params }),
  updateUserRole: (id, role) => axiosClient.patch(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => axiosClient.delete(`/admin/users/${id}`),
  verifyLandlord: (id, is_verified) =>
    axiosClient.patch(`/admin/landlords/${id}/verify`, { is_verified }),
  rejectLandlord: (id) => axiosClient.delete(`/admin/landlords/${id}/reject`),
};

export default userApi;
