const ApiError = require('../utils/ApiError');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const userRepository = require('../repositories/user.repository');

const register = async ({ full_name, email, password, phone }) => {
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'Email đã được sử dụng');
  }

  const passwordHash = await hashPassword(password);
  const user = await userRepository.create({
    full_name,
    email,
    password_hash: passwordHash,
    phone,
    role: 'user',
  });

  const token = signToken({ id: user.id, role: user.role });

  return { user, token };
};

const login = async ({ email, password }) => {
  const userWithPassword = await userRepository.findByEmail(email);
  if (!userWithPassword) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }

  const isMatch = await comparePassword(password, userWithPassword.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }

  const { password_hash, ...user } = userWithPassword;
  const token = signToken({ id: user.id, role: user.role });

  return { user, token };
};

const getMe = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy người dùng');
  }
  return user;
};

module.exports = {
  register,
  login,
  getMe,
};
