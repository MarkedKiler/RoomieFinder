const { body, param } = require('express-validator');
const { hasAtMostTwoDecimals } = require('./decimal.validator');

const createRoommateValidator = [
  body('post_type')
    .notEmpty()
    .withMessage('Vui lòng chọn loại tin')
    .isIn(['has_room', 'seeking_room'])
    .withMessage('Loại tin không hợp lệ'),

  body('title')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề không được để trống')
    .isLength({ min: 5, max: 200 })
    .withMessage('Tiêu đề phải từ 5 đến 200 ký tự'),

  body('location')
    .trim()
    .notEmpty()
    .withMessage('Khu vực / Địa chỉ không được để trống')
    .isLength({ min: 3, max: 255 })
    .withMessage('Khu vực phải từ 3 đến 255 ký tự'),

  body('price')
    .notEmpty()
    .withMessage('Giá phòng / Ngân sách không được để trống')
    .custom(value => hasAtMostTwoDecimals(value))
    .withMessage('Giá phòng phải lớn hơn 0 và có tối đa 2 chữ số thập phân'),

  body('gender_preference')
    .optional()
    .isIn(['any', 'male', 'female'])
    .withMessage('Yêu cầu giới tính không hợp lệ'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Mô tả chi tiết không được để trống')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Mô tả phải từ 10 đến 2000 ký tự'),

  body('contact_phone')
    .trim()
    .notEmpty()
    .withMessage('Số điện thoại liên hệ không được để trống')
    .matches(/^(0|\+84)[0-9]{9,10}$/)
    .withMessage('Số điện thoại liên hệ không hợp lệ'),

  body('zalo_link')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Link Zalo tối đa 150 ký tự'),

  body('image_url')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^https?:\/\/.+/)
    .withMessage('Link ảnh phải bắt đầu bằng http:// hoặc https://'),
];

const roommateIdValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID tin đăng không hợp lệ'),
];

module.exports = {
  createRoommateValidator,
  roommateIdValidator,
};
