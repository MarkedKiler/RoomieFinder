const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({
    success: true,
    message: 'Đăng ký thành công. Vui lòng kiểm tra Gmail để lấy mã OTP xác thực.',
    data: result,
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(req.body);
  res.status(200).json({
    success: true,
    message: 'Xác thực email thành công!',
    data: result,
  });
});

const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerification(req.body);
  res.status(200).json({
    success: true,
    message: 'Đã gửi lại mã OTP vào Gmail của bạn.',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: 'Đăng nhập thành công',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.status(200).json({
    success: true,
    data: user,
  });
});

module.exports = {
  register,
  verifyEmail,
  resendVerification,
  login,
  getMe,
};
