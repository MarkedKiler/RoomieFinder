const ApiError = require('../utils/ApiError');
const { hashPassword, comparePassword } = require('../utils/password');
const userRepository = require('../repositories/user.repository');

const updateMyProfile = async (userId, payload) => {
  const { full_name, phone, avatar_url } = payload;

  if (full_name === undefined && phone === undefined && avatar_url === undefined) {
    throw new ApiError(400, 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật');
  }

  const updated = await userRepository.updateProfile(userId, {
    full_name,
    phone,
    avatar_url,
  });

  if (!updated) {
    throw new ApiError(404, 'Không tìm thấy người dùng');
  }

  return updated;
};

const changeMyPassword = async (userId, { current_password, new_password }) => {
  const user = await userRepository.findByIdWithPassword(userId);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy người dùng');
  }

  const isMatch = await comparePassword(current_password, user.password_hash);
  if (!isMatch) {
    throw new ApiError(400, 'Mật khẩu hiện tại không đúng');
  }

  const newHash = await hashPassword(new_password);
  await userRepository.updatePassword(userId, newHash);
};

const getAdminUsers = async ({ search, role, page, limit }) => {
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  const cleanRole = ['user', 'landlord', 'admin'].includes(role) ? role : '';

  const { users, total } = await userRepository.findAllAdmin({
    search: cleanSearch,
    role: cleanRole,
    page: parsedPage,
    limit: parsedLimit,
  });

  return {
    users,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit) || 1,
    },
  };
};

const updateUserRoleByAdmin = async (adminId, targetUserId, role) => {
  if (Number(adminId) === Number(targetUserId)) {
    throw new ApiError(400, 'Không thể tự thay đổi vai trò của chính mình');
  }

  const updated = await userRepository.updateRole(targetUserId, role);
  if (!updated) {
    throw new ApiError(404, 'Không tìm thấy người dùng');
  }

  return updated;
};

const deleteUserByAdmin = async (adminId, targetUserId) => {
  if (Number(adminId) === Number(targetUserId)) {
    throw new ApiError(400, 'Không thể tự xóa tài khoản của chính mình');
  }

  const deleted = await userRepository.removeById(targetUserId);
  if (!deleted) {
    throw new ApiError(404, 'Không tìm thấy người dùng');
  }
};

module.exports = {
  updateMyProfile,
  changeMyPassword,
  getAdminUsers,
  updateUserRoleByAdmin,
  deleteUserByAdmin,
};
