const { body, param } = require('express-validator');

const updateProfileValidator = [
  body('full_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Họ tên không được để trống')
    .isLength({ min: 2, max: 120 })
    .withMessage('Họ tên phải từ 2 đến 120 ký tự'),

  body('phone')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === '') return true;
      return /^(0|\+84)[0-9]{9,10}$/.test(String(value).trim());
    })
    .withMessage('Số điện thoại không hợp lệ'),

  body('avatar_url')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === '') return true;
      return /^https?:\/\/.+/.test(String(value).trim());
    })
    .withMessage('Avatar URL phải bắt đầu bằng http:// hoặc https://'),
];

const changePasswordValidator = [
  body('current_password')
    .notEmpty()
    .withMessage('Mật khẩu hiện tại không được để trống'),

  body('new_password')
    .notEmpty()
    .withMessage('Mật khẩu mới không được để trống')
    .isLength({ min: 6, max: 100 })
    .withMessage('Mật khẩu mới phải có ít nhất 6 ký tự')
    .custom((value, { req }) => value !== req.body.current_password)
    .withMessage('Mật khẩu mới phải khác mật khẩu hiện tại'),
];

const updateUserRoleValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ'),
  body('role')
    .notEmpty()
    .withMessage('Vai trò không được để trống')
    .isIn(['user', 'landlord', 'admin'])
    .withMessage('Vai trò phải là user, landlord hoặc admin'),
];

const userIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ'),
];

module.exports = {
  updateProfileValidator,
  changePasswordValidator,
  updateUserRoleValidator,
  userIdParamValidator,
};
