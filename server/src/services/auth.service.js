const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { sendVerificationOtpEmail } = require('../utils/mailer');
const userRepository = require('../repositories/user.repository');

const generateOtpCode = () => String(crypto.randomInt(100000, 1000000));

const getOtpExpiryDate = () =>
  new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

const register = async ({ full_name, email, password, phone }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser && existingUser.is_verified) {
    throw new ApiError(409, 'Email đã được sử dụng', [
      { field: 'email', message: 'Email đã được sử dụng' },
    ]);
  }

  const passwordHash = await hashPassword(password);
  const otpCode = generateOtpCode();
  const otpExpiresAt = getOtpExpiryDate();

  let user;
  let isNewUser = false;
  if (existingUser && !existingUser.is_verified) {
    user = await userRepository.updateUnverifiedRegistration(existingUser.id, {
      full_name: full_name.trim(),
      password_hash: passwordHash,
      phone: phone ? phone.trim() : null,
      verification_code: otpCode,
      verification_expires_at: otpExpiresAt,
    });
  } else {
    isNewUser = true;
    user = await userRepository.create({
      full_name: full_name.trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      phone: phone ? phone.trim() : null,
      role: 'user',
      is_verified: false,
      verification_code: otpCode,
      verification_expires_at: otpExpiresAt,
    });
  }

  let mailResult;
  try {
    mailResult = await sendVerificationOtpEmail({
      to: normalizedEmail,
      fullName: user.full_name,
      otpCode,
      expiresMinutes: env.otpExpiresMinutes,
    });
  } catch (err) {
    if (isNewUser) {
      await userRepository.removeById(user.id);
    }
    throw err;
  }

  return {
    user,
    requiresVerification: true,
    expiresInMinutes: env.otpExpiresMinutes,
    sentViaEmail: mailResult.sentViaEmail,
    ...(mailResult.devOtp ? { devOtp: mailResult.devOtp } : {}),
  };
};

const verifyEmail = async ({ email, code }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy tài khoản với email này');
  }

  if (user.is_verified) {
    throw new ApiError(400, 'Email này đã được xác thực trước đó');
  }

  if (!user.verification_code || user.verification_code !== String(code).trim()) {
    throw new ApiError(400, 'Mã OTP không chính xác', [
      { field: 'code', message: 'Mã OTP không chính xác' },
    ]);
  }

  if (!user.verification_expires_at || new Date(user.verification_expires_at) < new Date()) {
    throw new ApiError(400, 'Mã OTP đã hết hạn. Vui lòng gửi lại mã mới', [
      { field: 'code', message: 'Mã OTP đã hết hạn' },
    ]);
  }

  const verifiedUser = await userRepository.markEmailVerified(user.id);
  const token = signToken({ id: verifiedUser.id, role: verifiedUser.role });

  return { user: verifiedUser, token };
};

const resendVerification = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy tài khoản với email này');
  }

  if (user.is_verified) {
    throw new ApiError(400, 'Email này đã được xác thực trước đó');
  }

  const otpCode = generateOtpCode();
  const otpExpiresAt = getOtpExpiryDate();

  await userRepository.updateVerificationOtp(user.id, {
    verification_code: otpCode,
    verification_expires_at: otpExpiresAt,
  });

  const mailResult = await sendVerificationOtpEmail({
    to: normalizedEmail,
    fullName: user.full_name,
    otpCode,
    expiresMinutes: env.otpExpiresMinutes,
  });

  return {
    email: normalizedEmail,
    expiresInMinutes: env.otpExpiresMinutes,
    sentViaEmail: mailResult.sentViaEmail,
    ...(mailResult.devOtp ? { devOtp: mailResult.devOtp } : {}),
  };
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

  if (userWithPassword.is_verified === false) {
    throw new ApiError(
      403,
      'Tài khoản chưa xác thực email. Vui lòng nhập mã OTP đã gửi về Gmail.',
      [{ field: 'verification', message: userWithPassword.email }]
    );
  }

  const { password_hash, verification_code, verification_expires_at, ...user } = userWithPassword;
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
  verifyEmail,
  resendVerification,
  login,
  getMe,
};
