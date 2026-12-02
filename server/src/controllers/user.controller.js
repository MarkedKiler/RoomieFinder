const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateMyProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Cập nhật thông tin cá nhân thành công',
    data: user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await userService.changeMyPassword(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Đổi mật khẩu thành công',
  });
});

module.exports = {
  updateMe,
  changePassword,
};
