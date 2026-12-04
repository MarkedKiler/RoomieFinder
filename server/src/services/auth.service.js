const ApiError = require('../utils/ApiError');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const userRepository = require('../repositories/user.repository');

const register = async ({ full_name, email, password, phone }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new ApiError(409, 'Email đã được sử dụng', [
      { field: 'email', message: 'Email đã được sử dụng' },
    ]);
  }

  const passwordHash = await hashPassword(password);
  const user = await userRepository.create({
    full_name: full_name.trim(),
    email: normalizedEmail,
    password_hash: passwordHash,
    phone: phone ? phone.trim() : null,
    role: 'user',
  });

  const token = signToken({ id: user.id, role: user.role });

  return { user, token };
};

const login = async ({ identifier, email, password }) => {
  const loginValue = String(identifier ?? email ?? '').trim();
  const userWithPassword = await userRepository.findByEmailOrPhone(loginValue);
  if (!userWithPassword) {
    throw new ApiError(401, 'Email/Số điện thoại hoặc mật khẩu không đúng');
  }

  const isMatch = await comparePassword(password, userWithPassword.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Email/Số điện thoại hoặc mật khẩu không đúng');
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
