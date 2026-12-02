const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyJwtToken } = require('../utils/jwt');
const userRepository = require('../repositories/user.repository');

const verifyToken = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Bạn chưa đăng nhập hoặc thiếu token xác thực');
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new ApiError(401, 'Token xác thực không hợp lệ');
  }

  let decoded;
  try {
    decoded = verifyJwtToken(token);
  } catch (err) {
    throw new ApiError(401, 'Token không hợp lệ hoặc đã hết hạn');
  }

  const user = await userRepository.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'Tài khoản không còn tồn tại');
  }

  req.user = {
    id: user.id,
    role: user.role,
  };

  next();
});

module.exports = {
  verifyToken,
};
