const { body, param } = require('express-validator');

const createLandlordValidator = [
  body('display_name')
    .trim()
    .notEmpty()
    .withMessage('Tên hiển thị không được để trống')
    .isLength({ min: 2, max: 120 })
    .withMessage('Tên hiển thị phải từ 2 đến 120 ký tự'),

  body('cccd')
    .trim()
    .notEmpty()
    .withMessage('Số CCCD không được để trống')
    .matches(/^[0-9]{9,12}$/)
    .withMessage('Số CCCD phải gồm 9 đến 12 chữ số'),

  body('contact_phone')
    .trim()
    .notEmpty()
    .withMessage('Số điện thoại liên hệ không được để trống')
    .matches(/^(0|\+84)[0-9]{9,10}$/)
    .withMessage('Số điện thoại liên hệ không hợp lệ'),

  body('contact_hours')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Giờ liên hệ tối đa 100 ký tự'),

  body('zalo_or_messenger')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Link Zalo/Messenger tối đa 150 ký tự'),

  body('address')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Địa chỉ tối đa 255 ký tự'),
];

const updateLandlordValidator = [
  body('display_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Tên hiển thị không được để trống')
    .isLength({ min: 2, max: 120 })
    .withMessage('Tên hiển thị phải từ 2 đến 120 ký tự'),

  body('contact_phone')
    .optional()
    .trim()
    .matches(/^(0|\+84)[0-9]{9,10}$/)
    .withMessage('Số điện thoại liên hệ không hợp lệ'),

  body('contact_hours')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Giờ liên hệ tối đa 100 ký tự'),

  body('zalo_or_messenger')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Link Zalo/Messenger tối đa 150 ký tự'),

  body('address')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Địa chỉ tối đa 255 ký tự'),
];

const landlordIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID chủ trọ không hợp lệ'),
];

const verifyLandlordValidator = [
  ...landlordIdParamValidator,
  body('is_verified')
    .isBoolean({ strict: true })
    .withMessage('is_verified phải là true hoặc false'),
];

module.exports = {
  createLandlordValidator,
  updateLandlordValidator,
  landlordIdParamValidator,
  verifyLandlordValidator,
};
