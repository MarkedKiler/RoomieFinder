const { body } = require('express-validator');

const registerValidator = [
  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Họ tên không được để trống')
    .isLength({ min: 2, max: 120 })
    .withMessage('Họ tên phải từ 2 đến 120 ký tự'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email không được để trống')
    .isLength({ max: 150 })
    .withMessage('Email tối đa 150 ký tự')
    .isEmail()
    .withMessage('Email không đúng định dạng')
    .toLowerCase(),

  body('password')
    .notEmpty()
    .withMessage('Mật khẩu không được để trống')
    .isLength({ min: 6, max: 100 })
    .withMessage('Mật khẩu phải từ 6 đến 100 ký tự'),

  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^(0|\+84)[0-9]{9,10}$/)
    .withMessage('Số điện thoại không hợp lệ (VD: 0912345678 hoặc +84912345678)'),
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

const loginValidator = [
  body('identifier').custom((value, { req }) => {
    const raw = String(value ?? req.body.email ?? '').trim();
    if (!raw) {
      throw new Error('Vui lòng nhập email hoặc số điện thoại');
    }
    const cleanPhone = raw.replace(/[\s.-]/g, '');
    if (!EMAIL_REGEX.test(raw) && !PHONE_REGEX.test(cleanPhone)) {
      throw new Error('Email hoặc số điện thoại không đúng định dạng');
    }
    req.body.identifier = raw.includes('@') ? raw.toLowerCase() : cleanPhone;
    return true;
  }),

  body('password')
    .notEmpty()
    .withMessage('Mật khẩu không được để trống'),
];

const verifyEmailValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email không được để trống')
    .isEmail()
    .withMessage('Email không đúng định dạng')
    .toLowerCase(),

  body('code')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập mã OTP')
    .matches(/^\d{6}$/)
    .withMessage('Mã OTP phải gồm đúng 6 chữ số'),
];

const resendVerificationValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email không được để trống')
    .isEmail()
    .withMessage('Email không đúng định dạng')
    .toLowerCase(),
];

module.exports = {
  registerValidator,
  loginValidator,
  verifyEmailValidator,
  resendVerificationValidator,
};
