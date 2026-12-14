const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');
const landlordService = require('../services/landlord.service');

const getUsers = asyncHandler(async (req, res) => {
  const result = await userService.getAdminUsers(req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRoleByAdmin(
    req.user.id,
    req.params.id,
    req.body.role
  );
  res.status(200).json({
    success: true,
    message: 'Cập nhật vai trò người dùng thành công',
    data: user,
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUserByAdmin(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Xóa người dùng thành công',
  });
});

const verifyLandlord = asyncHandler(async (req, res) => {
  const landlord = await landlordService.verifyLandlordByAdmin(
    req.params.id,
    req.body.is_verified
  );
  res.status(200).json({
    success: true,
    message: req.body.is_verified
      ? 'Đã xác minh hồ sơ chủ trọ'
      : 'Đã hủy xác minh hồ sơ chủ trọ',
    data: landlord,
  });
});

const rejectLandlord = asyncHandler(async (req, res) => {
  const rejected = await landlordService.rejectLandlordByAdmin(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Đã từ chối đơn đăng ký chủ trọ',
    data: rejected,
  });
});

module.exports = {
  getUsers,
  updateUserRole,
  deleteUser,
  verifyLandlord,
  rejectLandlord,
};
